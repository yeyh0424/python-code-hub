"use strict";

/* 把用户请求的路径显示在 404 页面中；纯文本写入，避免注入。 */
(() => {
  const target = document.getElementById("notFoundPath");
  if (!target) return;

  let path = location.pathname || "/";
  try {
    path = decodeURIComponent(path);
  } catch (_) {
    // 非法编码时保留原始路径
  }
  target.textContent = path;
})();