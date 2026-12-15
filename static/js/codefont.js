"use strict";

/*
 * 代码字体设置：调整编辑器与分享页代码的字号/字体族。
 * 选择保存在 localStorage 的 zzurvanaes.codefont，并在两个页面间共享。
 * 除内置字体外，还支持输入本机已安装字体的自定义字体栈。
 */
(() => {
  const KEY = "zzurvanaes.codefont";
  const MIN = 12;
  const MAX = 22;
  const DEFAULT_SIZE = 14;
  const DEFAULT_FAMILY = "system";
  const CUSTOM = "custom";
  const MAX_CUSTOM = 120;
  const FAMILIES = {
    system:
      'ui-monospace, "Cascadia Code", Consolas, "JetBrains Mono", monospace',
    consolas: 'Consolas, "Cascadia Mono", "Courier New", monospace',
    cascadia: '"Cascadia Code", "Cascadia Mono", Consolas, monospace',
    courier: '"Courier New", Courier, monospace',
    firacode: '"Fira Code", "Fira Mono", "Cascadia Code", Consolas, monospace',
    jetbrains: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
    source: '"Source Code Pro", "Cascadia Code", Consolas, monospace',
    ibm: '"IBM Plex Mono", "Cascadia Mono", Consolas, monospace',
    ubuntu: '"Ubuntu Mono", "Ubuntu Monospace", "DejaVu Sans Mono", monospace',
    menlo: 'Menlo, Monaco, "DejaVu Sans Mono", monospace',
    monaco: 'Monaco, Menlo, "DejaVu Sans Mono", monospace',
    noto: '"Noto Sans Mono CJK SC", "Noto Sans Mono", "Sarasa Mono SC", monospace',
    sarasa: '"Sarasa Mono SC", "Sarasa Fixed SC", "Noto Sans Mono CJK SC", monospace',
    dejavu: '"DejaVu Sans Mono", "Liberation Mono", monospace',
    hack: '"Hack", "Cascadia Code", Consolas, monospace',
    inconsolata: '"Inconsolata", "Cascadia Code", Consolas, monospace',
    roboto: '"Roboto Mono", "Cascadia Mono", Consolas, monospace',
    space: '"Space Mono", "Courier New", monospace',
    overpass: '"Overpass Mono", "DejaVu Sans Mono", monospace',
    redhat: '"Red Hat Mono", "Cascadia Code", Consolas, monospace',
    victor: '"Victor Mono", "Cascadia Code", Consolas, monospace',
    anonymous: '"Anonymous Pro", "Courier New", monospace',
    iosevka: '"Iosevka", "Iosevka Term", "Cascadia Code", monospace',
    intel: '"Intel One Mono", "Cascadia Mono", Consolas, monospace',
  };
  const GENERIC_FAMILIES = /^(?:ui-monospace|system-ui|sans-serif|serif|monospace|cursive|fantasy)$/i;
  const PREVIEW = 'def greet(name):\n    print(f"Hello, {name}!")\n\ngreet("Zzurvanaes")';

  const root = document.documentElement;
  let state = load();
  let els = null;

  function clampSize(value) {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return DEFAULT_SIZE;
    return Math.min(MAX, Math.max(MIN, number));
  }

  function normalizeCustom(value) {
    return String(value || "")
      .replace(/[\u0000-\u001f\u007f;{}<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_CUSTOM);
  }

  function hasFamily(value) {
    return value === CUSTOM || Object.prototype.hasOwnProperty.call(FAMILIES, value);
  }

  function customStack(value) {
    const text = normalizeCustom(value);
    if (!text) return FAMILIES.system;
    const parts = text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        if (/^["'].*["']$/.test(part)) return part;
        if (GENERIC_FAMILIES.test(part)) return part;
        const clean = part.replace(/["\\]/g, "").trim();
        if (!clean) return "";
        return /\s/.test(clean) ? `"${clean}"` : clean;
      })
      .filter(Boolean);
    if (!parts.length) return FAMILIES.system;
    if (!GENERIC_FAMILIES.test(parts[parts.length - 1])) parts.push("monospace");
    return parts.join(", ");
  }

  function activeFamily() {
    return state.family === CUSTOM ? customStack(state.custom) : FAMILIES[state.family];
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        return { size: DEFAULT_SIZE, family: DEFAULT_FAMILY, custom: "" };
      }
      const parsed = JSON.parse(raw);
      let family =
        parsed && hasFamily(parsed.family) ? parsed.family : DEFAULT_FAMILY;
      const custom = normalizeCustom(parsed && parsed.custom);
      if (family === CUSTOM && !custom) family = DEFAULT_FAMILY;
      return {
        size: clampSize(parsed && parsed.size),
        family,
        custom,
      };
    } catch (_) {
      return { size: DEFAULT_SIZE, family: DEFAULT_FAMILY, custom: "" };
    }
  }

  function persist() {
    try {
      const payload = { size: state.size, family: state.family };
      if (state.family === CUSTOM || state.custom) payload.custom = state.custom;
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch (_) {
      // localStorage 不可用时仅保留本次会话设置
    }
  }

  function refreshEditor() {
    const api = window.Zzurvanaes;
    if (api && typeof api.refreshEditor === "function") {
      api.refreshEditor();
    }
  }

  function apply() {
    root.style.setProperty("--code-font-size", state.size + "px");
    root.style.setProperty("--code-font-family", activeFamily());
    root.dataset.codeFontSize = String(state.size);
    root.dataset.codeFamily = state.family;
    updateUi();
    document.dispatchEvent(
      new CustomEvent("zz:codefontchange", { detail: publicState() })
    );
  }

  function publicState() {
    const value = { size: state.size, family: state.family };
    if (state.family === CUSTOM || state.custom) value.custom = state.custom;
    return value;
  }

  function setSize(value) {
    state = { ...state, size: clampSize(value) };
    persist();
    apply();
    refreshEditor();
  }

  function setFamily(value) {
    state = { ...state, family: hasFamily(value) ? value : DEFAULT_FAMILY };
    persist();
    apply();
    refreshEditor();
  }

  function setCustom(value) {
    state = { ...state, custom: normalizeCustom(value) };
    persist();
    apply();
    refreshEditor();
  }

  function reset() {
    state = { size: DEFAULT_SIZE, family: DEFAULT_FAMILY, custom: "" };
    try {
      localStorage.removeItem(KEY);
    } catch (_) {
      // 忽略无法清除的存储
    }
    apply();
    refreshEditor();
  }

  function updateUi() {
    if (!els) return;
    els.size.value = String(state.size);
    els.size.setAttribute("aria-valuetext", state.size + " px");
    els.value.textContent = state.size + " px";
    els.family.value = state.family;
    if (els.custom && els.custom.value !== state.custom) {
      els.custom.value = state.custom;
    }
    if (els.customField) {
      els.customField.hidden = state.family !== CUSTOM;
    }
  }

  function bind() {
    const dialog = document.getElementById("font-dialog");
    const size = document.getElementById("font-size");
    const value = document.getElementById("font-size-value");
    const family = document.getElementById("font-family");
    const custom = document.getElementById("font-custom");
    const customField = document.getElementById("font-custom-field");
    const preview = document.getElementById("font-preview");
    const resetButton = document.getElementById("font-reset");
    if (!dialog || !size || !value || !family || !preview || !resetButton) {
      return;
    }

    els = { dialog, size, value, family, custom, customField, preview, resetButton };
    preview.textContent = PREVIEW;
    updateUi();

    document.querySelectorAll("[data-codefont-open]").forEach((button) => {
      button.addEventListener("click", () => {
        updateUi();
        if (!dialog.open) dialog.showModal();
        size.focus();
      });
    });

    size.addEventListener("input", () => setSize(size.value));
    family.addEventListener("change", () => {
      setFamily(family.value);
      if (family.value === CUSTOM && custom) custom.focus();
    });
    if (custom) {
      custom.addEventListener("input", () => setCustom(custom.value));
    }
    resetButton.addEventListener("click", () => {
      reset();
      size.focus();
    });

    dialog.querySelectorAll('[data-close="font-dialog"]').forEach((button) => {
      button.addEventListener("click", () => {
        if (dialog.open) dialog.close();
      });
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    document.addEventListener("zz:languagechange", updateUi);
  }

  apply();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  window.ZzurvanaesCodeFont = {
    MIN,
    MAX,
    DEFAULT_SIZE,
    DEFAULT_FAMILY,
    CUSTOM,
    FAMILIES,
    get() {
      return publicState();
    },
    setSize,
    setFamily,
    setCustom,
    reset,
  };
})();
