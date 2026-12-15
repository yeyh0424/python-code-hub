"use strict";

/*
 * 代码库分级示例回归测试（第十三轮 C 起覆盖 1000 个库示例）：
 * 340/330/330 难度分布、双语标签、稳定公开 ID、重复种子幂等，
 * 以及 6 个原有官方示例不被影响。
 * 使用临时数据库与独立端口，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\library-round6.cjs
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
const PORT = 18106;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";

const OFFICIAL_IDS = [
  "mandelbrot-fractal",
  "game-of-life",
  "eight-queens",
  "dijkstra-grid",
  "monte-carlo-pi",
  "sudoku-solver",
];

const SAMPLE_IDS = {
  beginner: "lib-simple-001-temperature",
  intermediate: "lib-medium-001-caesar-cipher",
  advanced: "lib-complex-001-recursive-descent-calculator",
};

const NEW_SAMPLE_IDS = {
  beginner: "lib-simple-051-roman-numerals",
  intermediate: "lib-medium-051-rpn-evaluator",
  advanced: "lib-complex-051-regex-engine",
};

const SAMPLE_TITLES = {
  beginner: "温度转换：摄氏与华氏",
  intermediate: "凯撒密码：加密与解密",
  advanced: "递归下降计算器：词法与语法分析",
};

const DIFFICULTY_TAGS = ["beginner", "intermediate", "advanced"];
const GROUP_COUNTS = { beginner: 340, intermediate: 330, advanced: 330 };
const LIBRARY_TOTAL = 1000;
const PUBLIC_TOTAL = 1006;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-library6-"));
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

function runManage(command) {
  const result = spawnSync(PYTHON, ["manage.py", command], {
    cwd: PROJECT,
    env: { ...process.env, ZZ_DATA_DIR: dataDir, PYTHONIOENCODING: "utf-8" },
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

function parseOfficialSeed(output) {
  const match = output.match(
    /Official examples for 'zzurvanaes': 6 total, (\d+) created, (\d+) updated, (\d+) unchanged\./
  );
  assert.ok(match, "official seed summary: " + output);
  return {
    created: Number(match[1]),
    updated: Number(match[2]),
    unchanged: Number(match[3]),
  };
}

function parseLibrarySeed(output) {
  const match = output.match(
    new RegExp(
      `Library examples for 'zzurvanaes': ${LIBRARY_TOTAL} total, ` +
        "(\\d+) created, (\\d+) updated, (\\d+) unchanged\\."
    )
  );
  assert.ok(match, "library seed summary: " + output);
  return {
    created: Number(match[1]),
    updated: Number(match[2]),
    unchanged: Number(match[3]),
  };
}

function smokeRunOnePerDifficulty() {
  const source = [
    "import contextlib",
    "import io",
    "from library_medium import MEDIUM_EXAMPLES",
    "from library_complex import COMPLEX_EXAMPLES",
    "from library_simple import SIMPLE_EXAMPLES",
    "from library_round7_medium import MEDIUM_EXAMPLES_ROUND7",
    "from library_round7_complex import COMPLEX_EXAMPLES_ROUND7",
    "from library_round7_simple import SIMPLE_EXAMPLES_ROUND7",
    "from library_round12_simple import SIMPLE_EXAMPLES_ROUND12",
    "from library_round12_medium import MEDIUM_EXAMPLES_ROUND12",
    "from library_round12_complex import COMPLEX_EXAMPLES_ROUND12",
    "from library_round13_simple import SIMPLE_EXAMPLES_ROUND13",
    "from library_round13_medium import MEDIUM_EXAMPLES_ROUND13",
    "from library_round13_complex import COMPLEX_EXAMPLES_ROUND13",
    "samples = (",
    "    SIMPLE_EXAMPLES[0], MEDIUM_EXAMPLES[0], COMPLEX_EXAMPLES[0],",
    "    SIMPLE_EXAMPLES_ROUND7[0], MEDIUM_EXAMPLES_ROUND7[0],",
    "    COMPLEX_EXAMPLES_ROUND7[0], SIMPLE_EXAMPLES_ROUND12[0],",
    "    MEDIUM_EXAMPLES_ROUND12[0], COMPLEX_EXAMPLES_ROUND12[0],",
    "    SIMPLE_EXAMPLES_ROUND13[0], MEDIUM_EXAMPLES_ROUND13[0],",
    "    COMPLEX_EXAMPLES_ROUND13[0],",
    ")",
    "for example in samples:",
    "    buffer = io.StringIO()",
    "    with contextlib.redirect_stdout(buffer):",
    "        exec(compile(example['code'], example['official_key'], 'exec'), {})",
    "    assert buffer.getvalue().strip(), example['official_key']",
    "print('LIBRARY-SMOKE-OK')",
  ].join("\n");
  const result = spawnSync(PYTHON, ["-c", source], {
    cwd: PROJECT,
    env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    encoding: "utf8",
    timeout: 60000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.ok(result.stdout.includes("LIBRARY-SMOKE-OK"), result.stdout);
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

async function getJson(context, apiPath) {
  const response = await context.request.get(BASE + apiPath);
  assert.equal(response.status(), 200, apiPath);
  return response.json();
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

async function waitCards(page, count) {
  await page.waitForFunction(
    (expected) =>
      document.querySelectorAll(".snippet-card").length === expected,
    count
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

async function allPublic(context) {
  const first = await getJson(context, "/api/public/snippets");
  const total = first.total;
  assert.equal(first.page_size, 20);
  const snippets = [...first.snippets];
  let page = 1;
  while (snippets.length < total) {
    page += 1;
    assert.ok(page <= 80, "pagination did not terminate");
    const next = await getJson(
      context,
      `/api/public/snippets?page=${page}`
    );
    snippets.push(...next.snippets);
  }
  return { total, snippets };
}

(async () => {
  /* ---------- 1. 种子：原有 6 个官方示例 + 1000 个分级示例 ---------- */
  smokeRunOnePerDifficulty();

  assert.deepEqual(parseOfficialSeed(runManage("seed-examples")), {
    created: 6,
    updated: 0,
    unchanged: 0,
  });

  const firstLibrarySeed = runManage("seed-library");
  assert.deepEqual(parseLibrarySeed(firstLibrarySeed), {
    created: LIBRARY_TOTAL,
    updated: 0,
    unchanged: 0,
  });
  assert.ok(
    firstLibrarySeed.includes("Share URLs keep their stable public IDs."),
    firstLibrarySeed
  );

  assert.deepEqual(parseLibrarySeed(runManage("seed-library")), {
    created: 0,
    updated: 0,
    unchanged: LIBRARY_TOTAL,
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
    const page = await context.newPage();
    watch(page, "library6");

    /* ---------- 2. API：1006 条公开代码，1000 个唯一库条目 ---------- */
    const all = await allPublic(context);
    assert.equal(all.total, PUBLIC_TOTAL);
    assert.equal(all.snippets.length, PUBLIC_TOTAL);
    assert.equal(
      new Set(all.snippets.map((item) => item.public_id)).size,
      PUBLIC_TOTAL,
      "unique public ids"
    );

    const library = all.snippets.filter((item) =>
      item.public_id.startsWith("lib-")
    );
    assert.equal(library.length, LIBRARY_TOTAL);
    assert.equal(
      new Set(library.map((item) => item.title)).size,
      LIBRARY_TOTAL,
      "unique library titles"
    );

    for (const difficulty of DIFFICULTY_TAGS) {
      const group = library.filter((item) => item.tags.includes(difficulty));
      assert.equal(
        group.length,
        GROUP_COUNTS[difficulty],
        difficulty + " count"
      );
      for (const item of group) {
        assert.equal(item.tags[0], difficulty, item.public_id + " leading tag");
        assert.equal(item.is_official, true, item.public_id);
        assert.equal(item.author, "zzurvanaes", item.public_id);
        assert.ok(item.description.trim().length > 0, item.public_id);
      }
    }

    for (const difficulty of DIFFICULTY_TAGS) {
      const publicId = NEW_SAMPLE_IDS[difficulty];
      const detail = await getJson(
        context,
        "/api/public/snippets/" + publicId
      );
      assert.equal(detail.snippet.public_id, publicId);
      assert.equal(detail.snippet.tags[0], difficulty);
      assert.ok(detail.snippet.code.length > 200, publicId + " code");
    }

    for (const publicId of OFFICIAL_IDS) {
      const item = all.snippets.find((entry) => entry.public_id === publicId);
      assert.ok(item, "existing official example " + publicId);
      assert.equal(item.is_official, true);
      for (const difficulty of DIFFICULTY_TAGS) {
        assert.ok(
          !item.tags.includes(difficulty),
          `${publicId} must not gain difficulty tag ${difficulty}`
        );
      }
    }

    const tagsApi = await getJson(context, "/api/public/tags");
    assert.equal(tagsApi.official_count, PUBLIC_TOTAL);
    const tagCounts = new Map(
      tagsApi.tags.map((item) => [item.tag, item.count])
    );
    for (const difficulty of DIFFICULTY_TAGS) {
      assert.equal(
        tagCounts.get(difficulty),
        GROUP_COUNTS[difficulty],
        difficulty + " tag count"
      );
    }
    const originalAlgorithm = await getJson(
      context,
      "/api/public/snippets?official=1&tag=algorithm"
    );
    assert.equal(originalAlgorithm.total, 4, "original official tag count");
    assert.deepEqual(
      originalAlgorithm.snippets.map((item) => item.public_id),
      ["game-of-life", "eight-queens", "dijkstra-grid", "sudoku-solver"]
    );

    for (const difficulty of DIFFICULTY_TAGS) {
      const filtered = await getJson(
        context,
        "/api/public/snippets?tag=" + difficulty
      );
      assert.equal(
        filtered.total,
        GROUP_COUNTS[difficulty],
        difficulty + " filtered total"
      );
      assert.equal(filtered.snippets.length, 20);
      for (const item of filtered.snippets) {
        assert.ok(item.tags.includes(difficulty), item.public_id);
      }

      const officialFiltered = await getJson(
        context,
        "/api/public/snippets?official=1&tag=" + difficulty
      );
      assert.equal(
        officialFiltered.total,
        GROUP_COUNTS[difficulty],
        difficulty + " official total"
      );
    }

    const temperatureSearch = await getJson(
      context,
      "/api/public/snippets?q=" + encodeURIComponent("摄氏")
    );
    assert.ok(temperatureSearch.total >= 1);
    assert.ok(
      temperatureSearch.snippets.some(
        (item) => item.public_id === SAMPLE_IDS.beginner
      ),
      "temperature sample remains searchable"
    );

    const caesarSearch = await getJson(
      context,
      "/api/public/snippets?tag=intermediate&q=" +
        encodeURIComponent("凯撒")
    );
    assert.ok(caesarSearch.total >= 1);
    assert.ok(
      caesarSearch.snippets.some(
        (item) => item.public_id === SAMPLE_IDS.intermediate
      ),
      "caesar sample remains searchable"
    );

    const calculatorSearch = await getJson(
      context,
      "/api/public/snippets?tag=advanced&q=" +
        encodeURIComponent("词法与语法分析")
    );
    assert.ok(calculatorSearch.total >= 1);
    assert.ok(
      calculatorSearch.snippets.some(
        (item) => item.public_id === SAMPLE_IDS.advanced
      ),
      "calculator sample remains searchable"
    );

    /* ---------- 3. 示例详情与分享页 SEO ---------- */
    for (const difficulty of DIFFICULTY_TAGS) {
      const detail = (
        await getJson(
          context,
          "/api/public/snippets/" + SAMPLE_IDS[difficulty]
        )
      ).snippet;
      assert.equal(detail.title, SAMPLE_TITLES[difficulty]);
      assert.equal(detail.tags[0], difficulty);
      assert.equal(detail.is_official, true);
      assert.equal(detail.author, "zzurvanaes");
      assert.ok(detail.description.trim().length > 0);
      assert.ok(detail.code.trim().length > 200);

      const shareHtml = await (
        await context.request.get(BASE + "/s/" + SAMPLE_IDS[difficulty])
      ).text();
      const description = shareHtml.match(
        /<meta name="description" content="([^"]*)" \/>/
      );
      assert.ok(description, "share description meta " + difficulty);
      assert.equal(description[1], detail.description);
      assert.ok(
        shareHtml.includes("<title>" + detail.title + " · Zzurvanaes</title>"),
        "share title " + difficulty
      );
    }

    /* ---------- 4. 浏览/复制计数在重新种子后保持 ---------- */
    for (let i = 0; i < 2; i += 1) {
      const view = await context.request.post(
        BASE + `/api/public/snippets/${SAMPLE_IDS.beginner}/view`
      );
      assert.equal(view.status(), 200);
    }
    const copy = await context.request.post(
      BASE + `/api/public/snippets/${SAMPLE_IDS.beginner}/copy`
    );
    assert.equal(copy.status(), 200);

    const beforeReseed = (
      await getJson(context, "/api/public/snippets/" + SAMPLE_IDS.beginner)
    ).snippet;
    assert.equal(beforeReseed.views, 2);
    assert.equal(beforeReseed.copies, 1);

    assert.deepEqual(parseLibrarySeed(runManage("seed-library")), {
      created: 0,
      updated: 0,
      unchanged: LIBRARY_TOTAL,
    });

    const afterReseed = (
      await getJson(context, "/api/public/snippets/" + SAMPLE_IDS.beginner)
    ).snippet;
    assert.equal(afterReseed.public_id, beforeReseed.public_id);
    assert.equal(afterReseed.title, beforeReseed.title);
    assert.equal(afterReseed.description, beforeReseed.description);
    assert.equal(afterReseed.views, 2, "views preserved after library reseed");
    assert.equal(afterReseed.copies, 1, "copies preserved after library reseed");

    const afterCounts = await allPublic(context);
    assert.equal(afterCounts.total, PUBLIC_TOTAL);
    assert.equal(
      afterCounts.snippets.filter((item) => item.public_id.startsWith("lib-"))
        .length,
      LIBRARY_TOTAL
    );

    /* ---------- 5. 代码库：难度标签、分页与双语标签 ---------- */
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 20);
    await waitText(page, "#library-count", `Public snippets: ${PUBLIC_TOTAL}`);

    assert.equal(
      (await textOf(page, ".official-filter")).replace(/\s+/g, " "),
      `★ Official picks ${PUBLIC_TOTAL}`
    );
    assert.equal(await page.locator(".tag-filter-chip.difficulty").count(), 3);

    for (const difficulty of DIFFICULTY_TAGS) {
      const chip = page.locator(
        ".tag-filter-chip.difficulty-" + difficulty
      );
      assert.equal(await chip.count(), 1, difficulty + " filter chip");
      assert.equal(
        (await chip.innerText()).replace(/\s+/g, " "),
        `${difficulty[0].toUpperCase()}${difficulty.slice(1)} ${
          GROUP_COUNTS[difficulty]
        }`
      );
    }

    const firstCard = page.locator(".snippet-card").first();
    assert.equal(
      (await firstCard.locator(".card-title").innerText()).trim(),
      SAMPLE_TITLES.beginner
    );
    assert.equal(
      (await firstCard.locator(".tag.difficulty-beginner").innerText()).trim(),
      "Beginner"
    );
    const firstCardTags = await firstCard.locator(".card-tags").innerText();
    assert.ok(firstCardTags.includes("#numbers"), firstCardTags);
    assert.ok(firstCardTags.includes("#functions"), firstCardTags);
    assert.ok(!firstCardTags.includes("#beginner"), firstCardTags);

    await page.locator(".tag-filter-chip.difficulty-beginner").click();
    await page.waitForFunction(() => location.search.includes("tag=beginner"));
    await waitText(
      page,
      "#library-count",
      "Tagged “Beginner”: 340 public snippets"
    );
    await waitCards(page, 20);
    assert.equal(
      await page.locator(".snippet-card .tag.difficulty-beginner").count(),
      20
    );
    assert.equal(await textOf(page, "#page-info"), "Page 1 of 17");
    assert.ok(
      (await page.evaluate(() => location.search)).includes("tag=beginner")
    );

    await page.locator("#page-next").click();
    await page.waitForFunction(() => location.search.includes("page=2"));
    await waitCards(page, 20);
    await waitText(page, "#page-info", "Page 2 of 17");
    assert.equal(
      await page.locator(".snippet-card .tag.difficulty-beginner").count(),
      20
    );

    await setLanguage(page, "zh-CN");
    await waitText(
      page,
      "#library-count",
      "标签「简单」下共 340 段公开代码"
    );
    assert.equal(
      (await page.locator(".tag-filter-chip.difficulty-beginner").innerText())
        .replace(/\s+/g, " "),
      "简单 340"
    );
    assert.equal(
      (
        await page
          .locator(".snippet-card .tag.difficulty-beginner")
          .first()
          .innerText()
      ).trim(),
      "简单"
    );
    await setLanguage(page, "en");

    await page.goto(BASE + "/library?tag=advanced", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 20);
    await waitText(
      page,
      "#library-count",
      "Tagged “Advanced”: 330 public snippets"
    );
    assert.equal(
      await page.locator(".snippet-card .tag.difficulty-advanced").count(),
      20
    );
    assert.equal(
      (await page.locator(".snippet-card .tag.difficulty-advanced").first().innerText()).trim(),
      "Advanced"
    );

    /* ---------- 6. 分享页难度标签与中文文案 ---------- */
    await page.goto(BASE + "/s/" + SAMPLE_IDS.beginner, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(await page.locator("#view-tags .tag").count(), 4);
    assert.equal(
      (await textOf(page, "#view-tags .tag.difficulty-beginner")),
      "Beginner"
    );
    assert.ok(
      (await textOf(page, "#view-tags")).includes("#numbers"),
      "ordinary tags keep hash prefix"
    );

    await setLanguage(page, "zh-CN");
    await page.waitForFunction(
      () =>
        document
          .querySelector("#view-tags .tag.difficulty-beginner")
          ?.textContent.trim() === "简单"
    );
    assert.equal(
      await textOf(page, "#view-tags .tag.difficulty-beginner"),
      "简单"
    );
    await setLanguage(page, "en");

    await page.goto(BASE + "/s/" + SAMPLE_IDS.intermediate, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(
      await textOf(page, "#view-tags .tag.difficulty-intermediate"),
      "Intermediate"
    );

    await page.goto(BASE + "/s/" + SAMPLE_IDS.advanced, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(
      await textOf(page, "#view-tags .tag.difficulty-advanced"),
      "Advanced"
    );

    await page.goto(BASE + "/s/game-of-life", {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(await page.locator("#view-tags .tag.difficulty").count(), 0);
    assert.equal(await page.locator("#view-tags .tag").count(), 3);

    /* ---------- 7. 浅色主题、移动端与静态版本 ---------- */
    await page.goto(BASE + "/library?tag=beginner", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 20);
    await page.evaluate(() => window.ZzurvanaesTheme.apply("light", true));
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    const difficultyColor = await page
      .locator(".snippet-card .tag.difficulty-beginner")
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    assert.notEqual(difficultyColor, "rgba(0, 0, 0, 0)");
    await noOverflow(page, "library6-light");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/library?tag=intermediate", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitCards(page, 20);
    await noOverflow(page, "library6-mobile");

    await page.goto(BASE + "/s/" + SAMPLE_IDS.advanced, {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await noOverflow(page, "library6-share-mobile");

    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "home static asset version");
    const libraryHtml = await (
      await context.request.get(BASE + "/library")
    ).text();
    assert.ok(libraryHtml.includes(VERSION), "library static asset version");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS library round 7 C: 1000 curated examples in 340/330/330 difficulty groups plus the original six, idempotent seeding with stable public IDs and preserved counters, tag-filter API totals, localized Beginner/Intermediate/Advanced labels on cards, filters and share pages, Chinese/English switching, light theme, mobile layout, and static version."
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