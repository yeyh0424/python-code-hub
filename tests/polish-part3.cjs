"use strict";

/*
 * 第三部分回归测试：排序、标签、浏览/复制统计、快捷入口、账户概览与修改密码。
 * 使用临时数据库与独立端口，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\polish-part3.cjs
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
const PORT = 18097;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const USERNAME = "polish3_user";
const PASSWORD = "Test-pass-2026";
const NEW_PASSWORD = "New-pass-2026";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-polish3-"));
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

async function waitIncludes(page, selector, expected, timeout = 20000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.includes(expected);
    },
    { selector, expected },
    { timeout }
  );
}

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function setLanguage(page, language) {
  await page.evaluate((value) => window.ZzurvanaesI18n.setLanguage(value), language);
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
}

async function metaContent(page, selector) {
  return page.locator(selector).first().getAttribute("content");
}

async function cardTitles(page) {
  return (await page.locator(".card-title").allTextContents()).map((item) =>
    item.trim()
  );
}

async function waitCards(page, count) {
  await page.waitForFunction(
    (expected) =>
      document.querySelectorAll(".snippet-card").length === expected,
    count
  );
}

async function getJson(context, path) {
  const response = await context.request.get(BASE + path);
  assert.equal(response.status(), 200, path);
  return response.json();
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
  let other;
  let verifier;
  try {
    context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: BASE,
    });
    const page = await context.newPage();
    watch(page, "polish3");

    /* ---------- 1. 准备数据：三个公开代码，带标签与不同热度 ---------- */
    const register = await context.request.post(BASE + "/api/auth/register", {
      data: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(register.status(), 201);

    const specs = [
      {
        key: "alpha",
        title: "Alpha Streams",
        tags: ["alpha", "python"],
        code: 'print("alpha")\nfor i in range(2):\n    print(i)\n',
      },
      {
        key: "beta",
        title: "Beta Bytes",
        tags: ["beta"],
        code: 'print("beta")\n',
      },
      {
        key: "gamma",
        title: "Gamma Graphs",
        tags: ["alpha", "data"],
        code: 'print("gamma")\n',
      },
    ];
    const snippets = {};

    for (const spec of specs) {
      const created = await context.request.post(BASE + "/api/snippets", {
        data: { title: spec.title, code: spec.code, tags: spec.tags },
      });
      assert.equal(created.status(), 201, spec.title);
      const snippet = (await created.json()).snippet;
      assert.deepEqual(snippet.tags, spec.tags);

      const published = await context.request.post(
        BASE + `/api/snippets/${snippet.id}/publish`
      );
      assert.equal(published.status(), 200);
      const publicSnippet = (await published.json()).snippet;
      assert.match(publicSnippet.public_id, /^[A-Za-z0-9_-]+$/);

      snippets[spec.key] = {
        ...spec,
        id: snippet.id,
        public_id: publicSnippet.public_id,
      };
    }

    const alphaId = snippets.alpha.public_id;
    const betaId = snippets.beta.public_id;
    const gammaId = snippets.gamma.public_id;

    async function countView(publicId, times) {
      for (let i = 0; i < times; i += 1) {
        const response = await context.request.post(
          BASE + `/api/public/snippets/${publicId}/view`
        );
        assert.equal(response.status(), 200);
      }
    }

    async function countCopy(publicId, times) {
      for (let i = 0; i < times; i += 1) {
        const response = await context.request.post(
          BASE + `/api/public/snippets/${publicId}/copy`
        );
        assert.equal(response.status(), 200);
      }
    }

    await countView(alphaId, 1);
    await countCopy(alphaId, 2);
    await countView(betaId, 5);

    /* ---------- 2. 标签校验与排序 API ---------- */
    const tooMany = await context.request.post(BASE + "/api/snippets", {
      data: {
        title: "Too many tags",
        code: "print(1)\n",
        tags: ["t1", "t2", "t3", "t4", "t5", "t6"],
      },
    });
    assert.equal(tooMany.status(), 400);
    assert.equal((await tooMany.json()).code, "too_many_tags");

    const badTag = await context.request.post(BASE + "/api/snippets", {
      data: {
        title: "Bad tag",
        code: "print(1)\n",
        tags: ["bad tag!"],
      },
    });
    assert.equal(badTag.status(), 400);
    assert.equal((await badTag.json()).code, "tag_invalid");

    const newest = await getJson(context, "/api/public/snippets?sort=newest");
    assert.equal(newest.total, 3);
    assert.equal(newest.sort, "newest");
    assert.equal(newest.snippets[0].public_id, gammaId, "newest first");
    assert.equal(newest.snippets.at(-1).public_id, alphaId, "newest last");

    const popular = await getJson(context, "/api/public/snippets?sort=popular");
    assert.equal(popular.snippets[0].public_id, alphaId, "popular first");

    const viewed = await getJson(context, "/api/public/snippets?sort=viewed");
    assert.equal(viewed.snippets[0].public_id, betaId, "most viewed first");
    assert.equal(viewed.snippets[0].views, 5);

    const copied = await getJson(context, "/api/public/snippets?sort=copied");
    assert.equal(copied.snippets[0].public_id, alphaId, "most copied first");
    assert.equal(copied.snippets[0].copies, 2);

    const tagged = await getJson(context, "/api/public/snippets?tag=alpha");
    assert.equal(tagged.total, 2);
    assert.equal(tagged.tag, "alpha");
    assert.deepEqual(
      new Set(tagged.snippets.map((item) => item.public_id)),
      new Set([alphaId, gammaId])
    );

    const hashedTag = await getJson(context, "/api/public/snippets?tag=%23alpha");
    assert.equal(hashedTag.total, 2, "leading # normalized");

    const searchTags = await getJson(
      context,
      "/api/public/snippets?q=alpha&tag=alpha"
    );
    assert.equal(searchTags.total, 2);

    const badTagQuery = await context.request.get(
      BASE + "/api/public/snippets?tag=bad%20tag!"
    );
    assert.equal(badTagQuery.status(), 400);
    assert.equal((await badTagQuery.json()).code, "tag_invalid");

    const tagList = await getJson(context, "/api/public/tags");
    const tagCounts = Object.fromEntries(
      tagList.tags.map((item) => [item.tag, item.count])
    );
    assert.equal(tagCounts.alpha, 2);
    assert.equal(tagCounts.python, 1);
    assert.equal(tagCounts.beta, 1);
    assert.equal(tagCounts.data, 1);

    const alphaDetail = await getJson(
      context,
      "/api/public/snippets/" + alphaId
    );
    assert.equal(alphaDetail.snippet.views, 1);
    assert.equal(alphaDetail.snippet.copies, 2);
    assert.deepEqual(alphaDetail.snippet.tags, ["alpha", "python"]);

    const missingView = await context.request.post(
      BASE + "/api/public/snippets/polish3-missing/view"
    );
    assert.equal(missingView.status(), 404);

    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "static asset version");

    /* ---------- 3. 代码库：排序、标签筛选、卡片统计 ---------- */
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 3);
    assert.deepEqual(await cardTitles(page), [
      "Gamma Graphs",
      "Beta Bytes",
      "Alpha Streams",
    ]);
    assert.equal(await page.locator("#sort-select").inputValue(), "newest");
    assert.equal(
      await page.locator("#sort-select option").count(),
      4,
      "four sort modes"
    );
    assert.equal(await textOf(page, ".tag-filter-chip"), "All");
    assert.equal(await page.locator(".tag-filter-chip").count(), 5);
    assert.ok(
      (await textOf(page, ".tag-filter")).includes("#alpha 2"),
      "tag counts"
    );
    assert.equal(await page.locator(".card-tags .tag").count() >= 3, true);
    assert.ok(
      (await textOf(page, ".snippet-card .card-stats")).includes("0 views"),
      "card stats"
    );

    await page.selectOption("#sort-select", "popular");
    await page.waitForFunction(() =>
      location.search.includes("sort=popular")
    );
    await page.waitForFunction(
      () => document.querySelector(".card-title")?.textContent.trim() === "Alpha Streams"
    );
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,follow"
    );
    assert.equal(await textOf(page, "#library-count"), "Public snippets: 3");

    await page
      .locator(".tag-filter-chip")
      .filter({ hasText: "#alpha" })
      .click();
    await page.waitForFunction(() => location.search.includes("tag=alpha"));
    await waitText(page, "#library-count", "Tagged “alpha”: 2 public snippets");
    await waitCards(page, 2);
    assert.deepEqual(new Set(await cardTitles(page)), new Set([
      "Alpha Streams",
      "Gamma Graphs",
    ]));
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,follow"
    );
    const visibleTags = await page.locator(".snippet-card .card-tags").allTextContents();
    for (const text of visibleTags) {
      assert.ok(text.includes("#alpha"), text);
    }

    await setLanguage(page, "zh-CN");
    await waitText(page, "#library-count", "标签「alpha」下共 2 段公开代码");
    assert.equal(await textOf(page, ".sort-picker span"), "排序");
    assert.equal(await textOf(page, ".tag-filter-chip"), "全部");
    await setLanguage(page, "en");

    await page
      .locator(".tag-filter-chip")
      .filter({ hasText: "All" })
      .click();
    await page.waitForFunction(() => !location.search.includes("tag="));
    await waitCards(page, 3);

    await page.goto(BASE + "/library?sort=viewed&tag=beta", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 1);
    assert.equal(await page.locator("#sort-select").inputValue(), "viewed");
    assert.equal((await cardTitles(page))[0], "Beta Bytes");
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,follow"
    );

    /* ---------- 4. 分享页：标签、统计与浏览/复制计数 ---------- */
    await page.goto(BASE + "/s/" + alphaId, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await waitText(page, "#view-stats", "2 views · 2 copies");
    assert.deepEqual(
      (await page.locator("#view-tags .tag").allTextContents()).map((item) =>
        item.trim()
      ),
      ["#alpha", "#python"]
    );
    assert.equal(await page.locator("#view-tags").isVisible(), true);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await page.waitForTimeout(700);
    assert.equal(await textOf(page, "#view-stats"), "2 views · 2 copies");

    await page.locator("#btn-copy-code").click();
    await waitText(page, "#toast", "Code copied");
    await waitText(page, "#view-stats", "2 views · 3 copies");

    const visitor = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    const visitorPage = await visitor.newPage();
    watch(visitorPage, "polish3-visitor");
    await visitorPage.goto(BASE + "/s/" + alphaId, {
      waitUntil: "domcontentloaded",
    });
    await visitorPage.locator("#snippet-view").waitFor({ state: "visible" });
    await waitText(visitorPage, "#view-stats", "3 views · 3 copies");
    await visitor.close();

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await waitText(page, "#view-stats", "3 views · 3 copies");
    await setLanguage(page, "zh-CN");
    await waitText(page, "#view-stats", "3 次浏览 · 3 次复制");
    await setLanguage(page, "en");

    /* ---------- 5. 快捷入口与快捷键对话框 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    const popularLink = page.locator('a.nav-link[href="/library?sort=popular"]');
    assert.equal((await popularLink.innerText()).trim(), "Popular");

    await page.locator("#btn-shortcuts").click();
    await page.locator("#shortcuts-dialog").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#shortcuts-dialog-title"), "Keyboard shortcuts");
    assert.equal(await page.locator(".shortcut-row").count(), 4);
    await page.keyboard.press("Escape");
    await page.locator("#shortcuts-dialog").waitFor({ state: "hidden" });

    await setLanguage(page, "zh-CN");
    await page.locator("#btn-shortcuts").click();
    await page.locator("#shortcuts-dialog").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#shortcuts-dialog-title"), "键盘快捷键");
    await page.keyboard.press("Escape");
    await setLanguage(page, "en");

    /* ---------- 6. 账户概览、修改密码与会话失效 ---------- */
    other = await browser.newContext({ locale: "en-US" });
    const otherLogin = await other.request.post(BASE + "/api/auth/login", {
      data: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(otherLogin.status(), 200);
    assert.equal((await other.request.get(BASE + "/api/me")).status(), 200);

    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.locator("#user-menu summary").click();
    await page.locator("#btn-account").click();
    await page.locator("#account-dialog").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#account-stats .stat-card").length === 4
    );

    const me = await getJson(context, "/api/me");
    const expectedStats = [
      me.stats.snippet_count,
      me.stats.public_count,
      me.stats.views,
      me.stats.copies,
    ].map(String);
    assert.deepEqual(
      (await page.locator("#account-stats .stat-card strong").allTextContents()).map(
        (item) => item.trim()
      ),
      expectedStats
    );
    assert.ok((await textOf(page, "#account-joined")).startsWith("Joined"));
    assert.equal(await page.locator("#account-error").isVisible(), false);

    await setLanguage(page, "zh-CN");
    assert.equal(await textOf(page, "#account-dialog-title"), "账户设置");
    assert.equal(await textOf(page, "#account-stats .stat-card span"), "保存代码");
    assert.ok((await textOf(page, "#account-joined")).startsWith("加入于"));
    await setLanguage(page, "en");

    async function fillPasswords(current, next, confirm) {
      await page.locator("#password-current").fill(current);
      await page.locator("#password-new").fill(next);
      await page.locator("#password-confirm").fill(confirm);
      await page.locator("#password-submit").click();
    }

    await fillPasswords("wrong-password-1", NEW_PASSWORD, NEW_PASSWORD);
    await waitIncludes(page, "#password-error", "Current password is incorrect.");

    await fillPasswords(PASSWORD, NEW_PASSWORD, "Other-pass-2026");
    await waitIncludes(page, "#password-error", "do not match");

    await fillPasswords(PASSWORD, NEW_PASSWORD, NEW_PASSWORD);
    await waitIncludes(page, "#toast", "Password updated");
    assert.equal(await page.locator("#password-current").inputValue(), "");
    assert.equal(await page.locator("#password-new").inputValue(), "");

    assert.equal((await context.request.get(BASE + "/api/me")).status(), 200);
    assert.equal((await other.request.get(BASE + "/api/me")).status(), 401);

    verifier = await browser.newContext({ locale: "en-US" });
    const oldLogin = await verifier.request.post(BASE + "/api/auth/login", {
      data: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(oldLogin.status(), 401);
    const newLogin = await verifier.request.post(BASE + "/api/auth/login", {
      data: { username: USERNAME, password: NEW_PASSWORD },
    });
    assert.equal(newLogin.status(), 200);
    await verifier.request.post(BASE + "/api/auth/logout");
    const loginError = await oldLogin.json();
    assert.equal(loginError.code, "invalid_credentials");

    await page.keyboard.press("Escape");
    await page.locator("#account-dialog").waitFor({ state: "hidden" });

    /* ---------- 7. 移动端与横向溢出 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/library?sort=popular&tag=alpha", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 2);
    await noOverflow(page, "polish3-library-mobile");

    await page.goto(BASE + "/s/" + alphaId, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await noOverflow(page, "polish3-share-mobile");

    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.locator("#btn-shortcuts").click();
    await page.locator("#shortcuts-dialog").waitFor({ state: "visible" });
    const dialogFits = await page.locator("#shortcuts-dialog").evaluate((dialog) => {
      const rect = dialog.getBoundingClientRect();
      return rect.left >= -1 && rect.right <= window.innerWidth + 1;
    });
    assert.ok(dialogFits, "shortcut dialog fits mobile viewport");
    await page.keyboard.press("Escape");
    await noOverflow(page, "polish3-index-mobile");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS polish part 3: tag validation and filtering, four sort modes with popularity counters, card/view tag and stats rendering, per-session view guard, copy counter, popular quick link, shortcuts dialog, account overview, password change with other-session invalidation, mobile layout."
    );
  } finally {
    for (const extra of [verifier, other]) {
      if (extra) await extra.close().catch(() => {});
    }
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