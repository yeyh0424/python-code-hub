"use strict";

/* ------------------------------------------------------------------ *
 * 配置与初始代码
 * ------------------------------------------------------------------ */
const DRAFT_KEY = "zzurvanaes.draft.v1";
const LEGACY_DRAFT_KEY = "zzurvanaes.code.v1";
const STDIN_KEY = "zzurvanaes.stdin.v1";
const STDIN_MAX_CHARS = 100_000;
const HISTORY_KEY = "zzurvanaes.history.v1";
const HISTORY_LIMIT = 10;
const HISTORY_OUTPUT_MAX = 20_000;
const HISTORY_CODE_MAX = 100_000;
const SHORTCUTS_KEY = "zzurvanaes.shortcuts.v1";
const SHORTCUT_ACTIONS = [
  {
    id: "run",
    labelKey: "editor.shortcutRun",
    defaultBinding: "ctrl+enter",
  },
  {
    id: "save",
    labelKey: "editor.shortcutSave",
    defaultBinding: "ctrl+s",
  },
  {
    id: "copy",
    labelKey: "editor.shortcutCopy",
    defaultBinding: "ctrl+shift+c",
  },
  {
    id: "wrap",
    labelKey: "editor.shortcutWrap",
    defaultBinding: "alt+z",
  },
];
const SHORTCUT_RESERVED = new Set([
  "ctrl+w",
  "ctrl+t",
  "ctrl+n",
  "ctrl+l",
  "ctrl+r",
  "ctrl+shift+r",
  "ctrl+shift+w",
  "ctrl+shift+t",
  "ctrl+shift+n",
  "alt+f4",
]);
const DRAFT_DELAY_MS = 600;
const RUN_TIMEOUT_MS = 20_000;

