"use strict";

/*
 * 多语言第 2 部分回归测试：动态文案、日期、状态重渲染、启动代码与运行内核。
 * 使用临时数据库启动独立服务，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-part2.cjs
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
const PORT = 18093;
const BASE = `http://127.0.0.1:${PORT}`;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-i18n2-"));
let server = null;
let serverLog = "";

const errors = [];
const confirmations = [];

function watch(page) {
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("Failed to load resource")) return;
    errors.push("console: " + text);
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

async function waitIncludes(page, selector, needle, timeout = 15000) {
  await page.waitForFunction(
    ({ selector, needle }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.includes(needle);
    },
    { selector, needle },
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

function hasChinese(value) {
  return /[一-鿿]/.test(value);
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
  let context;
  try {
    context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    watch(page);
    page.on("dialog", async (dialog) => {
      confirmations.push(dialog.message());
      await dialog.accept();
    });

    /* ---------- 1. 英文默认：启动代码与内核状态 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    assert.ok(
      (await page.evaluate(() => window.Zzurvanaes.getCode())).startsWith(
        "# Welcome to Zzurvanaes"
      ),
      "English starter code"
    );

    await waitText(page, "#kernel-status", "Kernel ready", 180000);
    await waitIncludes(page, "#output", "Pyodide is ready");

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#kernel-status", "内核就绪");
    await waitIncludes(page, "#output", "Pyodide 引擎就绪");
    assert.ok(
      (await page.evaluate(() => window.Zzurvanaes.getCode())).startsWith(
        "# Welcome to Zzurvanaes"
      ),
      "language switch must not overwrite editor code"
    );

    await page.locator('.lang-option[data-lang="en"]').click();
    await waitText(page, "#kernel-status", "Kernel ready");

    /* ---------- 2. 运行输出与语言切换重渲染 ---------- */
    await page.locator("#btn-run").click();
    await waitIncludes(page, "#output", "Run complete", 30000);
    await waitIncludes(page, "#output", "Hello, Python!");
    await waitIncludes(page, "#output", "▶ Run ·");

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#kernel-status", "内核就绪");
    await waitIncludes(page, "#output", "运行完成");
    await waitIncludes(page, "#output", "▶ 运行 ·");
    assert.ok(
      !(await textOf(page, "#output")).includes("Run complete"),
      "existing output lines should be re-translated"
    );
    assert.ok(
      (await textOf(page, "#output")).includes("Hello, Python!"),
      "stdout must stay unchanged"
    );

    await page.locator('.lang-option[data-lang="en"]').click();
    await waitText(page, "#kernel-status", "Kernel ready");

    /* ---------- 3. 登录注册动态文案与校验 ---------- */
    await page.locator("#btn-auth").click();
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#auth-title"), "Sign in");
    assert.equal(await textOf(page, "#auth-submit"), "Sign in");

    await page.locator('.auth-tab[data-mode="register"]').click();
    assert.equal(await textOf(page, "#auth-title"), "Create account");
    assert.equal(await textOf(page, "#auth-submit"), "Sign up & sign in");
    assert.equal(await page.locator("#auth-confirm-field").isVisible(), true);

    await page.locator("#auth-username").fill("ab");
    await page.locator("#auth-password").fill("12345678");
    await page.locator("#auth-password2").fill("12345678");
    await page.locator("#auth-submit").click();
    await waitIncludes(page, "#auth-error", "Username must be 3");

    await setLanguage(page, "zh-CN");
    await waitText(page, "#auth-title", "注册账户");
    await waitText(page, "#auth-submit", "注册并登录");
    await waitIncludes(page, "#auth-error", "用户名需为");

    await setLanguage(page, "en");
    await waitText(page, "#auth-title", "Create account");
    await waitIncludes(page, "#auth-error", "Username must be 3");

    await page.locator("#auth-username").fill("tester_i18n");
    await page.locator("#auth-password").fill("Test-pass-2026");
    await page.locator("#auth-password2").fill("Test-pass-2026");
    await page.locator("#auth-submit").click();
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await waitIncludes(page, "#toast", "Account created. Welcome, tester_i18n");
    assert.equal(await page.locator("#auth-dialog").isVisible(), false);

    /* ---------- 4. 保存、我的代码与语言重渲染 ---------- */
    await page.locator("#btn-save").click();
    await page.locator("#save-dialog").waitFor({ state: "visible" });
    assert.equal(
      (await textOf(page, "#save-hint")).includes("Save to My snippets"),
      true
    );
    await page.locator("#save-title").fill("Test Snippet");
    await page.locator("#save-submit").click();
    await page.locator("#save-dialog").waitFor({ state: "hidden" });
    await waitIncludes(page, "#toast", "Saved");

    await page.locator("#btn-save").click();
    await waitIncludes(page, "#save-hint", "Update the saved snippet");
    await setLanguage(page, "zh-CN");
    await waitIncludes(page, "#save-hint", "将更新已保存的代码");
    await setLanguage(page, "en");
    await waitIncludes(page, "#save-hint", "Update the saved snippet");
    await page.locator('#save-dialog [data-close="save-dialog"]').first().click();
    await page.locator("#save-dialog").waitFor({ state: "hidden" });

    await page.locator("#user-menu summary").click();
    await page.locator("#btn-my-codes").click();
    await page.locator("#codes-dialog").waitFor({ state: "visible" });
    await page.locator(".code-item").first().waitFor();
    assert.equal(await textOf(page, ".code-title"), "Test Snippet");
    const privateMeta = await textOf(page, ".code-meta");
    assert.ok(privateMeta.startsWith("Private · "), privateMeta);
    assert.equal(hasChinese(privateMeta), false, privateMeta);
    assert.equal(await textOf(page, ".btn-publish"), "Publish");
    assert.equal(await textOf(page, ".btn-delete"), "Delete");

    await setLanguage(page, "zh-CN");
    await waitText(page, ".btn-publish", "公开");
    assert.ok((await textOf(page, ".code-meta")).startsWith("私密 · "));
    await setLanguage(page, "en");
    await waitText(page, ".btn-publish", "Publish");

    await page.locator(".btn-publish").click();
    await page.locator("#share-dialog").waitFor({ state: "visible" });
    await waitIncludes(page, "#toast", "Published");
    const shareUrl = await page.locator("#share-link").inputValue();
    assert.match(shareUrl, /\/s\/[A-Za-z0-9_-]+$/);
    await page.locator('#share-dialog [data-close="share-dialog"]').first().click();
    await page.locator("#share-dialog").waitFor({ state: "hidden" });
    await page.locator(".btn-unpublish").waitFor();
    assert.equal(await textOf(page, ".btn-unpublish"), "Make private");
    assert.ok((await textOf(page, ".code-meta")).startsWith("Public · "));
    await page.locator('#codes-dialog [data-close="codes-dialog"]').first().click();
    await page.locator("#codes-dialog").waitFor({ state: "hidden" });

    /* ---------- 5. 新建代码使用当前语言的启动代码 ---------- */
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#kernel-status", "内核就绪");
    await page.locator("#user-menu summary").click();
    await page.locator("#btn-my-codes").click();
    await page.locator(".code-item").first().waitFor();
    await page.locator("#btn-new-code").click();
    await page.locator("#codes-dialog").waitFor({ state: "hidden" });
    assert.ok(
      (await page.evaluate(() => window.Zzurvanaes.getCode())).startsWith(
        "# 欢迎使用 Zzurvanaes"
      ),
      "Chinese starter code for new snippet"
    );
    assert.ok(
      confirmations.some((message) => message.includes("新建代码会替换")),
      "localized new-snippet confirmation"
    );

    /* ---------- 6. 代码库动态计数、卡片、空状态与搜索 ---------- */
    await page.locator('.lang-option[data-lang="en"]').click();
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitText(page, "#library-count", "Public snippets: 1");
    await page.locator(".snippet-card").first().waitFor();
    assert.equal(await textOf(page, ".card-title"), "Test Snippet");
    assert.equal(await textOf(page, ".badge"), "Public");
    const cardMeta = await textOf(page, ".card-meta");
    assert.ok(cardMeta.startsWith("@tester_i18n · "), cardMeta);
    assert.equal(hasChinese(cardMeta), false, cardMeta);
    assert.ok(cardMeta.includes("characters"), cardMeta);

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#library-count", "共 1 段公开代码");
    await waitText(page, ".badge", "公开");
    assert.ok((await textOf(page, ".card-meta")).includes("字符"));

    await page.locator('.lang-option[data-lang="en"]').click();
    await page.locator("#search-input").fill("zzzz");
    await page.locator("#search-form button").click();
    await page.waitForFunction(() =>
      document.querySelector("#library-count").textContent.startsWith("Search results: 0")
    );
    await waitText(page, ".empty-state h3", "No matching snippets");
    assert.equal(await textOf(page, ".empty-state .btn"), "Clear search");
    await page.locator(".empty-state .btn").click();
    await waitText(page, "#library-count", "Public snippets: 1");

    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "library-en-mobile");
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#library-count", "共 1 段公开代码");
    await noOverflow(page, "library-zh-mobile");
    await page.screenshot({
      path: path.join(PROJECT, "tests", "i18n-library-mobile-zh.png"),
      fullPage: true,
    });
    await page.locator('.lang-option[data-lang="en"]').click();
    await page.setViewportSize({ width: 1280, height: 900 });

    /* ---------- 7. 分享页动态元信息与错误重渲染 ---------- */
    await page.goto(shareUrl, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#view-title"), "Test Snippet");
    const viewMeta = await textOf(page, "#view-meta");
    assert.ok(viewMeta.startsWith("Shared by @tester_i18n · Updated "), viewMeta);
    assert.equal(hasChinese(viewMeta), false, viewMeta);
    assert.match(await textOf(page, "#view-length"), /\d+ characters/);
    assert.equal(await page.title(), "Test Snippet · Zzurvanaes");

    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitIncludes(page, "#view-meta", "由 @tester_i18n 公开 · 更新于");
    assert.ok((await textOf(page, "#view-length")).endsWith("字符"));
    assert.equal(await page.title(), "Test Snippet · Zzurvanaes");

    await page.locator('.lang-option[data-lang="en"]').click();
    await page.goto(BASE + "/s/does-not-exist-i18n", {
      waitUntil: "domcontentloaded",
    });
    await waitText(page, "#view-state h3", "Can't open this snippet");
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#view-state h3", "无法打开这段代码");
    assert.equal(await page.title(), "页面不存在 · Zzurvanaes");
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "view-zh-mobile");

    /* ---------- 8. 退出登录 ---------- */
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    await page.locator('.lang-option[data-lang="en"]').click();
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await page.locator("#user-menu summary").click();
    await page.locator("#btn-logout").click();
    await waitIncludes(page, "#toast", "Signed out");
    await page.locator("#btn-auth").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#btn-auth"), "Sign in / Sign up");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS i18n part 2: dynamic auth/save/codes UI, localized dates, library counts/cards/empty states, share metadata/errors, starter code, kernel statuses and run output re-rendering."
    );
  } finally {
    if (context) await context.close().catch(() => {});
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