"use strict";

/*
 * 第七轮 A 回归测试：详细账户资料。
 * 覆盖注册/登录返回完整资料、字段归一化、部分更新、长度边界、
 * URL/GitHub/技能校验、公开作者 API、SEO 转义与双语错误。
 * 使用临时数据库与独立端口 18107。
 * 运行：node zzurvanaes\tests\profile-details-part7.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const PORT = 18107;
const BASE = `http://127.0.0.1:${PORT}`;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-profile7-"));
let server = null;
let serverLog = "";

function api(pathname, { method = "GET", body, cookie, language, origin } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  if (language) headers["X-Zz-Language"] = language;
  if (origin) headers["Origin"] = origin;
  return fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  }).then(async (response) => {
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = text;
    }
    return { status: response.status, data, headers: response.headers, text };
  });
}

function sessionCookie(response) {
  const cookies = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie")].filter(Boolean);
  for (const raw of cookies) {
    const match = /(?:^|\s)zz_session=([^;,\s]+)/.exec(raw);
    if (match) return `zz_session=${match[1]}`;
  }
  throw new Error("session cookie missing: " + JSON.stringify(cookies));
}

async function waitHealth() {
  for (let i = 0; i < 200; i += 1) {
    try {
      const response = await fetch(BASE + "/api/health");
      if (response.ok) return;
    } catch (_) {
      // 服务尚未启动
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("test server did not start\n" + serverLog);
}

async function register(username, password) {
  const response = await api("/api/auth/register", {
    method: "POST",
    body: { username, password },
  });
  assert.equal(response.status, 201, `${username} register`);
  return { response, cookie: sessionCookie(response) };
}

(async () => {
  server = spawn(
    PYTHON,
    ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", String(PORT)],
    {
      cwd: PROJECT,
      env: { ...process.env, ZZ_DATA_DIR: dataDir },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  server.stdout.on("data", (chunk) => (serverLog += chunk.toString()));
  server.stderr.on("data", (chunk) => (serverLog += chunk.toString()));

  try {
    await waitHealth();

    const password = "profile-password-123";
    const user = await register("profile_user", password);
    const defaults = {
      display_name: "",
      headline: "",
      bio: "",
      location: "",
      company: "",
      website: "",
      github: "",
      skills: [],
    };
    for (const [key, expected] of Object.entries(defaults)) {
      assert.deepEqual(user.response.data.user[key], expected, `default ${key}`);
    }

    /* ---------- 1. 完整资料保存与字段归一化 ---------- */
    let response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: {
        display_name: "  林  小舟  ",
        headline: "  Python 后端 · FastAPI  ",
        bio: "第一行\r\n第二行\r\n",
        location: " 杭州 ",
        company: " 电鸭社区 ",
        website: "profile.example.com/about?x=1",
        github: "https://github.com/lin-dev/",
        skills: ["Python", " FastAPI ", "python", "数据分析", "#SQL"],
      },
    });
    assert.equal(response.status, 200, response.text);
    assert.deepEqual(response.data.user, {
      id: user.response.data.user.id,
      username: "profile_user",
      bio: "第一行\n第二行",
      display_name: "林 小舟",
      headline: "Python 后端 · FastAPI",
      location: "杭州",
      company: "电鸭社区",
      website: "https://profile.example.com/about?x=1",
      github: "lin-dev",
      skills: ["Python", "FastAPI", "数据分析", "SQL"],
      created_at: user.response.data.user.created_at,
      role: "user",
    });

    response = await api("/api/me", { cookie: user.cookie });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.display_name, "林 小舟");
    assert.deepEqual(response.data.user.skills, [
      "Python",
      "FastAPI",
      "数据分析",
      "SQL",
    ]);

    /* ---------- 2. 部分更新不会覆盖其他字段 ---------- */
    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { company: "新公司" },
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.company, "新公司");
    assert.equal(response.data.user.display_name, "林 小舟");
    assert.equal(response.data.user.headline, "Python 后端 · FastAPI");
    assert.equal(response.data.user.location, "杭州");
    assert.equal(response.data.user.website, "https://profile.example.com/about?x=1");
    assert.equal(response.data.user.github, "lin-dev");
    assert.deepEqual(response.data.user.skills, [
      "Python",
      "FastAPI",
      "数据分析",
      "SQL",
    ]);

    /* ---------- 3. 登录返回完整资料 ---------- */
    response = await api("/api/auth/login", {
      method: "POST",
      body: { username: "profile_user", password },
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.display_name, "林 小舟");
    assert.equal(response.data.user.company, "新公司");
    assert.deepEqual(response.data.user.skills, [
      "Python",
      "FastAPI",
      "数据分析",
      "SQL",
    ]);

    /* ---------- 4. 公开作者 API 与隐私字段 ---------- */
    response = await api("/api/public/users/profile_user", {
      cookie: user.cookie,
    });
    assert.equal(response.status, 200);
    const author = response.data.author;
    assert.equal(author.display_name, "林 小舟");
    assert.equal(author.headline, "Python 后端 · FastAPI");
    assert.equal(author.location, "杭州");
    assert.equal(author.company, "新公司");
    assert.equal(author.website, "https://profile.example.com/about?x=1");
    assert.equal(author.github, "lin-dev");
    assert.deepEqual(author.skills, ["Python", "FastAPI", "数据分析", "SQL"]);
    assert.equal(author.is_official, false);
    assert.equal(author.is_self, true);
    assert.ok(!("role" in author), "public author does not expose role");

    /* ---------- 5. 非法网站与 GitHub ---------- */
    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      language: "zh-CN",
      body: { website: "javascript:alert(1)" },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "profile_website_invalid");
    assert.equal(response.data.detail, "个人网站需为有效的 http/https 链接");
    assert.equal(response.data.messages.en, "Website must be a valid http or https URL.");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      language: "en",
      body: { website: "https://user:pass@example.com" },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "profile_website_invalid");
    assert.equal(
      response.data.detail,
      "Website must be a valid http or https URL."
    );

    for (const github of [
      "not valid!",
      "https://gitlab.com/someone",
      "github.com/too/many",
      "-leading",
      "trailing-",
    ]) {
      response = await api("/api/me/profile", {
        method: "PUT",
        cookie: user.cookie,
        body: { github },
      });
      assert.equal(response.status, 422, "github rejected: " + github);
      assert.equal(response.data.code, "profile_github_invalid");
    }

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { github: "" },
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.github, "");

    /* ---------- 6. 技能与长度限制 ---------- */
    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      language: "zh-CN",
      body: { skills: Array.from({ length: 9 }, (_, i) => "skill" + i) },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "too_many_skills");
    assert.equal(response.data.detail, "最多添加 8 个技能标签");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { skills: ["x".repeat(21)] },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "profile_skills_invalid");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { bio: "x".repeat(501) },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "validation_error");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { display_name: "x".repeat(41) },
    });
    assert.equal(response.status, 422);
    assert.equal(response.data.code, "validation_error");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { bio: "长".repeat(500) },
    });
    assert.equal(response.status, 200, "500-char bio accepted");
    assert.equal(response.data.user.bio.length, 500);

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: { display_name: "\u0000 A\u0001B\u007f " },
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.display_name, "A B");

    /* ---------- 7. SEO 标题/描述转义 ---------- */
    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: {
        display_name: "<script>alert(1)</script>",
        headline: "安全测试 & SEO",
        bio: "简介 <b>不是 HTML</b>",
      },
    });
    assert.equal(response.status, 200);

    const page = await api("/u/profile_user");
    assert.equal(page.status, 200);
    assert.ok(page.text.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(!page.text.includes("<script>alert(1)</script>"));
    assert.ok(page.text.includes("简介 &lt;b&gt;不是 HTML&lt;/b&gt;"));

    const canonical = page.text.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical && canonical[1].endsWith("/u/profile_user"));

    /* ---------- 8. 清除资料 ---------- */
    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: user.cookie,
      body: {
        display_name: "",
        headline: "",
        bio: "",
        location: "",
        company: "",
        website: "",
        github: "",
        skills: [],
      },
    });
    assert.equal(response.status, 200);
    for (const [key, expected] of Object.entries(defaults)) {
      assert.deepEqual(response.data.user[key], expected, `cleared ${key}`);
    }

    console.log(
      "PASS profile details part 7: full register/login payload, normalization, partial updates, public author fields, URL/GitHub/skills validation, length limits, SEO escaping, and clearing."
    );
  } finally {
    if (server && server.exitCode === null) {
      server.kill();
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 5000);
        server.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    try {
      fs.rmSync(dataDir, { recursive: true, force: true });
    } catch (_) {
      // 临时数据库可能仍被占用，不影响测试结果
    }
  }
})().catch((error) => {
  console.error(error);
  console.error("SERVER LOG TAIL:", serverLog.slice(-3000));
  if (server && server.exitCode === null) server.kill();
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch (_) {
    // 忽略清理失败
  }
  process.exitCode = 1;
});