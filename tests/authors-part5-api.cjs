"use strict";

/*
 * 第五轮第 5 部分 A 回归测试：作者资料与 Fork API。
 * 覆盖旧库增量迁移、个人简介、公开作者资料/统计/列表、隐私、
 * 浏览量/复制量排序、Fork 权限与限流、来源链、来源删除清理、sitemap 与错误文案。
 * 使用临时数据库与独立端口 18103。
 * 运行：node zzurvanaes\tests\authors-part5-api.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const PORT = 18103;
const BASE = `http://127.0.0.1:${PORT}`;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-authors5a-"));
const dbPath = path.join(dataDir, "zzurvanaes.db");
let server = null;
let serverLog = "";

function api(
  pathname,
  { method = "GET", body, cookie, language, origin } = {}
) {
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

async function createSnippet(cookie, payload) {
  const response = await api("/api/snippets", {
    method: "POST",
    cookie,
    body: payload,
  });
  assert.equal(response.status, 201, "create snippet");
  return response.data.snippet;
}

async function publish(cookie, snippetId) {
  const response = await api(`/api/snippets/${snippetId}/publish`, {
    method: "POST",
    cookie,
  });
  assert.equal(response.status, 200, "publish snippet");
  assert.ok(response.data.snippet.public_id, "publish returns public id");
  return response.data.snippet;
}

function makeOldDatabase() {
  const script = `
import sqlite3, sys
conn = sqlite3.connect(sys.argv[1])
conn.executescript("""
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE snippets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    code TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
""")
conn.execute(
    "INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)",
    ("legacy_user", "not-a-real-hash",
     "2026-01-01T00:00:00+00:00"),
)
conn.execute(
    """
    INSERT INTO snippets
        (user_id, title, code, is_public, created_at, updated_at)
    VALUES (?, ?, ?, 1, ?, ?)
    """,
    (1, "Legacy snippet", "print('legacy')\\n",
     "2026-01-01T00:00:00+00:00", "2026-01-01T00:00:00+00:00"),
)
conn.commit()
conn.close()
`;
  const result = spawnSync(PYTHON, ["-c", script, dbPath], {
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr || "old database setup");
}

(async () => {
  makeOldDatabase();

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

    /* ---------- 1. 旧库迁移：新增资料字段 / forked_from ---------- */
    const legacyAuthor = await api("/api/public/users/legacy_user");
    assert.equal(legacyAuthor.status, 200, "legacy author migrated");
    assert.equal(legacyAuthor.data.author.username, "legacy_user");
    assert.equal(legacyAuthor.data.author.bio, "");
    assert.equal(legacyAuthor.data.author.display_name, "");
    assert.equal(legacyAuthor.data.author.headline, "");
    assert.deepEqual(legacyAuthor.data.author.skills, []);
    assert.equal(legacyAuthor.data.stats.public_snippets, 1);
    const legacyList = await api("/api/public/users/legacy_user/snippets");
    assert.equal(legacyList.status, 200);
    assert.equal(legacyList.data.total, 1);
    assert.ok(legacyList.data.snippets[0].public_id, "legacy public id backfilled");
    const legacyDetail = await api(
      "/api/public/snippets/" + legacyList.data.snippets[0].public_id
    );
    assert.equal(legacyDetail.status, 200, "legacy public snippet remains readable");
    assert.equal(legacyDetail.data.snippet.forked_from_source, null);

    /* ---------- 2. 注册与个人简介 ---------- */
    const alice = await register("alice_author", "alice-password-123");
    const bob = await register("bob_forker", "bob-password-123");
    const carol = await register("carol_private", "carol-password-123");
    assert.equal(alice.response.data.user.bio, "");
    assert.equal(alice.response.data.user.display_name, "");
    assert.equal(alice.response.data.user.headline, "");
    assert.equal(alice.response.data.user.location, "");
    assert.equal(alice.response.data.user.company, "");
    assert.equal(alice.response.data.user.website, "");
    assert.equal(alice.response.data.user.github, "");
    assert.deepEqual(alice.response.data.user.skills, []);

    let response = await api("/api/me/profile", {
      method: "PUT",
      cookie: alice.cookie,
      body: { bio: "  Alice writes demo code.  " },
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.bio, "Alice writes demo code.");
    response = await api("/api/me", { cookie: alice.cookie });
    assert.equal(response.status, 200);
    assert.equal(response.data.user.bio, "Alice writes demo code.");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: alice.cookie,
      body: { bio: "x".repeat(501) },
    });
    assert.equal(response.status, 422, "bio over 500 chars rejected");
    assert.equal(response.data.code, "validation_error");

    response = await api("/api/me/profile", {
      method: "PUT",
      body: { bio: "anonymous update" },
    });
    assert.equal(response.status, 401);
    assert.equal(response.data.code, "login_required");

    response = await api("/api/me/profile", {
      method: "PUT",
      cookie: alice.cookie,
      origin: "https://evil.example",
      body: { bio: "csrf attempt" },
    });
    assert.equal(response.status, 403, "cross-origin profile update rejected");
    assert.equal(response.data.code, "csrf_rejected");

    /* ---------- 3. 公开作者资料、搜索、排序与隐私 ---------- */
    const alpha = await createSnippet(alice.cookie, {
      title: "Alpha demo",
      description: "A demo of numpy",
      code: "import numpy as np\nprint(int(np.arange(3).sum()))\n",
      tags: ["numpy", "Demo"],
    });
    const secret = await createSnippet(alice.cookie, {
      title: "Secret notes",
      description: "Not for the library",
      code: "print('secret')\n",
      tags: ["secret"],
    });
    const beta = await createSnippet(alice.cookie, {
      title: "Beta notes",
      description: "Searchable beta",
      code: "print('beta')\n",
      tags: ["beta"],
    });
    assert.deepEqual(alpha.tags, ["numpy", "demo"], "tags normalized");
    assert.equal(alpha.is_public, false);
    assert.equal(alpha.forked_from, null);

    const alphaPublic = await publish(alice.cookie, alpha.id);
    const betaPublic = await publish(alice.cookie, beta.id);

    response = await api("/api/public/users/alice_author");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.data.author.username, "alice_author");
    assert.equal(response.data.author.bio, "Alice writes demo code.");
    assert.equal(response.data.author.is_official, false);
    assert.equal(response.data.author.is_self, false);
    assert.deepEqual(response.data.stats, {
      public_snippets: 2,
      views: 0,
      copies: 0,
      favorites: 0,
      official_snippets: 0,
    });

    response = await api("/api/public/users/ALICE_AUTHOR", {
      cookie: alice.cookie,
    });
    assert.equal(response.status, 200, "author lookup is case-insensitive");
    assert.equal(response.data.author.username, "alice_author");
    assert.equal(response.data.author.is_self, true);
    response = await api("/api/public/users/alice_author", {
      cookie: bob.cookie,
    });
    assert.equal(response.data.author.is_self, false);

    response = await api("/api/public/users/alice_author/snippets");
    assert.equal(response.status, 200);
    assert.equal(response.data.total, 2);
    assert.equal(response.data.page_size, 20);
    assert.deepEqual(
      response.data.snippets.map((item) => item.title).sort(),
      ["Alpha demo", "Beta notes"]
    );
    assert.ok(
      response.data.snippets.every((item) => item.author === "alice_author")
    );
    assert.ok(
      response.data.snippets.every((item) => !("forked_from" in item)),
      "public list does not expose internal fork ids"
    );
    assert.ok(
      !response.data.snippets.some((item) => item.title === secret.title),
      "private snippets stay hidden on author pages"
    );

    response = await api("/api/public/users/alice_author/snippets?q=beta");
    assert.equal(response.data.total, 1);
    assert.equal(response.data.snippets[0].title, "Beta notes");
    response = await api("/api/public/users/alice_author/snippets?q=secret");
    assert.equal(response.data.total, 0, "private title/tags not searchable");
    response = await api(
      "/api/public/users/alice_author/snippets?page=2"
    );
    assert.equal(response.data.total, 2);
    assert.equal(response.data.snippets.length, 0);

    response = await api("/api/public/users/nobody_here");
    assert.equal(response.status, 404);
    assert.equal(response.data.code, "user_not_found");

    /* ---------- 4. 浏览/复制/收藏统计与热门排序 ---------- */
    for (let i = 0; i < 2; i += 1) {
      response = await api(
        `/api/public/snippets/${alphaPublic.public_id}/view`,
        { method: "POST" }
      );
      assert.equal(response.status, 200);
    }
    for (let i = 0; i < 3; i += 1) {
      response = await api(
        `/api/public/snippets/${alphaPublic.public_id}/copy`,
        { method: "POST" }
      );
      assert.equal(response.status, 200);
    }
    await api(`/api/public/snippets/${betaPublic.public_id}/view`, {
      method: "POST",
    });
    response = await api(
      `/api/public/snippets/${betaPublic.public_id}/favorite`,
      { method: "POST", cookie: bob.cookie }
    );
    assert.equal(response.status, 200);
    assert.equal(response.data.favorited, true);

    response = await api("/api/public/users/alice_author");
    assert.deepEqual(response.data.stats, {
      public_snippets: 2,
      views: 3,
      copies: 3,
      favorites: 1,
      official_snippets: 0,
    });

    response = await api(
      "/api/public/users/alice_author/snippets?sort=popular"
    );
    assert.equal(response.status, 200);
    assert.equal(response.data.sort, "popular");
    assert.deepEqual(
      response.data.snippets.map((item) => item.title),
      ["Alpha demo", "Beta notes"],
      "popular sorts by views + copies * 3"
    );
    response = await api(
      "/api/public/users/alice_author/snippets?sort=unknown"
    );
    assert.equal(response.status, 422, "invalid author sort rejected");

    /* ---------- 5. Fork 权限、内容复制与来源链 ---------- */
    response = await api(
      `/api/public/snippets/${alphaPublic.public_id}/fork`,
      { method: "POST" }
    );
    assert.equal(response.status, 401);
    assert.equal(response.data.code, "login_required");
    response = await api(
      `/api/public/snippets/${alphaPublic.public_id}/fork`,
      { method: "POST", language: "zh-CN" }
    );
    assert.equal(response.data.detail, "请先登录");
    assert.equal(response.data.messages.en, "Please sign in first.");

    response = await api(
      `/api/public/snippets/${alphaPublic.public_id}/fork`,
      { method: "POST", cookie: alice.cookie }
    );
    assert.equal(response.status, 400);
    assert.equal(response.data.code, "cannot_fork_own");

    response = await api("/api/public/snippets/does-not-exist/fork", {
      method: "POST",
      cookie: bob.cookie,
    });
    assert.equal(response.status, 404);
    assert.equal(response.data.code, "public_snippet_not_found");

    response = await api(
      `/api/public/snippets/${alphaPublic.public_id}/fork`,
      { method: "POST", cookie: bob.cookie }
    );
    assert.equal(response.status, 201);
    const forked = response.data.snippet;
    assert.equal(forked.is_public, false, "fork starts private");
    assert.equal(forked.public_id, null);
    assert.equal(forked.title, alpha.title);
    assert.equal(forked.description, alpha.description);
    assert.equal(forked.code, alpha.code);
    assert.deepEqual(forked.tags, alpha.tags);
    assert.ok(Number.isInteger(forked.forked_from) && forked.forked_from > 0);
    assert.deepEqual(forked.forked_from_source, {
      public_id: alphaPublic.public_id,
      title: "Alpha demo",
      author: "alice_author",
      is_public: true,
    });

    response = await api(`/api/snippets/${forked.id}`, {
      cookie: bob.cookie,
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.snippet.forked_from, forked.forked_from);
    assert.deepEqual(response.data.snippet.forked_from_source, {
      public_id: alphaPublic.public_id,
      title: "Alpha demo",
      author: "alice_author",
      is_public: true,
    });
    response = await api(`/api/snippets/${forked.id}`, {
      cookie: alice.cookie,
    });
    assert.equal(response.status, 404, "fork is private to its owner");

    response = await api("/api/snippets", { cookie: alice.cookie });
    assert.ok(
      !response.data.snippets.some((item) => item.id === forked.id),
      "fork absent from source author's list"
    );
    response = await api("/api/snippets", { cookie: bob.cookie });
    assert.ok(response.data.snippets.some((item) => item.id === forked.id));

    const forkedPublic = await publish(bob.cookie, forked.id);
    response = await api(
      "/api/public/snippets/" + forkedPublic.public_id
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.data.snippet.forked_from_source, {
      public_id: alphaPublic.public_id,
      title: "Alpha demo",
      author: "alice_author",
      is_public: true,
    });

    response = await api("/api/public/users/bob_forker");
    assert.equal(response.status, 200);
    assert.equal(response.data.stats.public_snippets, 1);
    response = await api("/api/public/users/bob_forker/snippets");
    assert.equal(response.data.total, 1);
    assert.equal(response.data.snippets[0].title, "Alpha demo");

    response = await api("/sitemap.xml");
    assert.equal(response.status, 200);
    assert.ok(response.text.includes("/u/alice_author"), "author in sitemap");
    assert.ok(response.text.includes("/u/bob_forker"), "fork author in sitemap");
    assert.ok(response.text.includes("/u/legacy_user"), "legacy author in sitemap");
    assert.ok(
      response.text.includes("/s/" + alphaPublic.public_id),
      "source share page in sitemap"
    );

    /* ---------- 6. 来源取消公开/删除后的隐私与清理 ---------- */
    response = await api(`/api/snippets/${alpha.id}/unpublish`, {
      method: "POST",
      cookie: alice.cookie,
    });
    assert.equal(response.status, 200);

    response = await api(`/api/snippets/${forked.id}`, {
      cookie: bob.cookie,
    });
    assert.equal(
      response.data.snippet.forked_from_source.is_public,
      false,
      "owner still sees private source metadata"
    );
    response = await api(
      "/api/public/snippets/" + forkedPublic.public_id
    );
    assert.equal(
      response.data.snippet.forked_from_source,
      null,
      "public fork hides source while it is private"
    );

    response = await api(`/api/snippets/${alpha.id}/publish`, {
      method: "POST",
      cookie: alice.cookie,
    });
    assert.equal(response.status, 200);
    assert.equal(
      response.data.snippet.public_id,
      alphaPublic.public_id,
      "republish keeps the same share id"
    );
    response = await api(
      "/api/public/snippets/" + forkedPublic.public_id
    );
    assert.ok(response.data.snippet.forked_from_source, "source visible again");

    response = await api(`/api/snippets/${alpha.id}`, {
      method: "DELETE",
      cookie: alice.cookie,
    });
    assert.equal(response.status, 200);
    response = await api(`/api/snippets/${forked.id}`, {
      cookie: bob.cookie,
    });
    assert.equal(response.data.snippet.forked_from, null);
    assert.equal(response.data.snippet.forked_from_source, null);
    response = await api(
      "/api/public/snippets/" + forkedPublic.public_id
    );
    assert.equal(response.data.snippet.forked_from_source, null);
    assert.equal(
      response.data.snippet.code,
      alpha.code,
      "fork keeps its own copy after the source is deleted"
    );
    response = await api(
      "/api/public/users/alice_author/snippets"
    );
    assert.equal(response.data.total, 1);
    assert.equal(response.data.snippets[0].title, "Beta notes");
    response = await api("/sitemap.xml");
    assert.ok(
      !response.text.includes("/s/" + alphaPublic.public_id),
      "deleted source removed from sitemap"
    );

    /* ---------- 7. 禁用作者隐藏资料页 ---------- */
    const disable = spawnSync(
      PYTHON,
      [
        "-c",
        "import sqlite3,sys; c=sqlite3.connect(sys.argv[1]);"
          + " c.execute(\"UPDATE users SET status='disabled' WHERE username=?\","
          + " ('carol_private',)); c.commit(); c.close()",
        dbPath,
      ],
      { encoding: "utf8" }
    );
    assert.equal(disable.status, 0, disable.stderr);
    response = await api("/api/public/users/carol_private");
    assert.equal(response.status, 404, "disabled author is hidden");
    assert.equal(response.data.code, "user_not_found");

    /* ---------- 8. Fork 限流：每用户每小时 20 次 ---------- */
    const dave = await register("dave_limiter", "dave-password-123");
    let laterForks = 0;
    let limited = false;
    for (let i = 0; i < 21; i += 1) {
      const forkResponse = await api(
        `/api/public/snippets/${betaPublic.public_id}/fork`,
        { method: "POST", cookie: dave.cookie }
      );
      if (forkResponse.status === 201) {
        laterForks += 1;
        continue;
      }
      assert.equal(forkResponse.status, 429, "fork limit returns 429");
      assert.equal(forkResponse.data.code, "rate_limited");
      limited = true;
      break;
    }
    assert.equal(laterForks, 20, "20 forks per user per hour are allowed");
    assert.equal(limited, true, "fork rate limit enforced");

    console.log(
      "PASS authors part 5 A: migration adds bio/fork lineage, profile bio validation and CSRF, public author stats/list/search/sort/privacy, fork auth/own/copy/rate limits, source privacy and deletion cleanup, sitemap authors, and bilingual errors."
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