/* 测试可通过 window.__ZZ_TEST_TIMEOUTS__ 缩短超时；正常页面不设置该对象。 */
const TEST_TIMEOUTS = window.__ZZ_TEST_TIMEOUTS__ || {};
function timeoutSetting(name, fallback) {
  const value = Number(TEST_TIMEOUTS[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const PACKAGE_TIMEOUT_MS = timeoutSetting("packageMaxMs", 10 * 60_000);
const PACKAGE_STALL_MS = timeoutSetting("packageStallMs", 90_000);
const INIT_TIMEOUT_MS = timeoutSetting("initMaxMs", 5 * 60_000);
const INIT_STALL_MS = timeoutSetting("initStallMs", 90_000);
const MAX_OUTPUT_LINES = 4_000;

const ASSET_VERSION = (() => {
  const script =
    document.currentScript ||
    document.querySelector('script[src*="/static/js/app.js"]');
  if (!script) return "";
  try {
    return new URL(script.src, window.location.href).searchParams.get("v") || "";
  } catch (_) {
    return "";
  }
})();

const i18n = window.ZzurvanaesI18n;
const t = (key, params) => i18n.t(key, params);
const currentEditorTheme = () =>
  document.documentElement.dataset.theme === "light" ? "neo" : "material-darker";

const STARTER_CODE_ZH = `# 欢迎使用 Zzurvanaes · Python 在线编辑器
# 按 Ctrl + Enter 运行代码，结果显示在右侧

import sys

print("Hello, Python!")
print("运行环境:", sys.version.split()[0])

# 示例：生成斐波那契数列
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print("斐波那契数列:", list(fib(12)))

# 绘图示例（取消注释试试，首次加载需要几秒钟）
# import matplotlib.pyplot as plt
# xs = range(1, 21)
# plt.plot(xs, [x * x for x in xs])
# plt.title("Square Numbers")
# plt.xlabel("x")
# plt.ylabel("x^2")
# plt.show()
`;

const STARTER_CODE_TW = `# 歡迎使用 Zzurvanaes · Python 線上編輯器
# 按 Ctrl + Enter 執行程式碼，結果顯示在右側

import sys

print("Hello, Python!")
print("執行環境:", sys.version.split()[0])

# 範例：產生斐波那契數列
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print("斐波那契數列:", list(fib(12)))

# 繪圖範例（取消註解試試，首次載入需要幾秒鐘）
# import matplotlib.pyplot as plt
# xs = range(1, 21)
# plt.plot(xs, [x * x for x in xs])
# plt.title("Square Numbers")
# plt.xlabel("x")
# plt.ylabel("x^2")
# plt.show()
`;

const STARTER_CODE_EN = `# Welcome to Zzurvanaes · Python in your browser
# Press Ctrl + Enter to run; output appears on the right

import sys

print("Hello, Python!")
print("Runtime:", sys.version.split()[0])

# Example: generate Fibonacci numbers
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print("Fibonacci sequence:", list(fib(12)))

# Plotting example (uncomment to try; the first load takes a few seconds)
# import matplotlib.pyplot as plt
# xs = range(1, 21)
# plt.plot(xs, [x * x for x in xs])
# plt.title("Square Numbers")
# plt.xlabel("x")
# plt.ylabel("x^2")
# plt.show()
`;

/* 日本語・スペイン語のエディター素材。 */
const LOCALE_EDITOR = {
  ja: {
    starter: `# ようこそ Zzurvanaes へ · ブラウザで動く Python エディター
# Ctrl + Enter で実行できます。結果は右側に表示されます

import sys

print("こんにちは、Python！")
print("実行環境：", sys.version.split()[0])

# 例：フィボナッチ数列を生成
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print("フィボナッチ数列：", list(fib(12)))

# グラフの例（コメントを外して試せます。初回読み込みには数秒かかります）
# import matplotlib.pyplot as plt
# xs = range(1, 21)
# plt.plot(xs, [x * x for x in xs])
# plt.title("Square Numbers")
# plt.xlabel("x")
# plt.ylabel("x^2")
# plt.show()
`,
    examples: {
      hello: `# こんにちは、Python！
name = "世界"
print(f"こんにちは、{name}！")
print("このコードはブラウザ上で実行されています。")

# 文字を変えて Ctrl + Enter で実行
for i in range(3):
    print("あいさつ", i + 1)
`,
      fibonacci: `# フィボナッチ数列：最初の 15 項と隣り合う 2 項の比を出力
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

count = 15
values = list(fibonacci(count))
print(f"最初の {count} 項：{values}")

print("隣り合う項の比：")
for i in range(2, 8):
    previous, current = values[i - 1], values[i]
    print(f"{current} / {previous} = {current / previous:.4f}")
`,
      matplotlib: `# 正弦波：初回実行では matplotlib の読み込みに少し時間がかかります
import math
import matplotlib.pyplot as plt

xs = [i / 10 for i in range(0, 63)]
ys = [math.sin(x) for x in xs]

plt.figure(figsize=(6, 3.5))
plt.plot(xs, ys, color="#1f7fb8", linewidth=2, label="sin(x)")
plt.axhline(0, color="#888888", linewidth=0.8)
plt.title("Sine Wave")
plt.xlabel("x")
plt.ylabel("sin(x)")
plt.legend()
plt.tight_layout()
plt.show()

print("グラフを生成しました。出力エリアに表示されます。")
`,
      data: `# データ処理：都市ごとに注文金額を合計
orders = [
    {"city": "東京", "amount": 1280},
    {"city": "大阪", "amount": 960},
    {"city": "東京", "amount": 540},
    {"city": "名古屋", "amount": 720},
    {"city": "大阪", "amount": 410},
]

totals = {}
for order in orders:
    city = order["city"]
    totals[city] = totals.get(city, 0) + order["amount"]

print("金額の高い順：")
for city, total in sorted(totals.items(), key=lambda item: item[1], reverse=True):
    print(f"  {city}: {total}")

amount = sum(order["amount"] for order in orders)
print(f"注文数：{len(orders)}")
print(f"合計金額：{amount}")
print(f"1 件あたりの平均：{amount / len(orders):.1f}")
`,
    }
  },
  es: {
    starter: `# Bienvenido a Zzurvanaes · Python en tu navegador
# Pulsa Ctrl + Enter para ejecutar; la salida aparece a la derecha

import sys

print('¡Hola, Python!')
print('Entorno de ejecución:', sys.version.split()[0])

# Ejemplo: generar números de Fibonacci
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print('Secuencia de Fibonacci:', list(fib(12)))

# Ejemplo de gráfico (descomenta para probar; la primera carga tarda unos segundos)
# import matplotlib.pyplot as plt
# xs = range(1, 21)
# plt.plot(xs, [x * x for x in xs])
# plt.title('Square Numbers')
# plt.xlabel('x')
# plt.ylabel('x^2')
# plt.show()
`,
    examples: {
      hello: `# ¡Hola, Python!
name = 'mundo'
print(f'¡Hola, {name}!')
print('Este código se ejecuta directamente en tu navegador.')

# Cambia el texto y pulsa Ctrl + Enter para ejecutar
for i in range(3):
    print('Saludo', i + 1)
`,
      fibonacci: `# Secuencia de Fibonacci: imprime los primeros 15 términos y las razones entre términos vecinos
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

count = 15
values = list(fibonacci(count))
print(f'Primeros {count} términos: {values}')

print('Razones entre términos vecinos:')
for i in range(2, 8):
    previous, current = values[i - 1], values[i]
    print(f'{current} / {previous} = {current / previous:.4f}')
`,
      matplotlib: `# Onda senoidal: la primera ejecución carga matplotlib, así que puede tardar un momento
import math
import matplotlib.pyplot as plt

xs = [i / 10 for i in range(0, 63)]
ys = [math.sin(x) for x in xs]

plt.figure(figsize=(6, 3.5))
plt.plot(xs, ys, color='#1f7fb8', linewidth=2, label='sin(x)')
plt.axhline(0, color='#888888', linewidth=0.8)
plt.title('Sine Wave')
plt.xlabel('x')
plt.ylabel('sin(x)')
plt.legend()
plt.tight_layout()
plt.show()

print('Gráfico generado. La imagen aparece en el panel de salida.')
`,
      data: `# Procesamiento de datos: total de importes de pedidos por ciudad
orders = [
    {'city': 'Madrid', 'amount': 1280},
    {'city': 'Barcelona', 'amount': 960},
    {'city': 'Madrid', 'amount': 540},
    {'city': 'Valencia', 'amount': 720},
    {'city': 'Barcelona', 'amount': 410},
]

totals = {}
for order in orders:
    city = order['city']
    totals[city] = totals.get(city, 0) + order['amount']

print('Totales por ciudad (de mayor a menor):')
for city, total in sorted(totals.items(), key=lambda item: item[1], reverse=True):
    print(f'  {city}: {total}')

amount = sum(order['amount'] for order in orders)
print(f'Pedidos: {len(orders)}')
print(f'Total: {amount}')
print(f'Promedio: {amount / len(orders):.1f}')
`,
    }
  }
};

function starterCode() {
  const language = i18n.getLanguage();
  const localized = LOCALE_EDITOR[language];
  if (localized) return localized.starter;
  if (language === "en") return STARTER_CODE_EN;
  if (language === "zh-TW") return STARTER_CODE_TW;
  return STARTER_CODE_ZH;
}

const EXAMPLES = {
  hello: {
    labelKey: "editor.exampleHello",
    code: {
      "zh-CN": `# 你好，Python！
name = "世界"
print(f"你好，{name}！")
print("这段代码正在你的浏览器里运行。")

# 修改文字后按 Ctrl + Enter 运行
for i in range(3):
    print("第", i + 1, "次问候")
`,
      "zh-TW": `# 你好，Python！
name = "世界"
print(f"你好，{name}！")
print("這段程式碼正在你的瀏覽器裡執行。")

# 修改文字後按 Ctrl + Enter 執行
for i in range(3):
    print("第", i + 1, "次問候")
`,
      en: `# Hello, Python!
name = "world"
print(f"Hello, {name}!")
print("This code runs right in your browser.")

# Change the text, then press Ctrl + Enter to run
for i in range(3):
    print("Greeting", i + 1)
`,
    },
  },
  fibonacci: {
    labelKey: "editor.exampleFibonacci",
    code: {
      "zh-CN": `# 斐波那契数列：打印前 15 项与相邻两项的比值
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

count = 15
values = list(fibonacci(count))
print(f"前 {count} 项：{values}")

print("相邻两项的比值：")
for i in range(2, 8):
    previous, current = values[i - 1], values[i]
    print(f"{current} / {previous} = {current / previous:.4f}")
`,
      "zh-TW": `# 斐波那契數列：輸出前 15 項與相鄰兩項的比值
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

count = 15
values = list(fibonacci(count))
print(f"前 {count} 項：{values}")

print("相鄰兩項的比值：")
for i in range(2, 8):
    previous, current = values[i - 1], values[i]
    print(f"{current} / {previous} = {current / previous:.4f}")
`,
      en: `# Fibonacci: print the first 15 terms and ratios of neighbours
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

count = 15
values = list(fibonacci(count))
print(f"First {count} terms: {values}")

print("Ratios of neighbours:")
for i in range(2, 8):
    previous, current = values[i - 1], values[i]
    print(f"{current} / {previous} = {current / previous:.4f}")
`,
    },
  },
  matplotlib: {
    labelKey: "editor.exampleMatplotlib",
    code: {
      "zh-CN": `# 正弦曲线：首次运行需要加载 matplotlib，请稍候
import math
import matplotlib.pyplot as plt

xs = [i / 10 for i in range(0, 63)]
ys = [math.sin(x) for x in xs]

plt.figure(figsize=(6, 3.5))
plt.plot(xs, ys, color="#1f7fb8", linewidth=2, label="sin(x)")
plt.axhline(0, color="#888888", linewidth=0.8)
plt.title("Sine Wave")
plt.xlabel("x")
plt.ylabel("sin(x)")
plt.legend()
plt.tight_layout()
plt.show()

print("图表已生成，运行结果会显示在输出区。")
`,
      "zh-TW": `# 正弦曲線：首次執行需要載入 matplotlib，請稍候
import math
import matplotlib.pyplot as plt

xs = [i / 10 for i in range(0, 63)]
ys = [math.sin(x) for x in xs]

plt.figure(figsize=(6, 3.5))
plt.plot(xs, ys, color="#1f7fb8", linewidth=2, label="sin(x)")
plt.axhline(0, color="#888888", linewidth=0.8)
plt.title("Sine Wave")
plt.xlabel("x")
plt.ylabel("sin(x)")
plt.legend()
plt.tight_layout()
plt.show()

print("圖表已產生，執行結果會顯示在輸出區。")
`,
      en: `# Sine wave: the first run loads matplotlib, so it may take a moment
import math
import matplotlib.pyplot as plt

xs = [i / 10 for i in range(0, 63)]
ys = [math.sin(x) for x in xs]

plt.figure(figsize=(6, 3.5))
plt.plot(xs, ys, color="#1f7fb8", linewidth=2, label="sin(x)")
plt.axhline(0, color="#888888", linewidth=0.8)
plt.title("Sine Wave")
plt.xlabel("x")
plt.ylabel("sin(x)")
plt.legend()
plt.tight_layout()
plt.show()

print("Chart generated. The image appears in the output panel.")
`,
    },
  },
  data: {
    labelKey: "editor.exampleData",
    code: {
      "zh-CN": `# 数据处理：按城市汇总订单金额
orders = [
    {"city": "上海", "amount": 1280},
    {"city": "北京", "amount": 960},
    {"city": "上海", "amount": 540},
    {"city": "深圳", "amount": 720},
    {"city": "北京", "amount": 410},
]

totals = {}
for order in orders:
    city = order["city"]
    totals[city] = totals.get(city, 0) + order["amount"]

print("按金额从高到低：")
for city, total in sorted(totals.items(), key=lambda item: item[1], reverse=True):
    print(f"  {city}: {total}")

amount = sum(order["amount"] for order in orders)
print(f"订单数：{len(orders)}")
print(f"总金额：{amount}")
print(f"平均每单：{amount / len(orders):.1f}")
`,
      "zh-TW": `# 資料處理：按城市彙總訂單金額
orders = [
    {"city": "上海", "amount": 1280},
    {"city": "北京", "amount": 960},
    {"city": "上海", "amount": 540},
    {"city": "深圳", "amount": 720},
    {"city": "北京", "amount": 410},
]

totals = {}
for order in orders:
    city = order["city"]
    totals[city] = totals.get(city, 0) + order["amount"]

print("按金額從高到低：")
for city, total in sorted(totals.items(), key=lambda item: item[1], reverse=True):
    print(f"  {city}: {total}")

amount = sum(order["amount"] for order in orders)
print(f"訂單數：{len(orders)}")
print(f"總金額：{amount}")
print(f"平均每單：{amount / len(orders):.1f}")
`,
      en: `# Data processing: total order amounts by city
orders = [
    {"city": "Shanghai", "amount": 1280},
    {"city": "Beijing", "amount": 960},
    {"city": "Shanghai", "amount": 540},
    {"city": "Shenzhen", "amount": 720},
    {"city": "Beijing", "amount": 410},
]

totals = {}
for order in orders:
    city = order["city"]
    totals[city] = totals.get(city, 0) + order["amount"]

print("Totals by city (highest first):")
for city, total in sorted(totals.items(), key=lambda item: item[1], reverse=True):
    print(f"  {city}: {total}")

amount = sum(order["amount"] for order in orders)
print(f"Orders: {len(orders)}")
print(f"Total: {amount}")
print(f"Average: {amount / len(orders):.1f}")
`,
    },
  },
};

for (const [language, locale] of Object.entries(LOCALE_EDITOR)) {
  for (const [id, code] of Object.entries(locale.examples)) {
    if (EXAMPLES[id]) EXAMPLES[id].code[language] = code;
  }
}

const $ = (id) => document.getElementById(id);
const statusEl = $("kernel-status");
const runBtn = $("btn-run");
const outputEl = $("output");
const figuresEl = $("figures");
const draftBanner = $("draft-banner");
const draftBannerText = $("draft-banner-text");
const draftStatusEl = $("draft-status");
const exampleSelect = $("example-select");
const copyBtn = $("btn-copy-code");
const downloadBtn = $("btn-download");
const stdinBtn = $("btn-stdin");
const stdinDialog = $("stdin-dialog");
const stdinText = $("stdin-text");
const stdinBadge = $("stdin-badge");
const stdinCount = $("stdin-count");
const historyBtn = $("btn-history");
const historyDialog = $("history-dialog");
const historyBadge = $("history-badge");
const historyEmpty = $("history-empty");
const historyList = $("history-list");
const historyClearBtn = $("btn-history-clear");
const workspaceEl = document.querySelector(".workspace");
const splitHandle = $("split-handle");
const wrapBtn = $("btn-wrap");
const focusBtn = $("btn-focus");
const editorPositionEl = $("editor-position");
const editorSelectionEl = $("editor-selection");
const editorCountsEl = $("editor-counts");
const editorWrapStateEl = $("editor-wrap-state");
const focusIndicator = $("focus-indicator");

let editor = null;
let draftTimer = null;
let dirty = false;
let pendingDraft = null;
let draftStatusState = null;
let outputTruncated = false;

/* ------------------------------------------------------------------ *
 * 输出区
 * ------------------------------------------------------------------ */
function appendLine(kind, text, i18nMeta) {
  if (outputTruncated) return;

  let clean = String(text ?? "").replace(/\n$/, "");
  if (i18nMeta) clean = t(i18nMeta.key, i18nMeta.params);
  if (!clean) return;

  if (outputEl.childElementCount >= MAX_OUTPUT_LINES) {
    outputTruncated = true;
    const notice = document.createElement("div");
    notice.className = "line sys";
    notice.dataset.i18nKey = "output.truncated";
    notice.textContent = t("output.truncated");
    outputEl.appendChild(notice);
    outputEl.scrollTop = outputEl.scrollHeight;
    return;
  }

  const nearBottom =
    outputEl.scrollHeight - outputEl.scrollTop - outputEl.clientHeight < 80;

  const line = document.createElement("div");
  line.className = "line " + kind;
  if (i18nMeta) {
    line.dataset.i18nKey = i18nMeta.key;
    if (i18nMeta.params) {
      line.dataset.i18nParams = JSON.stringify(i18nMeta.params);
    }
  }
  line.textContent = clean;
  outputEl.appendChild(line);

  if (nearBottom) outputEl.scrollTop = outputEl.scrollHeight;
}

function refreshTranslatedLines() {
  outputEl.querySelectorAll(".line[data-i18n-key]").forEach((line) => {
    let params = {};
    if (line.dataset.i18nParams) {
      try {
        params = JSON.parse(line.dataset.i18nParams);
      } catch (_) {
        params = {};
      }
    }
    line.textContent = t(line.dataset.i18nKey, params);
  });
}

function clearFigures() {
  figuresEl.replaceChildren();
  figuresEl.classList.remove("has-images");
}

function addImages(images) {
  for (const data of images) {
    const img = document.createElement("img");
    img.src = "data:image/png;base64," + data;
    img.alt = t("editor.figureAlt");
    figuresEl.appendChild(img);
  }
  if (images.length) figuresEl.classList.add("has-images");
}

function timeLabel() {
  return new Date().toLocaleTimeString(i18n.getLanguage(), { hour12: false });
}

/* ------------------------------------------------------------------ *
 * 分栏、专注模式、自动换行与状态栏
 * ------------------------------------------------------------------ */
const SPLIT_KEY = "zzurvanaes.editor.split.v1";
const WRAP_KEY = "zzurvanaes.editor.wrap.v1";
const DEFAULT_SPLIT_PERCENT = 56;
const MIN_SPLIT_PERCENT = 35;
const MAX_SPLIT_PERCENT = 72;

let splitPercent = readStoredNumber(SPLIT_KEY, DEFAULT_SPLIT_PERCENT);
let wrapEnabled = readStoredBoolean(WRAP_KEY, false);
let focusMode = false;
let splitDrag = null;
let statusFrame = 0;
let refreshFrame = 0;

function readStoredNumber(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = Number.parseFloat(raw);
    if (!Number.isFinite(value)) return fallback;
    return Math.min(MAX_SPLIT_PERCENT, Math.max(MIN_SPLIT_PERCENT, value));
  } catch (_) {
    return fallback;
  }
}

function readStoredBoolean(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "1" || raw === "true";
  } catch (_) {
    return fallback;
  }
}

function writeStoredValue(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (_) {
    // localStorage 不可用时只在本次会话生效
  }
}

function scheduleEditorRefresh() {
  if (!editor || refreshFrame) return;
  refreshFrame = window.requestAnimationFrame(() => {
    refreshFrame = 0;
    if (editor) editor.refresh();
  });
}

function scheduleEditorStatus() {
  if (statusFrame) return;
  statusFrame = window.requestAnimationFrame(() => {
    statusFrame = 0;
    updateEditorStatus();
  });
}

function refreshSplitAria() {
  if (!splitHandle) return;
  const rounded = Math.round(splitPercent);
  splitHandle.setAttribute("aria-valuenow", String(rounded));
  splitHandle.setAttribute("aria-valuetext", t("editor.splitValue", {
    percent: rounded,
  }));
}

function applySplit(percent, persist) {
  const clamped = Math.min(
    MAX_SPLIT_PERCENT,
    Math.max(MIN_SPLIT_PERCENT, percent)
  );
  splitPercent = Math.round(clamped * 10) / 10;
  if (workspaceEl) {
    workspaceEl.style.setProperty("--editor-share", splitPercent + "%");
  }
  refreshSplitAria();
  if (persist) writeStoredValue(SPLIT_KEY, String(splitPercent));
  scheduleEditorRefresh();
}

function splitPointerDown(event) {
  if (!workspaceEl || !splitHandle) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (window.matchMedia("(max-width: 960px)").matches) return;

  const handleRect = splitHandle.getBoundingClientRect();
  const workspaceRect = workspaceEl.getBoundingClientRect();
  const style = window.getComputedStyle(workspaceEl);
  const left = workspaceRect.left + (Number.parseFloat(style.paddingLeft) || 0);
  const right =
    workspaceRect.right - (Number.parseFloat(style.paddingRight) || 0);
  if (right - left < 240) return;

  splitDrag = {
    pointerId: event.pointerId,
    grabOffset: Math.min(
      Math.max(event.clientX - handleRect.left, 0),
      handleRect.width
    ),
    left,
    width: right - left,
  };
  splitHandle.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing");
  event.preventDefault();
}

function splitPointerMove(event) {
  if (!splitDrag || event.pointerId !== splitDrag.pointerId) return;
  const boundary = event.clientX - splitDrag.grabOffset;
  const percent = ((boundary - splitDrag.left) / splitDrag.width) * 100;
  applySplit(percent, false);
}

function splitPointerEnd(event) {
  if (!splitDrag || event.pointerId !== splitDrag.pointerId) return;
  if (splitHandle) {
    try {
      splitHandle.releasePointerCapture(event.pointerId);
    } catch (_) {
      // 指针捕获可能已自动释放
    }
  }
  splitDrag = null;
  document.body.classList.remove("is-resizing");
  applySplit(splitPercent, true);
}

function syncWrapControl() {
  if (wrapBtn) {
    wrapBtn.setAttribute("aria-pressed", String(wrapEnabled));
    const titleKey = wrapEnabled
      ? "editor.wrapDisableTitle"
      : "editor.wrapEnableTitle";
    wrapBtn.setAttribute("data-i18n-title", titleKey);
    wrapBtn.title = t(titleKey);
  }
  if (editorWrapStateEl) {
    editorWrapStateEl.textContent = t(
      wrapEnabled ? "editor.statusWrapOn" : "editor.statusWrapOff"
    );
    editorWrapStateEl.classList.toggle("is-on", wrapEnabled);
  }
}

function setWordWrap(enabled, options) {
  wrapEnabled = Boolean(enabled);
  if (editor) {
    editor.setOption("lineWrapping", wrapEnabled);
    editor.refresh();
  }
  if (!options || options.persist !== false) {
    writeStoredValue(WRAP_KEY, wrapEnabled ? "1" : "0");
  }
  syncWrapControl();
  if (options && options.announce) {
    notify(t(wrapEnabled ? "editor.wrapOn" : "editor.wrapOff"));
  }
}

function syncFocusControl() {
  if (!focusBtn) return;
  const labelKey = focusMode ? "editor.focusExit" : "editor.focus";
  const titleKey = focusMode ? "editor.focusOffTitle" : "editor.focusOnTitle";
  focusBtn.setAttribute("data-i18n", labelKey);
  focusBtn.textContent = t(labelKey);
  focusBtn.setAttribute("data-i18n-title", titleKey);
  focusBtn.title = t(titleKey);
  focusBtn.setAttribute("aria-pressed", String(focusMode));
  if (focusIndicator) focusIndicator.hidden = !focusMode;
}

function setFocusMode(enabled, options) {
  focusMode = Boolean(enabled);
  document.body.classList.toggle("focus-mode", focusMode);
  syncFocusControl();
  if (editor) {
    window.requestAnimationFrame(() => {
      editor.refresh();
      if (focusMode) editor.focus();
    });
  }
  if (!options || options.announce !== false) {
    notify(t(focusMode ? "editor.focusEntered" : "editor.focusExited"));
  }
}

function updateEditorStatus() {
  if (!editorPositionEl || !editorCountsEl) return;
  if (!editor) {
    editorPositionEl.textContent = t("editor.statusUnavailable");
    editorCountsEl.textContent = "";
    if (editorSelectionEl) editorSelectionEl.hidden = true;
    return;
  }

  const doc = editor.getDoc();
  const cursor = doc.getCursor();
  editorPositionEl.textContent = t("editor.statusPosition", {
    line: cursor.line + 1,
    column: cursor.ch + 1,
  });

  if (editorSelectionEl) {
    const selected = doc.getSelection();
    if (selected) {
      editorSelectionEl.textContent = t("editor.statusSelection", {
        count: selected.length,
      });
      editorSelectionEl.hidden = false;
    } else {
      editorSelectionEl.textContent = "";
      editorSelectionEl.hidden = true;
    }
  }

  editorCountsEl.textContent = t("editor.statusCounts", {
    lines: doc.lineCount(),
    chars: doc.getValue().length,
  });
}

function syncEditorChrome() {
  refreshSplitAria();
  syncWrapControl();
  syncFocusControl();
  updateEditorStatus();
}

if (splitHandle) {
  splitHandle.addEventListener("pointerdown", splitPointerDown);
  splitHandle.addEventListener("pointermove", splitPointerMove);
  splitHandle.addEventListener("pointerup", splitPointerEnd);
  splitHandle.addEventListener("pointercancel", splitPointerEnd);
  splitHandle.addEventListener("lostpointercapture", () => {
    if (!splitDrag) return;
    splitDrag = null;
    document.body.classList.remove("is-resizing");
    applySplit(splitPercent, true);
  });
  splitHandle.addEventListener("dblclick", (event) => {
    event.preventDefault();
    applySplit(DEFAULT_SPLIT_PERCENT, true);
    notify(t("editor.splitReset"));
  });
  splitHandle.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 5 : 2;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      applySplit(
        splitPercent + (event.key === "ArrowLeft" ? -step : step),
        true
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      applySplit(DEFAULT_SPLIT_PERCENT, true);
    }
  });
}

