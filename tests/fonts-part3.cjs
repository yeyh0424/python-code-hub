"use strict";

/*
 * 第五轮第 3 部分回归测试：可调代码字体。
 * 覆盖默认字号/字体族、编辑器与分享页联动、持久化、重置、非法存储回退、
 * 中英文、浅色主题、390px 移动端与静态版本。使用临时数据库与独立端口。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\fonts-part3.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 18101;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const FONT_KEY = "zzurvanaes.codefont";
const SHARE_PATH = "/s/mandelbrot-fractal";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-fonts3-"));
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

function runSeed() {
  const result = spawnSync(PYTHON, ["manage.py", "seed-examples"], {
    cwd: PROJECT,
    env: { ...process.env, ZZ_DATA_DIR: dataDir },
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.ok(result.stdout.includes("6 total"), result.stdout);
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

async function computed(page, selector, property) {
  return page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      return element ? getComputedStyle(element)[property] : null;
    },
    { selector, property }
  );
}

async function waitStyle(page, selector, property, expected) {
  await page.waitForFunction(
    ({ selector, property, expected }) => {
      const element = document.querySelector(selector);
      if (!element) return false;
      return getComputedStyle(element)[property] === expected;
    },
    { selector, property, expected }
  );
}

async function waitDataset(page, name, expected) {
  await page.waitForFunction(
    ({ name, expected }) =>
      document.documentElement.dataset[name] === expected,
    { name, expected }
  );
}

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function setLanguage(page, language) {
  await page.evaluate(
    (value) => window.ZzurvanaesI18n.setLanguage(value),
    language
  );
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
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

async function setRange(page, value) {
  await page.evaluate((number) => {
    const input = document.getElementById("font-size");
    input.value = String(number);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}

async function storedFont(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, FONT_KEY);
}

async function waitCodeMirror(page) {
  await page.waitForSelector(".CodeMirror", { state: "visible" });
}

async function openFontDialog(page) {
  await page.locator("#btn-font").click();
  await page.locator("#font-dialog[open]").waitFor({ state: "visible" });
}

async function closeFontDialog(page) {
  await page
    .locator('#font-dialog .dialog-actions .btn.primary[data-close="font-dialog"]')
    .click();
  await page.locator("#font-dialog").waitFor({ state: "hidden" });
}

(async () => {
  runSeed();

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
    watch(page, "fonts3");

    /* ---------- 1. 默认值：14px 系统等宽，仅影响代码 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.locator("#btn-font").waitFor({ state: "visible" });

    const defaults = await page.evaluate(() => window.ZzurvanaesCodeFont.get());
    assert.deepEqual(defaults, { size: 14, family: "system" });
    const api = await page.evaluate(() => ({
      min: window.ZzurvanaesCodeFont.MIN,
      max: window.ZzurvanaesCodeFont.MAX,
      defaultSize: window.ZzurvanaesCodeFont.DEFAULT_SIZE,
      defaultFamily: window.ZzurvanaesCodeFont.DEFAULT_FAMILY,
    }));
    assert.deepEqual(api, {
      min: 12,
      max: 22,
      defaultSize: 14,
      defaultFamily: "system",
    });
    assert.equal(await storedFont(page), null, "no font stored initially");

    const rootVars = await page.evaluate(() => ({
      size: document.documentElement.style.getPropertyValue("--code-font-size"),
      family: document.documentElement.style.getPropertyValue(
        "--code-font-family"
      ),
      sizeDataset: document.documentElement.dataset.codeFontSize,
      familyDataset: document.documentElement.dataset.codeFamily,
    }));
    assert.equal(rootVars.size, "14px");
    assert.ok(/Consolas/.test(rootVars.family), rootVars.family);
    assert.equal(rootVars.sizeDataset, "14");
    assert.equal(rootVars.familyDataset, "system");

    assert.equal(await computed(page, ".CodeMirror", "fontSize"), "14px");
    const defaultFamily = await computed(page, ".CodeMirror", "fontFamily");
    assert.ok(/Consolas/.test(defaultFamily), defaultFamily);

    await waitText(page, "#btn-font", "Font");
    assert.equal(
      await page.locator("#btn-font").getAttribute("title"),
      "Adjust code font"
    );

    /* ---------- 2. 对话框：实时预览、CodeMirror 刷新与持久化 ---------- */
    const headingBefore = await computed(page, ".brand h1", "fontSize");
    await openFontDialog(page);
    await waitText(page, "#font-dialog-title", "Code font");
    assert.equal(
      (await page.locator("#font-size-value").innerText()).trim(),
      "14 px"
    );
    assert.equal(await page.locator("#font-size").inputValue(), "14");
    assert.equal(await page.locator("#font-family").inputValue(), "system");
    const previewText = (
      await page.locator("#font-preview").innerText()
    ).trim();
    assert.ok(previewText.includes("def greet"), previewText);
    assert.equal(await computed(page, "#font-preview", "fontSize"), "14px");

    await page.evaluate(() => {
      window.__fontRefreshCalls = 0;
      const original = window.Zzurvanaes.refreshEditor;
      window.Zzurvanaes.refreshEditor = function refreshEditorSpy() {
        window.__fontRefreshCalls += 1;
        return original.apply(this, arguments);
      };
    });

    await setRange(page, 19);
    await waitStyle(page, ".CodeMirror", "fontSize", "19px");
    await waitDataset(page, "codeFontSize", "19");
    await page.waitForFunction(() => window.__fontRefreshCalls >= 1);
    assert.deepEqual(await storedFont(page), { size: 19, family: "system" });
    assert.equal(
      (await page.locator("#font-size-value").innerText()).trim(),
      "19 px"
    );
    assert.equal(
      await page.locator("#font-size").getAttribute("aria-valuetext"),
      "19 px"
    );
    assert.equal(await computed(page, "#font-preview", "fontSize"), "19px");
    assert.equal(
      await computed(page, ".brand h1", "fontSize"),
      headingBefore,
      "page UI font must not change"
    );

    await page.selectOption("#font-family", "courier");
    await page.waitForFunction(() =>
      /Courier New/i.test(
        getComputedStyle(document.querySelector(".CodeMirror")).fontFamily
      )
    );
    await waitDataset(page, "codeFamily", "courier");
    assert.deepEqual(await storedFont(page), { size: 19, family: "courier" });
    assert.ok(
      /Courier New/i.test(await computed(page, "#font-preview", "fontFamily"))
    );

    await closeFontDialog(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitStyle(page, ".CodeMirror", "fontSize", "19px");
    assert.ok(
      /Courier New/i.test(await computed(page, ".CodeMirror", "fontFamily"))
    );
    await openFontDialog(page);
    assert.equal(await page.locator("#font-size").inputValue(), "19");
    assert.equal(await page.locator("#font-family").inputValue(), "courier");
    await closeFontDialog(page);

    /* ---------- 3. 跨页面：分享页代码沿用设置，可重置 ---------- */
    await page.goto(BASE + SHARE_PATH, { waitUntil: "domcontentloaded" });
    await page.locator("#view-code").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.getElementById("view-code").textContent.length > 100
    );
    await waitStyle(page, "#view-code", "fontSize", "19px");
    assert.ok(
      /Courier New/i.test(await computed(page, "#view-code", "fontFamily"))
    );
    await page.locator("#btn-font").waitFor({ state: "visible" });

    await openFontDialog(page);
    assert.equal(await page.locator("#font-size").inputValue(), "19");
    assert.equal(await page.locator("#font-family").inputValue(), "courier");
    await setRange(page, 16);
    await waitStyle(page, "#view-code", "fontSize", "16px");
    assert.deepEqual(await storedFont(page), { size: 16, family: "courier" });

    await page.locator("#font-reset").click();
    await waitDataset(page, "codeFontSize", "14");
    await waitDataset(page, "codeFamily", "system");
    await waitStyle(page, "#view-code", "fontSize", "14px");
    assert.equal(await storedFont(page), null, "reset removes storage");
    assert.equal(await page.locator("#font-size").inputValue(), "14");
    assert.equal(await page.locator("#font-family").inputValue(), "system");
    assert.equal(
      (await page.locator("#font-size-value").innerText()).trim(),
      "14 px"
    );
    assert.ok(
      /Consolas/i.test(await computed(page, "#view-code", "fontFamily"))
    );
    await closeFontDialog(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#view-code").waitFor({ state: "visible" });
    await waitStyle(page, "#view-code", "fontSize", "14px");
    assert.equal(await storedFont(page), null);

    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitStyle(page, ".CodeMirror", "fontSize", "14px");
    assert.ok(
      /Consolas/i.test(await computed(page, ".CodeMirror", "fontFamily"))
    );

    /* ---------- 4. 非法存储：越界字号收敛、未知字体族回退 ---------- */
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({ size: 99, family: "comic-sans" })
      );
    }, FONT_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitDataset(page, "codeFontSize", "22");
    await waitDataset(page, "codeFamily", "system");
    await waitStyle(page, ".CodeMirror", "fontSize", "22px");

    await page.evaluate((key) => {
      localStorage.setItem(key, "{broken json");
    }, FONT_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitDataset(page, "codeFontSize", "14");
    await waitDataset(page, "codeFamily", "system");
    await waitStyle(page, ".CodeMirror", "fontSize", "14px");
    await page.evaluate((key) => localStorage.removeItem(key), FONT_KEY);

    /* ---------- 5. 中英文标签即时切换 ---------- */
    await setLanguage(page, "zh-CN");
    await waitText(page, "#btn-font", "字体");
    assert.equal(
      await page.locator("#btn-font").getAttribute("title"),
      "调整代码字体"
    );
    await openFontDialog(page);
    await waitText(page, "#font-dialog-title", "代码字体");
    assert.ok(
      (await page.locator("#font-family option").first().innerText()).includes(
        "系统等宽"
      )
    );
    await waitText(page, "#font-reset", "恢复默认");
    assert.equal(
      (
        await page.locator(
          '#font-dialog .dialog-actions .btn.primary[data-close="font-dialog"]'
        ).innerText()
      ).trim(),
      "完成"
    );
    assert.ok(
      (await page.locator('#font-dialog p.form-hint[data-i18n="font.hint"]').innerText()).includes(
        "只调整代码编辑器"
      )
    );

    await setLanguage(page, "en");
    await waitText(page, "#font-dialog-title", "Code font");
    await waitText(page, "#font-reset", "Reset to default");
    assert.ok(
      (await page.locator("#font-family option").first().innerText()).includes(
        "System monospace"
      )
    );
    await closeFontDialog(page);

    /* ---------- 6. 浅色主题 ---------- */
    await page.evaluate(() => window.ZzurvanaesTheme.apply("dark", true));
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark"
    );
    await page.evaluate(() => window.ZzurvanaesTheme.apply("light", true));
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    await openFontDialog(page);
    assert.equal(
      await computed(page, ".font-preview-block", "backgroundColor"),
      "rgb(248, 250, 252)"
    );
    assert.equal(
      await computed(page, ".font-preview", "color"),
      "rgb(31, 42, 60)"
    );
    await closeFontDialog(page);
    await page.evaluate(() => window.ZzurvanaesTheme.apply("dark", true));
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark"
    );

    /* ---------- 7. 390px：对话框与代码区不撑破页面 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await noOverflow(page, "editor 390px");

    await openFontDialog(page);
    const dialogBox = await page.locator("#font-dialog").boundingBox();
    assert.ok(dialogBox.width <= 390, `dialog width ${dialogBox.width}`);
    assert.ok(dialogBox.x >= 0, `dialog left ${dialogBox.x}`);
    assert.ok(dialogBox.y >= 0, `dialog top ${dialogBox.y}`);
    await noOverflow(page, "font dialog 390px");
    await setRange(page, 22);
    await waitStyle(page, ".CodeMirror", "fontSize", "22px");
    await closeFontDialog(page);
    await noOverflow(page, "editor 22px 390px");

    await page.goto(BASE + SHARE_PATH, { waitUntil: "domcontentloaded" });
    await page.locator("#view-code").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.getElementById("view-code").textContent.length > 100
    );
    await waitStyle(page, "#view-code", "fontSize", "22px");
    await noOverflow(page, "share 22px 390px");
    await openFontDialog(page);
    const mobileDialog = await page.locator("#font-dialog").boundingBox();
    assert.ok(mobileDialog.width <= 390, `dialog width ${mobileDialog.width}`);
    await closeFontDialog(page);

    /* ---------- 8. 静态版本与脚本加载 ---------- */
    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "home static version");
    assert.ok(
      homeHtml.includes(`/static/js/codefont.js?v=${VERSION}`),
      "codefont script on home"
    );
    const shareHtml = await (
      await context.request.get(BASE + SHARE_PATH)
    ).text();
    assert.ok(shareHtml.includes(VERSION), "share static version");
    assert.ok(
      shareHtml.includes(`/static/js/codefont.js?v=${VERSION}`),
      "codefont script on share page"
    );

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS fonts part 3: 14px system default, font dialog with live preview, editor and share-page code sizing/family, CodeMirror refresh, persistence and reset, invalid storage fallback, bilingual labels, light theme, and 390px layout at 22px."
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