"use strict";

/*
 * 多语言第 1 部分回归测试：静态文案、语言切换、自动检测、持久化与响应式布局。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part1.cjs
 */

const assert = require("node:assert/strict");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const BASE = process.env.ZZ_BASE || "http://127.0.0.1:8080";
const PUBLIC_BASE = process.env.ZZ_PUBLIC_BASE || "https://zzurvanaes.info";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const KEY = "zzurvanaes.lang";

const warnings = [];

function watch(page, label) {
  page.on("pageerror", (error) => {
    warnings.push(`${label} pageerror: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // 404/401 等网络状态日志是测试中的预期响应，不属于 JS 运行错误。
    if (text.includes("Failed to load resource")) return;
    warnings.push(`${label} console: ${text}`);
  });
}

async function open(context, path, label) {
  const page = await context.newPage();
  watch(page, label);
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  return page;
}

async function text(page, selector) {
  return (await page.locator(selector).first().innerText()).trim();
}

async function rawText(page, selector) {
  return (await page.locator(selector).first().textContent()).trim();
}

async function expectLang(page, language) {
  assert.equal(await page.locator("html").getAttribute("lang"), language);
}

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function checkIndexEnglish(page, label) {
  await expectLang(page, "en");
  assert.equal(await page.title(), "Zzurvanaes · Python Code Studio", label);
  assert.equal(
    await text(page, ".brand-text p"),
    "Publish Python code · Run it in your browser",
    label
  );
  assert.ok((await text(page, "#btn-run")).startsWith("Run"), label);
  assert.equal(await text(page, "#btn-auth"), "Sign in / Sign up", label);
  assert.equal(
    await rawText(page, '#save-form [data-i18n="save.submit"]'),
    "Save",
    label
  );
  assert.equal(await text(page, ".output-panel .tab"), "Output", label);
  assert.equal(
    await page.locator('.lang-option.active').getAttribute("data-lang"),
    "en",
    label
  );
  assert.equal(
    await page.locator('.lang-option[data-lang="en"]').getAttribute("aria-pressed"),
    "true",
    label
  );
}

async function checkLibraryEnglish(page, label) {
  await expectLang(page, "en");
  assert.equal(await page.title(), "Code Library · Zzurvanaes", label);
  assert.equal(await text(page, ".page-hero h2"), "Public Python Library", label);
  assert.equal(
    await page.locator("#search-input").getAttribute("placeholder"),
    "Search by title or author…",
    label
  );
  assert.equal(await text(page, "#search-form button"), "Search", label);
  assert.equal(await text(page, ".results-head a.btn"), "＋ Write code", label);
  assert.equal(await rawText(page, "#page-prev"), "Previous", label);
  assert.equal(await rawText(page, "#page-next"), "Next", label);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let context;
  let page;
  try {
    /* ---------- 1. 中文浏览器自动检测 + 切换 + 持久化 ---------- */
    context = await browser.newContext({
      locale: "zh-CN",
      viewport: { width: 1280, height: 900 },
    });
    page = await open(context, "/", "index-auto-zh");

    await expectLang(page, "zh-CN");
    assert.equal(await page.title(), "Zzurvanaes · Python 代码站");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), null);
    assert.equal(await text(page, ".brand-text p"), "Python 代码发布 · 在线运行");
    assert.ok((await text(page, "#btn-run")).startsWith("运行"));
    assert.equal(await text(page, "#btn-auth"), "登录 / 注册");
    assert.equal(
      await page.locator('.lang-option.active').getAttribute("data-lang"),
      "zh-CN"
    );

    await page.waitForTimeout(300);
    const styles = await page.evaluate(() => {
      const group = document.querySelector(".lang-switch");
      const active = document.querySelector(".lang-option.active");
      return {
        display: getComputedStyle(group).display,
        radius: getComputedStyle(group).borderRadius,
        activeBackground: getComputedStyle(active).backgroundColor,
      };
    });
    assert.ok(
      ["flex", "inline-flex"].includes(styles.display),
      "lang switch display: " + styles.display
    );
    assert.equal(styles.radius, "8px");
    assert.notEqual(styles.activeBackground, "rgba(0, 0, 0, 0)");

    await noOverflow(page, "index-zh-desktop");

    await page.locator('.lang-option[data-lang="en"]').click();
    await checkIndexEnglish(page, "index-switched-en");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), "en");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await checkIndexEnglish(page, "index-after-reload");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), "en");

    /* ---------- 2. 代码库页英文 + 切回中文 ---------- */
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await checkLibraryEnglish(page, "library-en");
    await noOverflow(page, "library-en-desktop");

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await expectLang(page, "zh-CN");
    assert.equal(await page.title(), "代码库 · Zzurvanaes");
    assert.equal(await text(page, ".page-hero h2"), "公开 Python 代码库");
    assert.equal(
      await page.locator("#search-input").getAttribute("placeholder"),
      "搜索标题或作者…"
    );
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), "zh-CN");

    /* ---------- 3. 分享页静态文案 ---------- */
    await page.goto(BASE + "/s/i18n-part1-test-id", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await expectLang(page, "zh-CN");
    assert.equal(await text(page, 'a.nav-link[href="/"]'), "编辑器");
    assert.equal(await text(page, ".nav-link.active"), "代码库");

    await page.locator('.lang-option[data-lang="en"]').click();
    await expectLang(page, "en");
    assert.equal(await text(page, 'a.nav-link[href="/"]'), "Editor");
    assert.equal(await text(page, ".nav-link.active"), "Library");
    assert.equal(await rawText(page, "#btn-copy-link"), "Copy link");
    assert.equal(await rawText(page, "#btn-copy-code"), "Copy code");
    assert.equal(
      await rawText(page, ".view-foot p [data-i18n]"),
      "Shared by the author. Want to edit or run it?"
    );
    assert.equal(
      await rawText(page, '.view-foot a[href="/library"]'),
      "Back to library"
    );

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await expectLang(page, "zh-CN");
    assert.equal(await rawText(page, "#btn-copy-link"), "复制链接");

    /* ---------- 4. 移动端无横向溢出 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "index-zh-mobile");
    assert.equal(
      await page.locator(".lang-option.active").getAttribute("data-lang"),
      "zh-CN"
    );
    await page.screenshot({
      path: "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes/tests/i18n-mobile-zh.png",
      fullPage: true,
    });

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "library-zh-mobile");

    await page.goto(BASE + "/s/i18n-part1-test-id", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "view-zh-mobile");

    await context.close();

    /* ---------- 5. 自动检测：英文 / 繁体中文 / 不支持语言 ---------- */
    context = await browser.newContext({ locale: "en-US" });
    page = await open(context, "/", "auto-en");
    await checkIndexEnglish(page, "auto-en");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), null);
    await context.close();

    context = await browser.newContext({ locale: "zh-TW" });
    page = await open(context, "/", "auto-zh-tw");
    await expectLang(page, "zh-TW");
    assert.equal(await page.title(), "Zzurvanaes · Python 程式碼站");
    assert.equal(await text(page, ".brand-text p"), "Python 程式碼發布 · 線上執行");
    assert.equal(
      await page.locator(".lang-option.active").getAttribute("data-lang"),
      "zh-TW"
    );
    await context.close();

    context = await browser.newContext({ locale: "fr-FR" });
    page = await open(context, "/", "auto-fr");
    await checkIndexEnglish(page, "fallback-fr");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), null);
    await context.close();

    /* ---------- 6. 手动选择优先于浏览器语言 ---------- */
    context = await browser.newContext({ locale: "en-US" });
    await context.addInitScript(
      ([key]) => localStorage.setItem(key, "zh-CN"),
      [KEY]
    );
    page = await open(context, "/", "storage-priority");
    await expectLang(page, "zh-CN");
    assert.equal(await page.title(), "Zzurvanaes · Python 代码站");
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KEY), "zh-CN");
    await context.close();

    /* ---------- 7. 静态资源检查 ---------- */
    context = await browser.newContext({ locale: "zh-CN" });
    page = await context.newPage();
    const js = await page.request.get(BASE + "/static/js/i18n.js");
    assert.equal(js.status(), 200);
    assert.ok((await js.text()).includes("zzurvanaes.lang"));
    const css = await page.request.get(
      BASE + "/static/css/style.css?v=20261126-round13"
    );
    assert.equal(css.status(), 200);
    assert.ok((await css.text()).includes(".lang-switch"));
    for (const path of ["/", "/library"]) {
      const html = await page.request.get(BASE + path);
      assert.equal(html.status(), 200, path);
      assert.ok((await html.text()).includes("20261126-round13"), path);
    }
    const missingShare = await page.request.get(
      BASE + "/s/i18n-part1-test-id"
    );
    assert.equal(missingShare.status(), 404);
    assert.ok((await missingShare.text()).includes("20261126-round13"));
    await context.close();

    /* ---------- 8. 公网域名快速验证 ---------- */
    context = await browser.newContext({ locale: "en-US" });
    page = await context.newPage();
    watch(page, "public");
    await page.goto(PUBLIC_BASE + "/", { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.locator(".lang-switch").waitFor({ state: "visible", timeout: 15000 });
    await checkIndexEnglish(page, "public-en");
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await expectLang(page, "zh-CN");
    assert.equal(await page.title(), "Zzurvanaes · Python 代码站");
    await context.close();

    assert.deepEqual(warnings, [], "unexpected browser errors: " + warnings.join(" | "));
    console.log(
      "PASS i18n part 1: zh-CN/zh-TW/en auto-detect, manual switch, localStorage persistence, static labels on index/library/share pages, responsive layout, assets and public domain."
    );
  } finally {
    if (context) await context.close().catch(() => {});
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  if (warnings.length) console.error("WARNINGS:", warnings.join(" | "));
  process.exitCode = 1;
});