if (wrapBtn) {
  wrapBtn.addEventListener("click", () => {
    setWordWrap(!wrapEnabled, { announce: true });
  });
}

if (focusBtn) {
  focusBtn.addEventListener("click", () => setFocusMode(!focusMode));
}

applySplit(splitPercent, false);
syncWrapControl();
syncFocusControl();

/* ------------------------------------------------------------------ *
 * 编辑器
 * ------------------------------------------------------------------ */
if (typeof CodeMirror !== "undefined") {
  editor = CodeMirror.fromTextArea($("editor"), {
    mode: "python",
    theme: currentEditorTheme(),
    lineNumbers: true,
    lineWrapping: wrapEnabled,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    smartIndent: true,
    matchBrackets: true,
    autoCloseBrackets: true,
  });

  editor.setValue(starterCode());
  dirty = false;

  document.addEventListener("zz:themechange", (event) => {
    const theme =
      event.detail && event.detail.theme === "light" ? "neo" : "material-darker";
    editor.setOption("theme", theme);
  });

  const draft = readDraft();
  if (draft) {
    if (isStarterCode(draft.code)) {
      clearStoredDraft();
    } else {
      showDraftBanner(draft);
    }
  }

  editor.on("change", (_instance, change) => {
    scheduleEditorStatus();
    if (change.origin === "setValue") return;
    dirty = true;
    if (pendingDraft) hideDraftBanner();
    scheduleDraftSave();
  });

  editor.on("cursorActivity", scheduleEditorStatus);
  updateEditorStatus();
  setTimeout(() => editor.refresh(), 0);
  window.addEventListener("resize", () => editor.refresh());
} else {
  statusEl.textContent = t("editor.loadFailed");
  statusEl.className = "status error";
  if (wrapBtn) wrapBtn.disabled = true;
}

