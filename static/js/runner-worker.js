/* Zzurvanaes Python 运行内核（Web Worker）
 * 使用 Pyodide 在浏览器内执行用户代码；主线程可在超时后 terminate 本 Worker。
 */
"use strict";

const PYODIDE_VERSION = "0.26.4";
const CDN_BASE = "https://cdn.jsdelivr.net/pyodide/v" + PYODIDE_VERSION + "/full/";
const HEARTBEAT_MS = 10_000;

importScripts(CDN_BASE + "pyodide.js");

let pyodide = null;

function post(type, payload) {
  self.postMessage(Object.assign({ type }, payload || {}));
}

function startHeartbeat(phase, packageName) {
  const started = Date.now();
  const send = () => {
    post("progress", {
      phase,
      package: packageName || null,
      seconds: Math.round((Date.now() - started) / 1000),
    });
  };
  send();
  return setInterval(send, HEARTBEAT_MS);
}

function describe(error) {
  if (!error) return "";
  const text = error.message || String(error);
  return text.trim();
}

function isDuplicatePackageMessage(text) {
  const value = text.trim().toLocaleLowerCase();
  return (
    value.endsWith("already loaded from default channel") ||
    value === "no new packages to load"
  );
}

function reportPackageMessage(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !isDuplicatePackageMessage(line));
  if (lines.length) post("system", { text: lines.join("\n") });
}

function loadedPackageNames() {
  if (!pyodide || !pyodide.loadedPackages) return [];
  return Object.keys(pyodide.loadedPackages);
}

async function boot() {
  const heartbeat = startHeartbeat("boot");
  try {
    post("system", { key: "kernel.engineLoadingDetail" });
    pyodide = await loadPyodide({ indexURL: CDN_BASE });

    pyodide.setStdout({
      batched: (text) => post("stdout", { text }),
    });
    pyodide.setStderr({
      batched: (text) => post("stderr", { text }),
    });

    await pyodide.runPythonAsync(`
import os, warnings
os.environ["MPLBACKEND"] = "Agg"
os.environ.setdefault("MPLCONFIGDIR", "/tmp")
warnings.filterwarnings("ignore", message=".*non-interactive.*")
warnings.filterwarnings("ignore", message=".*non-GUI backend.*")
warnings.filterwarnings("ignore", message=r"\\s*Pyarrow will become a required dependency.*")

import sys, io, base64

class _ZStdin(io.StringIO):
    encoding = "utf-8"
    errors = "strict"

    def isatty(self):
        return False

def _z_set_stdin(text):
    sys.stdin = _ZStdin(text or "")

def _z_prepare_plotting():
    # Worker 内没有 DOM，matplotlib-pyodide 的交互后端不可用，强制切换 Agg
    try:
        import matplotlib
        matplotlib.use("Agg", force=True)
    except ImportError:
        pass

def _z_collect_figures():
    mpl = sys.modules.get("matplotlib")
    if mpl is None:
        return []
    import matplotlib.pyplot as plt
    images = []
    for num in plt.get_fignums():
        fig = plt.figure(num)
        buf = io.BytesIO()
        fig.savefig(buf, format="png", dpi=100, bbox_inches="tight")
        images.append(base64.b64encode(buf.getvalue()).decode("ascii"))
        plt.close(fig)
    return images
`);

    post("ready");
    post("packages", { loaded: loadedPackageNames() });
  } catch (error) {
    post("fatal", { message: describe(error) });
  } finally {
    clearInterval(heartbeat);
  }
}

async function loadPackages(id, names) {
  if (!pyodide) {
    post("packages", {
      id,
      loaded: [],
      errors: [{ package: null, message: "kernel not ready" }],
    });
    return;
  }

  const errors = [];
  for (const name of names) {
    post("package", { id, package: name, status: "loading" });
    const heartbeat = startHeartbeat("loading", name);
    try {
      await pyodide.loadPackage(name, {
        messageCallback: reportPackageMessage,
      });
      post("package", { id, package: name, status: "ready" });
    } catch (error) {
      const message = describe(error);
      errors.push({ package: name, message });
      post("package", { id, package: name, status: "error", message });
    } finally {
      clearInterval(heartbeat);
    }
  }
  post("packages", { id, loaded: loadedPackageNames(), errors });
}

async function run(id, code, stdinText) {
  if (!pyodide) {
    post("result", { id, errorKey: "kernel.notReady", images: [] });
    return;
  }

  let error = null;
  let errorKey = null;
  let images = [];

  post("phase", { phase: "loading" });
  const heartbeat = startHeartbeat("loading");
  try {
    await pyodide.loadPackagesFromImports(code, {
      messageCallback: reportPackageMessage,
    });
  } catch (_) {
    // 包加载失败时不阻断执行，让 Python 自身抛出更直观的 ImportError
  } finally {
    clearInterval(heartbeat);
  }
  post("phase", { phase: "running" });

  try {
    await pyodide.runPythonAsync("_z_prepare_plotting()");
  } catch (_) {
    // matplotlib 未安装或准备失败时不影响其他代码
  }

  const stdin =
    typeof stdinText === "string" ? stdinText.replace(/\r\n?/g, "\n") : "";
  try {
    pyodide.globals.set("_z_stdin_payload", stdin);
    await pyodide.runPythonAsync("_z_set_stdin(_z_stdin_payload)");
  } catch (_) {
    // 标准输入设置失败时继续运行，input() 将得到空输入
  } finally {
    try {
      pyodide.globals.delete("_z_stdin_payload");
    } catch (_) {
      // 旧版 Pyodide 可能没有 delete，保留变量不影响执行
    }
  }

  try {
    const result = await pyodide.runPythonAsync(code);
    if (result && typeof result.destroy === "function") result.destroy();
  } catch (runError) {
    error = describe(runError);
    if (!error) errorKey = "kernel.unknownError";
  }

  try {
    const figures = await pyodide.runPythonAsync("_z_collect_figures()");
    images = figures.toJs();
    figures.destroy();
  } catch (_) {
    // 图表提取失败不影响主体结果
  }

  post("result", { id, error, errorKey, images });
  post("packages", { loaded: loadedPackageNames() });
}

self.onmessage = (event) => {
  const message = event.data || {};
  if (message.type === "run") {
    run(message.id, message.code, message.stdin);
  } else if (message.type === "load-packages") {
    loadPackages(
      message.id,
      Array.isArray(message.packages) ? message.packages : []
    );
  }
};

boot();