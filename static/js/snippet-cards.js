"use strict";

/* 代码库与作者主页共用的卡片渲染，作者名是独立链接。 */
(() => {
  const i18n = window.ZzurvanaesI18n;
  const t = (key, params) => i18n.t(key, params);
  const DIFFICULTIES = new Set(["beginner", "intermediate", "advanced"]);

  function formatTime(iso) {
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

  function appendTags(card, tags) {
    if (!tags || !tags.length) return;
    const row = document.createElement("div");
    row.className = "card-tags";
    for (const tag of tags) {
      const chip = document.createElement("span");
      chip.className = "tag";
      const key = String(tag).toLocaleLowerCase();
      if (DIFFICULTIES.has(key)) {
        chip.classList.add("difficulty", "difficulty-" + key);
      }
      chip.textContent = i18n.tagLabel(tag);
      row.appendChild(chip);
    }
    card.appendChild(row);
  }

  function renderSnippetCards(container, snippets) {
    container.replaceChildren();

    for (const snippet of snippets) {
      const card = document.createElement("article");
      card.className = "snippet-card";
      const isOfficial = Boolean(snippet.is_official);
      const description = (snippet.description || "").trim();
      if (isOfficial) card.classList.add("is-official");
      if (description) card.classList.add("has-description");

      const top = document.createElement("div");
      top.className = "card-top";

      const title = document.createElement("h3");
      title.className = "card-title";
      const titleLink = document.createElement("a");
      titleLink.className = "card-title-link";
      titleLink.href = "/s/" + encodeURIComponent(snippet.public_id);
      titleLink.title = snippet.title;
      titleLink.textContent = snippet.title;
      title.appendChild(titleLink);

      const badge = document.createElement("span");
      badge.className = "badge" + (isOfficial ? " official" : "");
      badge.textContent = t(
        isOfficial ? "library.badgeOfficial" : "library.badgePublic"
      );

      top.append(title, badge);

      let summary = null;
      if (description) {
        summary = document.createElement("p");
        summary.className = "card-description";
        summary.textContent = description;
      }

      const excerpt = document.createElement("p");
      excerpt.className = "card-excerpt";
      const clean = (snippet.excerpt || "")
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      excerpt.textContent = clean || t("library.noContent");

      const meta = document.createElement("div");
      meta.className = "card-meta";

      const authorLink = document.createElement("a");
      authorLink.className = "card-author";
      authorLink.href = "/u/" + encodeURIComponent(snippet.author);
      authorLink.textContent = "@" + snippet.author;
      authorLink.title = t("view.authorLinkTitle", {
        author: snippet.author,
      });

      const metaRest = document.createElement("span");
      metaRest.textContent = t("library.cardMetaRest", {
        time: formatTime(snippet.updated_at),
        count: snippet.code_length,
      });
      meta.append(authorLink, metaRest);

      const stats = document.createElement("div");
      stats.className = "card-stats";
      stats.textContent = t("library.cardStats", {
        views: snippet.views || 0,
        copies: snippet.copies || 0,
      });

      card.append(top);
      if (summary) card.appendChild(summary);
      card.append(excerpt);
      appendTags(card, snippet.tags);
      card.append(meta, stats);
      container.appendChild(card);
    }
  }

  window.ZzurvanaesCards = { renderSnippetCards };
})();