/* ------------------------------------------------------------------ *
 * 草稿、工具栏与快捷键
 * ------------------------------------------------------------------ */
function isStarterCode(code) {
  return (
    code === STARTER_CODE_ZH ||
    code === STARTER_CODE_TW ||
    code === STARTER_CODE_EN ||
    Object.values(LOCALE_EDITOR).some((entry) => entry.starter === code)
  );
}

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.code === "string" && parsed.code.trim()) {
          return {
            code: parsed.code,
            savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : null,
          };
        }
      } catch (_) {
        // 旧格式或损坏数据，继续检查旧版草稿
      }
      localStorage.removeItem(DRAFT_KEY);
    }
    const legacy = localStorage.getItem(LEGACY_DRAFT_KEY);
    if (legacy && legacy.trim()) return { code: legacy, savedAt: null };
  } catch (_) {
    // localStorage 不可用时视为没有草稿
  }
  return null;
}

function clearStoredDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(LEGACY_DRAFT_KEY);
  } catch (_) {
    // 忽略存储异常
  }
}

function formatDraftTime(value, withDate) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(i18n.getLanguage(), {
    hour12: false,
    ...(withDate ? { month: "2-digit", day: "2-digit" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderDraftStatus() {
  if (!draftStatusState) {
    draftStatusEl.hidden = true;
    draftStatusEl.textContent = "";
    draftStatusEl.classList.remove("error");
    return;
  }

  draftStatusEl.hidden = false;
  if (draftStatusState.failed) {
    draftStatusEl.classList.add("error");
    draftStatusEl.textContent = t("editor.draftSaveFailed");
    return;
  }

  const time = formatDraftTime(draftStatusState.savedAt, false);
  if (!time) {
    draftStatusEl.hidden = true;
    draftStatusEl.textContent = "";
    return;
  }
  draftStatusEl.classList.remove("error");
  draftStatusEl.textContent = t("editor.draftSavedStatus", { time });
}

function setDraftStatus(state) {
  draftStatusState = state;
  renderDraftStatus();
}

function renderDraftBanner() {
  if (!pendingDraft) return;
  const time = formatDraftTime(pendingDraft.savedAt, true);
  draftBannerText.textContent = time
    ? t("editor.draftFound", { time })
    : t("editor.draftFoundNoTime");
}

function showDraftBanner(draft) {
  pendingDraft = draft;
  draftBanner.hidden = false;
  renderDraftBanner();
}

function hideDraftBanner() {
  pendingDraft = null;
  draftBanner.hidden = true;
}

function saveDraftNow(updateUi = true) {
  if (!editor) return;
  clearTimeout(draftTimer);
  draftTimer = null;

  const code = editor.getValue();
  try {
    if (!code.trim()) {
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(LEGACY_DRAFT_KEY);
      if (updateUi) setDraftStatus(null);
      return;
    }
    const savedAt = new Date().toISOString();
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ code, savedAt }));
    localStorage.removeItem(LEGACY_DRAFT_KEY);
    if (updateUi) setDraftStatus({ savedAt });
  } catch (_) {
    if (updateUi) setDraftStatus({ failed: true });
  }
}

function scheduleDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => saveDraftNow(true), DRAFT_DELAY_MS);
}

function restoreDraft() {
  if (!pendingDraft || !editor) return;
  const draft = pendingDraft;
  hideDraftBanner();
  editor.setValue(draft.code);
  dirty = true;
  saveDraftNow(true);
  editor.focus();
  editor.refresh();
  notify(t("editor.draftRestored"));
}

function discardDraft() {
  hideDraftBanner();
  clearStoredDraft();
  setDraftStatus(null);
  notify(t("editor.draftDiscarded"));
}

