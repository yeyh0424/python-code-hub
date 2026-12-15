"use strict";

/*
 * 第五轮第 1 部分回归测试：管理员后台、注册管理、内容审核与数据库维护。
 * 使用临时数据库与独立端口 18099，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\admin-part1.cjs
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
const PORT = 18099;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const ADMIN_USERNAME = "admin_part1";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-admin1-"));
const credentialsPath = path.join(dataDir, "admin-credentials.txt");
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
  return spawnSync(PYTHON, ["manage.py", ...args], {
    cwd: PROJECT,
    env: { ...process.env, ZZ_DATA_DIR: dataDir },
    encoding: "utf8",
    timeout: 30000,
  });
}

function readCredentials() {
  const text = fs.readFileSync(credentialsPath, "utf8");
  const username = (text.match(/^Username:\s*(.+)$/m) || [])[1];
  const password = (text.match(/^Password:\s*(.+)$/m) || [])[1];
  assert.ok(username, "credential username missing");
  assert.ok(password, "credential password missing");
  return { username: username.trim(), password: password.trim(), text };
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

async function waitUrl(page, predicate, timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (predicate(new URL(page.url()))) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`URL did not match, last URL: ${page.url()}`);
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

async function register(context, username) {
  const result = await api(context, "POST", "/api/auth/register", {
    username,
    password: "Test-pass-2026",
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.user;
}

async function login(context, username, password) {
  return api(context, "POST", "/api/auth/login", { username, password });
}

(async () => {
  /* ---------- 0. 旧版数据库迁移、管理员 CLI 与一次性密码文件 ---------- */
  const legacySeed = spawnSync(
    PYTHON,
    [
      "-c",
      `
import os, sqlite3
from pathlib import Path
data = Path(os.environ["ZZ_DATA_DIR"])
data.mkdir(parents=True, exist_ok=True)
conn = sqlite3.connect(data / "zzurvanaes.db")
conn.executescript("""
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);
INSERT INTO users (username, password_hash, created_at)
VALUES ('legacy_user', 'legacy-placeholder', '2026-01-01T00:00:00+00:00');
""")
conn.commit()
conn.close()
`,
    ],
    {
      cwd: PROJECT,
      env: { ...process.env, ZZ_DATA_DIR: dataDir },
      encoding: "utf8",
      timeout: 30000,
    }
  );
  assert.equal(legacySeed.status, 0, legacySeed.stderr || legacySeed.stdout);

  const created = runManage(["create-admin", "--username", ADMIN_USERNAME]);
  assert.equal(created.status, 0, created.stderr || created.stdout);
  assert.ok(fs.existsSync(credentialsPath), "credentials file missing");
  const credentials = readCredentials();
  assert.equal(credentials.username, ADMIN_USERNAME);
  assert.ok(credentials.password.length >= 16);
  assert.ok(
    !String(created.stdout).includes(credentials.password),
    "CLI must not print the password"
  );
  assert.ok(
    !String(created.stderr).includes(credentials.password),
    "CLI must not print the password"
  );

  const listed = runManage(["list-admins"]);
  assert.equal(listed.status, 0, listed.stderr);
  assert.ok(String(listed.stdout).includes(ADMIN_USERNAME));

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

  let browser = null;
  const contexts = [];
  try {
    browser = await chromium.launch({ executablePath: EDGE, headless: true });
    const adminContext = await browser.newContext({ locale: "en-US" });
    const adminUiContext = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const userContext = await browser.newContext({ locale: "en-US" });
    const contentContext = await browser.newContext({ locale: "en-US" });
    const commentContext = await browser.newContext({ locale: "en-US" });
    const deleteContext = await browser.newContext({ locale: "en-US" });
    const afterContext = await browser.newContext({ locale: "en-US" });
    const anonContext = await browser.newContext({ locale: "en-US" });
    contexts.push(
      adminContext,
      adminUiContext,
      userContext,
      contentContext,
      commentContext,
      deleteContext,
      afterContext,
      anonContext
    );

    await register(userContext, "admin_target");
    await register(contentContext, "content_owner");
    await register(commentContext, "comment_owner");
    await register(deleteContext, "delete_target");

    const adminLogin = await login(
      adminContext,
      credentials.username,
      credentials.password
    );
    assert.equal(adminLogin.status, 200, JSON.stringify(adminLogin.body));
    assert.equal(adminLogin.body.user.role, "admin");

    /* ---------- 1. 权限、登录回流与导航入口 ---------- */
    const anonAdmin = await api(anonContext, "GET", "/api/admin/overview");
    assert.equal(anonAdmin.status, 401);
    assert.equal(anonAdmin.body.code, "login_required");

    const anonPageResponse = await anonContext.request.get(BASE + "/admin", {
      maxRedirects: 0,
    });
    assert.equal(anonPageResponse.status(), 303);
    assert.match(
      anonPageResponse.headers()["location"],
      /^\/\?login=1&next=%2Fadmin$/
    );
    const robots = await anonContext.request.get(BASE + "/robots.txt");
    assert.equal(robots.status(), 200);
    assert.ok((await robots.text()).includes("Disallow: /admin"));

    const deniedZh = await api(
      userContext,
      "GET",
      "/api/admin/overview",
      undefined,
      { "X-Zz-Language": "zh-CN" }
    );
    assert.equal(deniedZh.status, 403);
    assert.equal(deniedZh.body.code, "admin_required");
    assert.equal(deniedZh.body.detail, "需要管理员权限");

    const deniedEn = await api(
      userContext,
      "GET",
      "/api/admin/overview",
      undefined,
      { "X-Zz-Language": "en" }
    );
    assert.equal(deniedEn.body.detail, "Administrator access required.");

    const deniedPage = await userContext.request.get(BASE + "/admin");
    assert.equal(deniedPage.status(), 403);
    assert.equal(deniedPage.headers()["x-robots-tag"], "noindex, nofollow");
    assert.equal(deniedPage.headers()["cache-control"], "no-store");

    const userPage = await userContext.newPage();
    watch(userPage, "user-index");
    await userPage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await userPage.locator("#user-menu").waitFor({ state: "visible" });
    await userPage.locator("#user-menu summary").click();
    assert.equal(
      await userPage.locator("#btn-admin").evaluate((element) => element.hidden),
      true
    );

    const adminPage = await adminUiContext.newPage();
    watch(adminPage, "admin-ui");
    await adminPage.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
    await adminPage.locator("#auth-dialog").waitFor({ state: "visible" });
    assert.equal(new URL(adminPage.url()).pathname, "/");
    assert.equal(new URL(adminPage.url()).search, "");
    await adminPage.fill("#auth-username", credentials.username);
    await adminPage.fill("#auth-password", credentials.password);
    await adminPage.click("#auth-submit");
    await waitUrl(adminPage, (url) => url.pathname === "/admin");
    await adminPage.locator("#admin-app").waitFor({ state: "visible" });
    await waitContains(adminPage, "#admin-signed-in", ADMIN_USERNAME);

    const adminPageResponse = await adminPage.goto(BASE + "/admin");
    assert.equal(adminPageResponse.status(), 200);
    assert.equal(
      adminPageResponse.headers()["x-robots-tag"],
      "noindex, nofollow"
    );
    assert.equal(adminPageResponse.headers()["cache-control"], "no-store");
    const adminHtml = await adminPageResponse.text();
    assert.ok(adminHtml.includes("js/admin.js?v=" + VERSION));
    assert.ok(adminHtml.includes("css/style.css?v=" + VERSION));
    assert.ok(adminHtml.includes('name="robots" content="noindex,nofollow"'));
    await adminPage.locator("#admin-app").waitFor({ state: "visible" });
    assert.equal(await adminPage.locator(".admin-stat").count(), 13);
    assert.equal(await adminPage.locator(".admin-tab").count(), 7);

    await adminPage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await adminPage.locator("#user-menu").waitFor({ state: "visible" });
    await adminPage.locator("#user-menu summary").click();
    await adminPage.locator("#btn-admin").waitFor({ state: "visible" });
    assert.equal(
      await adminPage.locator("#btn-admin").evaluate((element) => element.hidden),
      false
    );
    assert.equal(
      await adminPage.locator("#btn-admin").getAttribute("href"),
      "/admin"
    );
    await adminPage.goto(BASE + "/admin");
    await adminPage.locator("#admin-app").waitFor({ state: "visible" });

    /* ---------- 2. 注册用户管理 ---------- */
    const overview = await api(adminContext, "GET", "/api/admin/overview");
    assert.equal(overview.status, 200);
    const overviewText = JSON.stringify(overview.body);
    assert.ok(!overviewText.includes("password_hash"));
    assert.ok(!overviewText.includes(credentials.password));
    assert.ok(overview.body.overview.users_total >= 4);
    assert.ok(overview.body.database.journal_mode);

    const legacySearch = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=legacy_user"
    );
    assert.equal(legacySearch.status, 200);
    assert.equal(legacySearch.body.total, 1);
    assert.equal(legacySearch.body.users[0].role, "user");
    assert.equal(legacySearch.body.users[0].status, "active");

    const usersSearch = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=admin_target"
    );
    assert.equal(usersSearch.status, 200);
    assert.equal(usersSearch.body.total, 1);
    const target = usersSearch.body.users[0];
    assert.equal(target.username, "admin_target");
    assert.equal(target.role, "user");
    assert.equal(target.status, "active");
    assert.ok("snippet_count" in target);
    const usersText = JSON.stringify(usersSearch.body);
    assert.ok(!usersText.includes("password_hash"));
    assert.ok(!usersText.includes("Test-pass-2026"));

    const disabled = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${target.id}/status`,
      { status: "disabled" }
    );
    assert.equal(disabled.status, 200);
    assert.equal(disabled.body.user.status, "disabled");

    const revoked = await api(userContext, "GET", "/api/me");
    assert.equal(revoked.status, 401);
    const blockedLogin = await login(
      userContext,
      "admin_target",
      "Test-pass-2026"
    );
    assert.equal(blockedLogin.status, 403);
    assert.equal(blockedLogin.body.code, "account_disabled");

    const enabled = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${target.id}/status`,
      { status: "active" }
    );
    assert.equal(enabled.status, 200);
    const restoredLogin = await login(
      userContext,
      "admin_target",
      "Test-pass-2026"
    );
    assert.equal(restoredLogin.status, 200);

    const promoted = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${target.id}/role`,
      { role: "admin" }
    );
    assert.equal(promoted.status, 200);
    assert.equal(promoted.body.user.role, "admin");
    const demoted = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${target.id}/role`,
      { role: "user" }
    );
    assert.equal(demoted.status, 200);
    assert.equal(demoted.body.user.role, "user");

    const adminId = overview.body.admin.id;
    const selfStatus = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${adminId}/status`,
      { status: "disabled" }
    );
    assert.equal(selfStatus.status, 400);
    assert.equal(selfStatus.body.code, "cannot_modify_self");
    const selfRole = await api(
      adminContext,
      "PATCH",
      `/api/admin/users/${adminId}/role`,
      { role: "user" }
    );
    assert.equal(selfRole.status, 400);
    assert.equal(selfRole.body.code, "cannot_modify_self");

    const deleteList = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=delete_target"
    );
    const deleteTarget = deleteList.body.users[0];
    assert.ok(deleteTarget);
    const wrongConfirm = await api(
      adminContext,
      "DELETE",
      `/api/admin/users/${deleteTarget.id}`,
      {
        password: credentials.password,
        confirm_username: "wrong-name",
      }
    );
    assert.equal(wrongConfirm.status, 400);
    assert.equal(wrongConfirm.body.code, "confirmation_mismatch");
    const wrongPassword = await api(
      adminContext,
      "DELETE",
      `/api/admin/users/${deleteTarget.id}`,
      {
        password: "definitely-wrong",
        confirm_username: "delete_target",
      }
    );
    assert.equal(wrongPassword.status, 400);
    assert.equal(wrongPassword.body.code, "password_incorrect");
    const deleted = await api(
      adminContext,
      "DELETE",
      `/api/admin/users/${deleteTarget.id}`,
      {
        password: credentials.password,
        confirm_username: "delete_target",
      }
    );
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.deleted.username, "delete_target");
    const deletedSearch = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=delete_target"
    );
    assert.equal(deletedSearch.body.total, 0);
    const deletedMe = await api(deleteContext, "GET", "/api/me");
    assert.equal(deletedMe.status, 401);

    /* ---------- 3. 代码与评论审核 ---------- */
    const snippetCreated = await api(contentContext, "POST", "/api/snippets", {
      title: "Moderation Snippet",
      code: 'print("moderation")\n',
      tags: ["moderation"],
    });
    assert.equal(snippetCreated.status, 201);
    const snippet = snippetCreated.body.snippet;
    const published = await api(
      contentContext,
      "POST",
      `/api/snippets/${snippet.id}/publish`
    );
    assert.equal(published.status, 200);
    const publicId = published.body.snippet.public_id;

    const comment = await api(
      commentContext,
      "POST",
      `/api/public/snippets/${publicId}/comments`,
      { body: "Moderation comment body" }
    );
    assert.equal(comment.status, 201, JSON.stringify(comment.body));

    const snippetSearch = await api(
      adminContext,
      "GET",
      "/api/admin/snippets?q=Moderation"
    );
    assert.equal(snippetSearch.status, 200);
    assert.equal(snippetSearch.body.total, 1);
    const adminSnippet = snippetSearch.body.snippets[0];
    assert.equal(adminSnippet.title, "Moderation Snippet");
    assert.equal(adminSnippet.is_public, true);
    const snippetText = JSON.stringify(snippetSearch.body);
    assert.ok(!snippetText.includes("password_hash"));

    const hidden = await api(
      adminContext,
      "PATCH",
      `/api/admin/snippets/${adminSnippet.id}/visibility`,
      { is_public: false }
    );
    assert.equal(hidden.status, 200);
    const hiddenShare = await api(anonContext, "GET", `/s/${publicId}`);
    assert.equal(hiddenShare.status, 404);
    const shown = await api(
      adminContext,
      "PATCH",
      `/api/admin/snippets/${adminSnippet.id}/visibility`,
      { is_public: true }
    );
    assert.equal(shown.status, 200);
    const shownShare = await api(anonContext, "GET", `/s/${publicId}`);
    assert.equal(shownShare.status, 200);

    const commentSearch = await api(
      adminContext,
      "GET",
      "/api/admin/comments?q=Moderation"
    );
    assert.equal(commentSearch.status, 200);
    assert.equal(commentSearch.body.total, 1);
    const adminComment = commentSearch.body.comments[0];
    assert.equal(adminComment.body, "Moderation comment body");
    assert.equal(adminComment.is_public, true);

    /* ---------- 4. 后台 UI：表格、语言切换与移动端 ---------- */
    await adminPage.locator("#admin-tab-snippets").click();
    await adminPage.locator("#admin-snippets-view table").waitFor();
    await waitContains(adminPage, "#admin-snippets-view", "Moderation Snippet");

    await adminPage.locator("#admin-tab-comments").click();
    await adminPage.locator("#admin-comments-view table").waitFor();
    await waitContains(adminPage, "#admin-comments-view", "Moderation comment body");

    await setLanguage(adminPage, "zh-CN");
    await waitText(adminPage, "#admin-tab-users", "注册用户");
    await waitText(adminPage, "#admin-tab-comments", "评论");
    await waitContains(adminPage, "#admin-signed-in", "当前管理员");
    await waitContains(adminPage, "#admin-comments-view", "删除");
    await setLanguage(adminPage, "en");

    await adminPage.locator("#admin-tab-users").click();
    await adminPage.locator("#admin-users-view table").waitFor();
    await adminPage.setViewportSize({ width: 390, height: 844 });
    await adminPage.locator("#admin-tab-overview").click();
    await noOverflow(adminPage, "admin-mobile-overview");
    await adminPage.locator("#admin-tab-users").click();
    await adminPage.locator("#admin-users-view table").waitFor();
    await noOverflow(adminPage, "admin-mobile-users");
    await adminPage.setViewportSize({ width: 1280, height: 900 });

    /* ---------- 5. 删除评论与代码 ---------- */
    const commentDeleted = await api(
      adminContext,
      "DELETE",
      `/api/admin/comments/${adminComment.id}`
    );
    assert.equal(commentDeleted.status, 200);
    const publicComments = await api(
      anonContext,
      "GET",
      `/api/public/snippets/${publicId}/comments`
    );
    assert.equal(publicComments.status, 200);
    assert.equal(publicComments.body.total, 0);

    const snippetDeleted = await api(
      adminContext,
      "DELETE",
      `/api/admin/snippets/${adminSnippet.id}`
    );
    assert.equal(snippetDeleted.status, 200);
    const goneShare = await api(anonContext, "GET", `/s/${publicId}`);
    assert.equal(goneShare.status, 404);
    const emptySnippets = await api(
      adminContext,
      "GET",
      "/api/admin/snippets?q=Moderation"
    );
    assert.equal(emptySnippets.body.total, 0);

    /* ---------- 6. 数据库备份、完整性、下载、VACUUM 与恢复 ---------- */
    const csrf = await api(
      adminContext,
      "POST",
      "/api/admin/database/backup",
      undefined,
      { Origin: "https://evil.example" }
    );
    assert.equal(csrf.status, 403);
    assert.equal(csrf.body.code, "csrf_rejected");

    const backup = await api(
      adminContext,
      "POST",
      "/api/admin/database/backup"
    );
    assert.equal(backup.status, 200, JSON.stringify(backup.body));
    const backupName = backup.body.backup.name;
    assert.match(backupName, /^zzurvanaes-manual-\d{8}-\d{6}-[0-9a-f]{6}\.db$/);
    const backupPath = path.join(dataDir, "backups", backupName);
    assert.ok(fs.existsSync(backupPath));

    const database = await api(adminContext, "GET", "/api/admin/database");
    assert.equal(database.status, 200);
    assert.ok(database.body.metrics.database_bytes > 0);
    assert.ok(database.body.metrics.page_count > 0);
    assert.ok(database.body.backups.some((item) => item.name === backupName));

    const integrity = await api(
      adminContext,
      "GET",
      "/api/admin/database/integrity"
    );
    assert.equal(integrity.status, 200);
    assert.equal(integrity.body.ok, true);
    assert.deepEqual(integrity.body.messages, ["ok"]);

    const wrongDownload = await api(
      adminContext,
      "POST",
      `/api/admin/database/backups/${encodeURIComponent(backupName)}/download`,
      { password: "definitely-wrong" }
    );
    assert.equal(wrongDownload.status, 400);
    assert.equal(wrongDownload.body.code, "password_incorrect");

    const download = await adminContext.request.post(
      `${BASE}/api/admin/database/backups/${encodeURIComponent(backupName)}/download`,
      { data: { password: credentials.password } }
    );
    assert.equal(download.status(), 200);
    const fileBody = await download.body();
    assert.ok(fileBody.length > 100);
    assert.equal(fileBody.subarray(0, 15).toString("utf8"), "SQLite format 3");

    const wrongVacuum = await api(
      adminContext,
      "POST",
      "/api/admin/database/vacuum",
      { password: "definitely-wrong" }
    );
    assert.equal(wrongVacuum.status, 400);
    assert.equal(wrongVacuum.body.code, "password_incorrect");
    const vacuum = await api(
      adminContext,
      "POST",
      "/api/admin/database/vacuum",
      { password: credentials.password }
    );
    assert.equal(vacuum.status, 200, JSON.stringify(vacuum.body));
    assert.ok(Array.isArray(vacuum.body.checkpoint));

    await adminPage.locator("#admin-tab-database").click();
    await adminPage.locator("#admin-database-view .admin-db-actions").waitFor();
    await waitContains(adminPage, "#admin-database-view", backupName);
    await adminPage.locator("#admin-database-view .admin-db-actions button").nth(1).click();
    await adminPage.locator(".admin-integrity.ok").waitFor();
    await waitContains(adminPage, ".admin-integrity.ok", "Integrity check passed");

    const preRestoreAudit = await api(
      adminContext,
      "GET",
      "/api/admin/audit"
    );
    assert.equal(preRestoreAudit.status, 200);
    const preRestoreActions = preRestoreAudit.body.entries.map(
      (entry) => entry.action
    );
    for (const expected of [
      "user.status",
      "user.role",
      "user.delete",
      "snippet.visibility",
      "snippet.delete",
      "comment.delete",
      "database.backup",
      "database.download",
      "database.vacuum",
    ]) {
      assert.ok(
        preRestoreActions.includes(expected),
        `pre-restore audit missing ${expected}`
      );
    }
    assert.ok(
      preRestoreAudit.body.entries.every(
        (entry) => !JSON.stringify(entry).includes(credentials.password)
      )
    );
    assert.ok(preRestoreAudit.body.entries[0].admin);

    await register(afterContext, "after_backup");
    const beforeRestore = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=after_backup"
    );
    assert.equal(beforeRestore.body.total, 1);

    const restore = await api(
      adminContext,
      "POST",
      "/api/admin/database/restore",
      { password: credentials.password, backup: backupName }
    );
    assert.equal(restore.status, 200, JSON.stringify(restore.body));
    assert.equal(restore.body.backup, backupName);
    assert.ok(restore.body.pre_restore);
    assert.ok(
      fs.existsSync(
        path.join(dataDir, "backups", restore.body.pre_restore.name)
      )
    );

    const afterRestoreSession = await api(adminContext, "GET", "/api/me");
    assert.equal(afterRestoreSession.status, 200);
    assert.equal(afterRestoreSession.body.user.role, "admin");
    const afterRestore = await api(
      adminContext,
      "GET",
      "/api/admin/users?q=after_backup"
    );
    assert.equal(afterRestore.body.total, 0);
    const afterMe = await api(afterContext, "GET", "/api/me");
    assert.equal(afterMe.status, 401);

    const postRestoreDb = await api(adminContext, "GET", "/api/admin/database");
    assert.equal(postRestoreDb.status, 200);
    assert.ok(
      postRestoreDb.body.backups.some(
        (item) => item.name === restore.body.pre_restore.name
      )
    );

    /* ---------- 7. 恢复后的审计日志 ---------- */
    const audit = await api(adminContext, "GET", "/api/admin/audit");
    assert.equal(audit.status, 200);
    const actions = audit.body.entries.map((entry) => entry.action);
    assert.ok(
      actions.includes("database.restore"),
      "audit missing database.restore after restore"
    );
    assert.ok(
      actions.includes("user.delete"),
      "backup contents should keep earlier audit entries"
    );
    assert.ok(
      audit.body.entries.every(
        (entry) => !JSON.stringify(entry).includes(credentials.password)
      )
    );
    assert.ok(audit.body.entries[0].admin);

    await adminPage.locator("#admin-tab-audit").click();
    await adminPage.locator("#admin-audit-view table").waitFor();
    await waitContains(adminPage, "#admin-audit-view", ADMIN_USERNAME);
    await waitContains(adminPage, "#admin-audit-view", "Restored backup");

    /* ---------- 8. CLI 最后管理员保护与密码重置 ---------- */
    const demote = runManage(["demote", ADMIN_USERNAME]);
    assert.notEqual(demote.status, 0);
    assert.match(String(demote.stderr), /last active administrator/i);
    const stillAdmin = await api(adminContext, "GET", "/api/admin/overview");
    assert.equal(stillAdmin.status, 200);

    const reset = runManage(["reset-admin-password", ADMIN_USERNAME]);
    assert.equal(reset.status, 0, reset.stderr);
    const newCredentials = readCredentials();
    assert.notEqual(newCredentials.password, credentials.password);
    assert.ok(
      !String(reset.stdout).includes(newCredentials.password),
      "reset CLI must not print the password"
    );

    const revokedAfterReset = await api(adminContext, "GET", "/api/me");
    assert.equal(revokedAfterReset.status, 401);
    const oldLogin = await login(
      adminContext,
      ADMIN_USERNAME,
      credentials.password
    );
    assert.equal(oldLogin.status, 401);
    assert.equal(oldLogin.body.code, "invalid_credentials");
    const newLogin = await login(
      adminContext,
      ADMIN_USERNAME,
      newCredentials.password
    );
    assert.equal(newLogin.status, 200);
    const finalOverview = await api(adminContext, "GET", "/api/admin/overview");
    assert.equal(finalOverview.status, 200);

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS admin part 1: role gate, login return, user status/role/delete, content moderation, comments, backups, download, restore, vacuum, audit, CLI, i18n and 390px layout."
    );
  } finally {
    for (const context of contexts) {
      await context.close().catch(() => {});
    }
    if (browser) await browser.close().catch(() => {});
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
  if (serverLog) console.error("SERVER LOG:\n" + serverLog.slice(-4000));
  if (errors.length) console.error("BROWSER ERRORS:", errors.join(" | "));
  if (server && server.exitCode === null) server.kill();
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch (_) {
    // 忽略临时目录清理失败
  }
  process.exitCode = 1;
});