"use strict";

/*
 * 第五轮第 5 部分 B 回归测试：作者主页与 Fork 界面。
 * 覆盖作者页服务端 SEO/404、作者统计与作品列表、搜索/排序/noindex、
 * 代码库与分享页作者链接、Fork 登录回流与编辑器来源链、私有来源回退、
 * 自己代码隐藏 Fork、个人简介保存、英文切换、浅色主题与 390px 布局。
 * 使用临时数据库与独立端口 18104。
 * 运行：node zzurvanaes\tests\authors-part5-ui.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const PORT = 18104;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-authors5b-ui-"));
let server = null;
let serverLog = "";

function api(pathname, { method = "GET", body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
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
  const raws = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie")].filter(Boolean);
  for (const raw of raws) {
    const match = /(?:^|\s)zz_session=([^;,\s]+)/.exec(raw);
    if (match) return `zz_session=${match[1]}`;
  }
  throw new Error("response did not set zz_session");
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHealth() {
  for (let i = 0; i < 200; i += 1) {
    try {
      const response = await fetch(BASE + "/api/health");
      if (response.ok) return;
    } catch (_) {
      // server is still starting
    }
    await wait(100);
  }
  throw new Error("server did not start\n" + serverLog);
}

async function seed() {
  const alice = await api("/api/auth/register", {
    method: "POST",
    body: { username: "alice", password: "password1" },
  });
  assert.equal(alice.status, 201);
  const aliceCookie = sessionCookie(alice);

  const profile = await api("/api/me/profile", {
    method: "PUT",
    cookie: aliceCookie,
    body: { bio: "Alice writes algorithms and data pipelines." },
  });
  assert.equal(profile.status, 200);

  const created = [];
  for (const [title, code, tags] of [
    ["Alpha Sort", "print('alpha')\n" + "# x\n".repeat(30), ["algorithm"]],
    ["Beta Chart", "print('beta')\n" + "# y\n".repeat(30), ["plot"]],
  ]) {
    const createdSnippet = await api("/api/snippets", {
      method: "POST",
      cookie: aliceCookie,
      body: { title, description: title + " description", code, tags },
    });
    assert.equal(createdSnippet.status, 201);
    const published = await api(
      `/api/snippets/${createdSnippet.data.snippet.id}/publish`,
      { method: "POST", cookie: aliceCookie }
    );
    assert.equal(published.status, 200);
    created.push(published.data.snippet);
  }

  const bob = await api("/api/auth/register", {
    method: "POST",
    body: { username: "bob", password: "password2" },
  });
  assert.equal(bob.status, 201);
  const bobCookie = sessionCookie(bob);

  const fork = await api(`/api/public/snippets/${created[0].public_id}/fork`, {
    method: "POST",
    cookie: bobCookie,
  });
  assert.equal(fork.status, 201);
  const publishedFork = await api(
    `/api/snippets/${fork.data.snippet.id}/publish`,
    { method: "POST", cookie: bobCookie }
  );
  assert.equal(publishedFork.status, 200);

  return {
    aliceCookie,
    bobCookie,
    aliceSnippet: created[0],
    bobFork: publishedFork.data.snippet,
  };
}

async function main() {
  const env = {
    ...process.env,
    ZZ_DATA_DIR: dataDir,
    PYTHONIOENCODING: "utf-8",
  };
  server = spawn(
    PYTHON,
    [
      "-m",
      "uvicorn",
      "app:app",
      "--host",
      "127.0.0.1",
      "--port",
      String(PORT),
    ],
    {
      cwd: PROJECT,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );
  server.stdout.on("data", (chunk) => {
    serverLog += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverLog += chunk.toString();
  });
  await waitForHealth();
  const seeded = await seed();

  // 1. 服务端渲染的作者页 SEO 与 404
  const authorHtml = await (await fetch(BASE + "/u/alice")).text();
  assert.ok(authorHtml.includes("20261126-round13"), "author page version");
  assert.ok(authorHtml.includes(`/u/alice`));
  assert.ok(authorHtml.includes('content="index,follow"'));
  assert.ok(authorHtml.includes("https://zzurvanaes.info/u/alice"));

  const filteredHtml = await (
    await fetch(BASE + "/u/alice?q=Alpha")
  ).text();
  assert.ok(filteredHtml.includes('content="noindex,follow"'));

  const missingAuthor = await fetch(BASE + "/u/no-such-author");
  assert.equal(missingAuthor.status, 404);
  assert.match(missingAuthor.headers.get("x-robots-tag") || "", /noindex/);
  const missingHtml = await missingAuthor.text();
  assert.ok(missingHtml.includes('content="noindex,nofollow"'));

  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));

  try {
    // 2. 代码库作者链接与卡片跳转
    await page.goto(BASE + "/library", { waitUntil: "networkidle" });
    await page.locator(".snippet-card").first().waitFor();
    assert.equal(await page.locator(".snippet-card").count(), 3);
    const aliceCard = page
      .locator(".snippet-card")
      .filter({ has: page.locator('.card-author[href="/u/alice"]') })
      .first();
    await aliceCard.waitFor();
    const aliceTitle = (
      await aliceCard.locator(".card-title-link").innerText()
    ).trim();
    await aliceCard.click();
    await page.waitForURL(/\/s\//);
    const shareUrl = page.url();
    const shareId = shareUrl.split("/").pop();
    await page.waitForLoadState("networkidle");

    // 3. 作者主页资料、统计、列表与筛选状态
    await page.goto(BASE + "/u/alice", { waitUntil: "networkidle" });
    assert.equal(await page.locator("#author-name").innerText(), "@alice");
    assert.ok(
      (await page.locator("#author-bio").innerText()).includes(
        "Alice writes"
      )
    );
    assert.equal(
      await page.locator("#author-stats .author-stat").count(),
      4
    );
    assert.equal(await page.locator("#author-grid .snippet-card").count(), 2);
    assert.equal(
      await page.evaluate(
        () => document.querySelector('meta[name="robots"]').content
      ),
      "index,follow"
    );
    assert.equal(
      await page.evaluate(
        () => document.querySelector('link[rel="canonical"]').href
      ),
      "https://zzurvanaes.info/u/alice"
    );
    assert.equal(await page.locator("#author-edit").isVisible(), false);

    await page.locator("#author-search-input").fill("Alpha");
    await page.locator("#author-search-form button[type=submit]").click();
    await page.waitForFunction(() =>
      document.querySelector("#author-count").textContent.includes("1")
    );
    assert.equal(await page.locator("#author-grid .snippet-card").count(), 1);
    assert.equal(
      await page.evaluate(
        () => document.querySelector('meta[name="robots"]').content
      ),
      "noindex,follow"
    );
    assert.ok(page.url().includes("q=Alpha"));

    await page.locator('button[data-lang="en"]').click();
    await page.waitForFunction(() =>
      document.querySelector("#author-count").textContent.includes("Search")
    );
    assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
    assert.equal(
      await page.evaluate(() => document.querySelector('meta[name="robots"]').content),
      "noindex,follow"
    );
    await page.locator('button[data-lang="zh-CN"]').click();

    await page.locator("#author-search-input").fill("");
    await page.locator("#author-search-form button[type=submit]").click();
    await page.waitForFunction(() =>
      document.querySelector("#author-count").textContent.includes("2")
    );
    await page.locator("#author-sort").selectOption("popular");
    await page.waitForFunction(() => location.search.includes("sort=popular"));
    assert.equal(
      await page.evaluate(
        () => document.querySelector('meta[name="robots"]').content
      ),
      "noindex,follow"
    );
    await page.locator("#author-sort").selectOption("newest");
    await page.waitForFunction(() => location.search === "");

    // 4. 分享页作者链接与 Fork 按钮
    await page.goto(shareUrl, { waitUntil: "networkidle" });
    assert.equal(await page.locator(".view-author-link").getAttribute("href"), "/u/alice");
    assert.equal(await page.locator("#btn-fork").isVisible(), true);

    // 5. 未登录 Fork -> 登录 -> 回到分享页 -> Fork
    await page.locator("#btn-fork").click();
    await page.waitForURL(/\/\?login=1&next=/);
    await page.locator("#auth-username").fill("bob");
    await page.locator("#auth-password").fill("password2");
    await page.locator("#auth-submit").click();
    await page.waitForURL((url) => url.pathname.startsWith("/s/"), {
      timeout: 10000,
    });
    await page.waitForLoadState("networkidle");
    await page.locator("#btn-fork").click();
    await page.waitForURL(/\/\?snippet=\d+/, { timeout: 10000 });
    await page.locator("#fork-lineage").waitFor({
      state: "visible",
      timeout: 10000,
    });
    assert.ok(
      (await page.locator("#fork-lineage").innerText()).includes(
        "Fork 自 @alice"
      )
    );
    assert.equal(await page.locator("#editor-tab").innerText(), aliceTitle);
    assert.equal(
      await page.locator("#fork-lineage a").getAttribute("href"),
      `/s/${shareId}`
    );
    const bobSnippets = await api("/api/snippets", {
      cookie: seeded.bobCookie,
    });
    assert.equal(bobSnippets.status, 200);
    const uiFork = bobSnippets.data.snippets.find(
      (snippet) =>
        snippet.forked_from && snippet.title === aliceTitle
    );
    assert.ok(uiFork);
    const forkSnippetId = uiFork.id;

    // 6. 自己的分享页隐藏 Fork；Fork 的公开作品显示来源
    await page.goto(BASE + "/s/" + seeded.bobFork.public_id, {
      waitUntil: "networkidle",
    });
    await page.waitForFunction(
      () => document.querySelector("#btn-fork").hidden === true
    );
    assert.ok(
      (await page.locator("#view-fork-source").innerText()).includes(
        "Fork 自 @alice"
      )
    );
    assert.equal(
      await page.locator("#view-fork-source a").getAttribute("href"),
      `/s/${seeded.aliceSnippet.public_id}`
    );

    // 7. 详细资料编辑与作者主页更新
    await page.goto(BASE + "/?account=1", { waitUntil: "networkidle" });
    await page.locator("#account-dialog").waitFor({ state: "visible" });
    assert.equal(await page.locator("#profile-bio").inputValue(), "");
    assert.equal(await page.locator("#profile-display-name").inputValue(), "");
    assert.equal(
      await page.locator("#account-public-link").getAttribute("href"),
      "/u/bob"
    );
    await page.locator("#profile-bio").fill("Bob forks and improves Python code.");
    assert.equal(
      await page.locator("#profile-counter").innerText(),
      "35 / 500"
    );
    await page.locator("#profile-display-name").fill("Bob Builder");
    await page.locator("#profile-headline").fill("Python tooling and tests");
    await page.locator("#profile-location").fill("Shanghai");
    await page.locator("#profile-company").fill("Build Co.");
    await page.locator("#profile-website").fill("bob.example.com");
    await page.locator("#profile-github").fill("@bob-dev");
    await page.locator("#profile-skills").fill("Python, FastAPI, python");
    assert.equal(
      await page.locator("#account-progress-label").innerText(),
      "资料完整度 100%"
    );
    await page.locator("#profile-submit").click();
    await page.waitForFunction(
      () => !document.querySelector("#toast").hidden
    );
    assert.ok(
      (await page.locator("#toast").innerText()).includes("公开资料已更新")
    );
    await page.goto(BASE + "/u/bob", { waitUntil: "networkidle" });
    assert.equal(await page.locator("#author-name").innerText(), "Bob Builder");
    assert.equal(await page.locator("#author-handle").innerText(), "@bob");
    assert.equal(
      await page.locator("#author-headline").innerText(),
      "Python tooling and tests"
    );
    assert.ok(
      (await page.locator("#author-bio").innerText()).includes(
        "Bob forks and improves"
      )
    );
    assert.ok(
      (await page.locator("#author-location").innerText()).includes("Shanghai")
    );
    assert.equal(
      await page.locator("#author-website").getAttribute("href"),
      "https://bob.example.com/"
    );
    assert.equal(
      await page.locator("#author-github").getAttribute("href"),
      "https://github.com/bob-dev"
    );
    assert.deepEqual(
      await page.locator("#author-skills .author-skill").allInnerTexts(),
      ["Python", "FastAPI"]
    );
    assert.equal(await page.locator("#author-edit").isVisible(), true);

    // 8. 来源取消公开后，编辑器回退到作者主页，分享页隐藏来源
    const aliceSnippets = await api("/api/snippets", {
      cookie: seeded.aliceCookie,
    });
    assert.equal(aliceSnippets.status, 200);
    const forkedSource = aliceSnippets.data.snippets.find(
      (snippet) => snippet.public_id === shareId
    );
    assert.ok(forkedSource);
    const unpublish = await api(
      `/api/snippets/${forkedSource.id}/unpublish`,
      { method: "POST", cookie: seeded.aliceCookie }
    );
    assert.equal(unpublish.status, 200);
    await page.goto(BASE + "/?snippet=" + forkSnippetId, {
      waitUntil: "networkidle",
    });
    await page.locator("#fork-lineage").waitFor({
      state: "visible",
      timeout: 10000,
    });
    assert.equal(
      await page.locator("#fork-lineage a").getAttribute("href"),
      "/u/alice"
    );
    const publishFork = await api(
      `/api/snippets/${forkSnippetId}/publish`,
      { method: "POST", cookie: seeded.bobCookie }
    );
    assert.equal(publishFork.status, 200);
    await page.goto(
      BASE + "/s/" + publishFork.data.snippet.public_id,
      { waitUntil: "networkidle" }
    );
    await page.waitForFunction(
      () => document.querySelector("#view-fork-source").hidden === true
    );

    // 9. 作者公开数量同步、浅色主题与 390px 无横向溢出
    await page.goto(BASE + "/u/alice", { waitUntil: "networkidle" });
    assert.equal(await page.locator("#author-grid .snippet-card").count(), 1);
    assert.equal(
      await page.locator("#author-stats .author-stat").first().locator("strong").innerText(),
      "1"
    );
    await page.locator("[data-theme-toggle]").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "light"
    );
    await page.setViewportSize({ width: 390, height: 844 });
    let overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    assert.equal(overflow, false, "no horizontal overflow at 390px");

    await page.goto(BASE + "/u/bob", { waitUntil: "networkidle" });
    assert.equal(await page.locator("#author-name").innerText(), "Bob Builder");
    await page.locator("#author-details").waitFor({ state: "visible" });
    overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    assert.equal(overflow, false, "no author overflow at 390px");

    await page.goto(BASE + "/?account=1", { waitUntil: "networkidle" });
    await page.locator("#account-dialog").waitFor({ state: "visible" });
    assert.equal(
      await page.locator("#profile-display-name").inputValue(),
      "Bob Builder"
    );
    assert.equal(
      await page.locator("#profile-skills").inputValue(),
      "Python, FastAPI"
    );
    overflow = await page.evaluate(() => {
      const dialog = document.querySelector("#account-dialog");
      return (
        document.documentElement.scrollWidth >
          document.documentElement.clientWidth ||
        dialog.scrollWidth > dialog.clientWidth
      );
    });
    assert.equal(overflow, false, "no account dialog overflow at 390px");

    assert.deepEqual(errors, []);
    console.log("Part 5B UI regression passed");
  } finally {
    await browser.close();
  }
}

main()
  .catch((error) => {
    console.error(error);
    console.error(serverLog.slice(-4000));
    process.exitCode = 1;
  })
  .finally(() => {
    if (server) server.kill();
  });