function notify(message, kind = "ok") {
  document.dispatchEvent(
    new CustomEvent("zz:toast", { detail: { message, kind } })
  );
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {
    // 继续尝试兼容方案
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

async function copyCode() {
  if (!editor) return;
  const copied = await copyText(editor.getValue());
  notify(
    copied ? t("editor.copyDone") : t("editor.copyFailed"),
    copied ? "ok" : "error"
  );
}

function downloadFilename() {
  const tab = $("editor-tab");
  const title =
    tab && tab.classList.contains("has-snippet") ? tab.textContent.trim() : "";
  let safe = (title || "main")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .replace(/[. ]+$/g, "");
  if (!safe) safe = "main";
  return /\.py$/i.test(safe) ? safe : safe + ".py";
}

function downloadCode() {
  if (!editor) return;
  const filename = downloadFilename();
  try {
    const blob = new Blob([editor.getValue()], {
      type: "text/x-python;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify(t("editor.downloadDone", { name: filename }));
  } catch (_) {
    notify(t("editor.downloadFailed"), "error");
  }
}

function outputText() {
  return Array.from(outputEl.children)
    .map((line) => line.textContent)
    .join("\n");
}

function outputFilename() {
  return "zzurvanaes-output-" + filenameStamp(new Date()) + ".txt";
}

function filenameStamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return (
    String(date.getFullYear()) +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    "-" +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

async function copyOutput() {
  const text = outputText();
  if (!text) {
    notify(t("output.empty"), "error");
    return;
  }
  const copied = await copyText(text);
  notify(
    copied ? t("output.copyDone") : t("output.copyFailed"),
    copied ? "ok" : "error"
  );
}

function downloadOutput() {
  const text = outputText();
  if (!text) {
    notify(t("output.empty"), "error");
    return;
  }

  const filename = outputFilename();
  try {
    const blob = new Blob([text + "\n"], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify(t("output.downloadDone", { name: filename }));
  } catch (_) {
    notify(t("output.downloadFailed"), "error");
  }
}

let currentStdin = readStoredStdin();

function readStoredStdin() {
  try {
    const raw = localStorage.getItem(STDIN_KEY);
    return typeof raw === "string" ? raw.slice(0, STDIN_MAX_CHARS) : "";
  } catch (_) {
    return "";
  }
}

function stdinLineCount(value) {
  if (!value) return 0;
  const normalized = value.replace(/\r\n?/g, "\n");
  const body = normalized.endsWith("\n")
    ? normalized.slice(0, -1)
    : normalized;
  return body ? body.split("\n").length : 0;
}

function persistStdin() {
  try {
    if (currentStdin) {
      localStorage.setItem(STDIN_KEY, currentStdin);
    } else {
      localStorage.removeItem(STDIN_KEY);
    }
  } catch (_) {
    // localStorage 不可用时只在本次会话生效
  }
}

function renderStdinState() {
  const lines = stdinLineCount(currentStdin);
  if (stdinBadge) {
    stdinBadge.hidden = lines === 0;
    stdinBadge.textContent = lines > 99 ? "99+" : String(lines);
  }
  if (stdinCount) {
    stdinCount.textContent = t("stdin.count", {
      lines,
      chars: currentStdin.length,
    });
  }
  if (stdinText && stdinText.value !== currentStdin) {
    stdinText.value = currentStdin;
  }
}

function openStdinDialog() {
  stdinText.value = currentStdin;
  renderStdinState();
  if (!stdinDialog.open) stdinDialog.showModal();
  stdinText.focus();
  stdinText.setSelectionRange(currentStdin.length, currentStdin.length);
}

function saveStdinInput() {
  currentStdin = stdinText.value.slice(0, STDIN_MAX_CHARS);
  if (stdinText.value !== currentStdin) stdinText.value = currentStdin;
  persistStdin();
  renderStdinState();
}

function clearStdin() {
  currentStdin = "";
  stdinText.value = "";
  persistStdin();
  renderStdinState();
  stdinText.focus();
}

/* ------------------------------------------------------------------ *
 * 本机运行历史
 * ------------------------------------------------------------------ */
let historySequence = 0;
let pendingRunHistory = null;
let runHistory = loadRunHistory();

function newHistoryId() {
  historySequence += 1;
  return (
    Date.now().toString(36) +
    "-" +
    historySequence.toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 7)
  );
}

function sanitizeHistoryRecord(item) {
  if (!item || typeof item !== "object") return null;
  if (typeof item.code !== "string" || !item.code.trim()) return null;
  const createdAt = Number(item.createdAt);
  if (!Number.isFinite(createdAt) || createdAt <= 0) return null;
  const rawDuration = Number(item.duration);
  const rawOutput = typeof item.output === "string" ? item.output : "";
  return {
    id:
      typeof item.id === "string" && item.id
        ? item.id.slice(0, 80)
        : newHistoryId(),
    createdAt,
    duration: Number.isFinite(rawDuration)
      ? Math.max(0, Math.min(600_000, Math.round(rawDuration)))
      : 0,
    ok: item.ok !== false,
    code: item.code.slice(0, HISTORY_CODE_MAX),
    stdin:
      typeof item.stdin === "string"
        ? item.stdin.slice(0, STDIN_MAX_CHARS)
        : "",
    output: rawOutput.slice(0, HISTORY_OUTPUT_MAX),
    truncated: Boolean(item.truncated) || rawOutput.length > HISTORY_OUTPUT_MAX,
  };
}

function loadRunHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeHistoryRecord)
      .filter(Boolean)
      .slice(0, HISTORY_LIMIT);
  } catch (_) {
    return [];
  }
}

function persistRunHistory() {
  let items = runHistory.slice(0, HISTORY_LIMIT);
  for (;;) {
    try {
      if (items.length) {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
      } else {
        localStorage.removeItem(HISTORY_KEY);
      }
      runHistory = items;
      return true;
    } catch (_) {
      if (items.length <= 1) {
        runHistory = items;
        return false;
      }
      // 容量不足时优先保留最新记录
      items = items.slice(0, Math.max(1, Math.floor(items.length / 2)));
    }
  }
}

function renderHistoryState() {
  if (!historyBadge) return;
  const count = runHistory.length;
  historyBadge.hidden = count === 0;
  historyBadge.textContent = String(count);
  if (historyClearBtn) historyClearBtn.disabled = count === 0;
}

function historyHint(code) {
  const line = code
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find(Boolean);
  if (!line) return t("history.codeLabel");
  const compact = line.replace(/\s+/g, " ");
  return compact.length > 80 ? compact.slice(0, 79) + "…" : compact;
}

function historyFilename(record) {
  const date = new Date(record.createdAt);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return "zzurvanaes-history-" + filenameStamp(safeDate) + ".txt";
}

function historyBlock(label, text, className) {
  const block = document.createElement("div");
  block.className = "history-block";
  const heading = document.createElement("h3");
  heading.textContent = label;
  const pre = document.createElement("pre");
  pre.className = className;
  pre.textContent = text;
  block.append(heading, pre);
  return block;
}

function historyAction(action, label, extraClass) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn ghost mini" + (extraClass ? " " + extraClass : "");
  button.dataset.historyAction = action;
  button.textContent = t(label);
  return button;
}

function historyEntryElement(record) {
  const item = document.createElement("article");
  item.className = "history-item";
  item.dataset.id = record.id;

  const details = document.createElement("details");
  details.className = "history-entry";
  details.dataset.ok = String(record.ok);

  const summary = document.createElement("summary");
  summary.className = "history-summary";

  const state = document.createElement("span");
  state.className = "history-state " + (record.ok ? "ok" : "error");
  state.textContent = t(record.ok ? "history.statusOk" : "history.statusError");

  const hint = document.createElement("span");
  hint.className = "history-hint";
  hint.textContent = historyHint(record.code);
  hint.title = hint.textContent;

  const meta = document.createElement("span");
  meta.className = "history-meta";
  const time = formatDraftTime(record.createdAt, true);
  if (time) {
    const timeEl = document.createElement("span");
    timeEl.className = "history-time";
    timeEl.textContent = time;
    meta.appendChild(timeEl);
  }
  const duration = document.createElement("span");
  duration.className = "history-duration";
  duration.textContent = record.duration + " ms";
  meta.appendChild(duration);

  summary.append(state, hint, meta);
  details.appendChild(summary);

  const body = document.createElement("div");
  body.className = "history-body";

  if (record.truncated) {
    const note = document.createElement("p");
    note.className = "history-note";
    note.textContent = t("history.outputTruncated", {
      chars: HISTORY_OUTPUT_MAX.toLocaleString(i18n.getLanguage()),
    });
    body.appendChild(note);
  }

  body.appendChild(historyBlock(t("history.codeLabel"), record.code, "history-code"));
  if (record.stdin) {
    body.appendChild(
      historyBlock(t("history.stdinLabel"), record.stdin, "history-stdin")
    );
  }

  const outputBlock = document.createElement("div");
  outputBlock.className = "history-block";
  const outputHeading = document.createElement("h3");
  outputHeading.textContent = t("history.outputLabel");
  outputBlock.appendChild(outputHeading);
  if (record.output) {
    const pre = document.createElement("pre");
    pre.className = "history-output";
    pre.textContent = record.output;
    outputBlock.appendChild(pre);
  } else {
    const empty = document.createElement("p");
    empty.className = "history-no-output";
    empty.textContent = t("history.noOutput");
    outputBlock.appendChild(empty);
  }
  body.appendChild(outputBlock);

  const actions = document.createElement("div");
  actions.className = "history-actions";
  actions.append(
    historyAction("restore", "history.restore", "primary"),
    historyAction("copy", "history.copy"),
    historyAction("download", "history.download"),
    historyAction("delete", "history.delete", "danger")
  );
  body.appendChild(actions);
  details.appendChild(body);
  item.appendChild(details);
  return item;
}

function renderHistoryList() {
  if (!historyList) return;
  historyList.replaceChildren();
  const hasItems = runHistory.length > 0;
  if (historyEmpty) historyEmpty.hidden = hasItems;
  if (historyClearBtn) historyClearBtn.disabled = !hasItems;
  if (!hasItems) return;
  const fragment = document.createDocumentFragment();
  for (const record of runHistory) {
    fragment.appendChild(historyEntryElement(record));
  }
  historyList.appendChild(fragment);
}

function openHistoryDialog() {
  renderHistoryList();
  if (!historyDialog.open) historyDialog.showModal();
}

function beginRunHistory(code, stdinText) {
  pendingRunHistory = {
    code: code.slice(0, HISTORY_CODE_MAX),
    stdin: (stdinText || "").slice(0, STDIN_MAX_CHARS),
    outputStart: outputEl.childElementCount,
    createdAt: Date.now(),
  };
}

function finishRunHistory(failed, elapsed) {
  if (!pendingRunHistory) return;
  const context = pendingRunHistory;
  pendingRunHistory = null;

  const raw = Array.from(outputEl.children)
    .slice(context.outputStart)
    .map((line) => line.textContent)
    .join("\n")
    .trim();

  const record = sanitizeHistoryRecord({
    id: newHistoryId(),
    createdAt: context.createdAt,
    duration: elapsed,
    ok: !failed,
    code: context.code,
    stdin: context.stdin,
    output: raw,
    truncated: raw.length > HISTORY_OUTPUT_MAX,
  });
  if (!record) return;

  runHistory = [record, ...runHistory].slice(0, HISTORY_LIMIT);
  persistRunHistory();
  renderHistoryState();
  if (historyDialog.open) renderHistoryList();
}

async function copyHistoryOutput(record) {
  if (!record.output) {
    notify(t("history.noOutput"), "error");
    return;
  }
  const copied = await copyText(record.output);
  notify(
    copied ? t("history.copyDone") : t("history.copyFailed"),
    copied ? "ok" : "error"
  );
}

function downloadHistoryOutput(record) {
  if (!record.output) {
    notify(t("history.noOutput"), "error");
    return;
  }

  const filename = historyFilename(record);
  try {
    const blob = new Blob([record.output + "\n"], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify(t("history.downloadDone", { name: filename }));
  } catch (_) {
    notify(t("history.downloadFailed"), "error");
  }
}

function restoreHistory(record) {
  if (!editor) return;
  if (dirty && !window.confirm(t("history.restoreConfirm"))) return;

  hideDraftBanner();
  editor.setValue(record.code);
  dirty = true;
  saveDraftNow(true);
  updateEditorStatus();

  currentStdin = record.stdin.slice(0, STDIN_MAX_CHARS);
  persistStdin();
  renderStdinState();

  historyDialog.close();
  editor.focus();
  editor.refresh();
  notify(t("history.restored"));
}

function deleteHistoryRecord(id) {
  const next = runHistory.filter((record) => record.id !== id);
  if (next.length === runHistory.length) return;
  runHistory = next;
  persistRunHistory();
  renderHistoryState();
  renderHistoryList();
  notify(t("history.deleted"));
}

function clearHistory() {
  if (!runHistory.length) return;
  if (!window.confirm(t("history.clearConfirm"))) return;
  runHistory = [];
  persistRunHistory();
  renderHistoryState();
  renderHistoryList();
  notify(t("history.cleared"));
}

function usesInputFunction(code) {
  return code.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    return !trimmed.startsWith("#") && /(^|[^\w.])input\s*\(/.test(line);
  });
}

function exampleCode(example) {
  return example.code[i18n.getLanguage()] || example.code.en;
}

function applyExample(id) {
  if (!editor) return;
  const example = EXAMPLES[id];
  if (!example) {
    exampleSelect.value = "";
    return;
  }
  if (dirty && !window.confirm(t("editor.exampleReplace"))) {
    exampleSelect.value = "";
    return;
  }

  hideDraftBanner();
  clearStoredDraft();
  setDraftStatus(null);
  editor.setValue(exampleCode(example));
  dirty = true;
  saveDraftNow(true);
  exampleSelect.value = "";
  editor.focus();
  editor.refresh();
  notify(t("editor.exampleInserted", { name: t(example.labelKey) }));
}

/* ------------------------------------------------------------------ *
 * 自定义快捷键
 * ------------------------------------------------------------------ */
let shortcutState = loadShortcutState();
let shortcutCapture = null;

function shortcutAction(actionId) {
  return SHORTCUT_ACTIONS.find((action) => action.id === actionId) || null;
}

function isShortcutKey(key) {
  return /^[a-z0-9]$/.test(key) || key === "enter" || key === "space";
}

function normalizeShortcutBinding(raw) {
  const parts = String(raw || "")
    .toLowerCase()
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return "";
  const key = parts.pop();
  const modifiers = new Set(parts);
  const ctrl =
    modifiers.has("ctrl") ||
    modifiers.has("control") ||
    modifiers.has("cmd") ||
    modifiers.has("meta");
  const alt = modifiers.has("alt") || modifiers.has("option");
  const shift = modifiers.has("shift");
  const known = new Set(["ctrl", "control", "cmd", "meta", "alt", "option", "shift"]);
  if (parts.some((part) => !known.has(part))) return "";
  if (!ctrl && !alt) return "";
  if (!isShortcutKey(key)) return "";
  return [ctrl ? "ctrl" : "", alt ? "alt" : "", shift ? "shift" : "", key]
    .filter(Boolean)
    .join("+");
}

function eventShortcutBinding(event) {
  let key = "";
  if (event.key === "Enter") key = "enter";
  else if (event.key === " ") key = "space";
  else if (/^[a-zA-Z0-9]$/.test(event.key)) key = event.key.toLowerCase();
  if (!key) return "";
  const ctrl = event.ctrlKey || event.metaKey;
  const alt = event.altKey;
  if (!ctrl && !alt) return "";
  return [ctrl ? "ctrl" : "", alt ? "alt" : "", event.shiftKey ? "shift" : "", key]
    .filter(Boolean)
    .join("+");
}

function isReservedShortcut(binding) {
  return !binding || SHORTCUT_RESERVED.has(binding);
}

function defaultShortcuts() {
  return Object.fromEntries(
    SHORTCUT_ACTIONS.map((action) => [action.id, action.defaultBinding])
  );
}

function loadShortcutState() {
  const defaults = defaultShortcuts();
  try {
    const raw = localStorage.getItem(SHORTCUTS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return defaults;
    }
    const next = {};
    const used = new Set();
    for (const action of SHORTCUT_ACTIONS) {
      const value = Object.prototype.hasOwnProperty.call(parsed, action.id)
        ? parsed[action.id]
        : action.defaultBinding;
      const binding = normalizeShortcutBinding(value);
      if (!binding || isReservedShortcut(binding) || used.has(binding)) {
        return defaults;
      }
      next[action.id] = binding;
      used.add(binding);
    }
    return next;
  } catch (_) {
    return defaults;
  }
}

function persistShortcutState() {
  try {
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcutState));
  } catch (_) {
    // localStorage 不可用时只保留本次会话设置
  }
}

