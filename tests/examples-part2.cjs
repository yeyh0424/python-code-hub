"use strict";

/*
 * 第五轮第 2 部分回归测试：官方精选示例、简介字段、官方筛选与内容优化。
 * 使用临时数据库与独立端口，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\examples-part2.cjs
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
const PORT = 18100;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const USERNAME = "examples2_user";
const PASSWORD = "Test-pass-2026";
const COMMUNITY_TITLE = "质数筛法社区示例";
const COMMUNITY_DESCRIPTION = "埃拉托色尼筛法：快速列出质数的社区示例。";
const COMMUNITY_CODE = [
  "def primes(limit):",
  "    flags = [True] * (limit + 1)",
  "    flags[0] = flags[1] = False",
  "    for number in range(2, int(limit ** 0.5) + 1):",
  "        if flags[number]:",
  "            for multiple in range(number * number, limit + 1, number):",
  "                flags[multiple] = False",
  "    return [index for index, flag in enumerate(flags) if flag]",
  "",
  "print(primes(50))",
  "",
].join("\n");

const OFFICIAL_IDS = [
  "mandelbrot-fractal",
  "game-of-life",
  "eight-queens",
  "dijkstra-grid",
  "monte-carlo-pi",
  "sudoku-solver",
];

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-examples2-"));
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
  return result.stdout;
}

function parseSeed(output) {
  const match = output.match(
    /Official examples for 'zzurvanaes': 6 total, (\d+) created, (\d+) updated, (\d+) unchanged\./
  );
  assert.ok(match, "seed summary: " + output);
  return {
    created: Number(match[1]),
    updated: Number(match[2]),
    unchanged: Number(match[3]),
  };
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
  await page.evaluate(
    (value) => window.ZzurvanaesI18n.setLanguage(value),
    language
  );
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

async function getJson(context, apiPath) {
  const response = await context.request.get(BASE + apiPath);
  assert.equal(response.status(), 200, apiPath);
  return response.json();
}

(async () => {
  /* ---------- 1. 种子命令：首次创建、重复执行保持稳定 ---------- */
  const firstSeed = runSeed();
  assert.deepEqual(parseSeed(firstSeed), {
    created: 6,
    updated: 0,
    unchanged: 0,
  });
  assert.ok(firstSeed.includes("Share URLs keep their stable public IDs."));

  const secondSeed = runSeed();
  assert.deepEqual(parseSeed(secondSeed), {
    created: 0,
    updated: 0,
    unchanged: 6,
  });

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
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: BASE,
    });
    const page = await context.newPage();
    watch(page, "examples2");

    /* ---------- 2. 准备社区代码，读取官方数据 ---------- */
    const register = await context.request.post(BASE + "/api/auth/register", {
      data: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(register.status(), 201);

    const createdCommunity = await context.request.post(
      BASE + "/api/snippets",
      {
        data: {
          title: COMMUNITY_TITLE,
          description: COMMUNITY_DESCRIPTION,
          code: COMMUNITY_CODE,
          tags: ["community", "math"],
        },
      }
    );
    assert.equal(createdCommunity.status(), 201);
    const communityDraft = (await createdCommunity.json()).snippet;
    assert.equal(communityDraft.description, COMMUNITY_DESCRIPTION);

    const publishedCommunity = await context.request.post(
      BASE + `/api/snippets/${communityDraft.id}/publish`
    );
    assert.equal(publishedCommunity.status(), 200);
    const communityId = (await publishedCommunity.json()).snippet.public_id;

    const tagList = await getJson(context, "/api/public/tags");
    assert.equal(tagList.official_count, 6, "official count in tags API");

    const allPublic = await getJson(context, "/api/public/snippets");
    assert.equal(allPublic.total, 7);

    const officialList = await getJson(
      context,
      "/api/public/snippets?official=1"
    );
    assert.equal(officialList.total, 6);
    assert.equal(officialList.official, true);
    assert.deepEqual(
      officialList.snippets.map((item) => item.public_id),
      OFFICIAL_IDS
    );
    for (const item of officialList.snippets) {
      assert.equal(item.is_official, true, item.public_id);
      assert.equal(item.author, "zzurvanaes");
      assert.ok(item.description.trim().length > 0, item.public_id);
      assert.match(item.description, /[一-鿿]/, item.public_id);
    }

    const communityMeta = allPublic.snippets.find(
      (item) => item.public_id === communityId
    );
    assert.equal(communityMeta.is_official, false);
    assert.equal(communityMeta.description, COMMUNITY_DESCRIPTION);

    const mandelbrotDetail = await getJson(
      context,
      "/api/public/snippets/mandelbrot-fractal"
    );
    const mandelbrot = mandelbrotDetail.snippet;
    assert.equal(mandelbrot.is_official, true);
    assert.ok(mandelbrot.description.includes("24 万像素"));
    assert.deepEqual(mandelbrot.tags, [
      "numpy",
      "matplotlib",
      "fractal",
      "math",
    ]);

    /* ---------- 3. 简介参与搜索，官方筛选可组合 ---------- */
    const descriptionSearch = await getJson(
      context,
      "/api/public/snippets?q=" + encodeURIComponent("质数")
    );
    assert.equal(descriptionSearch.total, 1, "community description search");
    assert.equal(descriptionSearch.snippets[0].public_id, communityId);

    const officialSearch = await getJson(
      context,
      "/api/public/snippets?official=1&q=" + encodeURIComponent("分形")
    );
    assert.equal(officialSearch.total, 1);
    assert.equal(officialSearch.snippets[0].public_id, "mandelbrot-fractal");

    const officialTagged = await getJson(
      context,
      "/api/public/snippets?official=1&tag=algorithm"
    );
    assert.equal(officialTagged.total, 4);
    for (const item of officialTagged.snippets) {
      assert.ok(item.tags.includes("algorithm"), item.public_id);
    }

    const combined = await getJson(
      context,
      "/api/public/snippets?official=1&tag=algorithm&q=" +
        encodeURIComponent("数独")
    );
    assert.equal(combined.total, 1);
    assert.equal(combined.snippets[0].public_id, "sudoku-solver");

    /* ---------- 4. 浏览量/复制量在重新种子后保持 ---------- */
    for (let i = 0; i < 2; i += 1) {
      const view = await context.request.post(
        BASE + "/api/public/snippets/game-of-life/view"
      );
      assert.equal(view.status(), 200);
    }
    const copy = await context.request.post(
      BASE + "/api/public/snippets/game-of-life/copy"
    );
    assert.equal(copy.status(), 200);

    const beforeReseed = (
      await getJson(context, "/api/public/snippets/game-of-life")
    ).snippet;
    assert.equal(beforeReseed.views, 2);
    assert.equal(beforeReseed.copies, 1);

    const thirdSeed = runSeed();
    assert.deepEqual(parseSeed(thirdSeed), {
      created: 0,
      updated: 0,
      unchanged: 6,
    });

    const afterReseed = (
      await getJson(context, "/api/public/snippets/game-of-life")
    ).snippet;
    assert.equal(afterReseed.public_id, beforeReseed.public_id);
    assert.equal(afterReseed.description, beforeReseed.description);
    assert.equal(afterReseed.views, 2, "views preserved after reseed");
    assert.equal(afterReseed.copies, 1, "copies preserved after reseed");

    const officialAfterReseed = await getJson(
      context,
      "/api/public/snippets?official=1"
    );
    assert.deepEqual(
      officialAfterReseed.snippets.map((item) => item.public_id),
      OFFICIAL_IDS
    );

    /* ---------- 5. 分享页服务端 SEO 使用简介 ---------- */
    const shareHtml = await (
      await context.request.get(BASE + "/s/mandelbrot-fractal")
    ).text();
    const shareDescription = shareHtml.match(
      /<meta name="description" content="([^"]*)" \/>/
    );
    assert.ok(shareDescription, "share page description meta");
    assert.equal(shareDescription[1], mandelbrot.description);
    assert.ok(shareHtml.includes("<title>" + mandelbrot.title + " · Zzurvanaes</title>"));
    assert.ok(
      shareHtml.includes('<meta name="robots" content="index,follow" />')
    );

    const communityHtml = await (
      await context.request.get(BASE + "/s/" + communityId)
    ).text();
    const communityDescription = communityHtml.match(
      /<meta name="description" content="([^"]*)" \/>/
    );
    assert.ok(communityDescription, "community share description meta");
    assert.equal(communityDescription[1], COMMUNITY_DESCRIPTION);

    /* ---------- 6. 代码库：官方徽章、简介与官方筛选 ---------- */
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 7);
    await page.locator(".official-filter").waitFor({ state: "visible" });

    assert.equal(await page.locator("#sort-select option").count(), 4);
    assert.equal(await textOf(page, "#library-count"), "Public snippets: 7");
    assert.equal(
      (await textOf(page, ".official-filter")).replace(/\s+/g, " "),
      "★ Official picks 6"
    );
    assert.equal(await page.locator(".snippet-card .badge.official").count(), 6);
    assert.equal(await page.locator(".snippet-card .card-description").count(), 7);

    const communityCard = page
      .locator(".snippet-card")
      .filter({ hasText: COMMUNITY_TITLE })
      .first();
    assert.equal(
      (await communityCard.locator(".badge.official").count()) === 0,
      true
    );
    assert.equal(
      await communityCard.locator(".card-description").innerText(),
      COMMUNITY_DESCRIPTION
    );

    const mandelbrotCard = page
      .locator(".snippet-card")
      .filter({ hasText: "曼德博集合" })
      .first();
    assert.equal(
      await mandelbrotCard.locator(".badge.official").innerText(),
      "Official pick"
    );
    assert.equal(
      await mandelbrotCard.locator(".card-description").innerText(),
      mandelbrot.description
    );

    await page.locator(".official-filter").click();
    await page.waitForFunction(() => location.search.includes("official=1"));
    await waitText(page, "#library-count", "Official picks: 6 public snippets");
    await waitCards(page, 6);
    assert.equal(await page.locator(".snippet-card .badge.official").count(), 6);
    assert.equal(
      await page.locator(".official-filter").getAttribute("aria-pressed"),
      "true"
    );
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,follow"
    );
    assert.deepEqual(await cardTitles(page), [
      "曼德博集合：分形与复平面",
      "康威生命游戏：环形网格演化",
      "八皇后：位掩码回溯",
      "Dijkstra 最短路径：数字地形",
      "蒙特卡洛方法估计圆周率",
      "数独求解器：MRV + 位掩码",
    ]);

    await page.locator("#search-input").fill("数独");
    await page.locator("#search-form").evaluate((form) => form.requestSubmit());
    await waitText(
      page,
      "#library-count",
      "Search “数独” in official picks: 1 snippets"
    );
    await waitCards(page, 1);
    assert.equal((await cardTitles(page))[0], "数独求解器：MRV + 位掩码");

    await page.locator(".tag-filter-chip").filter({ hasText: "#algorithm" }).click();
    await page.waitForFunction(() => location.search.includes("tag=algorithm"));
    await waitText(
      page,
      "#library-count",
      "Search “数独” in official picks tagged “algorithm”: 1 snippets"
    );
    await waitCards(page, 1);
    assert.ok((await textOf(page, ".snippet-card .card-tags")).includes("#algorithm"));

    await page.locator("#search-input").fill("");
    await page.locator("#search-form").evaluate((form) => form.requestSubmit());
    await waitText(
      page,
      "#library-count",
      "Official picks tagged “algorithm”: 4 snippets"
    );
    await waitCards(page, 4);
    for (const tagsText of await page.locator(".card-tags").allTextContents()) {
      assert.ok(tagsText.includes("#algorithm"), tagsText);
    }

    await page.locator(".tag-filter-chip").filter({ hasText: "All" }).click();
    await page.waitForFunction(() => !location.search.includes("tag="));
    await waitText(page, "#library-count", "Official picks: 6 public snippets");
    await waitCards(page, 6);

    await page.locator(".official-filter").click();
    await page.waitForFunction(() => !location.search.includes("official="));
    await waitText(page, "#library-count", "Public snippets: 7");
    await waitCards(page, 7);

    await page.goto(BASE + "/library?official=1&q=zzz", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.locator("#snippet-grid .empty-state h3").waitFor();
    assert.equal(
      await textOf(page, "#snippet-grid .empty-state h3"),
      "No matching official picks"
    );
    await waitText(
      page,
      "#library-count",
      "Search “zzz” in official picks: 0 snippets"
    );
    await page
      .locator("#snippet-grid .empty-state button")
      .click();
    await page.waitForFunction(() => location.search === "");
    await waitText(page, "#library-count", "Public snippets: 7");
    await waitCards(page, 7);

    /* ---------- 7. 中文界面与官方精选文案 ---------- */
    await page.goto(BASE + "/library?official=1&tag=algorithm", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 4);
    await setLanguage(page, "zh-CN");
    await waitText(
      page,
      "#library-count",
      "官方精选 · 标签「algorithm」：4 段代码"
    );
    assert.equal(
      (await textOf(page, ".official-filter")).replace(/\s+/g, " "),
      "★ 官方精选 6"
    );
    assert.equal(
      await page.locator(".snippet-card .badge.official").first().innerText(),
      "官方精选"
    );
    assert.ok(
      (await textOf(page, ".card-description")).length > 0,
      "description visible in Chinese"
    );
    await setLanguage(page, "en");

    /* ---------- 8. 浅色主题与移动端布局 ---------- */
    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.theme")),
      "light"
    );
    const descriptionColor = await page
      .locator(".card-description")
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    assert.notEqual(descriptionColor, "rgba(0, 0, 0, 0)");
    await noOverflow(page, "examples2-library-light");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/library?official=1&tag=algorithm", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 4);
    await noOverflow(page, "examples2-library-mobile");

    /* ---------- 9. 分享页：官方徽章、简介与响应式 ---------- */
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(BASE + "/s/mandelbrot-fractal", {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await page.locator("#view-official-badge").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#view-official-badge"), "Official pick");
    assert.equal(await textOf(page, "#view-description"), mandelbrot.description);
    assert.equal(
      await metaContent(page, 'meta[name="description"]'),
      mandelbrot.description
    );
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "index,follow"
    );
    assert.equal(await page.locator("#view-tags .tag").count(), 4);

    await page.evaluate(() => window.ZzurvanaesTheme.apply("dark", true));
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark"
    );
    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    assert.equal(await page.locator("#view-description").isVisible(), true);
    const viewDescriptionColor = await page
      .locator("#view-description")
      .evaluate((element) => getComputedStyle(element).color);
    assert.notEqual(viewDescriptionColor, "rgba(0, 0, 0, 0)");

    await setLanguage(page, "zh-CN");
    await page.waitForFunction(
      () =>
        document.querySelector("#view-official-badge")?.textContent.trim() ===
        "官方精选"
    );
    assert.equal(await textOf(page, "#view-description"), mandelbrot.description);
    await setLanguage(page, "en");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await noOverflow(page, "examples2-share-mobile");

    await page.goto(BASE + "/s/" + communityId, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(await page.locator("#view-official-badge").isVisible(), false);
    assert.equal(await textOf(page, "#view-description"), COMMUNITY_DESCRIPTION);
    assert.equal(
      await metaContent(page, 'meta[name="description"]'),
      COMMUNITY_DESCRIPTION
    );
    await noOverflow(page, "examples2-community-mobile");

    /* ---------- 10. 保存对话框：简介往返与双语标签 ---------- */
    const SAVED_TITLE = "带简介的保存测试";
    const SAVED_DESCRIPTION = "这段简介会在保存后回到编辑器和分享页。";

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await page.locator("#btn-save").click();
    await page.locator("#save-dialog").waitFor({ state: "visible" });
    assert.equal(
      await page.locator("#save-description").getAttribute("maxlength"),
      "280"
    );
    await page.locator("#save-title").fill(SAVED_TITLE);
    await page.locator("#save-description").fill(SAVED_DESCRIPTION);
    await page.locator("#save-tags").fill("test, description");
    await page.locator("#save-submit").click();
    await page.locator("#save-dialog").waitFor({ state: "hidden" });

    await page.locator("#btn-save").click();
    await page.locator("#save-dialog").waitFor({ state: "visible" });
    assert.equal(await page.locator("#save-title").inputValue(), SAVED_TITLE);
    assert.equal(
      await page.locator("#save-description").inputValue(),
      SAVED_DESCRIPTION
    );

    await setLanguage(page, "zh-CN");
    await waitText(
      page,
      '.field span[data-i18n="save.descriptionLabel"]',
      "简介（可选）"
    );
    assert.equal(
      await page.locator("#save-description").getAttribute("placeholder"),
      "用一两句话介绍代码的用途和亮点"
    );
    await setLanguage(page, "en");
    await waitText(
      page,
      '.field span[data-i18n="save.descriptionLabel"]',
      "Description (optional)"
    );
    await page.keyboard.press("Escape");
    await page.locator("#save-dialog").waitFor({ state: "hidden" });

    const mySnippets = await getJson(context, "/api/snippets");
    const saved = mySnippets.snippets.find(
      (item) => item.title === SAVED_TITLE
    );
    assert.ok(saved, "saved snippet in API");
    assert.equal(saved.description, SAVED_DESCRIPTION);

    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "static asset version");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS examples part 2: idempotent seeding with stable public IDs, six complex official examples with descriptions, description search and SEO meta, official badge/filter with combined search+tag filtering, counters preserved across reseeds, bilingual and light-theme UI, mobile layout, and save-dialog description round-trip."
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