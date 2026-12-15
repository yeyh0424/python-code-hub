"use strict";

/*
 * 第十一轮代码版本历史回归：创建与修改快照、无变化不新增、20 个上限、
 * 摘要/完整代码、恢复保留可见性并生成新快照、仅作者可见、级联删除、
 * 五语文案、XSS 安全、恢复后编辑器同步与 390px 布局。
 * 使用临时数据库与独立端口 18113。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\revisions-part11.cjs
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
const PORT = 18113;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";

const INITIAL_CODE =
  'print("<img src=x onerror=window.__revXss=1>")\n' +
  "# filler line for revision history\n".repeat(24);
const UI_V2_CODE = 'print("ui-v2")\n';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-rev11-"));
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

async function api(pathname, { method = "GET", body, cookie, language, origin } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  if (language) headers["X-Zz-Language"] = language;
  if (origin) headers["Origin"] = origin;
  const response = await fetch(BASE + pathname, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = text;
  }
  return { status: response.status, data, headers: response.headers, text };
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

async function waitPage(page) {
  await page.locator(".CodeMirror").waitFor({ state: "visible" });
  await page.waitForFunction(() => window.Zzurvanaes !== undefined);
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

async function openCodes(page) {
  await page.locator("#user-menu summary").click();
  await page.locator("#btn-my-codes").click();
  await page.locator("#codes-dialog[open]").waitFor({ state: "visible" });
  await page.locator("#codes-list .code-item").first().waitFor();
}

async function closeCodes(page) {
  await page
    .locator('#codes-dialog [data-close="codes-dialog"]')
    .first()
    .click();
  await page.locator("#codes-dialog").waitFor({ state: "hidden" });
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

  /* ---------- 1. 账号与初始数据 ---------- */
  const register = async (username, password) => {
    const response = await api("/api/auth/register", {
      method: "POST",
      body: { username, password },
    });
    assert.equal(response.status, 201, `${username} register: ${response.text}`);
    return { response, cookie: sessionCookie(response) };
  };

  const alice = await register("rev_alice", "revision-pass-1");
  const bob = await register("rev_bob", "revision-pass-2");

  let created = await api("/api/snippets", {
    method: "POST",
    cookie: alice.cookie,
    body: {
      title: "API Revision v1",
      description: "first description",
      code: INITIAL_CODE,
      tags: ["alpha", "demo"],
    },
  });
  assert.equal(created.status, 201, created.text);
  const snippetId = created.data.snippet.id;

  /* ---------- 2. 创建快照与列表摘要 ---------- */
  let response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  assert.equal(response.status, 200, response.text);
  let revisions = response.data.revisions;
  assert.equal(revisions.length, 1, "initial revision created");
  let first = revisions[0];
  assert.equal(first.title, "API Revision v1");
  assert.equal(first.description, "first description");
  assert.deepEqual(first.tags, ["alpha", "demo"]);
  assert.equal(first.code_truncated, true, "long code truncated in list");
  assert.equal(first.code_excerpt.length, 500, "excerpt limited to 500 chars");
  assert.ok(first.code_excerpt.includes("__revXss"), "excerpt keeps leading code");
  assert.equal(first.code_length, INITIAL_CODE.length, "full code length");
  assert.ok(first.line_count >= 25, `line count ${first.line_count}`);
  assert.ok(first.created_at, "revision timestamp");

  const revisionId = first.id;
  response = await api(`/api/snippets/${snippetId}/revisions/${revisionId}`, {
    cookie: alice.cookie,
  });
  assert.equal(response.status, 200, response.text);
  assert.equal(response.data.revision.code, INITIAL_CODE, "full code endpoint");
  assert.equal(response.data.revision.snippet_id, snippetId);

  /* ---------- 3. 无变化不新增快照 ---------- */
  response = await api(`/api/snippets/${snippetId}`, {
    method: "PUT",
    cookie: alice.cookie,
    body: {
      title: "API Revision v1",
      description: "first description",
      code: INITIAL_CODE,
      tags: ["alpha", "demo"],
    },
  });
  assert.equal(response.status, 200, response.text);
  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  assert.equal(response.data.revisions.length, 1, "unchanged save adds no revision");

  /* ---------- 4. 修改、发布与恢复 ---------- */
  response = await api(`/api/snippets/${snippetId}`, {
    method: "PUT",
    cookie: alice.cookie,
    body: {
      title: "API Revision v2",
      description: "second description",
      code: 'print("api-v2")\n',
      tags: ["beta"],
    },
  });
  assert.equal(response.status, 200, response.text);
  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  assert.equal(response.data.revisions.length, 2, "changed save adds a revision");
  assert.equal(response.data.revisions[0].title, "API Revision v2");
  assert.equal(response.data.revisions[0].code_truncated, false);

  response = await api(`/api/snippets/${snippetId}/publish`, {
    method: "POST",
    cookie: alice.cookie,
  });
  assert.equal(response.status, 200, response.text);

  response = await api(`/api/snippets/${snippetId}`, {
    method: "PUT",
    cookie: alice.cookie,
    body: {
      title: "API Revision v2",
      description: "second description",
      code: 'print("api-v3")\n',
      tags: ["beta"],
    },
  });
  assert.equal(response.status, 200, response.text);

  response = await api(
    `/api/snippets/${snippetId}/revisions/${revisionId}/restore`,
    { method: "POST", cookie: alice.cookie }
  );
  assert.equal(response.status, 200, response.text);
  assert.equal(response.data.snippet.code, INITIAL_CODE, "restored full code");
  assert.equal(response.data.snippet.title, "API Revision v1", "restored title");
  assert.deepEqual(response.data.snippet.tags, ["alpha", "demo"]);
  assert.equal(response.data.snippet.is_public, true, "visibility preserved");
  assert.equal(response.data.revision_id, revisionId);

  response = await api(`/api/snippets/${snippetId}`, { cookie: alice.cookie });
  assert.equal(response.data.snippet.code, INITIAL_CODE);
  assert.equal(response.data.snippet.is_public, true, "restored snippet still public");

  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  revisions = response.data.revisions;
  assert.equal(revisions.length, 4, "restore creates a new revision");
  assert.equal(revisions[0].title, "API Revision v1");
  assert.equal(revisions[0].code_length, INITIAL_CODE.length);

  response = await api(
    `/api/snippets/${snippetId}/revisions/${revisionId}/restore`,
    { method: "POST", cookie: alice.cookie }
  );
  assert.equal(response.status, 200, response.text);
  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  assert.equal(
    response.data.revisions.length,
    4,
    "restoring identical content adds no revision"
  );

  /* ---------- 5. 权限、CSRF 与本地化错误 ---------- */
  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: bob.cookie,
  });
  assert.equal(response.status, 404, "other user cannot list");
  assert.equal(response.data.code, "snippet_not_found");
  response = await api(`/api/snippets/${snippetId}/revisions/${revisionId}`, {
    cookie: bob.cookie,
  });
  assert.equal(response.status, 404);
  assert.equal(response.data.code, "revision_not_found");
  response = await api(
    `/api/snippets/${snippetId}/revisions/${revisionId}/restore`,
    { method: "POST", cookie: bob.cookie }
  );
  assert.equal(response.status, 404, "other user cannot restore");
  response = await api(`/api/snippets/${snippetId}/revisions`);
  assert.equal(response.status, 401, "anonymous list rejected");

  response = await api(
    `/api/snippets/${snippetId}/revisions/${revisionId}/restore`,
    {
      method: "POST",
      cookie: alice.cookie,
      origin: "http://evil.example",
    }
  );
  assert.equal(response.status, 403, "cross-origin restore rejected");
  assert.equal(response.data.code, "csrf_rejected");

  response = await api(`/api/snippets/${snippetId}/revisions/999999`, {
    cookie: alice.cookie,
    language: "ja",
  });
  assert.equal(response.status, 404);
  assert.equal(response.data.code, "revision_not_found");
  assert.equal(response.data.detail, "その履歴バージョンは見つかりません。");

  /* ---------- 6. 20 个上限 ---------- */
  for (let i = 1; i <= 22; i += 1) {
    response = await api(`/api/snippets/${snippetId}`, {
      method: "PUT",
      cookie: alice.cookie,
      body: {
        title: "API Revision v2",
        description: "cap " + i,
        code: 'print("api-cap-' + i + '")\n',
        tags: ["beta"],
      },
    });
    assert.equal(response.status, 200, `cap update ${i}`);
  }
  response = await api(`/api/snippets/${snippetId}/revisions`, {
    cookie: alice.cookie,
  });
  revisions = response.data.revisions;
  assert.equal(revisions.length, 20, "revision cap is 20");
  assert.ok(
    revisions[0].code_excerpt.includes("api-cap-22"),
    "newest revision kept"
  );
  assert.ok(
    !revisions.some((item) => item.code_excerpt.includes("__revXss")),
    "oldest revisions trimmed"
  );
  for (let i = 1; i < revisions.length; i += 1) {
    assert.ok(revisions[i - 1].id > revisions[i].id, "revisions sorted newest first");
  }

  /* ---------- 7. 删除级联清理 ---------- */
  const cascade = await api("/api/snippets", {
    method: "POST",
    cookie: alice.cookie,
    body: { title: "Cascade Snippet", code: 'print("cascade")\n', tags: [] },
  });
  assert.equal(cascade.status, 201);
  const cascadeId = cascade.data.snippet.id;
  response = await api(`/api/snippets/${cascadeId}/revisions`, {
    cookie: alice.cookie,
  });
  assert.equal(response.data.revisions.length, 1);
  response = await api(`/api/snippets/${cascadeId}`, {
    method: "DELETE",
    cookie: alice.cookie,
  });
  assert.equal(response.status, 200, response.text);

  const dbCheck = spawnSync(
    PYTHON,
    [
      "-c",
      "import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(c.execute('SELECT COUNT(*) FROM snippet_revisions WHERE snippet_id=?',(int(sys.argv[2]),)).fetchone()[0])",
      path.join(dataDir, "zzurvanaes.db"),
      String(cascadeId),
    ],
    { encoding: "utf8" }
  );
  assert.equal(dbCheck.status, 0, dbCheck.stderr);
  assert.equal(dbCheck.stdout.trim(), "0", "deleted snippet cascades revisions");

  /* ---------- 8. 浏览器界面 ---------- */
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let context;
  try {
    context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const uiRegister = await context.request.post(BASE + "/api/auth/register", {
      data: { username: "rev_ui", password: "revision-pass-3" },
    });
    assert.equal(uiRegister.status(), 201);

    const uiCreate = await context.request.post(BASE + "/api/snippets", {
      data: {
        title: "UI Revision v1",
        description: '<img src=x onerror="window.__revDescXss=1">',
        code: INITIAL_CODE,
        tags: ["alpha"],
      },
    });
    assert.equal(uiCreate.status(), 201);
    const uiSnippetId = (await uiCreate.json()).snippet.id;

    let uiResponse = await context.request.put(
      BASE + "/api/snippets/" + uiSnippetId,
      {
        data: {
          title: "UI Revision v2",
          description: "second description",
          code: UI_V2_CODE,
          tags: ["beta"],
        },
      }
    );
    assert.equal(uiResponse.status(), 200);

    const page = await context.newPage();
    watch(page, "revisions");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await waitPage(page);

    const html = await (await context.request.get(BASE + "/")).text();
    assert.ok(html.includes(VERSION), "page uses new static version");
    assert.ok(html.includes('id="revisions-dialog"'), "dialog markup");
    assert.ok(html.includes('id="revisions-list"'), "revision list markup");
    assert.ok(html.includes('data-i18n="revisions.title"'), "i18n title markup");
    const cssSource = await (
      await context.request.get(BASE + `/static/css/style.css?v=${VERSION}`)
    ).text();
    assert.ok(cssSource.includes(".revisions-dialog"), "dialog styles");
    assert.ok(cssSource.includes(".revision-latest"), "latest badge styles");
    assert.ok(cssSource.includes(".revision-code"), "code styles");
    const accountSource = await (
      await context.request.get(BASE + `/static/js/account.js?v=${VERSION}`)
    ).text();
    assert.ok(accountSource.includes("openRevisionsDialog"), "dialog logic");
    assert.ok(accountSource.includes("restoreRevision"), "restore logic");
    assert.ok(accountSource.includes("revisionFullCache"), "full-code cache");

    await openCodes(page);
    const item = page.locator("#codes-list .code-item").first();
    assert.equal(await item.locator(".code-title").textContent(), "UI Revision v2");
    assert.equal(
      (await item.locator(".btn-versions").textContent()).trim(),
      "Versions"
    );

    await item.locator(".btn-versions").click();
    await page.locator("#revisions-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#revisions-list .revision-item").length === 2
    );
    assert.equal(
      await page.locator("#revisions-dialog-title").textContent(),
      "Version history"
    );
    const revisionItems = page.locator("#revisions-list .revision-item");
    assert.equal(
      (await revisionItems.first().locator(".revision-title").textContent()).trim(),
      "UI Revision v2"
    );
    assert.equal(
      (await revisionItems.nth(1).locator(".revision-title").textContent()).trim(),
      "UI Revision v1"
    );
    assert.equal(
      await page.locator("#revisions-list .revision-latest").count(),
      1,
      "single latest badge"
    );
    assert.equal(
      (await page.locator("#revisions-list .revision-latest").textContent()).trim(),
      "Latest"
    );
    const metaText = await revisionItems.first().locator(".revision-meta").textContent();
    assert.match(metaText, /characters/);
    assert.match(metaText, /lines/);

    await revisionItems.first().locator(".revision-summary").click();
    assert.ok(
      (await revisionItems.first().locator(".revision-code").textContent()).includes(
        "ui-v2"
      )
    );

    const oldRevision = revisionItems.nth(1);
    await oldRevision.locator(".revision-summary").click();
    assert.equal(await oldRevision.locator(".revision-note").isVisible(), true);
    assert.match(
      await oldRevision.locator(".revision-note").textContent(),
      /first 500 characters/
    );
    assert.equal(
      (await oldRevision.locator(".revision-code").textContent()).length,
      500,
      "excerpt length in UI"
    );
    assert.ok(
      (await oldRevision.locator(".revision-code").textContent()).includes("__revXss")
    );
    await oldRevision.locator(".revision-view").click();
    await page.waitForFunction(
      () =>
        (document.querySelector(
          "#revisions-list .revision-item:nth-child(2) .revision-code"
        ).textContent || "").length > 500
    );
    assert.equal(await oldRevision.locator(".revision-note").count(), 0);
    assert.equal(await oldRevision.locator(".revision-view").count(), 0);
    assert.equal(
      await page.evaluate(() => window.__revXss),
      undefined,
      "XSS payload rendered as text"
    );

    /* ---------- 9. 对话框打开时切换语言 ---------- */
    await setLanguage(page, "zh-CN");
    await waitText(page, "#revisions-dialog-title", "版本历史");
    assert.equal(
      (await page.locator(".revision-latest").textContent()).trim(),
      "最新"
    );
    assert.equal(
      (await page
        .locator("#revisions-list .revision-item")
        .nth(1)
        .locator(".revision-restore")
        .textContent()).trim(),
      "恢复此版本"
    );
    assert.ok(
      (await page
        .locator("#revisions-list .revision-item")
        .nth(1)
        .locator(".revision-code")
        .textContent()).includes("__revXss"),
      "full code survives language re-render"
    );

    await setLanguage(page, "ja");
    await waitText(page, "#revisions-dialog-title", "バージョン履歴");
    assert.equal(
      (await page.locator(".revision-restore").first().textContent()).trim(),
      "このバージョンを復元"
    );

    await setLanguage(page, "es");
    await waitText(page, "#revisions-dialog-title", "Historial de versiones");
    assert.equal(
      (await page.locator(".revision-restore").first().textContent()).trim(),
      "Restaurar esta versión"
    );

    await setLanguage(page, "en");
    await waitText(page, "#revisions-dialog-title", "Version history");
    assert.equal(
      await page
        .locator("#revisions-list .revision-entry")
        .nth(1)
        .evaluate((element) => element.open),
      true,
      "expanded revision survives language re-render"
    );

    /* ---------- 10. 恢复旧版本（未打开代码） ---------- */
    let dialogs = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      dialog.accept();
    });
    await oldRevision.locator(".revision-restore").click();
    await waitIncludes(page, "#toast", "Restored the version from");
    await waitIncludes(page, "#toast", "open the snippet");
    assert.equal(dialogs.length, 1, "single confirmation");
    assert.match(dialogs[0], /Restore the version from/);
    await page.waitForFunction(
      () => document.querySelectorAll("#revisions-list .revision-item").length === 3
    );
    assert.equal(
      (await page
        .locator("#revisions-list .revision-item")
        .first()
        .locator(".revision-title")
        .textContent()).trim(),
      "UI Revision v1"
    );
    await page
      .locator('#revisions-dialog [data-close="revisions-dialog"]')
      .first()
      .click();
    await page.locator("#revisions-dialog").waitFor({ state: "hidden" });
    assert.equal(await page.locator("#codes-dialog").isVisible(), true);
    await page.locator("#codes-list .code-title").first().waitFor();
    assert.equal(
      (await page.locator("#codes-list .code-title").first().textContent()).trim(),
      "UI Revision v1"
    );
    await closeCodes(page);

    /* ---------- 11. 打开代码后恢复并同步编辑器 ---------- */
    await openCodes(page);
    await page.locator("#codes-list .code-main").first().click();
    await page.locator("#codes-dialog").waitFor({ state: "hidden" });
    await page.waitForFunction(
      (expected) => window.Zzurvanaes.getCode() === expected,
      INITIAL_CODE
    );
    assert.equal(
      await page.evaluate(() => window.Zzurvanaes.getCode()),
      INITIAL_CODE,
      "loaded restored snippet"
    );

    await page.locator(".CodeMirror").click();
    await page.keyboard.press("Control+A");
    await page.keyboard.type('print("dirty-editor")');
    dialogs = [];
    await openCodes(page);
    await page.locator(".btn-versions").click();
    await page.locator("#revisions-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#revisions-list .revision-item").length === 3
    );
    const v2Item = page
      .locator("#revisions-list .revision-item")
      .filter({ hasText: "UI Revision v2" })
      .first();
    await v2Item.locator(".revision-summary").click();
    await v2Item.locator(".revision-restore").click();
    await waitIncludes(page, "#toast", "Restored the version from");
    await page.waitForFunction(
      () => document.querySelectorAll("#revisions-list .revision-item").length === 4
    );
    assert.equal(dialogs.length, 2, "dirty editor asks a second confirmation");
    assert.match(dialogs[0], /Restore the version from/);
    assert.match(dialogs[1], /unsaved changes/);
    assert.equal(
      await page.evaluate(() => window.Zzurvanaes.getCode()),
      UI_V2_CODE,
      "editor updated after restore"
    );
    assert.equal(await page.locator("#editor-tab").textContent(), "UI Revision v2");
    assert.equal(
      (await page
        .locator("#revisions-list .revision-item")
        .first()
        .locator(".revision-title")
        .textContent()).trim(),
      "UI Revision v2"
    );

    await page
      .locator('#revisions-dialog [data-close="revisions-dialog"]')
      .first()
      .click();
    await page.locator("#revisions-dialog").waitFor({ state: "hidden" });
    await closeCodes(page);

    /* ---------- 12. 390px 布局 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await waitPage(page);
    await noOverflow(page, "revisions 390px");
    await openCodes(page);
    await page.locator(".btn-versions").click();
    await page.locator("#revisions-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#revisions-list .revision-item").length === 4
    );
    const box = await page.locator("#revisions-dialog").boundingBox();
    assert.ok(box, "dialog box");
    assert.ok(box.width <= 390, `dialog width ${box.width}`);
    assert.ok(box.x >= 0, `dialog left ${box.x}`);
    assert.ok(box.y >= 0, `dialog top ${box.y}`);
    assert.ok(box.y + box.height <= 846, "dialog fits viewport height");
    await page.locator("#revisions-list .revision-summary").first().click();
    await noOverflow(page, "revisions dialog 390px");
    const dialogOverflow = await page.evaluate(() => {
      const dialog = document.querySelector("#revisions-dialog");
      return dialog.scrollWidth - dialog.clientWidth;
    });
    assert.ok(dialogOverflow <= 1, `dialog content overflow ${dialogOverflow}px`);
    await page
      .locator('#revisions-dialog [data-close="revisions-dialog"]')
      .first()
      .click();
    await page.locator("#revisions-dialog").waitFor({ state: "hidden" });
    await closeCodes(page);

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS revisions part 11: create/change snapshots, 20-version cap, excerpts and full code, restore with visibility preserved, owner-only access, cascade delete, five-language UI, XSS-safe rendering, editor sync and 390px dialog."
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
  console.error("SERVER LOG TAIL:", serverLog.slice(-3000));
  if (server && server.exitCode === null) server.kill();
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch (_) {
    // 忽略临时目录清理失败
  }
  process.exitCode = 1;
});