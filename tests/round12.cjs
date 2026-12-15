"use strict";

/*
 * 第十二轮回归测试：字体种类、自定义快捷键、用户反馈、500 个代码库示例
 * 与 150 个 Python 模块。
 * 覆盖自定义字体栈的持久化与净化、快捷键捕获/冲突/保留/重置与持久化、
 * 反馈 API 校验与频率限制、管理后台审核与审计、XSS 安全渲染、全站入口、
 * 五语标签、390px 布局以及静态版本。使用临时数据库与独立端口 18114。
 * 运行：node zzurvanaes\tests\round12.cjs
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
const PORT = 18114;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const ADMIN_USERNAME = "admin_round12";
const USER_NAME = "round12_user";
const USER_PASSWORD = "Round12-pass-2026";
const FONT_KEY = "zzurvanaes.codefont";
const SHORTCUTS_KEY = "zzurvanaes.shortcuts.v1";
const SHARE_PATH = "/s/lib-simple-071-seq-stats-sales";
const MODULE_TOTAL = 180;
const LIBRARY_TOTAL = 1000;
const PUBLIC_TOTAL = 1006;
const GROUP_COUNTS = { beginner: 340, intermediate: 330, advanced: 330 };
const ROUND12_PACKAGES = [
  "newick",
  "boost-histogram",
  "clarabel",
  "pyerfa",
  "primecountpy",
  "cycler",
  "kiwisolver",
  "pyheif",
  "atomicwrites",
  "cramjam",
  "tomli",
  "tomli-w",
  "certifi",
  "charset-normalizer",
  "idna",
  "protobuf",
  "webencodings",
  "munch",
  "prompt_toolkit",
  "pytz",
  "termcolor",
  "texttable",
  "toolz",
  "wcwidth",
  "pycryptodome",
  "logbook",
  "parso",
  "six",
  "tblib",
  "typing-extensions",
];

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-round12-"));
const credentialsPath = path.join(dataDir, "admin-credentials.txt");
const stamp = String(Date.now());
const ANON_TOKEN = `R12-ANON-${stamp}`;
const USER_TOKEN = `R12-USER-${stamp}`;
const RATE_TOKEN = `R12-RATE-${stamp}`;
const XSS_TOKEN = `R12-XSS-${stamp}`;
const UI_TOKEN = `R12-UI-${stamp}`;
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

function runManage(args) {
  const result = spawnSync(PYTHON, ["manage.py", ...args], {
    cwd: PROJECT,
    env: { ...process.env, ZZ_DATA_DIR: dataDir },
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

function readCredentials() {
  const text = fs.readFileSync(credentialsPath, "utf8");
  const username = (text.match(/^Username:\s*(.+)$/m) || [])[1];
  const password = (text.match(/^Password:\s*(.+)$/m) || [])[1];
  assert.ok(username && password, "credential file incomplete");
  return { username: username.trim(), password: password.trim() };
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

async function api(context, method, route, data, headers) {
  const options = { method };
  if (data !== undefined) options.data = data;
  if (headers) options.headers = headers;
  const response = await context.request.fetch(BASE + route, options);
  let body = null;
  try {
    body = await response.json();
  } catch (_) {
    // 非 JSON 响应
  }
  return { status: response.status(), body, response };
}

async function getJson(context, route) {
  const result = await api(context, "GET", route);
  assert.equal(result.status, 200, route);
  return result.body;
}

function cloudflareIp(ip) {
  return { "cf-connecting-ip": ip };
}

function postFeedback(context, payload, ip) {
  return api(context, "POST", "/api/feedback", payload, cloudflareIp(ip));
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

async function waitContains(page, selector, expected, timeout = 20000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.includes(expected);
    },
    { selector, expected },
    { timeout }
  );
}

async function waitDataset(page, name, expected) {
  await page.waitForFunction(
    ({ name, expected }) =>
      document.documentElement.dataset[name] === expected,
    { name, expected }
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

async function waitCodeMirror(page) {
  await page.waitForSelector(".CodeMirror", { state: "visible" });
}

async function setRange(page, value) {
  await page.evaluate((number) => {
    const input = document.getElementById("font-size");
    input.value = String(number);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}

async function sendKey(page, key, modifiers = {}) {
  await page.evaluate(
    ({ key: pressed, modifiers: mods }) => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: pressed,
          ctrlKey: Boolean(mods.ctrlKey),
          altKey: Boolean(mods.altKey),
          shiftKey: Boolean(mods.shiftKey),
          bubbles: true,
          cancelable: true,
        })
      );
    },
    { key, modifiers }
  );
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

async function openShortcuts(page) {
  await page.locator("#btn-shortcuts").click();
  await page.locator("#shortcuts-dialog[open]").waitFor({ state: "visible" });
}

async function closeShortcuts(page) {
  await page
    .locator('#shortcuts-dialog .dialog-actions [data-close="shortcuts-dialog"]')
    .click();
  await page.locator("#shortcuts-dialog").waitFor({ state: "hidden" });
}

async function storedFont(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, FONT_KEY);
}

async function storedShortcuts(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, SHORTCUTS_KEY);
}

async function filterFeedback(page, token) {
  await page.fill("#admin-feedback-q", token);
  await page.click('#admin-feedback-filter button[type="submit"]');
}

async function waitFeedbackRow(page, token, expectedText) {
  await page.waitForFunction(
    ({ token, expectedText }) => {
      const rows = [...document.querySelectorAll(
        "#admin-feedback-view tbody tr"
      )];
      return rows.some(
        (row) =>
          row.textContent.includes(token) &&
          (!expectedText || row.textContent.includes(expectedText))
      );
    },
    { token, expectedText }
  );
}

async function waitFeedbackRowGone(page, token) {
  await page.waitForFunction(
    (value) =>
      ![...document.querySelectorAll("#admin-feedback-view tbody tr")].some(
        (row) => row.textContent.includes(value)
      ),
    token
  );
}

(async () => {
  /* ---------- 0. 数据：管理员、6 个官方示例与 500 个库示例 ---------- */
  const created = runManage(["create-admin", "--username", ADMIN_USERNAME]);
  assert.ok(created.length >= 0);
  const credentials = readCredentials();
  assert.equal(credentials.username, ADMIN_USERNAME);

  runManage(["seed-examples"]);
  const seeded = runManage(["seed-library"]);
  assert.ok(
    seeded.includes(`${LIBRARY_TOTAL} total`),
    "library seed summary"
  );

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
    const mainContext = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const userContext = await browser.newContext({ locale: "en-US" });
    const adminContext = await browser.newContext({ locale: "en-US" });
    contexts.push(mainContext, userContext, adminContext);

    /* ---------- 1. 静态资源与站点文案 ---------- */
    const home = await mainContext.request.get(BASE + "/");
    assert.equal(home.status(), 200);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes(VERSION), "home static version");
    assert.ok(
      homeHtml.includes(`/static/js/feedback.js?v=${VERSION}`),
      "feedback script on home"
    );
    assert.ok(
      homeHtml.includes(`/static/js/codefont.js?v=${VERSION}`),
      "codefont script on home"
    );
    assert.ok(
      homeHtml.includes("180 个常用模块"),
      "modules intro fallback says 180"
    );

    const feedbackScript = await mainContext.request.get(
      BASE + `/static/js/feedback.js?v=${VERSION}`
    );
    assert.equal(feedbackScript.status(), 200);
    assert.ok(
      (await feedbackScript.text()).includes("ZzurvanaesFeedback"),
      "feedback API export"
    );
    const codefontScript = await mainContext.request.get(
      BASE + `/static/js/codefont.js?v=${VERSION}`
    );
    assert.equal(codefontScript.status(), 200);
    assert.ok(
      (await codefontScript.text()).includes('const CUSTOM = "custom"'),
      "custom font support"
    );
    const libraryHtml = await (
      await mainContext.request.get(BASE + "/library")
    ).text();
    assert.ok(libraryHtml.includes(VERSION), "library static version");
    assert.ok(
      libraryHtml.includes(`/static/js/feedback.js?v=${VERSION}`),
      "feedback on library"
    );
    const shareHtml = await (
      await mainContext.request.get(BASE + SHARE_PATH)
    ).text();
    assert.ok(shareHtml.includes(VERSION), "share static version");
    assert.ok(shareHtml.includes("codefont.js"), "codefont on share page");

    /* ---------- 2. 反馈 API：校验、登录回填与频率限制 ---------- */
    const unauthenticated = await api(
      mainContext,
      "GET",
      "/api/admin/feedback"
    );
    assert.equal(unauthenticated.status, 401);

    const invalid = [
      [
        { category: "spam", message: "x" },
        400,
        "feedback_category_invalid",
      ],
      [{ category: "bug", message: "   " }, 400, "feedback_message_invalid"],
      [{ category: "bug", message: "x".repeat(2001) }, 422, "feedback_message_invalid"],
      [{ category: "bug", message: "x", email: "bad-email" }, 422, "feedback_email_invalid"],
      [{ category: "bug", message: "x", name: "n".repeat(41) }, 422, "feedback_name_invalid"],
    ];
    for (const [payload, status, code] of invalid) {
      const result = await postFeedback(
        mainContext,
        payload,
        "198.51.100.20"
      );
      assert.equal(result.status, status, JSON.stringify(result.body));
      assert.equal(result.body.code, code);
    }

    const anonMessage = ANON_TOKEN + "\r\n第一行" + String.fromCharCode(1) + "第二行";
    const anonPost = await postFeedback(
      mainContext,
      {
        name: "  Anon   Tester ",
        email: "anon@example.com",
        category: "FEATURE",
        message: anonMessage,
        page: "/library?sort=popular",
      },
      "198.51.100.11"
    );
    assert.equal(anonPost.status, 201, JSON.stringify(anonPost.body));
    assert.ok(
      Number.isInteger(anonPost.body.id) && anonPost.body.id > 0,
      "anonymous feedback id"
    );

    await api(userContext, "POST", "/api/auth/register", {
      username: USER_NAME,
      password: USER_PASSWORD,
    }).then((result) => {
      assert.equal(result.status, 201, JSON.stringify(result.body));
    });
    const longPage = "/" + "p".repeat(250);
    const userPost = await postFeedback(
      userContext,
      {
        name: "",
        email: "",
        category: "BUG",
        message: USER_TOKEN,
        page: longPage,
      },
      "198.51.100.12"
    );
    assert.equal(userPost.status, 201, JSON.stringify(userPost.body));

    const rateIds = [];
    for (let index = 0; index < 5; index += 1) {
      const result = await postFeedback(
        mainContext,
        {
          category: "other",
          message: `${RATE_TOKEN}-${index}`,
          page: "/",
        },
        "198.51.100.13"
      );
      assert.equal(result.status, 201, JSON.stringify(result.body));
      rateIds.push(result.body.id);
    }
    const limited = await postFeedback(
      mainContext,
      { category: "other", message: `${RATE_TOKEN}-blocked` },
      "198.51.100.13"
    );
    assert.equal(limited.status, 429);
    assert.equal(limited.body.code, "rate_limited");

    const xssPost = await postFeedback(
      mainContext,
      {
        name: "<b>Eve</b>",
        category: "other",
        message: `${XSS_TOKEN} <img src=x onerror="window.__xss = 1">`,
        page: "/library",
      },
      "198.51.100.14"
    );
    assert.equal(xssPost.status, 201, JSON.stringify(xssPost.body));

    const login = await api(adminContext, "POST", "/api/auth/login", {
      username: credentials.username,
      password: credentials.password,
    });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const anonList = await api(
      adminContext,
      "GET",
      "/api/admin/feedback?q=" + encodeURIComponent(ANON_TOKEN)
    );
    assert.equal(anonList.status, 200);
    assert.equal(anonList.response.headers()["cache-control"], "no-store");
    assert.equal(anonList.body.total, 1);
    const anonRow = anonList.body.feedback[0];
    assert.equal(anonRow.name, "Anon Tester");
    assert.equal(anonRow.email, "anon@example.com");
    assert.equal(anonRow.category, "feature");
    assert.equal(anonRow.message, `${ANON_TOKEN}\n第一行 第二行`);
    assert.equal(anonRow.page, "/library?sort=popular");
    assert.equal(anonRow.status, "open");
    assert.equal(anonRow.user_id, null);
    assert.equal(anonRow.ip, "198.51.100.11");

    const userList = await api(
      adminContext,
      "GET",
      "/api/admin/feedback?q=" + encodeURIComponent(USER_TOKEN)
    );
    assert.equal(userList.status, 200);
    assert.equal(userList.body.total, 1);
    const userRow = userList.body.feedback[0];
    assert.equal(userRow.name, USER_NAME, "logged-in name falls back to username");
    assert.equal(userRow.username, USER_NAME);
    assert.equal(userRow.category, "bug");
    assert.equal(userRow.page.length, 200, "page truncated to 200 chars");
    assert.ok(longPage.startsWith(userRow.page));
    assert.ok(Number.isInteger(userRow.user_id), "user feedback links user id");

    const resolved = await api(
      adminContext,
      "PATCH",
      `/api/admin/feedback/${userRow.id}`,
      { status: "resolved" }
    );
    assert.equal(resolved.status, 200);
    const resolvedList = await api(
      adminContext,
      "GET",
      "/api/admin/feedback?status=resolved&q=" + encodeURIComponent(USER_TOKEN)
    );
    assert.equal(resolvedList.body.total, 1);
    assert.equal(resolvedList.body.feedback[0].status, "resolved");
    const reopened = await api(
      adminContext,
      "PATCH",
      `/api/admin/feedback/${userRow.id}`,
      { status: "open" }
    );
    assert.equal(reopened.status, 200);

    const invalidStatus = await api(
      adminContext,
      "PATCH",
      `/api/admin/feedback/${userRow.id}`,
      { status: "closed" }
    );
    assert.equal(invalidStatus.status, 422);
    const missingPatch = await api(
      adminContext,
      "PATCH",
      "/api/admin/feedback/999999",
      { status: "resolved" }
    );
    assert.equal(missingPatch.status, 404);
    assert.equal(missingPatch.body.code, "feedback_not_found");

    const deleted = await api(
      adminContext,
      "DELETE",
      `/api/admin/feedback/${rateIds[0]}`
    );
    assert.equal(deleted.status, 200);
    const deletedAgain = await api(
      adminContext,
      "DELETE",
      `/api/admin/feedback/${rateIds[0]}`
    );
    assert.equal(deletedAgain.status, 404);
    const remainingRate = await api(
      adminContext,
      "GET",
      "/api/admin/feedback?q=" + encodeURIComponent(RATE_TOKEN)
    );
    assert.equal(remainingRate.body.total, 4);

    /* ---------- 3. 管理后台：筛选、处理、XSS 安全与审计 ---------- */
    const adminPage = await adminContext.newPage();
    watch(adminPage, "admin12");
    await adminPage.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
    await adminPage.locator("#admin-app").waitFor({ state: "visible" });
    await setLanguage(adminPage, "en");
    assert.equal(
      await adminPage
        .locator("#admin-tab-feedback")
        .getAttribute("aria-selected"),
      "false"
    );
    await adminPage.locator("#admin-tab-feedback").click();
    await adminPage.locator("#admin-feedback-view table").waitFor();

    await filterFeedback(adminPage, XSS_TOKEN);
    await waitFeedbackRow(adminPage, XSS_TOKEN);
    const xssState = await adminPage.evaluate(() => ({
      fired: window.__xss,
      images: document.querySelectorAll("#admin-feedback-view img").length,
      bold: document.querySelectorAll("#admin-feedback-view b").length,
      text: document.querySelector("#admin-feedback-view").textContent,
    }));
    assert.equal(xssState.fired, undefined, "feedback XSS must not execute");
    assert.equal(xssState.images, 0, "no injected img element");
    assert.equal(xssState.bold, 0, "no injected b element");
    assert.ok(xssState.text.includes("<b>Eve</b>"), "name shown literally");
    assert.ok(
      xssState.text.includes("onerror"),
      "message shown literally"
    );

    await filterFeedback(adminPage, ANON_TOKEN);
    await waitFeedbackRow(adminPage, ANON_TOKEN);
    const anonUiRow = () =>
      adminPage
        .locator("#admin-feedback-view tbody tr")
        .filter({ hasText: ANON_TOKEN });
    const anonText = await anonUiRow().innerText();
    assert.ok(anonText.includes("Anon Tester"));
    assert.ok(anonText.includes("anon@example.com"));
    assert.ok(anonText.includes("Feature"));
    assert.ok(anonText.includes("Open"));
    assert.ok(anonText.includes("/library?sort=popular"));
    assert.ok(anonText.includes("Source page"));

    await anonUiRow().getByRole("button", { name: "Mark resolved" }).click();
    await waitFeedbackRow(adminPage, ANON_TOKEN, "Resolved");
    await waitContains(adminPage, "#toast", "Feedback marked as resolved");
    await anonUiRow().getByRole("button", { name: "Reopen" }).click();
    await waitFeedbackRow(adminPage, ANON_TOKEN, "Open");
    await waitContains(adminPage, "#toast", "Feedback reopened");

    adminPage.once("dialog", (dialog) => dialog.accept());
    await anonUiRow().getByRole("button", { name: "Delete" }).click();
    await waitFeedbackRowGone(adminPage, ANON_TOKEN);
    await waitText(adminPage, "#admin-feedback-view .admin-empty", "No matching feedback.");
    await waitContains(adminPage, "#toast", "Feedback deleted");

    const audit = await getJson(adminContext, "/api/admin/audit");
    const feedbackAudit = audit.entries.filter(
      (entry) =>
        entry.target_type === "feedback" &&
        (entry.action === "feedback.status" ||
          entry.action === "feedback.delete")
    );
    assert.ok(
      feedbackAudit.some((entry) => entry.action === "feedback.status"),
      "feedback status audit entry"
    );
    assert.ok(
      feedbackAudit.some((entry) => entry.action === "feedback.delete"),
      "feedback delete audit entry"
    );
    assert.equal(feedbackAudit[0].admin, ADMIN_USERNAME);

    /* ---------- 4. 全站反馈浮标与公开提交 ---------- */
    const page = await mainContext.newPage();
    watch(page, "round12");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.locator("#feedback-fab").waitFor({ state: "visible" });
    await waitText(page, "#feedback-fab", "Feedback");

    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    await waitText(page, "#feedback-title", "Send feedback");

    await page.locator("#feedback-submit").click();
    await waitText(page, "#feedback-error", "Please enter your feedback first.");
    assert.equal(await page.locator("#feedback-status").isHidden(), true);

    await page.fill("#feedback-name", "UI Tester");
    await page.fill("#feedback-email", "ui@example.com");
    await page.selectOption("#feedback-category", "content");
    await page.fill("#feedback-message", UI_TOKEN);
    await waitText(page, "#feedback-counter", `${UI_TOKEN.length} / 2000 characters`);
    await page.locator("#feedback-submit").click();
    await waitText(
      page,
      "#feedback-status",
      "Feedback sent. Thank you for your suggestion!"
    );
    assert.equal(await page.locator("#feedback-error").isHidden(), true);
    assert.equal(await page.locator("#feedback-message").inputValue(), "");
    await waitText(page, "#feedback-counter", "0 / 2000 characters");
    assert.equal(await page.locator("#feedback-category").inputValue(), "bug");
    await waitText(page, "#feedback-submit", "Send feedback");
    await page.evaluate(() => window.ZzurvanaesFeedback.close());

    const uiList = await api(
      adminContext,
      "GET",
      "/api/admin/feedback?q=" + encodeURIComponent(UI_TOKEN)
    );
    assert.equal(uiList.body.total, 1);
    assert.equal(uiList.body.feedback[0].name, "UI Tester");
    assert.equal(uiList.body.feedback[0].email, "ui@example.com");
    assert.equal(uiList.body.feedback[0].category, "content");
    assert.equal(uiList.body.feedback[0].page, "/");
    assert.equal(uiList.body.feedback[0].status, "open");

    await filterFeedback(adminPage, UI_TOKEN);
    await waitFeedbackRow(adminPage, UI_TOKEN);
    const uiRow = adminPage
      .locator("#admin-feedback-view tbody tr")
      .filter({ hasText: UI_TOKEN });
    assert.ok((await uiRow.innerText()).includes("Content correction"));
    assert.ok((await uiRow.innerText()).includes("/"));

    /* ---------- 5. 自定义字体栈 ---------- */
    const fontApi = await page.evaluate(() => ({
      families: Object.keys(window.ZzurvanaesCodeFont.FAMILIES),
      custom: window.ZzurvanaesCodeFont.CUSTOM,
      defaultState: window.ZzurvanaesCodeFont.get(),
    }));
    assert.equal(fontApi.families.length, 24, "24 built-in families");
    assert.equal(fontApi.custom, "custom");
    assert.deepEqual(fontApi.defaultState, { size: 14, family: "system" });

    await openFontDialog(page);
    assert.equal(await page.locator("#font-family option").count(), 25);
    assert.equal(
      await page.locator('#font-family option[value="custom"]').innerText(),
      "Custom font…"
    );
    assert.equal(await page.locator("#font-custom-field").isHidden(), true);

    await setRange(page, 17);
    await page.selectOption("#font-family", "custom");
    await page.locator("#font-custom-field").waitFor({ state: "visible" });
    await page.fill("#font-custom", "Fira Code, monospace");
    await waitDataset(page, "codeFontSize", "17");
    await waitDataset(page, "codeFamily", "custom");
    assert.deepEqual(await storedFont(page), {
      size: 17,
      family: "custom",
      custom: "Fira Code, monospace",
    });
    assert.ok(
      /Fira Code/i.test(
        await page.evaluate(
          () => getComputedStyle(document.querySelector(".CodeMirror")).fontFamily
        )
      )
    );
    await closeFontDialog(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitDataset(page, "codeFontSize", "17");
    await waitDataset(page, "codeFamily", "custom");
    assert.ok(
      /Fira Code/i.test(
        await page.evaluate(
          () => getComputedStyle(document.querySelector(".CodeMirror")).fontFamily
        )
      )
    );
    assert.deepEqual(await storedFont(page), {
      size: 17,
      family: "custom",
      custom: "Fira Code, monospace",
    });

    await page.goto(BASE + SHARE_PATH, { waitUntil: "domcontentloaded" });
    await page.locator("#view-code").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.getElementById("view-code").textContent.length > 100
    );
    await page.waitForFunction(
      () =>
        getComputedStyle(document.getElementById("view-code")).fontSize ===
        "17px"
    );
    assert.ok(
      /Fira Code/i.test(
        await page.evaluate(
          () => getComputedStyle(document.getElementById("view-code")).fontFamily
        )
      )
    );
    await page.locator("#feedback-fab").waitFor({ state: "visible" });
    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    await page.evaluate(() => window.ZzurvanaesFeedback.close());

    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.evaluate(() =>
      window.ZzurvanaesCodeFont.setCustom("Bad; } body { <script>")
    );
    const sanitized = await page.evaluate(() => ({
      state: window.ZzurvanaesCodeFont.get(),
      stored: JSON.parse(localStorage.getItem("zzurvanaes.codefont")),
      family: getComputedStyle(document.querySelector(".CodeMirror")).fontFamily,
    }));
    assert.equal(sanitized.state.custom, "Bad body script");
    assert.equal(sanitized.stored.custom, "Bad body script");
    assert.ok(!/[;{}<>]/.test(sanitized.state.custom));
    assert.ok(/monospace/.test(sanitized.family));

    await openFontDialog(page);
    await page.locator("#font-reset").click();
    await waitDataset(page, "codeFontSize", "14");
    await waitDataset(page, "codeFamily", "system");
    await waitStyle(page, ".CodeMirror", "fontSize", "14px");
    assert.equal(await storedFont(page), null);
    await closeFontDialog(page);

    /* ---------- 6. 自定义快捷键：捕获、冲突、保留、持久化与重置 ---------- */
    await page.evaluate((key) => localStorage.removeItem(key), SHORTCUTS_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await openShortcuts(page);
    assert.equal(await page.locator(".shortcut-row").count(), 4);
    assert.equal(
      (await textOf(page, '[data-shortcut-combo="run"]')).replace(/\s+/g, " "),
      "Ctrl + Enter"
    );
    assert.equal(
      (await textOf(page, '[data-shortcut-combo="save"]')).replace(/\s+/g, " "),
      "Ctrl + S"
    );
    assert.equal(await textOf(page, "#btn-run kbd"), "Ctrl+↵");

    await page.locator('[data-shortcut-edit="save"]').click();
    await waitText(page, "#shortcut-capture-hint", "Press the new combination…");
    assert.equal(
      await page.locator('[data-shortcut-edit="save"]').getAttribute("aria-pressed"),
      "true"
    );

    await sendKey(page, "k");
    await waitText(
      page,
      "#shortcut-error",
      "Use Ctrl or Alt with a letter, number or Enter."
    );
    await sendKey(page, "w", { ctrlKey: true });
    await waitText(
      page,
      "#shortcut-error",
      "The browser reserves that combination. Choose another."
    );
    await sendKey(page, "Enter", { ctrlKey: true });
    await waitText(
      page,
      "#shortcut-error",
      "Already used for “Run code”. Choose another combination."
    );
    await sendKey(page, "e", { ctrlKey: true });
    await page.waitForFunction(
      () => document.querySelector("#shortcut-capture-hint").hidden
    );
    await waitContains(page, "#toast", "Shortcut updated");
    assert.equal(
      (await textOf(page, '[data-shortcut-combo="save"]')).replace(/\s+/g, " "),
      "Ctrl + E"
    );
    assert.equal(
      await page.locator("#btn-save").getAttribute("aria-keyshortcuts"),
      "Control+E"
    );
    assert.deepEqual(await storedShortcuts(page), {
      run: "ctrl+enter",
      save: "ctrl+e",
      copy: "ctrl+shift+c",
      wrap: "alt+z",
    });

    await page.locator('[data-shortcut-edit="wrap"]').click();
    await sendKey(page, "w", { ctrlKey: true, altKey: true });
    await waitContains(page, "#toast", "Shortcut updated");
    assert.equal(
      (await textOf(page, '[data-shortcut-combo="wrap"]')).replace(/\s+/g, " "),
      "Ctrl + Alt + W"
    );
    assert.deepEqual(await storedShortcuts(page), {
      run: "ctrl+enter",
      save: "ctrl+e",
      copy: "ctrl+shift+c",
      wrap: "ctrl+alt+w",
    });

    await sendKey(page, "w", { ctrlKey: true, altKey: true });
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-pressed"),
      "false",
      "modal blocks shortcuts while open"
    );
    await closeShortcuts(page);

    await sendKey(page, "w", { ctrlKey: true, altKey: true });
    await waitContains(page, "#toast", "Word wrap enabled");
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-pressed"),
      "true"
    );
    await sendKey(page, "w", { ctrlKey: true, altKey: true });
    await waitContains(page, "#toast", "Word wrap disabled");
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-pressed"),
      "false"
    );

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    assert.equal(
      await page.locator("#btn-wrap").getAttribute("aria-keyshortcuts"),
      "Control+Alt+W"
    );
    assert.equal(
      await page.locator("#btn-save").getAttribute("aria-keyshortcuts"),
      "Control+E"
    );
    await openShortcuts(page);
    await waitText(page, '[data-shortcut-combo="save"]', "Ctrl + E");
    const savedCells = await page
      .locator('[data-shortcut-combo="save"] kbd')
      .allInnerTexts();
    assert.deepEqual(savedCells, ["Ctrl", "E"]);
    await page.locator("#shortcut-reset").click();
    await waitContains(page, "#toast", "Shortcuts reset");
    assert.deepEqual(await storedShortcuts(page), {
      run: "ctrl+enter",
      save: "ctrl+s",
      copy: "ctrl+shift+c",
      wrap: "alt+z",
    });
    await closeShortcuts(page);

    await sendKey(page, "z", { altKey: true });
    await waitContains(page, "#toast", "Word wrap enabled");
    await sendKey(page, "z", { altKey: true });
    await waitContains(page, "#toast", "Word wrap disabled");

    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          run: "ctrl+s",
          save: "ctrl+s",
          copy: "ctrl+shift+c",
          wrap: "alt+z",
        })
      );
    }, SHORTCUTS_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await openShortcuts(page);
    await waitText(page, '[data-shortcut-combo="run"]', "Ctrl + Enter");
    await closeShortcuts(page);

    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          run: "ctrl+enter",
          save: "ctrl+w",
          copy: "ctrl+shift+c",
          wrap: "alt+z",
        })
      );
    }, SHORTCUTS_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await openShortcuts(page);
    await waitText(page, '[data-shortcut-combo="save"]', "Ctrl + S");
    await page.locator("#shortcut-reset").click();
    await closeShortcuts(page);

    /* ---------- 7. 180 个模块与 1000 个库示例 ---------- */
    const catalog = await page.evaluate(() => {
      const items = window.ZzurvanaesModules.CATALOG;
      const categories = {};
      for (const item of items) {
        categories[item.category] = (categories[item.category] || 0) + 1;
      }
      return {
        packages: items.map((item) => item.pkg),
        categories,
      };
    });
    assert.equal(catalog.packages.length, MODULE_TOTAL);
    assert.equal(new Set(catalog.packages).size, MODULE_TOTAL);
    assert.deepEqual(catalog.categories, {
      data: 17,
      database: 4,
      dev: 25,
      files: 16,
      geo: 8,
      image: 11,
      math: 33,
      ml: 10,
      plot: 10,
      tools: 27,
      web: 19,
    });
    for (const pkg of ROUND12_PACKAGES) {
      assert.ok(catalog.packages.includes(pkg), `module ${pkg} present`);
    }

    await setLanguage(page, "zh-CN");
    await waitText(page, "#btn-modules", "模块");
    await page.locator("#btn-modules").click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    assert.equal(await page.locator(".module-row").count(), MODULE_TOTAL);
    assert.ok(
      (await textOf(page, "#modules-dialog .modules-intro")).includes(
        "180 个常用模块"
      )
    );
    await page
      .locator('#modules-dialog .dialog-actions [data-close="modules-dialog"]')
      .click();
    await page.locator("#modules-dialog").waitFor({ state: "hidden" });
    await setLanguage(page, "en");

    const firstPage = await getJson(mainContext, "/api/public/snippets");
    assert.equal(firstPage.total, PUBLIC_TOTAL);
    const tags = await getJson(mainContext, "/api/public/tags");
    assert.equal(tags.official_count, PUBLIC_TOTAL);
    const tagCounts = new Map(tags.tags.map((item) => [item.tag, item.count]));
    for (const [difficulty, count] of Object.entries(GROUP_COUNTS)) {
      assert.equal(tagCounts.get(difficulty), count, `${difficulty} count`);
    }
    const samples = [
      ["lib-simple-071-seq-stats-sales", "beginner"],
      ["lib-medium-066-lru-cache-browser", "intermediate"],
      ["lib-complex-066-astar-warehouse", "advanced"],
    ];
    for (const [publicId, difficulty] of samples) {
      const detail = await getJson(
        mainContext,
        "/api/public/snippets/" + publicId
      );
      assert.equal(detail.snippet.public_id, publicId);
      assert.equal(detail.snippet.tags[0], difficulty);
      assert.ok(detail.snippet.code.length > 100, `${publicId} code`);
      assert.ok(detail.snippet.description.trim().length > 0);
    }

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator("#feedback-fab").waitFor({ state: "visible" });
    await noOverflow(page, "library feedback fab");
    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    await page.evaluate(() => window.ZzurvanaesFeedback.close());

    const notFound = await page.goto(BASE + "/definitely-missing-round12", {
      waitUntil: "domcontentloaded",
    });
    assert.equal(notFound.status(), 404);
    await page.locator("#feedback-fab").waitFor({ state: "visible" });

    /* ---------- 8. 五语标签 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    const feedbackTitles = [
      ["zh-CN", "发送反馈"],
      ["zh-TW", "傳送意見回饋"],
      ["ja", "フィードバックを送る"],
      ["es", "Enviar comentarios"],
      ["en", "Send feedback"],
    ];
    for (const [language, title] of feedbackTitles) {
      await setLanguage(page, language);
      await waitText(page, "#feedback-title", title);
    }
    await page.evaluate(() => window.ZzurvanaesFeedback.close());

    await openFontDialog(page);
    const customLabels = [
      ["zh-CN", "自定义字体…"],
      ["zh-TW", "自訂字型…"],
      ["ja", "カスタムフォント…"],
      ["es", "Fuente personalizada…"],
      ["en", "Custom font…"],
    ];
    for (const [language, label] of customLabels) {
      await setLanguage(page, language);
      await waitText(page, '#font-family option[value="custom"]', label);
    }
    await closeFontDialog(page);

    /* ---------- 9. 390px：反馈、字体与快捷键对话框 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await noOverflow(page, "home 390px");

    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    const feedbackBox = await page.locator("#feedback-dialog").boundingBox();
    assert.ok(feedbackBox.width <= 390, `feedback width ${feedbackBox.width}`);
    assert.ok(feedbackBox.x >= 0, `feedback left ${feedbackBox.x}`);
    await noOverflow(page, "feedback 390px");
    await page.evaluate(() => window.ZzurvanaesFeedback.close());

    await openFontDialog(page);
    const fontBox = await page.locator("#font-dialog").boundingBox();
    assert.ok(fontBox.width <= 390, `font width ${fontBox.width}`);
    await page.selectOption("#font-family", "custom");
    await page.locator("#font-custom-field").waitFor({ state: "visible" });
    await noOverflow(page, "custom font 390px");
    await closeFontDialog(page);

    await openShortcuts(page);
    const shortcutBox = await page.locator("#shortcuts-dialog").boundingBox();
    assert.ok(shortcutBox.width <= 390, `shortcuts width ${shortcutBox.width}`);
    await noOverflow(page, "shortcuts 390px");
    await closeShortcuts(page);

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator("#feedback-fab").waitFor({ state: "visible" });
    await page.locator("#feedback-fab").click();
    await page.locator("#feedback-dialog[open]").waitFor({ state: "visible" });
    const libraryFeedbackBox = await page
      .locator("#feedback-dialog")
      .boundingBox();
    assert.ok(libraryFeedbackBox.width <= 390);
    await noOverflow(page, "library feedback 390px");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS round 12: 25 code-font choices with sanitized custom stacks, customizable shortcuts with capture/conflict/reserved/persistence/reset, validated anonymous and signed-in feedback with rate limiting, admin review with audit and XSS-safe rendering, site-wide feedback entry, 180 Python modules, 1000 curated library examples (1006 public), five-language labels, and 390px layout."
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