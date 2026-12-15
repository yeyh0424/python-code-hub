"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.ZzurvanaesI18n;
  const apiClient = window.ZzurvanaesApi;
  const t = (key, params) => i18n.t(key, params);

  const COMMENT_MAX = 1000;

  const els = {
    state: $("view-state"),
    article: $("snippet-view"),
    title: $("view-title"),
    officialBadge: $("view-official-badge"),
    description: $("view-description"),
    meta: $("view-meta"),
    stats: $("view-stats"),
    tags: $("view-tags"),
    favorite: $("btn-favorite"),
    favoriteIcon: $("favorite-icon"),
    favoriteLabel: $("favorite-label"),
    favoriteCount: $("favorite-count"),
    fork: $("btn-fork"),
    forkLabel: $("fork-label"),
    forkSource: $("view-fork-source"),
    code: $("view-code"),
    length: $("view-length"),
    copyCode: $("btn-copy-code"),
    copyLink: $("btn-copy-link"),
    commentsCount: $("comments-count"),
    commentsLogin: $("comments-login"),
    commentsLoginLink: $("comments-login-link"),
    commentsList: $("comments-list"),
    commentForm: $("comment-form"),
    commentBody: $("comment-body"),
    commentCounter: $("comment-counter"),
    commentSubmit: $("comment-submit"),
    commentError: $("comment-error"),
    toast: $("toast"),
  };

  let currentCode = "";
  let lastSnippet = null;
  let lastError = null;

  let viewer = null;
  let commentsCache = [];
  let commentsTotal = 0;
  let commentsDisplayed = 0;
  let commentsStatus = "loading";
  let commentsError = null;
  let commentsPublicId = "";
  let commentBusy = false;
  let commentErrorState = null;
  let favoriteBusy = false;
  let forkBusy = false;

  const SITE_URL = "https://zzurvanaes.info";

  function setMeta(attribute, name, content) {
    let element = document.head.querySelector(
      `meta[${attribute}="${name}"]`
    );
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, name);
      document.head.appendChild(element);
    }
    element.setAttribute("content", content);
  }

  function canonicalUrl() {
    const publicId = publicIdFromPath();
    return publicId
      ? SITE_URL + "/s/" + encodeURIComponent(publicId)
      : SITE_URL + "/library";
  }

  function applyPageMeta({ title, description, robots }) {
    const canonical = canonicalUrl();
    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", robots);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", canonical);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    const link = document.head.querySelector('link[rel="canonical"]');
    if (link) link.setAttribute("href", canonical);
  }

  document.title = t("meta.view.title");

  let toastTimer = null;
  function showToast(message, kind = "ok") {
    els.toast.textContent = message;
    els.toast.className = "toast" + (kind === "error" ? " error" : "");
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3200);
  }

  function formatDateTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(i18n.getLanguage(), {
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function loginUrl() {
    const next = location.pathname + location.search;
    return "/?login=1&next=" + encodeURIComponent(next);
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

  function renderTags(tags) {
    els.tags.replaceChildren();
    if (!tags || !tags.length) {
      els.tags.hidden = true;
      return;
    }
    for (const tag of tags) {
      const chip = document.createElement("span");
      chip.className = "tag";
      const key = String(tag).toLocaleLowerCase();
      if (key === "beginner" || key === "intermediate" || key === "advanced") {
        chip.classList.add("difficulty", "difficulty-" + key);
      }
      chip.setAttribute("role", "listitem");
      chip.textContent = i18n.tagLabel(tag);
      els.tags.appendChild(chip);
    }
    els.tags.hidden = false;
  }

  function updateSnippetStats(snippet) {
    els.stats.textContent = t("view.stats", {
      views: snippet.views || 0,
      copies: snippet.copies || 0,
    });
    els.stats.hidden = false;
  }

  function renderFavorite() {
    if (!lastSnippet) {
      els.favorite.hidden = true;
      return;
    }
    const active = Boolean(lastSnippet.favorited);
    const label = t(active ? "view.favorited" : "view.favorite");
    els.favorite.hidden = false;
    els.favoriteIcon.textContent = active ? "★" : "☆";
    els.favoriteLabel.textContent = label;
    els.favoriteCount.textContent = String(lastSnippet.favorite_count || 0);
    els.favorite.classList.toggle("active", active);
    els.favorite.setAttribute("aria-pressed", active ? "true" : "false");
    els.favorite.title = t(
      active ? "view.favoritedTitle" : "view.favoriteTitle"
    );
  }

  function renderFork() {
    if (!lastSnippet) {
      els.fork.hidden = true;
      return;
    }
    els.fork.hidden = Boolean(lastSnippet.is_own);
    els.fork.disabled = forkBusy;
    els.forkLabel.textContent = t(forkBusy ? "view.forking" : "view.fork");
  }

  function renderForkSource(snippet) {
    const source = snippet.forked_from_source;
    els.forkSource.hidden = !source;
    els.forkSource.replaceChildren();
    if (!source) return;
    const link = document.createElement("a");
    link.href = "/s/" + encodeURIComponent(source.public_id);
    link.textContent = t("view.forkSource", {
      author: source.author,
      title: source.title,
    });
    els.forkSource.appendChild(link);
  }

  function updateSnippetMeta(snippet) {
    const description = (snippet.description || "").trim();
    els.officialBadge.hidden = !snippet.is_official;
    els.officialBadge.textContent = t("library.badgeOfficial");
    els.description.textContent = description;
    els.description.hidden = !description;

    els.meta.replaceChildren();
    els.meta.append(t("view.metaPrefix"));
    const authorLink = document.createElement("a");
    authorLink.className = "view-author-link";
    authorLink.href = "/u/" + encodeURIComponent(snippet.author);
    authorLink.textContent = "@" + snippet.author;
    authorLink.title = t("view.authorLinkTitle", {
      author: snippet.author,
    });
    els.meta.append(
      authorLink,
      t("view.metaSuffix", { time: formatDateTime(snippet.updated_at) })
    );

    renderForkSource(snippet);
    els.length.textContent = t("view.length", {
      count: snippet.code.length,
    });
    renderTags(snippet.tags);
    updateSnippetStats(snippet);
    renderFavorite();
    renderFork();
    applyPageMeta({
      title: snippet.title + " · Zzurvanaes",
      description:
        description ||
        t("meta.share.description", {
          title: snippet.title,
          author: snippet.author,
        }),
      robots: "index,follow",
    });
  }

  function renderError(info) {
    lastSnippet = null;
    lastError = info;
    els.state.removeAttribute("data-i18n");
    els.state.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = t(info.titleKey);
    const text = document.createElement("p");
    if (info.detailError) {
      text.textContent = apiClient.localizedError(info.detailError);
    } else if (info.detailKey) {
      text.textContent = t(info.detailKey, info.detailParams);
    } else {
      text.textContent = info.detailText || "";
    }
    const link = document.createElement("a");
    link.className = "btn ghost";
    link.href = "/library";
    link.textContent = t("view.back");
    els.state.append(heading, text, link);
    els.state.hidden = false;
    els.article.hidden = true;
    els.stats.hidden = true;
    els.tags.hidden = true;
    els.officialBadge.hidden = true;
    els.description.hidden = true;
    els.favorite.hidden = true;
    els.fork.hidden = true;
    els.forkSource.hidden = true;
    applyPageMeta({
      title: t("meta.notFound.title"),
      description: t("meta.shareError.description"),
      robots: "noindex,nofollow",
    });
  }

  function publicIdFromPath() {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts.length < 2 || parts[0] !== "s") return "";
    try {
      return decodeURIComponent(parts[parts.length - 1]);
    } catch (_) {
      return "";
    }
  }

  function recordView(publicId) {
    const key = "zzurvanaes.viewed." + publicId;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch (_) {
      // 会话存储不可用时仍记录一次浏览
    }

    apiClient
      .request(
        "/api/public/snippets/" + encodeURIComponent(publicId) + "/view",
        { method: "POST" }
      )
      .then((data) => {
        try {
          sessionStorage.setItem(key, "1");
        } catch (_) {
          // 忽略存储异常
        }
        if (!lastSnippet || lastSnippet.public_id !== publicId) return;
        lastSnippet.views = data.views;
        lastSnippet.copies = data.copies;
        updateSnippetStats(lastSnippet);
      })
      .catch(() => {
        // 统计失败不影响代码阅读
      });
  }

  function recordCopy(publicId) {
    if (!publicId) return;
    apiClient
      .request(
        "/api/public/snippets/" + encodeURIComponent(publicId) + "/copy",
        { method: "POST" }
      )
      .then((data) => {
        if (!lastSnippet || lastSnippet.public_id !== publicId) return;
        lastSnippet.views = data.views;
        lastSnippet.copies = data.copies;
        updateSnippetStats(lastSnippet);
      })
      .catch(() => {
        // 统计失败不影响复制
      });
  }

  /* ----------------------------------------------------------- 评论 */

  function renderCommentForm() {
    const loggedIn = Boolean(viewer);
    const hasSnippet = Boolean(lastSnippet);
    els.commentsLogin.hidden = loggedIn || !hasSnippet;
    els.commentForm.hidden = !loggedIn || !hasSnippet;
    els.commentsLoginLink.href = loginUrl();
    els.commentSubmit.disabled = commentBusy;
    els.commentSubmit.textContent = t(
      commentBusy ? "comments.submitting" : "comments.submit"
    );
  }

  function updateCommentCounter() {
    els.commentCounter.textContent = `${els.commentBody.value.length} / ${COMMENT_MAX}`;
  }

  function showCommentError(message, i18nMeta = null) {
    commentErrorState = i18nMeta || { text: message };
    els.commentError.textContent = message;
    els.commentError.hidden = false;
  }

  async function deleteComment(comment) {
    if (!window.confirm(t("comments.deleteConfirm"))) return;
    try {
      await apiClient.request(
        "/api/comments/" + encodeURIComponent(comment.id),
        { method: "DELETE" }
      );
      commentsCache = commentsCache.filter((item) => item.id !== comment.id);
      commentsTotal = Math.max(0, commentsTotal - 1);
      commentsDisplayed = commentsCache.length;
      renderComments();
      showToast(t("comments.deleted"));
    } catch (error) {
      if (error.status === 401) {
        location.href = loginUrl();
        return;
      }
      showToast(apiClient.localizedError(error), "error");
    }
  }

  function appendComment(comment) {
    const item = document.createElement("article");
    item.className = "comment";

    const head = document.createElement("header");
    head.className = "comment-head";

    const author = document.createElement("strong");
    author.className = "comment-author";
    author.textContent = "@" + comment.author;

    const time = document.createElement("time");
    time.className = "comment-time";
    time.dateTime = comment.created_at || "";
    time.textContent = formatDateTime(comment.created_at);

    head.append(author, time);

    if (comment.can_delete) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-btn danger comment-delete";
      remove.textContent = "✕";
      remove.title = t("comments.delete");
      remove.setAttribute(
        "aria-label",
        t("comments.deleteAria", { author: comment.author })
      );
      remove.addEventListener("click", () => deleteComment(comment));
      head.appendChild(remove);
    }

    const body = document.createElement("p");
    body.className = "comment-body";
    body.textContent = comment.body;

    item.append(head, body);
    els.commentsList.appendChild(item);
  }

  function renderComments() {
    if (commentsStatus === "ready") {
      els.commentsCount.textContent = t("comments.count", {
        count: commentsTotal,
      });
    } else if (commentsStatus === "loading") {
      els.commentsCount.textContent = t("comments.loading");
    } else {
      els.commentsCount.textContent = "";
    }

    els.commentsList.replaceChildren();

    if (commentsStatus === "loading") {
      const loading = document.createElement("p");
      loading.className = "comments-empty";
      loading.textContent = t("comments.loading");
      els.commentsList.appendChild(loading);
    } else if (commentsStatus === "error") {
      const box = document.createElement("div");
      box.className = "comments-empty error";
      const text = document.createElement("p");
      text.textContent = commentsError
        ? apiClient.localizedError(commentsError)
        : t("comments.loadFailed");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn ghost mini";
      retry.textContent = t("comments.retry");
      retry.addEventListener("click", () => loadComments(commentsPublicId));
      box.append(text, retry);
      els.commentsList.appendChild(box);
    } else if (!commentsCache.length) {
      const empty = document.createElement("p");
      empty.className = "comments-empty";
      empty.textContent = t("comments.empty");
      els.commentsList.appendChild(empty);
    } else {
      for (const comment of commentsCache) appendComment(comment);
      if (commentsTotal > commentsDisplayed) {
        const note = document.createElement("p");
        note.className = "comments-limit";
        note.textContent = t("comments.limitNote", {
          shown: commentsDisplayed,
          total: commentsTotal,
        });
        els.commentsList.appendChild(note);
      }
    }

    renderCommentForm();
  }

  async function loadComments(publicId) {
    if (!publicId) return;
    commentsPublicId = publicId;
    commentsStatus = "loading";
    commentsError = null;
    renderComments();

    try {
      const data = await apiClient.request(
        "/api/public/snippets/" +
          encodeURIComponent(publicId) +
          "/comments"
      );
      if (commentsPublicId !== publicId) return;
      commentsCache = Array.isArray(data.comments) ? data.comments : [];
      commentsTotal = Number(data.total) || 0;
      commentsDisplayed = Number.isFinite(data.displayed)
        ? data.displayed
        : commentsCache.length;
      commentsStatus = "ready";
      renderComments();
    } catch (error) {
      if (commentsPublicId !== publicId) return;
      commentsError = error;
      commentsStatus = "error";
      renderComments();
    }
  }

  async function loadViewer() {
    try {
      const data = await apiClient.request("/api/me");
      viewer = data.user || null;
    } catch (_) {
      viewer = null;
    }
    renderCommentForm();
    renderFork();
  }

  const viewerPromise = loadViewer();

  els.commentBody.addEventListener("input", () => {
    updateCommentCounter();
    if (!els.commentError.hidden) {
      els.commentError.hidden = true;
      commentErrorState = null;
    }
  });

  els.commentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (commentBusy) return;
    if (!viewer) {
      location.href = loginUrl();
      return;
    }

    const body = els.commentBody.value.trim();
    if (!body) {
      showCommentError(t("comments.emptyError"), {
        key: "comments.emptyError",
      });
      return;
    }

    commentBusy = true;
    commentErrorState = null;
    els.commentError.hidden = true;
    renderCommentForm();

    try {
      await apiClient.request(
        "/api/public/snippets/" +
          encodeURIComponent(commentsPublicId) +
          "/comments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body }),
        }
      );
      els.commentBody.value = "";
      updateCommentCounter();
      showToast(t("comments.posted"));
      await loadComments(commentsPublicId);
    } catch (error) {
      if (error.status === 401) {
        location.href = loginUrl();
        return;
      }
      showCommentError(apiClient.localizedError(error), { error });
    } finally {
      commentBusy = false;
      renderCommentForm();
    }
  });

  /* ----------------------------------------------------------- 收藏 */

  els.favorite.addEventListener("click", async () => {
    if (!lastSnippet || favoriteBusy) return;
    await viewerPromise;
    if (!viewer) {
      location.href = loginUrl();
      return;
    }

    favoriteBusy = true;
    els.favorite.disabled = true;
    try {
      const data = await apiClient.request(
        "/api/public/snippets/" +
          encodeURIComponent(lastSnippet.public_id) +
          "/favorite",
        { method: "POST" }
      );
      if (!lastSnippet) return;
      lastSnippet.favorited = Boolean(data.favorited);
      lastSnippet.favorite_count = Number(data.count) || 0;
      renderFavorite();
      showToast(
        t(data.favorited ? "view.favoriteAdded" : "view.favoriteRemoved")
      );
    } catch (error) {
      if (error.status === 401) {
        location.href = loginUrl();
        return;
      }
      showToast(apiClient.localizedError(error), "error");
    } finally {
      favoriteBusy = false;
      els.favorite.disabled = false;
    }
  });

  /* ----------------------------------------------------------- Fork */

  els.fork.addEventListener("click", async () => {
    if (!lastSnippet || forkBusy) return;
    await viewerPromise;
    if (!viewer) {
      location.href = loginUrl();
      return;
    }
    if (lastSnippet.is_own) {
      showToast(t("view.forkOwn"), "error");
      return;
    }

    forkBusy = true;
    renderFork();
    try {
      const data = await apiClient.request(
        "/api/public/snippets/" +
          encodeURIComponent(lastSnippet.public_id) +
          "/fork",
        { method: "POST" }
      );
      location.assign(
        "/?snippet=" + encodeURIComponent(data.snippet.id)
      );
    } catch (error) {
      if (error.status === 401) {
        location.href = loginUrl();
        return;
      }
      showToast(apiClient.localizedError(error), "error");
    } finally {
      forkBusy = false;
      renderFork();
    }
  });

  /* ----------------------------------------------------------- 加载 */

  async function load() {
    const publicId = publicIdFromPath();
    if (!publicId) {
      renderError({
        titleKey: "view.cannotOpen",
        detailKey: "view.incompleteLink",
      });
      return;
    }

    try {
      const data = await apiClient.request(
        "/api/public/snippets/" + encodeURIComponent(publicId)
      );

      const snippet = data.snippet;
      currentCode = snippet.code;
      lastSnippet = snippet;
      lastError = null;

      els.title.textContent = snippet.title;
      updateSnippetMeta(snippet);
      els.code.textContent = snippet.code;

      els.state.hidden = true;
      els.article.hidden = false;
      recordView(publicId);
      await Promise.allSettled([viewerPromise, loadComments(publicId)]);
      renderFavorite();
      renderFork();
      renderCommentForm();
    } catch (error) {
      if (error.status === 404) {
        renderError({
          titleKey: "view.cannotOpen",
          detailKey: "view.notFound",
        });
        return;
      }
      renderError({
        titleKey: "view.loadFailedTitle",
        detailError: error,
      });
    }
  }

  els.copyCode.addEventListener("click", async () => {
    const copied = await copyText(currentCode);
    if (copied && lastSnippet) recordCopy(lastSnippet.public_id);
    showToast(
      t(copied ? "view.copiedCode" : "view.copyCodeFailed"),
      copied ? "ok" : "error"
    );
  });

  els.copyLink.addEventListener("click", async () => {
    const copied = await copyText(location.href);
    showToast(
      t(copied ? "view.linkCopied" : "view.copyLinkFailed"),
      copied ? "ok" : "error"
    );
  });

  document.addEventListener("zz:languagechange", () => {
    if (lastSnippet) {
      updateSnippetMeta(lastSnippet);
    } else if (lastError) {
      renderError(lastError);
    } else {
      applyPageMeta({
        title: t("meta.view.title"),
        description: t("meta.shareError.description"),
        robots: "noindex,nofollow",
      });
    }
    renderComments();
    updateCommentCounter();
    if (commentErrorState && !els.commentError.hidden) {
      els.commentError.textContent = commentErrorState.error
        ? apiClient.localizedError(commentErrorState.error)
        : t(commentErrorState.key);
    }
  });

  updateCommentCounter();
  load();
})();