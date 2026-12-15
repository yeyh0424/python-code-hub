"use strict";

/*
 * 第四部分回归测试：代码评论、收藏夹与登录回流。
 * 使用临时数据库与独立端口，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\community-part4.cjs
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
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 18098;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-part4-"));
let server = null;
let serverLog = "";
const errors = [];

function watch(page, label) {
  page.on("pageerror", (error) =>
    errors.push(`${label} pageerror: ${error.message}`)
  );
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("Failed to load resource")) return;
    errors.push(`${label} console: ${text}`);
  });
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

async function textOf(page, selector) {
  return (await page.locator(selector).first().innerText()).trim();
}

async function waitText(page, selector, expected, timeout = 20000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.trim() === expected;
    },
    { selector, expected },
    { timeout }
  );
}

async function setLanguage(page, language) {
  await page.evaluate((value) => window.ZzurvanaesI18n.setLanguage(value), language);
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
}

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function api(context, method, route, data) {
  const options = { method };
  if (data !== undefined) options.data = data;
  const response = await context.request.fetch(BASE + route, options);
  let body = null;
  try {
    body = await response.json();
  } catch (_) {
    // 非 JSON 响应
  }
  return { status: response.status(), body, response };
}

async function register(context, username) {
  const result = await api(context, "POST", "/api/auth/register", {
    username,
    password: "Test-pass-2026",
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.user;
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

  await waitHealth();

  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const contexts = [];
  try {
    const authorContext = await browser.newContext({ locale: "en-US" });
    const commenterContext = await browser.newContext({ locale: "en-US" });
    const otherContext = await browser.newContext({ locale: "en-US" });
    const anonContext = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    contexts.push(authorContext, commenterContext, otherContext, anonContext);

    await register(authorContext, "part4_author");
    await register(commenterContext, "part4_commenter");
    await register(otherContext, "part4_other");

    const created = await api(authorContext, "POST", "/api/snippets", {
      title: "Community Snippet",
      code: 'print("community")\n',
      tags: ["community", "demo"],
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const snippet = created.body.snippet;
    const published = await api(
      authorContext,
      "POST",
      `/api/snippets/${snippet.id}/publish`
    );
    assert.equal(published.status, 200);
    const publicId = published.body.snippet.public_id;
    const sharePath = "/s/" + publicId;

    /* ---------- 1. 评论 API、权限与收藏 API ---------- */
    const anonComment = await api(
      anonContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "anonymous" }
    );
    assert.equal(anonComment.status, 401);
    assert.equal(anonComment.body.code, "login_required");

    const emptyComment = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "   " }
    );
    assert.equal(emptyComment.status, 400);
    assert.equal(emptyComment.body.code, "comment_empty");

    const longComment = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "x".repeat(1001) }
    );
    assert.equal(longComment.status, 422);
    assert.equal(longComment.body.code, "validation_error");

    const firstComment = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "First comment" }
    );
    assert.equal(firstComment.status, 201, JSON.stringify(firstComment.body));
    const firstCommentId = firstComment.body.comment.id;
    assert.equal(firstComment.body.comment.author, "part4_commenter");
    assert.equal(firstComment.body.comment.can_delete, true);

    const otherDelete = await api(
      otherContext,
      "DELETE",
      `/api/comments/${firstCommentId}`
    );
    assert.equal(otherDelete.status, 403);
    assert.equal(otherDelete.body.code, "comment_forbidden");

    const authorDelete = await api(
      authorContext,
      "DELETE",
      `/api/comments/${firstCommentId}`
    );
    assert.equal(authorDelete.status, 200);

    const missingComment = await api(
      authorContext,
      "DELETE",
      "/api/comments/999999"
    );
    assert.equal(missingComment.status, 404);
    assert.equal(missingComment.body.code, "comment_not_found");

    const helloComment = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "Hello from commenter" }
    );
    assert.equal(helloComment.status, 201);
    const xssBody = "<script>window.__zz_xss=1</script>";
    const xssComment = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: xssBody }
    );
    assert.equal(xssComment.status, 201);

    const commentList = await api(
      anonContext,
      "GET",
      `/api/public/snippets/${publicId}/comments`
    );
    assert.equal(commentList.status, 200);
    assert.equal(commentList.body.total, 2);
    assert.equal(commentList.body.comments[0].body, xssBody);
    assert.equal(commentList.body.comments[0].can_delete, false);
    assert.equal(
      commentList.response.headers()["cache-control"],
      "no-store"
    );

    const commenterList = await api(
      commenterContext,
      "GET",
      `/api/public/snippets/${publicId}/comments`
    );
    assert.equal(commenterList.body.comments[0].can_delete, true);

    const authorList = await api(
      authorContext,
      "GET",
      `/api/public/snippets/${publicId}/comments`
    );
    assert.equal(authorList.body.comments[0].can_delete, true);

    const anonFavorites = await api(anonContext, "GET", "/api/me/favorites");
    assert.equal(anonFavorites.status, 401);

    const favoriteOnce = await api(
      commenterContext,
      "POST",
      `/api/public/snippets/${publicId}/favorite`
    );
    assert.equal(favoriteOnce.status, 200);
    assert.equal(favoriteOnce.body.favorited, true);
    assert.equal(favoriteOnce.body.count, 1);

    const detailAnon = await api(
      anonContext,
      "GET",
      `/api/public/snippets/${publicId}`
    );
    assert.equal(detailAnon.body.snippet.favorite_count, 1);
    assert.equal(detailAnon.body.snippet.favorited, false);

    const detailCommenter = await api(
      commenterContext,
      "GET",
      `/api/public/snippets/${publicId}`
    );
    assert.equal(detailCommenter.body.snippet.favorited, true);

    const favorites = await api(
      commenterContext,
      "GET",
      "/api/me/favorites"
    );
    assert.equal(favorites.status, 200);
    assert.equal(favorites.body.snippets.length, 1);
    assert.equal(favorites.body.snippets[0].public_id, publicId);
    assert.equal(favorites.body.snippets[0].title, "Community Snippet");

    const authorFavorites = await api(
      authorContext,
      "GET",
      "/api/me/favorites"
    );
    assert.equal(authorFavorites.body.snippets.length, 0);

    const missingFavorite = await api(
      commenterContext,
      "POST",
      "/api/public/snippets/not-a-real-id/favorite"
    );
    assert.equal(missingFavorite.status, 404);

    const missingComments = await api(
      anonContext,
      "GET",
      "/api/public/snippets/not-a-real-id/comments"
    );
    assert.equal(missingComments.status, 404);

    /* ---------- 2. 未登录分享页：评论登录提示、收藏登录回流 ---------- */
    const page = await anonContext.newPage();
    watch(page, "part4");
    await page.goto(BASE + sharePath, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelector("#comments-count").textContent.includes("2")
    );

    assert.equal(await textOf(page, "#favorite-label"), "Favorite");
    assert.equal(await textOf(page, "#favorite-count"), "1");
    assert.equal(
      await page.locator("#btn-favorite").getAttribute("aria-pressed"),
      "false"
    );
    assert.equal(await page.locator("#comments-login").isVisible(), true);
    assert.equal(await page.locator("#comment-form").isVisible(), false);
    const commentBodies = await page
      .locator(".comment-body")
      .allInnerTexts();
    assert.ok(commentBodies.includes(xssBody), "comment body rendered literally");
    assert.equal(
      await page.evaluate(() => window.__zz_xss),
      undefined,
      "comment HTML must not execute"
    );

    await page.locator("#btn-favorite").click();
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => location.search),
      "",
      "login intent params cleaned from URL"
    );

    await page.locator("#auth-username").fill("part4_commenter");
    await page.locator("#auth-password").fill("Test-pass-2026");
    await page.locator("#auth-submit").click();
    await page.waitForURL(
      (url) => url.pathname === sharePath,
      { timeout: 20000 }
    );
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const label = document.getElementById("favorite-label");
      return label && label.textContent.trim() === "Favorited";
    });

    assert.equal(await page.locator("#comment-form").isVisible(), true);
    assert.equal(await page.locator("#comments-login").isVisible(), false);
    assert.equal(
      await page.locator("#btn-favorite").getAttribute("aria-pressed"),
      "true"
    );
    assert.equal(await textOf(page, "#favorite-count"), "1");

    /* ---------- 3. 收藏切换、评论发表/删除与语言切换 ---------- */
    await page.locator("#btn-favorite").click();
    await page.waitForFunction(() => {
      const label = document.getElementById("favorite-label");
      const count = document.getElementById("favorite-count");
      return (
        label &&
        label.textContent.trim() === "Favorite" &&
        count &&
        count.textContent.trim() === "0"
      );
    });
    assert.equal(
      await page.locator("#toast").innerText(),
      "Removed from favorites"
    );

    await page.locator("#btn-favorite").click();
    await page.waitForFunction(() => {
      const label = document.getElementById("favorite-label");
      return label && label.textContent.trim() === "Favorited";
    });

    await page.locator("#comment-body").fill("UI comment");
    await page.locator("#comment-submit").click();
    await page.waitForFunction(
      () => document.querySelector("#comments-count").textContent.trim() === "3 comments"
    );
    const uiComment = page.locator(".comment", { hasText: "UI comment" }).first();
    await uiComment.waitFor({ state: "visible" });
    page.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.accept();
    });
    await uiComment.locator(".comment-delete").click();
    await uiComment.waitFor({ state: "detached" });
    await waitText(page, "#comments-count", "2 comments");

    await setLanguage(page, "zh-CN");
    assert.equal(await textOf(page, "#favorite-label"), "已收藏");
    assert.equal(await textOf(page, "#comments-count"), "共 2 条评论");
    await setLanguage(page, "en");

    /* ---------- 4. 编辑器「我的收藏」 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    await page.locator("#user-menu summary").click();
    await page.locator("#btn-favorites").click();
    await page.locator("#favorites-dialog").waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const count = document.getElementById("favorites-count");
      return count && count.textContent.includes("1");
    });
    assert.equal(
      await page.locator(".favorite-item").count(),
      1,
      "one favorite listed"
    );
    assert.equal(
      await page.locator(".favorite-item .favorite-title").innerText(),
      "Community Snippet"
    );
    assert.ok(
      (await page.locator(".favorite-item").getAttribute("href")).endsWith(
        sharePath
      )
    );

    await setLanguage(page, "zh-CN");
    await waitText(page, "#favorites-count", "共 1 段收藏");
    assert.equal(
      await page.locator("#favorites-dialog-title").innerText(),
      "我的收藏"
    );
    await setLanguage(page, "en");
    await page.locator('[data-close="favorites-dialog"]').first().click();
    await page.locator("#favorites-dialog").waitFor({ state: "hidden" });

    /* ---------- 5. 开放重定向防护 ---------- */
    await page.goto(
      BASE + "/?login=1&next=" + encodeURIComponent("https://example.com/evil"),
      { waitUntil: "domcontentloaded" }
    );
    await page.waitForFunction(() => location.pathname === "/");
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => location.hostname),
      "127.0.0.1",
      "external next target is ignored"
    );

    /* ---------- 6. 静态版本与移动端 ---------- */
    const htmlResponse = await page.request.get(BASE + sharePath);
    const html = await htmlResponse.text();
    assert.ok(html.includes(VERSION), "share page uses current static version");
    assert.ok(html.includes("comments-panel"), "comments markup present");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + sharePath, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await noOverflow(page, "part4-share-mobile");

    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "part4-index-mobile");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS community part 4: comments (permissions, validation, XSS-safe rendering), favorites (toggle, private list), login redirect back to share page, i18n, version, mobile layout."
    );
  } finally {
    for (const context of contexts) {
      await context.close().catch(() => {});
    }
    await browser.close();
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
  if (errors.length) console.error("BROWSER ERRORS:", errors.join(" | "));
  console.error("SERVER LOG TAIL:", serverLog.slice(-2500));
  if (server && server.exitCode === null) server.kill();
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch (_) {
    // 忽略临时目录清理失败
  }
  process.exitCode = 1;
});