function shortcutParts(binding) {
  const parts = String(binding || "").split("+").filter(Boolean);
  return {
    modifiers: parts.slice(0, -1),
    key: parts[parts.length - 1] || "",
  };
}

function formatShortcut(binding) {
  const { modifiers, key } = shortcutParts(binding);
  const modifierLabels = { ctrl: "Ctrl", alt: "Alt", shift: "Shift" };
  const keyLabels = {
    enter: "Enter",
    space: "Space",
  };
  return [...modifiers.map((modifier) => modifierLabels[modifier] || modifier), keyLabels[key] || key.toUpperCase()]
    .filter(Boolean)
    .join(" + ");
}

function compactShortcut(binding) {
  const { modifiers, key } = shortcutParts(binding);
  const modifierLabels = { ctrl: "Ctrl", alt: "Alt", shift: "Shift" };
  const symbols = { enter: "↵", space: "Space" };
  return [
    ...modifiers.map((modifier) => modifierLabels[modifier] || modifier),
    symbols[key] || key.toUpperCase(),
  ]
    .filter(Boolean)
    .join("+");
}

function ariaShortcut(binding) {
  const { modifiers, key } = shortcutParts(binding);
  const modifierLabels = { ctrl: "Control", alt: "Alt", shift: "Shift" };
  const keyLabels = { enter: "Enter", space: "Space" };
  return [
    ...modifiers.map((modifier) => modifierLabels[modifier] || modifier),
    keyLabels[key] || key.toUpperCase(),
  ]
    .filter(Boolean)
    .join("+");
}

function renderShortcutSettings() {
  document.querySelectorAll("[data-shortcut-combo]").forEach((target) => {
    const binding = shortcutState[target.dataset.shortcutCombo];
    target.replaceChildren();
    if (!binding) {
      target.textContent = "—";
      return;
    }
    const labels = formatShortcut(binding).split(" + ");
    labels.forEach((label, index) => {
      if (index) target.append(document.createTextNode(" + "));
      const key = document.createElement("kbd");
      key.textContent = label;
      target.append(key);
    });
  });

  document.querySelectorAll("[data-shortcut-edit]").forEach((button) => {
    const actionId = button.dataset.shortcutEdit;
    const action = shortcutAction(actionId);
    const capturing = shortcutCapture === actionId;
    button.textContent = capturing ? "…" : t("shortcuts.edit");
    button.setAttribute(
      "aria-label",
      action ? `${t("shortcuts.edit")} ${t(action.labelKey)}` : t("shortcuts.edit")
    );
    button.setAttribute("aria-pressed", capturing ? "true" : "false");
    const row = button.closest(".shortcut-row");
    if (row) row.classList.toggle("is-capturing", capturing);
  });

  const buttonMap = {
    run: runBtn,
    save: $("btn-save"),
    copy: copyBtn,
    wrap: wrapBtn,
  };
  for (const [actionId, button] of Object.entries(buttonMap)) {
    if (!button) continue;
    const binding = shortcutState[actionId];
    if (binding) button.setAttribute("aria-keyshortcuts", ariaShortcut(binding));
  }
  const runHint = runBtn.querySelector("kbd");
  if (runHint && shortcutState.run) runHint.textContent = compactShortcut(shortcutState.run);
}

function clearShortcutFeedback() {
  const error = $("shortcut-error");
  const hint = $("shortcut-capture-hint");
  if (error) {
    error.hidden = true;
    error.textContent = "";
  }
  if (hint) {
    hint.hidden = true;
    hint.textContent = "";
  }
}

function showShortcutError(message) {
  const error = $("shortcut-error");
  if (!error) return;
  error.textContent = message;
  error.hidden = false;
}

function endShortcutCapture() {
  shortcutCapture = null;
  const hint = $("shortcut-capture-hint");
  if (hint) {
    hint.hidden = true;
    hint.textContent = "";
  }
  renderShortcutSettings();
}

function beginShortcutCapture(actionId) {
  if (!shortcutAction(actionId)) return;
  if (shortcutCapture === actionId) {
    endShortcutCapture();
    clearShortcutFeedback();
    return;
  }
  shortcutCapture = actionId;
  clearShortcutFeedback();
  const hint = $("shortcut-capture-hint");
  if (hint) {
    hint.textContent = t("shortcuts.capture");
    hint.hidden = false;
  }
  renderShortcutSettings();
}

