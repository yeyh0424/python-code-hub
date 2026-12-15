"use strict";

/*
 * 多语言第 3 部分回归测试：API 错误码、语言协商、前端错误重渲染。
 * 使用临时数据库启动独立服务，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part3.cjs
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
const PORT = 18094;
const BASE = `http://127.0.0.1:${PORT}`;

const EN = { "X-Zz-Language": "en" };
const ZH = { "X-Zz-Language": "zh-CN" };
const TW = { "X-Zz-Language": "zh-TW" };

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-i18n3-"));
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

async function waitText(page, selector, expected, timeout = 15000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.trim() === expected;
    },
    { selector, expected },
    { timeout }
  );
}

function expectError(response, body, expected) {
  assert.equal(response.status(), expected.status, expected.code);
  assert.equal(body.code, expected.code);
  assert.equal(body.messages["zh-CN"], expected.zh);
  assert.ok(body.messages["zh-TW"], "zh-TW message");
  assert.equal(body.messages.en, expected.en);
  if (expected.language === "zh-TW") {
    assert.equal(body.detail, body.messages["zh-TW"]);
  } else {
    assert.equal(body.detail, expected.language === "zh-CN" ? expected.zh : expected.en);
  }
  assert.match(
    response.headers()["vary"] || "",
    /X-Zz-Language/i,
    "Vary header"
  );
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
  let apiContext;
  let uiContext;
  let errorContext;
  try {
    /* ---------- 1. 语言协商：请求头优先、Accept-Language 排序 ---------- */
    apiContext = await browser.newContext({ locale: "en-US" });
    const api = apiContext.request;

    let response = await api.get(BASE + "/api/me", { headers: EN });
    let body = await response.json();
    expectError(response, body, {
      status: 401,
      code: "login_required",
      language: "en",
      zh: "请先登录",
      en: "Please sign in first.",
    });

    response = await api.get(BASE + "/api/me", { headers: ZH });
    body = await response.json();
    expectError(response, body, {
      status: 401,
      code: "login_required",
      language: "zh-CN",
      zh: "请先登录",
      en: "Please sign in first.",
    });

    response = await api.get(BASE + "/api/me", { headers: TW });
    body = await response.json();
    expectError(response, body, {
      status: 401,
      code: "login_required",
      language: "zh-TW",
      zh: "请先登录",
      en: "Please sign in first.",
    });
    assert.equal(body.detail, "請先登入");

    response = await api.get(BASE + "/api/me", {
      headers: { "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8" },
    });
    body = await response.json();
    assert.equal(body.detail, "請先登入");

    response = await api.get(BASE + "/api/me", {
      headers: { "Accept-Language": "zh-HK;q=0.9,en;q=0.8" },
    });
    body = await response.json();
    assert.equal(body.detail, "請先登入", "zh-HK maps to zh-TW");

    response = await api.get(BASE + "/api/me", {
      headers: { "Accept-Language": "zh-Hans-TW;q=0.9,en;q=0.8" },
    });
    body = await response.json();
    assert.equal(body.detail, "请先登录", "zh-Hans-TW maps to zh-CN");

    response = await api.get(BASE + "/api/me", {
      headers: { "Accept-Language": "fr-FR,en;q=0.5" },
    });
    body = await response.json();
    assert.equal(body.detail, "Please sign in first.");

    response = await api.get(BASE + "/api/me", {
      headers: { "Accept-Language": "de-DE" },
    });
    body = await response.json();
    assert.equal(body.detail, "Please sign in first.", "fallback English");

    response = await api.get(BASE + "/api/me", {
      headers: { ...EN, "Accept-Language": "zh-CN" },
    });
    body = await response.json();
    assert.equal(body.detail, "Please sign in first.", "header wins");

    /* ---------- 2. 通用 404 / 405 与参数校验 ---------- */
    response = await api.get(BASE + "/api/does-not-exist", { headers: EN });
    body = await response.json();
    expectError(response, body, {
      status: 404,
      code: "not_found",
      language: "en",
      zh: "请求的内容不存在",
      en: "The requested resource was not found.",
    });

    response = await api.delete(BASE + "/api/health", { headers: EN });
    body = await response.json();
    expectError(response, body, {
      status: 405,
      code: "method_not_allowed",
      language: "en",
      zh: "请求方法不被允许",
      en: "Method not allowed.",
    });

    response = await api.post(BASE + "/api/auth/login", {
      headers: EN,
      data: { username: "ab", password: "short" },
    });
    body = await response.json();
    expectError(response, body, {
      status: 422,
      code: "validation_error",
      language: "en",
      zh: "请求格式不正确",
      en: "The request is invalid.",
    });

    /* ---------- 3. 注册、登录与业务错误码 ---------- */
    response = await api.post(BASE + "/api/auth/register", {
      headers: ZH,
      data: { username: "i18n_api_user", password: "Test-pass-2026" },
    });
    assert.equal(response.status(), 201);
    body = await response.json();
    assert.equal(body.user.username, "i18n_api_user");

    response = await api.get(BASE + "/api/me", { headers: EN });
    assert.equal(response.status(), 200);
    body = await response.json();
    assert.equal(body.user.username, "i18n_api_user");

    response = await api.post(BASE + "/api/auth/register", {
      headers: EN,
      data: { username: "i18n_api_user", password: "Test-pass-2026" },
    });
    body = await response.json();
    expectError(response, body, {
      status: 409,
      code: "username_taken",
      language: "en",
      zh: "用户名已被使用",
      en: "That username is already taken.",
    });

    response = await api.post(BASE + "/api/auth/login", {
      headers: EN,
      data: { username: "i18n_api_user", password: "Wrong-pass-2026" },
    });
    body = await response.json();
    expectError(response, body, {
      status: 401,
      code: "invalid_credentials",
      language: "en",
      zh: "用户名或密码错误",
      en: "Incorrect username or password.",
    });

    response = await api.post(BASE + "/api/snippets", {
      headers: EN,
      data: { title: "Empty", code: "   " },
    });
    body = await response.json();
    expectError(response, body, {
      status: 400,
      code: "code_empty",
      language: "en",
      zh: "代码不能为空",
      en: "Code cannot be empty.",
    });

    response = await api.post(BASE + "/api/snippets", {
      headers: EN,
      data: { title: "  ", code: "print(1)" },
    });
    assert.equal(response.status(), 201);
    body = await response.json();
    assert.equal(body.snippet.title, "Untitled");

    response = await api.post(BASE + "/api/snippets", {
      headers: ZH,
      data: { title: "", code: "print(2)" },
    });
    assert.equal(response.status(), 201);
    body = await response.json();
    assert.equal(body.snippet.title, "未命名");

    response = await api.post(BASE + "/api/snippets", {
      headers: TW,
      data: { title: "", code: "print(4)" },
    });
    assert.equal(response.status(), 201);
    body = await response.json();
    assert.equal(body.snippet.title, "未命名");

    response = await api.get(BASE + "/api/snippets/999999", { headers: EN });
    body = await response.json();
    expectError(response, body, {
      status: 404,
      code: "snippet_not_found",
      language: "en",
      zh: "代码不存在",
      en: "Snippet not found.",
    });

    response = await api.get(BASE + "/api/public/snippets/missing-id", {
      headers: EN,
    });
    body = await response.json();
    expectError(response, body, {
      status: 404,
      code: "public_snippet_not_found",
      language: "en",
      zh: "代码不存在或未公开",
      en: "This snippet doesn't exist or isn't public.",
    });

    response = await api.post(BASE + "/api/snippets", {
      headers: { ...EN, Origin: "https://evil.example" },
      data: { title: "CSRF", code: "print(3)" },
    });
    body = await response.json();
    expectError(response, body, {
      status: 403,
      code: "csrf_rejected",
      language: "en",
      zh: "跨站请求被拒绝",
      en: "Cross-site request rejected.",
    });

    /* ---------- 4. 登录框中的服务端错误随语言切换 ---------- */
    uiContext = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const page = await uiContext.newPage();
    watch(page, "auth-ui");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.locator("#btn-auth").click();
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    await page.locator("#auth-username").fill("nobody_here");
    await page.locator("#auth-password").fill("Wrong-pass-2026");

    const [enResponse] = await Promise.all([
      page.waitForResponse(
        (item) =>
          item.url().endsWith("/api/auth/login") &&
          item.request().method() === "POST"
      ),
      page.locator("#auth-submit").click(),
    ]);
    let loginBody = await enResponse.json();
    assert.equal(enResponse.status(), 401);
    assert.equal(
      enResponse.request().headers()["x-zz-language"],
      "en",
      "English request header"
    );
    assert.equal(loginBody.detail, "Incorrect username or password.");
    await waitText(page, "#auth-error", "Incorrect username or password.");

    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("zh-CN"));
    await page.waitForFunction(() => document.documentElement.lang === "zh-CN");
    await waitText(page, "#auth-title", "登录");
    await waitText(page, "#auth-error", "用户名或密码错误");

    const [zhResponse] = await Promise.all([
      page.waitForResponse(
        (item) =>
          item.url().endsWith("/api/auth/login") &&
          item.request().method() === "POST"
      ),
      page.locator("#auth-submit").click(),
    ]);
    loginBody = await zhResponse.json();
    assert.equal(
      zhResponse.request().headers()["x-zz-language"],
      "zh-CN",
      "Chinese request header"
    );
    assert.equal(loginBody.detail, "用户名或密码错误");
    await waitText(page, "#auth-error", "用户名或密码错误");

    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("zh-TW"));
    await page.waitForFunction(() => document.documentElement.lang === "zh-TW");
    await waitText(page, "#auth-title", "登入");
    await waitText(page, "#auth-error", "使用者名稱或密碼錯誤");

    const [twResponse] = await Promise.all([
      page.waitForResponse(
        (item) =>
          item.url().endsWith("/api/auth/login") &&
          item.request().method() === "POST"
      ),
      page.locator("#auth-submit").click(),
    ]);
    loginBody = await twResponse.json();
    assert.equal(
      twResponse.request().headers()["x-zz-language"],
      "zh-TW",
      "Traditional Chinese request header"
    );
    assert.equal(loginBody.detail, "使用者名稱或密碼錯誤");
    await waitText(page, "#auth-error", "使用者名稱或密碼錯誤");
    await page.keyboard.press("Escape");
    await page.locator("#auth-dialog").waitFor({ state: "hidden" });

    /* ---------- 5. 代码库与分享页的服务端错误重渲染 ---------- */
    errorContext = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });

    const libraryPage = await errorContext.newPage();
    watch(libraryPage, "library-error");
    await libraryPage.route(
      (url) => url.pathname === "/api/public/snippets",
      async (route) => {
        assert.equal(
          route.request().headers()["x-zz-language"],
          "en",
          "library request header"
        );
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            detail: "Simulated server failure.",
            code: "simulated_failure",
            messages: {
              "zh-CN": "模拟服务器错误",
              en: "Simulated server failure.",
            },
          }),
        });
      }
    );
    await libraryPage.goto(BASE + "/library", {
      waitUntil: "domcontentloaded",
    });
    await libraryPage.locator(".lang-switch").waitFor({ state: "visible" });
    await waitText(
      libraryPage,
      ".empty-state p",
      "Simulated server failure."
    );
    await libraryPage.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(libraryPage, ".empty-state p", "模拟服务器错误");
    await waitText(libraryPage, "#library-count", "加载失败");
    await libraryPage.evaluate(() => window.ZzurvanaesI18n.setLanguage("en"));
    await libraryPage.close();

    const viewPage = await errorContext.newPage();
    watch(viewPage, "view-error");
    await viewPage.route(
      (url) => url.pathname === "/api/public/snippets/broken-api-id",
      (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            detail: "View is temporarily broken.",
            code: "simulated_failure",
            messages: {
              "zh-CN": "分享页暂时出错",
              en: "View is temporarily broken.",
            },
          }),
        })
    );
    await viewPage.goto(BASE + "/s/broken-api-id", {
      waitUntil: "domcontentloaded",
    });
    await viewPage.locator(".lang-switch").waitFor({ state: "visible" });
    await waitText(viewPage, "#view-state h3", "Failed to load");
    await waitText(viewPage, "#view-state p", "View is temporarily broken.");
    await viewPage.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(viewPage, "#view-state h3", "加载失败");
    await waitText(viewPage, "#view-state p", "分享页暂时出错");
    await viewPage.evaluate(() => window.ZzurvanaesI18n.setLanguage("en"));
    await viewPage.close();

    const notFoundPage = await errorContext.newPage();
    watch(notFoundPage, "view-404");
    await notFoundPage.goto(BASE + "/s/missing-api-id", {
      waitUntil: "domcontentloaded",
    });
    await notFoundPage.locator(".lang-switch").waitFor({ state: "visible" });
    await waitText(notFoundPage, "#view-state h3", "Can't open this snippet");
    await notFoundPage.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(notFoundPage, "#view-state h3", "无法打开这段代码");
    await notFoundPage.close();

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS i18n part 3: API error codes, X-Zz-Language/Accept-Language negotiation including zh-TW/zh-HK/zh-Hans-TW, localized auth errors, library and share error re-rendering, default titles."
    );
  } finally {
    if (uiContext) await uiContext.close().catch(() => {});
    if (errorContext) await errorContext.close().catch(() => {});
    if (apiContext) await apiContext.close().catch(() => {});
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