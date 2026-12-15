"use strict";

/*
 * 第七轮 B 回归测试：编辑器页面优化。
 * 覆盖可拖动分栏与比例记忆、状态栏光标/选中/统计、自动换行持久化、
 * 专注模式、快捷键、双语界面、浅色主题与 390px 移动端布局。
 * 使用临时数据库与独立端口 18108。
 * 运行：node zzurvanaes\tests\editor-layout-part7.cjs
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
const PORT = 18108;
const BASE = `http://127.0.0.1:${PORT}`;
const SPLIT_KEY = "zzurvanaes.editor.split.v1";
const WRAP_KEY = "zzurvanaes.editor.wrap.v1";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-editor7-"));
let server = null;
let serverLog = "";

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitHealth() {
  for (let i = 0; i < 200; i += 1) {
    try {
      const response = await fetch(BASE + "/api/health");
      if (response.ok) return;
    } catch (_) {
      // 服务尚未启动
    }
    await wait(100);
  }
  throw new Error("test server did not start\n" + serverLog);
}

async function waitText(page, selector, expected, timeout = 10000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.trim() === expected;
    },
    { selector, expected },
    { timeout }
  );
}

async function textOf(page, selector) {
  return (await page.locator(selector).innerText()).trim();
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

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function openEditor(page) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  await page.waitForFunction(() => window.Zzurvanaes !== undefined);
  await page.locator(".CodeMirror").waitFor({ state: "visible" });
}

async function editorMetrics(page) {
  return page.evaluate(() => {
    const cm = document.querySelector(".CodeMirror").CodeMirror;
    return {
      width: document.querySelector("#editor-panel").getBoundingClientRect().width,
      split: document.querySelector("#split-handle").getAttribute("aria-valuenow"),
      splitValue: document.querySelector("#split-handle").getAttribute("aria-valuetext"),
      position: document.querySelector("#editor-position").textContent.trim(),
      counts: document.querySelector("#editor-counts").textContent.trim(),
      lines: cm.getDoc().lineCount(),
      chars: cm.getValue().length,
      wrap: cm.getOption("lineWrapping"),
      wrapClass: document.querySelector(".CodeMirror").classList.contains("CodeMirror-wrap"),
    };
  });
}

(async () => {
  server = spawn(
    PYTHON,
    ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", String(PORT)],
    {
      cwd: PROJECT,
      env: { ...process.env, ZZ_DATA_DIR: dataDir, PYTHONIOENCODING: "utf-8" },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );
  server.stdout.on("data", (chunk) => (serverLog += chunk.toString()));
  server.stderr.on("data", (chunk) => (serverLog += chunk.toString()));

  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  try {
    await waitHealth();
    const context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      if (message.text().includes("Failed to load resource")) return;
      errors.push("console: " + message.text());
    });

    await openEditor(page);

    /* ---------- 1. 初始状态栏、按钮与分栏手柄 ---------- */
    let metrics = await editorMetrics(page);
    assert.equal(metrics.split, "56");
    assert.equal(metrics.splitValue, "Editor width 56%");
    assert.equal(await textOf(page, "#btn-wrap"), "Wrap");
    assert.equal(await textOf(page, "#btn-focus"), "Focus");
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("title"),
      "Enable word wrap (Alt+Z)"
    );
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-pressed"),
      "false"
    );
    assert.equal(
      await page.locator("#split-handle").getAttribute("role"),
      "separator"
    );
    assert.equal(
      await page.locator("#split-handle").getAttribute("aria-orientation"),
      "vertical"
    );
    assert.equal(await page.locator("#editor-position").innerText(), "Ln 1, Col 1");
    assert.equal(
      await page.locator("#editor-counts").innerText(),
      `${metrics.lines} lines · ${metrics.chars} chars`
    );
    assert.equal(await textOf(page, "#editor-wrap-state"), "Wrap: off");
    assert.equal(await page.locator("#focus-indicator").isVisible(), false);
    await noOverflow(page, "desktop initial");

    /* ---------- 2. 光标、选区与字符统计 ---------- */
    const cursorPos = await page.evaluate(() => {
      const doc = document.querySelector(".CodeMirror").CodeMirror.getDoc();
      for (let line = 1; line < doc.lineCount(); line += 1) {
        if (doc.getLine(line).trim().length >= 4) {
          doc.setCursor({ line, ch: 3 });
          return doc.getCursor();
        }
      }
      doc.setCursor({ line: 0, ch: 3 });
      return doc.getCursor();
    });
    await waitText(
      page,
      "#editor-position",
      `Ln ${cursorPos.line + 1}, Col ${cursorPos.ch + 1}`
    );
    await page.evaluate(() => {
      const cm = document.querySelector(".CodeMirror").CodeMirror;
      cm.getDoc().setSelection(
        { line: 0, ch: 0 },
        { line: 0, ch: 5 }
      );
    });
    await waitText(page, "#editor-selection", "5 selected");
    assert.equal(await page.locator("#editor-selection").isVisible(), true);
    await page.evaluate((pos) => {
      const cm = document.querySelector(".CodeMirror").CodeMirror;
      cm.getDoc().setCursor(pos);
    }, cursorPos);
    await page.waitForFunction(
      () => document.querySelector("#editor-selection").hidden === true
    );

    /* ---------- 3. 自动换行、持久化与 Alt+Z ---------- */
    await page.locator("#btn-wrap").click();
    await page.waitForFunction(
      () =>
        document.querySelector("#btn-wrap").getAttribute("aria-pressed") ===
          "true" &&
        document.querySelector(".CodeMirror").classList.contains("CodeMirror-wrap")
    );
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("title"),
      "Disable word wrap (Alt+Z)"
    );
    assert.equal(await textOf(page, "#editor-wrap-state"), "Wrap: on");
    assert.ok((await textOf(page, "#toast")).includes("Word wrap enabled"));
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), WRAP_KEY),
      "1"
    );
    metrics = await editorMetrics(page);
    assert.equal(metrics.wrap, true);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await waitText(page, "#editor-wrap-state", "Wrap: on");
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-pressed"),
      "true"
    );
    assert.ok(
      await page.evaluate(() =>
        document.querySelector(".CodeMirror").classList.contains("CodeMirror-wrap")
      )
    );

    await page.locator("#btn-wrap").focus();
    await page.keyboard.press("Alt+z");
    await page.waitForFunction(
      () =>
        document.querySelector("#btn-wrap").getAttribute("aria-pressed") ===
          "false" &&
        !document.querySelector(".CodeMirror").classList.contains("CodeMirror-wrap")
    );
    assert.equal(await textOf(page, "#editor-wrap-state"), "Wrap: off");
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), WRAP_KEY),
      "0"
    );

    /* ---------- 4. 拖动分栏、键盘调整与比例记忆 ---------- */
    const initial = await editorMetrics(page);
    const handleBox = await page.locator("#split-handle").boundingBox();
    assert.ok(handleBox && handleBox.width > 8, "split handle is visible");
    await page.mouse.move(
      handleBox.x + handleBox.width / 2,
      handleBox.y + handleBox.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(
      handleBox.x + handleBox.width / 2 + 120,
      handleBox.y + handleBox.height / 2,
      { steps: 6 }
    );
    await page.mouse.up();
    await page.waitForFunction(
      () => Number(document.querySelector("#split-handle").getAttribute("aria-valuenow")) > 60
    );
    const dragged = await editorMetrics(page);
    assert.ok(
      dragged.width > initial.width + 80,
      `editor width grew: ${initial.width} -> ${dragged.width}`
    );
    const savedSplit = Number.parseFloat(
      await page.evaluate((key) => localStorage.getItem(key), SPLIT_KEY)
    );
    assert.ok(savedSplit > 60, "split ratio saved: " + savedSplit);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => Number(document.querySelector("#split-handle").getAttribute("aria-valuenow")) > 60
    );
    const restored = await editorMetrics(page);
    assert.ok(
      Math.abs(restored.width - dragged.width) < 4,
      `split restored: ${dragged.width} -> ${restored.width}`
    );
    assert.equal(restored.split, dragged.split);

    await page.locator("#split-handle").focus();
    const beforeKeyboard = Number(restored.split);
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(
      (previous) =>
        Number(document.querySelector("#split-handle").getAttribute("aria-valuenow")) <
        previous,
      beforeKeyboard
    );
    const afterKeyboard = Number(
      await page.locator("#split-handle").getAttribute("aria-valuenow")
    );
    assert.ok(afterKeyboard <= beforeKeyboard - 2, "keyboard shrinks editor");

    await page.locator("#split-handle").dblclick();
    await page.waitForFunction(
      () =>
        document.querySelector("#split-handle").getAttribute("aria-valuenow") ===
        "56"
    );
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), SPLIT_KEY),
      "56"
    );
    assert.ok((await textOf(page, "#toast")).includes("Default split restored"));
    await noOverflow(page, "desktop after split");

    /* ---------- 5. 专注模式与 Esc 退出 ---------- */
    await page.locator("#btn-focus").click();
    await page.waitForFunction(() => document.body.classList.contains("focus-mode"));
    assert.equal(await textOf(page, "#btn-focus"), "Exit focus");
    assert.equal(
      await page.locator("#btn-focus").getAttribute("aria-pressed"),
      "true"
    );
    assert.equal(await page.locator(".topbar").isVisible(), false);
    assert.equal(await page.locator("#output-panel").isVisible(), false);
    assert.equal(await page.locator("#split-handle").isVisible(), false);
    assert.equal(await page.locator("#focus-indicator").isVisible(), true);
    const focused = await editorMetrics(page);
    assert.ok(
      focused.width > restored.width + 100,
      "focus mode widens the editor"
    );
    await noOverflow(page, "desktop focus mode");

    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.body.classList.contains("focus-mode"));
    assert.equal(await textOf(page, "#btn-focus"), "Focus");
    assert.equal(
      await page.locator("#btn-focus").getAttribute("aria-pressed"),
      "false"
    );
    assert.equal(await page.locator(".topbar").isVisible(), true);
    assert.equal(await page.locator("#output-panel").isVisible(), true);
    assert.equal(await page.locator("#split-handle").isVisible(), true);
    assert.equal(await page.locator("#focus-indicator").isVisible(), false);

    /* ---------- 6. 双语状态与快捷键说明 ---------- */
    await setLanguage(page, "zh-CN");
    await waitText(page, "#btn-wrap", "换行");
    await waitText(page, "#btn-focus", "专注");
    assert.equal(await textOf(page, "#editor-wrap-state"), "自动换行：关");
    assert.equal(
      await page.locator("#split-handle").getAttribute("aria-valuetext"),
      "编辑器宽度 56%"
    );
    assert.ok((await textOf(page, "#editor-position")).startsWith("第 "));
    await page.locator("#btn-shortcuts").click();
    await page.locator("#shortcuts-dialog").waitFor({ state: "visible" });
    assert.equal(await page.locator(".shortcut-row").count(), 4);
    assert.ok(
      (await page.locator(".shortcut-row").last().innerText()).includes("自动换行")
    );
    await page.keyboard.press("Escape");
    await page.locator("#shortcuts-dialog").waitFor({ state: "hidden" });

    await setLanguage(page, "en");
    await waitText(page, "#btn-wrap", "Wrap");
    await waitText(page, "#btn-focus", "Focus");
    assert.equal(
      await page.locator("#split-handle").getAttribute("aria-valuetext"),
      "Editor width 56%"
    );

    /* ---------- 7. 浅色主题 ---------- */
    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    assert.equal(await page.locator("#split-handle").isVisible(), true);
    assert.equal(await page.locator("#editor-statusbar, .editor-statusbar").isVisible(), true);
    await page.locator("[data-theme-toggle]").click();

    /* ---------- 8. 390px 移动端工具栏与专注模式 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "mobile 390");
    assert.equal(await page.locator("#split-handle").isVisible(), false);
    assert.equal(await page.locator(".editor-statusbar").isVisible(), true);
    const toolbarBox = await page.locator(".editor-toolbar-actions").boundingBox();
    assert.ok(toolbarBox && toolbarBox.width <= 370, "toolbar fits viewport");
    for (const id of [
      "#btn-modules",
      "#btn-font",
      "#btn-wrap",
      "#btn-focus",
      "#btn-shortcuts",
      "#btn-copy-code",
      "#btn-download",
    ]) {
      const box = await page.locator(id).boundingBox();
      assert.ok(box, `${id} has a box`);
      assert.ok(box.x >= 0 && box.x + box.width <= 390, `${id} stays in viewport`);
      assert.equal(await page.locator(id).isVisible(), true, `${id} visible`);
    }
    const statusBox = await page.locator(".editor-statusbar").boundingBox();
    assert.ok(statusBox && statusBox.width <= 370, "status bar fits viewport");
    assert.equal(
      await page.evaluate(() => {
        const bar = document.querySelector(".editor-statusbar");
        return bar.scrollWidth <= bar.clientWidth + 1;
      }),
      true,
      "status bar has no inner overflow"
    );

    await page.locator("#btn-focus").click();
    await page.waitForFunction(() => document.body.classList.contains("focus-mode"));
    await noOverflow(page, "mobile focus mode");
    assert.equal(await page.locator("#output-panel").isVisible(), false);
    assert.equal(await page.locator(".topbar").isVisible(), false);
    const mobileEditorBox = await page.locator("#editor-panel").boundingBox();
    assert.ok(
      mobileEditorBox && mobileEditorBox.height > 500,
      "focus mode uses the mobile viewport"
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.body.classList.contains("focus-mode"));
    await noOverflow(page, "mobile after focus");

    assert.deepEqual(errors, []);
    console.log(
      "PASS editor layout part 7: split drag/keyboard/persistence, cursor and selection status, wrap toggle/shortcut/persistence, focus mode, bilingual labels, light theme, and 390px layout."
    );
  } finally {
    await browser.close();
    if (server && server.exitCode === null) server.kill();
    try {
      fs.rmSync(dataDir, { recursive: true, force: true });
    } catch (_) {
      // 临时数据库可能仍被占用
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