function applyShortcutCapture(event) {
  if (event.key === "Tab") {
    endShortcutCapture();
    clearShortcutFeedback();
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (event.key === "Escape") {
    endShortcutCapture();
    clearShortcutFeedback();
    notify(t("shortcuts.cancel"));
    return;
  }
  const binding = eventShortcutBinding(event);
  if (!binding) {
    showShortcutError(t("shortcuts.invalid"));
    return;
  }
  if (isReservedShortcut(binding)) {
    showShortcutError(t("shortcuts.reserved"));
    return;
  }
  const conflict = SHORTCUT_ACTIONS.find(
    (action) => action.id !== shortcutCapture && shortcutState[action.id] === binding
  );
  if (conflict) {
    showShortcutError(
      t("shortcuts.conflict", { action: t(conflict.labelKey) })
    );
    return;
  }
  const actionId = shortcutCapture;
  shortcutState = { ...shortcutState, [actionId]: binding };
  persistShortcutState();
  endShortcutCapture();
  clearShortcutFeedback();
  notify(t("shortcuts.saved"));
}

function resetShortcuts() {
  shortcutState = defaultShortcuts();
  persistShortcutState();
  endShortcutCapture();
  clearShortcutFeedback();
  renderShortcutSettings();
  notify(t("shortcuts.resetDone"));
}

function handleShortcutKeydown(event) {
  if (shortcutCapture) {
    applyShortcutCapture(event);
    return;
  }

  if (event.key === "Escape" && focusMode && !modalOpen()) {
    event.preventDefault();
    setFocusMode(false);
    return;
  }

  if (event.repeat || modalOpen()) return;
  const binding = eventShortcutBinding(event);
  if (!binding) return;
  const action = SHORTCUT_ACTIONS.find(
    (entry) => shortcutState[entry.id] === binding
  );
  if (!action) return;

  const inEditor =
    editor && editor.getWrapperElement().contains(event.target);
  if (action.id === "copy" && !inEditor) {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
  }

  event.preventDefault();
  event.stopPropagation();
  switch (action.id) {
    case "run":
      runNow();
      break;
    case "save":
      $("btn-save").click();
      break;
    case "copy":
      copyCode();
      break;
    case "wrap":
      setWordWrap(!wrapEnabled, { announce: true });
      break;
    default:
      break;
  }
}

document.addEventListener("keydown", handleShortcutKeydown, true);

function modalOpen() {
  return Boolean(document.querySelector("dialog[open]"));
}

copyBtn.addEventListener("click", copyCode);
downloadBtn.addEventListener("click", downloadCode);
$("btn-copy-output").addEventListener("click", copyOutput);
$("btn-download-output").addEventListener("click", downloadOutput);
historyBtn.addEventListener("click", openHistoryDialog);
historyClearBtn.addEventListener("click", clearHistory);
historyList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-history-action]");
  if (!button) return;
  const item = button.closest(".history-item");
  const record = runHistory.find((entry) => entry.id === (item && item.dataset.id));
  if (!record) return;
  switch (button.dataset.historyAction) {
    case "restore":
      restoreHistory(record);
      break;
    case "copy":
      copyHistoryOutput(record);
      break;
    case "download":
      downloadHistoryOutput(record);
      break;
    case "delete":
      deleteHistoryRecord(record.id);
      break;
    default:
      break;
  }
});
historyDialog.addEventListener("click", (event) => {
  if (event.target === historyDialog) historyDialog.close();
});
stdinBtn.addEventListener("click", openStdinDialog);
stdinText.addEventListener("input", saveStdinInput);
$("btn-stdin-clear").addEventListener("click", clearStdin);
stdinDialog.addEventListener("close", () => {
  persistStdin();
  renderStdinState();
});
stdinDialog.addEventListener("click", (event) => {
  if (event.target === stdinDialog) stdinDialog.close();
});
renderStdinState();
renderHistoryState();
$("btn-shortcuts").addEventListener("click", () => {
  const dialog = $("shortcuts-dialog");
  if (!dialog) return;
  clearShortcutFeedback();
  renderShortcutSettings();
  if (!dialog.open) dialog.showModal();
});
document.querySelectorAll("[data-shortcut-edit]").forEach((button) => {
  button.addEventListener("click", () => {
    beginShortcutCapture(button.dataset.shortcutEdit);
  });
});
const shortcutsDialog = $("shortcuts-dialog");
if (shortcutsDialog) {
  shortcutsDialog.addEventListener("close", () => {
    endShortcutCapture();
    clearShortcutFeedback();
  });
}
const shortcutResetButton = $("shortcut-reset");
if (shortcutResetButton) {
  shortcutResetButton.addEventListener("click", resetShortcuts);
}
renderShortcutSettings();
exampleSelect.addEventListener("change", () => applyExample(exampleSelect.value));
$("btn-draft-restore").addEventListener("click", restoreDraft);
$("btn-draft-discard").addEventListener("click", discardDraft);

document.addEventListener("zz:snippet-saved", (event) => {
  if (!editor) return;
  const detail = event.detail || {};
  if (typeof detail.code === "string" && detail.code !== editor.getValue()) {
    return;
  }
  dirty = false;
  clearTimeout(draftTimer);
  draftTimer = null;
  clearStoredDraft();
  hideDraftBanner();
  setDraftStatus(null);
});

window.addEventListener("beforeunload", () => {
  if (dirty) saveDraftNow(false);
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && dirty) saveDraftNow(false);
});

/* ------------------------------------------------------------------ *
 * 运行内核（Pyodide Web Worker）
 * ------------------------------------------------------------------ */
class RunnerKernel {
  constructor(handlers) {
    this.handlers = handlers;
    this.worker = null;
    this.ready = false;
    this.busy = false;
    this.seq = 0;
    this.initTimer = null;
    this.initStallTimer = null;
    this.runTimer = null;
    this.runStart = 0;
    this.phase = "loading";
    this.packageBusy = false;
    this.packageSeq = 0;
    this.packageTimer = null;
    this.packageStallTimer = null;
    this.loadedPackages = [];
  }

  boot() {
    this.cleanup();
    this.ready = false;
    this.busy = false;
    this.packageBusy = false;
    this.phase = "loading";
    this.loadedPackages = [];
    this.handlers.onStatus("loading", "editor.kernelLoading");
    this.handlers.setRunDisabled(true);

    const workerUrl =
      "/static/js/runner-worker.js" +
      (ASSET_VERSION ? "?v=" + encodeURIComponent(ASSET_VERSION) : "");
    const worker = new Worker(workerUrl);
    this.worker = worker;

    worker.onmessage = (event) => this.dispatch(event.data || {});
    worker.onerror = (event) => {
      this.ready = false;
      this.clearInitWatchdog();
      this.clearPackageWatchdog();
      this.handlers.onStatus("error", "kernel.statusError");
      this.handlers.onLine("err", "", {
        key: "kernel.loadFailedDetail",
        params: { detail: event.message || t("kernel.unknownError") },
      });
      this.handlers.onLine("sys", "", { key: "kernel.checkNetwork" });
    };

    this.armInitWatchdog();
  }

  armInitWatchdog() {
    clearTimeout(this.initTimer);
    clearTimeout(this.initStallTimer);
    this.initTimer = setTimeout(
      () => this.handleInitTimeout("max"),
      INIT_TIMEOUT_MS
    );
    this.touchInitProgress();
  }

  touchInitProgress() {
    if (this.ready) return;
    clearTimeout(this.initStallTimer);
    this.initStallTimer = setTimeout(
      () => this.handleInitTimeout("stall"),
      INIT_STALL_MS
    );
  }

  handleInitTimeout(kind) {
    if (this.ready) return;
    this.cleanup();
    this.handlers.onStatus("error", "kernel.statusTimeout");
    this.handlers.onLine("err", "", {
      key: kind === "stall" ? "kernel.initStalled" : "kernel.initTimeoutDetail",
      params: {
        seconds: (kind === "stall" ? INIT_STALL_MS : INIT_TIMEOUT_MS) / 1000,
      },
    });
  }

  clearInitWatchdog() {
    clearTimeout(this.initTimer);
    clearTimeout(this.initStallTimer);
    this.initTimer = null;
    this.initStallTimer = null;
  }

  packageLoadingActive() {
    return this.packageBusy || (this.busy && this.phase === "loading");
  }

  armPackageWatchdog() {
    if (!this.packageLoadingActive()) return;
    clearTimeout(this.packageTimer);
    clearTimeout(this.packageStallTimer);
    this.packageTimer = setTimeout(
      () => this.handlePackageTimeout("max"),
      PACKAGE_TIMEOUT_MS
    );
    this.touchPackageProgress();
  }

  touchPackageProgress() {
    if (!this.packageLoadingActive()) return;
    clearTimeout(this.packageStallTimer);
    this.packageStallTimer = setTimeout(
      () => this.handlePackageTimeout("stall"),
      PACKAGE_STALL_MS
    );
  }

  clearPackageWatchdog() {
    clearTimeout(this.packageTimer);
    clearTimeout(this.packageStallTimer);
    this.packageTimer = null;
    this.packageStallTimer = null;
  }

