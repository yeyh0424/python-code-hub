"use strict";

/*
 * 繁體中文（台灣）回歸測試：自動偵測、切換與持久化、編輯器模板/範例、
 * 模組描述、分享頁/作者頁/404 的 SEO、390px 佈局與瀏覽器錯誤。
 * 使用臨時資料庫啟動獨立服務，不觸碰正式資料。
 * 運行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-zh-tw.cjs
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
const PORT = 18109;
const BASE = `http://127.0.0.1:${PORT}`;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-zh-tw-"));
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

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function openZhTw(page, pathname, label) {
  await page.goto(BASE + pathname, { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  assert.equal(
    await page.locator("html").getAttribute("lang"),
    "zh-TW",
    `${label}: html lang`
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
  let hkContext;
  try {
    /* ---------- 1. 临时数据：注册用户、创建公开代码 ---------- */
    apiContext = await browser.newContext({ locale: "en-US" });
    const api = apiContext.request;
    let response = await api.post(BASE + "/api/auth/register", {
      data: { username: "tw_tester", password: "Test-pass-2026" },
    });
    assert.equal(response.status(), 201, "register user");

    response = await api.post(BASE + "/api/snippets", {
      data: { title: "無簡介分享", code: 'print("你好")' },
    });
    assert.equal(response.status(), 201, "create snippet");
    let body = await response.json();
    const snippetId = body.snippet.id;

    response = await api.post(BASE + `/api/snippets/${snippetId}/publish`);
    assert.equal(response.status(), 200, "publish snippet");
    body = await response.json();
    const publicId = body.snippet.public_id;
    assert.ok(publicId, "public id");

    /* ---------- 2. 服务端 SEO：分享页、作者页与 404 ---------- */
    response = await api.get(BASE + "/s/" + publicId, {
      headers: { "X-Zz-Language": "zh-TW" },
    });
    assert.equal(response.status(), 200, "share page status");
    let html = await response.text();
    assert.ok(html.includes("檢視 @tw_tester"), "share description zh-TW");
    assert.ok(html.includes("支援線上執行與複製"), "share CTA zh-TW");

    response = await api.get(BASE + "/u/tw_tester", {
      headers: { "X-Zz-Language": "zh-TW" },
    });
    assert.equal(response.status(), 200, "author page status");
    html = await response.text();
    assert.ok(
      html.includes("瀏覽 @tw_tester 在 Zzurvanaes 公開分享的 Python 程式碼"),
      "author description zh-TW"
    );
    assert.ok(html.includes("線上檢視、複製和執行"), "author CTA zh-TW");

    response = await api.get(BASE + "/s/missing-zh-tw-page", {
      headers: { "X-Zz-Language": "zh-TW" },
    });
    assert.equal(response.status(), 404, "missing share status");
    html = await response.text();
    assert.ok(html.includes("頁面不存在"), "missing title zh-TW");
    assert.ok(
      html.includes("這段分享的 Python 程式碼不存在或已取消公開。"),
      "missing description zh-TW"
    );

    /* ---------- 3. 编辑器：自动检测、文案、模板与示例 ---------- */
    uiContext = await browser.newContext({
      locale: "zh-TW",
      viewport: { width: 1280, height: 900 },
    });
    const page = await uiContext.newPage();
    watch(page, "zh-tw-ui");
    await openZhTw(page, "/", "index");

    assert.equal(await page.title(), "Zzurvanaes · Python 程式碼站");
    assert.equal(
      (await page.locator(".brand-text p").innerText()).trim(),
      "Python 程式碼發布 · 線上執行"
    );
    assert.equal((await page.locator("#btn-auth").innerText()).trim(), "登入 / 註冊");
    assert.ok((await page.locator("#btn-run").innerText()).startsWith("執行"));
    assert.equal(await page.locator(".lang-option").count(), 5, "five languages");
    assert.equal(
      await page.locator(".lang-option.active").getAttribute("data-lang"),
      "zh-TW"
    );
    const metaDescription = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    assert.ok(metaDescription.includes("繁體中文"), "meta language list");
    assert.ok(metaDescription.includes("程式碼分享站"), "meta description");

    await page.waitForFunction(
      () =>
        window.Zzurvanaes &&
        typeof window.Zzurvanaes.getCode === "function" &&
        window.Zzurvanaes.getCode().includes("歡迎使用 Zzurvanaes"),
      null,
      { timeout: 30000 }
    );
    let code = await page.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("# 歡迎使用 Zzurvanaes · Python 線上編輯器"));
    assert.ok(code.includes("執行程式碼"));
    assert.ok(!code.includes("欢迎"), "starter code has no Simplified Chinese");

    await page.selectOption("#example-select", "fibonacci");
    await page.waitForFunction(
      () => window.Zzurvanaes.getCode().includes("輸出前 15 項"),
      null,
      { timeout: 5000 }
    );
    code = await page.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("斐波那契數列"));
    assert.ok(code.includes("相鄰兩項的比值"));
    assert.ok(!code.includes("打印"), "example code uses Traditional Chinese");

    /* ---------- 4. 模組目錄描述 ---------- */
    await page.locator("#btn-modules").click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#modules-list .module-row").length === 180
    );
    assert.equal(
      (
        await page
          .locator('#modules-list .module-row[data-package="numpy"] .module-desc')
          .innerText()
      ).trim(),
      "多維陣列與向量化計算，科學計算的基礎函式庫。"
    );
    assert.equal(
      (await page.locator("#modules-category option").first().innerText()).trim(),
      "全部分類"
    );
    await page.locator('#modules-dialog [data-close="modules-dialog"]').first().click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "hidden" });

    /* ---------- 5. 手动切换与持久化 ---------- */
    await page.locator('.lang-option[data-lang="en"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "en");
    assert.equal(await page.title(), "Zzurvanaes · Python Code Studio");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.lang")),
      "en"
    );
    await page.locator('.lang-option[data-lang="zh-TW"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "zh-TW");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.lang")),
      "zh-TW"
    );
    assert.equal(await page.title(), "Zzurvanaes · Python 程式碼站");

    /* ---------- 6. 代码库与分享页静态文案 ---------- */
    await openZhTw(page, "/library", "library");
    assert.equal(await page.title(), "程式碼庫 · Zzurvanaes");
    assert.equal(
      (await page.locator(".page-hero h2").innerText()).trim(),
      "公開 Python 程式碼庫"
    );
    assert.equal(
      await page.locator("#search-input").getAttribute("placeholder"),
      "搜尋標題或作者…"
    );
    await noOverflow(page, "library-zh-tw-desktop");

    await openZhTw(page, "/s/" + publicId, "share");
    await page.locator("#view-code").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelector("#view-meta").textContent.includes("由 @tw_tester")
    );
    assert.ok(
      (await page.locator("#view-meta").innerText()).includes(
        "由 @tw_tester 公開 · 更新於"
      )
    );
    assert.equal(
      (await page.locator("#btn-copy-code").innerText()).trim(),
      "複製程式碼"
    );
    await noOverflow(page, "share-zh-tw-desktop");

    await openZhTw(page, "/u/tw_tester", "author");
    await page.locator("#author-view").waitFor({ state: "visible" });
    assert.equal(
      (await page.locator("#author-name").innerText()).trim(),
      "@tw_tester"
    );
    assert.equal(
      await page.locator("#author-search-input").getAttribute("placeholder"),
      "在此作者的作品中搜尋…"
    );
    await page.locator("#author-grid .snippet-card").first().waitFor();
    await noOverflow(page, "author-zh-tw-desktop");

    await openZhTw(page, "/zh-tw-missing-page", "404");
    assert.equal(
      (await page.locator(".error-card h2").innerText()).trim(),
      "頁面不存在"
    );
    assert.equal(
      (await page.locator("#notFoundPath").innerText()).trim(),
      "/zh-tw-missing-page"
    );
    await noOverflow(page, "404-zh-tw-desktop");

    /* ---------- 7. 390px 移动端与 zh-HK 自动检测 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await openZhTw(page, "/", "index-mobile");
    await noOverflow(page, "index-zh-tw-mobile");
    await openZhTw(page, "/library", "library-mobile");
    await noOverflow(page, "library-zh-tw-mobile");
    await openZhTw(page, "/s/" + publicId, "share-mobile");
    await noOverflow(page, "share-zh-tw-mobile");
    await openZhTw(page, "/u/tw_tester", "author-mobile");
    await page.locator("#author-view").waitFor({ state: "visible" });
    await noOverflow(page, "author-zh-tw-mobile");
    await openZhTw(page, "/zh-tw-missing-page", "404-mobile");
    await noOverflow(page, "404-zh-tw-mobile");

    hkContext = await browser.newContext({ locale: "zh-HK" });
    const hkPage = await hkContext.newPage();
    watch(hkPage, "zh-hk");
    await hkPage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await hkPage.locator(".lang-switch").waitFor({ state: "visible" });
    assert.equal(
      await hkPage.locator("html").getAttribute("lang"),
      "zh-TW",
      "zh-HK maps to zh-TW"
    );
    assert.ok((await hkPage.title()).includes("程式碼站"));

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS i18n zh-TW: auto-detect and persistence, starter/examples, 180 module descriptions, share/author SEO, zh-HK fallback, 390px layout and no browser errors."
    );
  } finally {
    if (uiContext) await uiContext.close().catch(() => {});
    if (hkContext) await hkContext.close().catch(() => {});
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