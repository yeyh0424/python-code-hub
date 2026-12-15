"use strict";

/*
 * 全站用户反馈入口：浮動按钮 + 原生对话框。
 * 匿名或登录用户都可以提交，提交内容由服务端做长度、类型和频率校验。
 */
(() => {
  const i18n = window.ZzurvanaesI18n;
  const api = window.ZzurvanaesApi;
  if (!i18n || !api) return;

  const MAX_MESSAGE = 2000;
  let els = null;
  let submitting = false;

  const template = `
    <form id="feedback-form" class="feedback-form" novalidate>
      <header class="dialog-head">
        <h3 id="feedback-title" data-i18n="feedback.title">发送反馈</h3>
        <button class="icon-btn" type="button" data-feedback-close data-i18n-aria-label="action.close" aria-label="关闭">×</button>
      </header>
      <p class="dialog-desc" data-i18n="feedback.desc">遇到问题、想提新功能，或发现代码库内容有误？欢迎告诉我们。</p>
      <label class="field">
        <span data-i18n="feedback.categoryLabel">反馈类型</span>
        <select id="feedback-category">
          <option value="bug" data-i18n="feedback.categoryBug">问题反馈</option>
          <option value="feature" data-i18n="feedback.categoryFeature">功能建议</option>
          <option value="content" data-i18n="feedback.categoryContent">内容纠错</option>
          <option value="other" data-i18n="feedback.categoryOther">其他</option>
        </select>
      </label>
      <div class="feedback-row">
        <label class="field">
          <span data-i18n="feedback.nameLabel">称呼（选填）</span>
          <input id="feedback-name" type="text" maxlength="40" autocomplete="nickname" data-i18n-placeholder="feedback.namePlaceholder" placeholder="如何称呼你" />
        </label>
        <label class="field">
          <span data-i18n="feedback.emailLabel">邮箱（选填）</span>
          <input id="feedback-email" type="email" maxlength="120" autocomplete="email" data-i18n-placeholder="feedback.emailPlaceholder" placeholder="方便我们回复你" />
        </label>
      </div>
      <label class="field">
        <span data-i18n="feedback.messageLabel">反馈内容</span>
        <textarea id="feedback-message" rows="5" maxlength="2000" required data-i18n-placeholder="feedback.messagePlaceholder" placeholder="请尽量描述清楚问题或建议…"></textarea>
        <small id="feedback-counter" class="feedback-counter" aria-live="polite"></small>
      </label>
      <p class="form-hint" data-i18n="feedback.privacyHint">邮箱仅用于回复，不会公开展示；提交记录会包含当前页面地址。</p>
      <p id="feedback-error" class="form-error" role="alert" hidden></p>
      <p id="feedback-status" class="feedback-status" role="status" hidden></p>
      <footer class="dialog-actions">
        <button class="btn ghost" type="button" data-feedback-close data-i18n="action.cancel">取消</button>
        <button id="feedback-submit" class="btn primary" type="submit" data-i18n="feedback.submit">提交反馈</button>
      </footer>
    </form>
  `;

  function build() {
    if (document.getElementById("feedback-fab")) return;

    const fab = document.createElement("button");
    fab.id = "feedback-fab";
    fab.className = "feedback-fab";
    fab.type = "button";
    fab.dataset.feedbackOpen = "";
    fab.setAttribute("data-i18n", "feedback.open");
    fab.setAttribute("data-i18n-aria-label", "feedback.openTitle");
    fab.setAttribute("aria-label", i18n.t("feedback.openTitle"));
    fab.textContent = i18n.t("feedback.open");

    const dialog = document.createElement("dialog");
    dialog.id = "feedback-dialog";
    dialog.className = "dialog feedback-dialog";
    dialog.setAttribute("aria-labelledby", "feedback-title");
    dialog.innerHTML = template;

    document.body.append(fab, dialog);

    els = {
      fab,
      dialog,
      form: dialog.querySelector("#feedback-form"),
      category: dialog.querySelector("#feedback-category"),
      name: dialog.querySelector("#feedback-name"),
      email: dialog.querySelector("#feedback-email"),
      message: dialog.querySelector("#feedback-message"),
      counter: dialog.querySelector("#feedback-counter"),
      error: dialog.querySelector("#feedback-error"),
      status: dialog.querySelector("#feedback-status"),
      submit: dialog.querySelector("#feedback-submit"),
    };

    i18n.apply(document);
    updateCounter();

    fab.addEventListener("click", open);
    dialog.querySelectorAll("[data-feedback-close]").forEach((button) => {
      button.addEventListener("click", close);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
    els.message.addEventListener("input", updateCounter);
    els.form.addEventListener("submit", submit);
    document.addEventListener("zz:languagechange", updateCounter);
  }

  function updateCounter() {
    if (!els) return;
    const count = Math.min(MAX_MESSAGE, els.message.value.length);
    els.counter.textContent = i18n.t("feedback.counter", { count });
  }

  function clearFeedback() {
    if (!els) return;
    els.error.hidden = true;
    els.error.textContent = "";
    els.status.hidden = true;
    els.status.textContent = "";
  }

  function open() {
    if (!els) return;
    clearFeedback();
    if (!els.dialog.open) els.dialog.showModal();
    els.message.focus();
  }

  function close() {
    if (!els || !els.dialog.open) return;
    els.dialog.close();
  }

  function showError(message) {
    els.status.hidden = true;
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function showSuccess() {
    els.error.hidden = true;
    els.status.textContent = i18n.t("feedback.success");
    els.status.hidden = false;
  }

  function setSubmitting(value) {
    submitting = value;
    els.submit.disabled = value;
    els.submit.textContent = value
      ? i18n.t("feedback.sending")
      : i18n.t("feedback.submit");
  }

  async function submit(event) {
    event.preventDefault();
    if (!els || submitting) return;
    clearFeedback();

    const message = els.message.value.trim();
    if (!message) {
      showError(i18n.t("feedback.messageRequired"));
      els.message.focus();
      return;
    }

    const payload = {
      category: els.category.value,
      name: els.name.value.trim(),
      email: els.email.value.trim(),
      message,
      page: (location.pathname + location.search).slice(0, 200),
    };

    setSubmitting(true);
    try {
      await api.request("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      els.form.reset();
      els.category.value = "bug";
      updateCounter();
      showSuccess();
    } catch (error) {
      showError(api.localizedError(error));
    } finally {
      setSubmitting(false);
    }
  }

  build();

  window.ZzurvanaesFeedback = { open, close };
})();