  handlePackageTimeout(kind) {
    if (!this.packageLoadingActive()) return;
    this.clearPackageWatchdog();
    this.handlers.onLine("err", "", {
      key:
        kind === "stall"
          ? "kernel.packageStalled"
          : "kernel.packageTimeout",
      params: {
        seconds:
          (kind === "stall" ? PACKAGE_STALL_MS : PACKAGE_TIMEOUT_MS) / 1000,
      },
    });
    this.handlers.onRunEnd({
      error: true,
      elapsed: Math.round(performance.now() - this.runStart),
    });
    this.boot();
  }

  run(code, stdinText) {
    if (!this.ready || this.busy || this.packageBusy || !this.worker) {
      return false;
    }

    this.busy = true;
    this.seq += 1;
    this.runStart = performance.now();
    this.phase = "loading";

    this.handlers.onStatus("running", "kernel.statusPreparing");
    this.handlers.setRunDisabled(true);
    this.handlers.onRunStart();
    this.worker.postMessage({
      type: "run",
      id: this.seq,
      code,
      stdin: typeof stdinText === "string" ? stdinText : "",
    });
    this.armPackageWatchdog();

    return true;
  }

  loadPackages(names) {
    if (
      !this.ready ||
      this.busy ||
      this.packageBusy ||
      !this.worker ||
      !Array.isArray(names) ||
      !names.length
    ) {
      return false;
    }

    this.packageBusy = true;
    this.packageSeq += 1;
    this.handlers.onStatus("running", "kernel.statusPackages");
    this.handlers.setRunDisabled(true);
    this.worker.postMessage({
      type: "load-packages",
      id: this.packageSeq,
      packages: names,
    });
    this.armPackageWatchdog();

    return true;
  }

  armRunTimeout(ms) {
    clearTimeout(this.runTimer);
    this.runTimer = setTimeout(() => {
      const key =
        this.phase === "loading" ? "kernel.packageTimeout" : "kernel.runTimeout";
      this.handlers.onLine("err", "", {
        key,
        params: { seconds: ms / 1000 },
      });
      this.handlers.onRunEnd({
        error: true,
        elapsed: Math.round(performance.now() - this.runStart),
      });
      this.boot();
    }, ms);
  }

  restart() {
    this.boot();
  }

  cleanup() {
    clearTimeout(this.initTimer);
    clearTimeout(this.initStallTimer);
    clearTimeout(this.runTimer);
    clearTimeout(this.packageTimer);
    clearTimeout(this.packageStallTimer);
    this.initTimer = null;
    this.initStallTimer = null;
    this.runTimer = null;
    this.packageTimer = null;
    this.packageStallTimer = null;
    this.busy = false;
    this.packageBusy = false;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  dispatch(message) {
    switch (message.type) {
      case "ready":
        this.clearInitWatchdog();
        this.ready = true;
        this.busy = false;
        this.handlers.onStatus("ready", "kernel.statusReady");
        this.handlers.onLine("sys", "", { key: "kernel.readyDetail" });
        this.handlers.setRunDisabled(false);
        break;

      case "system":
        if (!this.ready) this.touchInitProgress();
        else this.touchPackageProgress();
        if (message.key) {
          this.handlers.onLine("sys", "", {
            key: message.key,
            params: message.params,
          });
        } else if (message.text) {
          this.handlers.onLine("sys", message.text);
        }
        break;

      case "progress":
        if (message.phase === "boot") {
          this.touchInitProgress();
        } else if (message.phase === "loading") {
          this.touchPackageProgress();
        }
        break;

      case "stdout":
        this.handlers.onLine("out", message.text);
        break;

      case "phase":
        if (message.phase === "loading") {
          this.phase = "loading";
          this.handlers.onStatus("running", "kernel.statusPackages");
          this.armPackageWatchdog();
        } else {
          this.phase = "running";
          this.clearPackageWatchdog();
          this.handlers.onStatus("running", "kernel.statusRunning");
          this.armRunTimeout(RUN_TIMEOUT_MS);
        }
        break;

      case "stderr":
        this.handlers.onLine("err", message.text);
        break;

      case "package":
        if (message.status === "loading") this.touchPackageProgress();
        this.handlers.onPackage(
          message.package,
          message.status,
          message.message
        );
        break;

      case "packages":
        this.loadedPackages = Array.isArray(message.loaded)
          ? message.loaded
          : [];
        this.handlers.onPackages(this.loadedPackages);
        if (this.packageBusy) {
          this.clearPackageWatchdog();
          this.packageBusy = false;
          if (this.ready) {
            this.handlers.onStatus("ready", "kernel.statusReady");
            this.handlers.setRunDisabled(false);
          }
        }
        break;

      case "result": {
        clearTimeout(this.runTimer);
        this.clearPackageWatchdog();
        this.busy = false;
        const elapsed = Math.round(performance.now() - this.runStart);
        const failed = Boolean(message.error || message.errorKey);

        if (message.images && message.images.length) {
          this.handlers.onImages(message.images);
        }

        if (failed) {
          this.handlers.onLine("err", message.error || t(message.errorKey));
          this.handlers.onLine("err", "", {
            key: "output.runError",
            params: { ms: elapsed },
          });
        } else {
          this.handlers.onLine("ok", "", {
            key: "output.runDone",
            params: { ms: elapsed },
          });
        }

        this.handlers.onRunEnd({ error: failed, elapsed });
        this.handlers.onStatus("ready", "kernel.statusReady");
        this.handlers.setRunDisabled(false);
        break;
      }

      case "fatal":
        this.clearInitWatchdog();
        this.clearPackageWatchdog();
        this.ready = false;
        this.busy = false;
        this.handlers.onStatus("error", "kernel.statusStartFailed");
        this.handlers.onLine("err", "", {
          key: "kernel.fatalDetail",
          params: { detail: message.message || t("kernel.unknownError") },
        });
        this.handlers.onLine("sys", "", { key: "kernel.fatalHint" });
        break;

      default:
        break;
    }
  }
}

let currentStatus = {
  state: "loading",
  key: "editor.kernelLoading",
  params: null,
};

function renderStatus() {
  statusEl.textContent = t(currentStatus.key, currentStatus.params);
  statusEl.className = "status " + currentStatus.state;
}

const kernel = new RunnerKernel({
  onStatus(state, key, params) {
    currentStatus = { state, key, params };
    renderStatus();
    document.dispatchEvent(
      new CustomEvent("zz:kernelstatus", {
        detail: { state, key, params },
      })
    );
  },
  onPackage(packageName, status, message) {
    document.dispatchEvent(
      new CustomEvent("zz:package", {
        detail: { package: packageName, status, message },
      })
    );
  },
  onPackages(loaded) {
    document.dispatchEvent(
      new CustomEvent("zz:packages", {
        detail: { loaded },
      })
    );
  },
  onLine(kind, text, i18nMeta) {
    appendLine(kind, text, i18nMeta);
  },
  onImages(images) {
    addImages(images);
  },
  onRunStart() {
    clearFigures();
    appendLine("meta", "", {
      key: "output.runStart",
      params: { time: timeLabel() },
    });
  },
  onRunEnd(info) {
    finishRunHistory(info.error, info.elapsed);
  },
  setRunDisabled(disabled) {
    runBtn.disabled = disabled;
  },
});

function runNow() {
  if (!editor || !kernel.ready || kernel.busy || kernel.packageBusy) return;
  if (dirty) saveDraftNow(true);
  const code = editor.getValue();
  if (!kernel.run(code, currentStdin)) return;
  beginRunHistory(code, currentStdin);
  if (!currentStdin && usesInputFunction(code)) {
    appendLine("sys", "", { key: "stdin.missingHint" });
  }
}

runBtn.addEventListener("click", runNow);

$("btn-restart").addEventListener("click", () => {
  appendLine("sys", "", { key: "output.restarting" });
  kernel.restart();
});

$("btn-clear").addEventListener("click", () => {
  outputEl.replaceChildren();
  outputTruncated = false;
  clearFigures();
  appendLine("sys", "", { key: "output.cleared" });
});

document.addEventListener("zz:languagechange", () => {
  renderStatus();
  refreshTranslatedLines();
  renderDraftBanner();
  renderDraftStatus();
  renderStdinState();
  renderHistoryState();
  renderShortcutSettings();
  if (historyDialog.open) renderHistoryList();
  syncEditorChrome();
  figuresEl.querySelectorAll("img").forEach((img) => {
    img.alt = t("editor.figureAlt");
  });
});

kernel.boot();

/* 供 account.js 调用，避免暴露编辑器与内核内部细节 */
window.Zzurvanaes = {
  getCode() {
    return editor ? editor.getValue() : "";
  },
  setCode(code) {
    if (!editor) return;
    clearTimeout(draftTimer);
    draftTimer = null;
    clearStoredDraft();
    hideDraftBanner();
    setDraftStatus(null);
    dirty = false;
    editor.setValue(code);
    updateEditorStatus();
    editor.focus();
    editor.refresh();
  },
  getStarterCode() {
    return starterCode();
  },
  isDirty() {
    return dirty;
  },
  getStdin() {
    return currentStdin;
  },
  refreshEditor() {
    if (editor) editor.refresh();
  },
  isKernelReady() {
    return Boolean(kernel.ready);
  },
  getLoadedPackages() {
    return Array.isArray(kernel.loadedPackages)
      ? kernel.loadedPackages.slice()
      : [];
  },
  loadPackages(names) {
    return kernel.loadPackages(names);
  },
};
