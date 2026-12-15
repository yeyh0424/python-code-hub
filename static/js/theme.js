"use strict";

/*
 * 主题初始化与切换。此脚本在 <head> 中同步加载，先于样式表执行，
 * 避免刷新时出现深色/浅色闪烁。
 */
(() => {
  const KEY = "zzurvanaes.theme";
  const root = document.documentElement;
  let theme = "dark";

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (_) {
    // localStorage 不可用时使用默认深色主题
  }

  function labelFor(value) {
    const light = value === "light";
    const key = light ? "theme.toDark" : "theme.toLight";
    const i18n = window.ZzurvanaesI18n;
    if (i18n) {
      return { key, title: i18n.t(key), aria: i18n.t("theme.toggle") };
    }
    return {
      key,
      title: light ? "切换为深色主题" : "切换为浅色主题",
      aria: "切换主题",
    };
  }

  function syncButton(button) {
    const light = theme === "light";
    const label = labelFor(theme);
    button.dataset.i18nTitle = label.key;
    button.setAttribute("aria-pressed", light ? "true" : "false");
    button.setAttribute("aria-label", label.aria);
    button.title = label.title;
  }

  function apply(value, persist) {
    theme = value === "light" ? "light" : "dark";
    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute("content", theme === "light" ? "#f5f7fb" : "#0b0e14");
    }
    document
      .querySelectorAll("[data-theme-toggle]")
      .forEach(syncButton);

    if (persist) {
      try {
        localStorage.setItem(KEY, theme);
      } catch (_) {
        // 无法持久化时仍应用本次主题
      }
      document.dispatchEvent(
        new CustomEvent("zz:themechange", { detail: { theme } })
      );
    }
    return theme;
  }

  function bind() {
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      syncButton(button);
      if (button.dataset.themeBound === "1") return;
      button.dataset.themeBound = "1";
      button.addEventListener("click", () => {
        apply(theme === "light" ? "dark" : "light", true);
      });
    });
    document.addEventListener("zz:languagechange", () => {
      document.querySelectorAll("[data-theme-toggle]").forEach(syncButton);
    });
  }

  apply(theme, false);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  window.ZzurvanaesTheme = {
    apply(value) {
      return apply(value, true);
    },
    get() {
      return theme;
    },
    toggle() {
      return apply(theme === "light" ? "dark" : "light", true);
    },
  };
})();