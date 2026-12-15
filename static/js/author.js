"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.ZzurvanaesI18n;
  const apiClient = window.ZzurvanaesApi;
  const t = (key, params) => i18n.t(key, params);

  const SITE_URL = "https://zzurvanaes.info";
  const SORTS = ["newest", "popular"];

  const els = {
    state: $("author-state"),
    view: $("author-view"),
    avatar: $("author-avatar"),
    name: $("author-name"),
    handle: $("author-handle"),
    headline: $("author-headline"),
    official: $("author-official"),
    bio: $("author-bio"),
    details: $("author-details"),
    location: $("author-location"),
    company: $("author-company"),
    website: $("author-website"),
    github: $("author-github"),
    skills: $("author-skills"),
    joined: $("author-joined"),
    edit: $("author-edit"),
    stats: $("author-stats"),
    results: $("author-results"),
    form: $("author-search-form"),
    input: $("author-search-input"),
    sort: $("author-sort"),
    count: $("author-count"),
    grid: $("author-grid"),
    pager: $("author-pager"),
    prev: $("author-prev"),
    next: $("author-next"),
    pageInfo: $("author-page-info"),
  };

  function usernameFromPath() {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts.length < 2 || parts[0] !== "u") return "";
    try {
      return decodeURIComponent(parts[parts.length - 1]);
    } catch (_) {
      return "";
    }
  }

  const username = usernameFromPath();
  const params = new URLSearchParams(location.search);

  const state = {
    author: null,
    stats: null,
    q: (params.get("q") || "").trim().slice(0, 100),
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
    sort: SORTS.includes((params.get("sort") || "").trim())
      ? params.get("sort").trim()
      : "newest",
    total: 0,
    pageSize: 20,
    status: "loading",
    listStatus: "idle",
    snippets: [],
    error: null,
    requestId: 0,
  };

  els.input.value = state.q;
  els.sort.value = state.sort;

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
    const name = state.author ? state.author.username : username;
    return SITE_URL + "/u/" + encodeURIComponent(name);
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

  function syncRobots() {
    if (!state.author) return;
    const filtered =
      Boolean(state.q) || state.sort !== "newest" || state.page > 1;
    setMeta(
      "name",
      "robots",
      filtered ? "noindex,follow" : "index,follow"
    );
  }

  function updateMeta() {
    if (state.author) {
      const bio = (state.author.bio || "").trim();
      const headline = (state.author.headline || "").trim();
      const displayName =
        (state.author.display_name || "").trim() || state.author.username;
      applyPageMeta({
        title: displayName + " · Zzurvanaes",
        description:
          bio ||
          headline ||
          t("meta.author.description", { username: state.author.username }),
        robots: "index,follow",
      });
      syncRobots();
    } else if (state.status === "notfound") {
      applyPageMeta({
        title: t("meta.author.notFound"),
        description: t("meta.author.notFoundDescription"),
        robots: "noindex,nofollow",
      });
    }
  }

  function formatDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString(i18n.getLanguage(), {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }

  function syncUrl() {
    const query = new URLSearchParams();
    if (state.q) query.set("q", state.q);
    if (state.sort !== "newest") query.set("sort", state.sort);
    if (state.page > 1) query.set("page", String(state.page));
    const suffix = query.toString();
    const name = state.author ? state.author.username : username;
    const base = "/u/" + encodeURIComponent(name);
    history.replaceState(null, "", suffix ? base + "?" + suffix : base);
    syncRobots();
  }

  function makeEmptyState(title, detail) {
    const box = document.createElement("div");
    box.className = "empty-state";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const text = document.createElement("p");
    text.textContent = detail;
    box.append(heading, text);
    return box;
  }

  function renderStats() {
    els.stats.replaceChildren();
    if (!state.stats) return;
    const items = [
      ["author.publicSnippets", state.stats.public_snippets || 0],
      ["author.views", state.stats.views || 0],
      ["author.copies", state.stats.copies || 0],
      ["author.favorites", state.stats.favorites || 0],
    ];
    for (const [labelKey, value] of items) {
      const card = document.createElement("div");
      card.className = "author-stat";
      const strong = document.createElement("strong");
      strong.textContent = String(value);
      const label = document.createElement("span");
      label.textContent = t(labelKey);
      card.append(strong, label);
      els.stats.appendChild(card);
    }
  }

  function safeHttpUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value.trim());
      if (url.protocol === "http:" || url.protocol === "https:") return url;
    } catch (_) {
      // 忽略无效链接
    }
    return null;
  }

  function renderDetails(author) {
    const location = (author.location || "").trim();
    els.location.hidden = !location;
    els.location.textContent = location
      ? t("author.location", { value: location })
      : "";

    const company = (author.company || "").trim();
    els.company.hidden = !company;
    els.company.textContent = company
      ? t("author.company", { value: company })
      : "";

    const website = safeHttpUrl(author.website);
    els.website.hidden = !website;
    if (website) {
      els.website.href = website.href;
      els.website.textContent = website.hostname.replace(/^www\./, "");
      els.website.title = t("author.website");
    } else {
      els.website.removeAttribute("href");
      els.website.textContent = "";
      els.website.removeAttribute("title");
    }

    const github = (author.github || "").trim();
    els.github.hidden = !github;
    if (github) {
      els.github.href =
        "https://github.com/" + encodeURIComponent(github);
      els.github.textContent = "@" + github;
      els.github.title = t("author.github");
    } else {
      els.github.removeAttribute("href");
      els.github.textContent = "";
      els.github.removeAttribute("title");
    }

    els.details.hidden = !(location || company || website || github);
  }

  function renderSkills(author) {
    const skills = Array.isArray(author.skills)
      ? author.skills.filter((skill) => typeof skill === "string" && skill.trim())
      : [];
    els.skills.replaceChildren();
    els.skills.hidden = skills.length === 0;
    for (const skill of skills.slice(0, 8)) {
      const chip = document.createElement("span");
      chip.className = "author-skill";
      chip.textContent = skill.trim();
      els.skills.appendChild(chip);
    }
  }

  function renderAuthor() {
    if (!state.author) return;
    const author = state.author;
    const displayName = (author.display_name || "").trim();
    els.avatar.textContent = (displayName || author.username)
      .slice(0, 1)
      .toUpperCase();
    els.name.textContent = displayName || "@" + author.username;
    els.handle.textContent = displayName ? "@" + author.username : "";
    els.handle.hidden = !displayName;
    els.official.hidden = !author.is_official;

    const headline = (author.headline || "").trim();
    els.headline.textContent = headline;
    els.headline.hidden = !headline;

    const bio = (author.bio || "").trim();
    els.bio.textContent = bio || t("author.noBio");
    els.bio.classList.toggle("is-empty", !bio);

    renderDetails(author);
    renderSkills(author);

    els.joined.textContent = author.created_at
      ? t("author.joined", { date: formatDate(author.created_at) })
      : "";
    els.edit.hidden = !author.is_self;

    renderStats();
    updateMeta();
  }

  function renderLoading() {
    els.state.hidden = false;
    els.state.removeAttribute("data-i18n");
    els.state.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = t("author.loadingTitle");
    const text = document.createElement("p");
    text.textContent = t("author.loading");
    els.state.append(heading, text);
    els.view.hidden = true;
    els.results.hidden = true;
  }

  function renderNotFound() {
    state.status = "notfound";
    state.author = null;
    els.state.hidden = false;
    els.state.removeAttribute("data-i18n");
    els.state.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = t("author.notFoundTitle");
    const text = document.createElement("p");
    text.textContent = t("author.notFoundDetail");
    const link = document.createElement("a");
    link.className = "btn ghost";
    link.href = "/library";
    link.textContent = t("author.browseLibrary");
    els.state.append(heading, text, link);
    els.view.hidden = true;
    els.results.hidden = true;
    updateMeta();
  }

  function renderAuthorError(error) {
    state.status = "error";
    state.error = error;
    els.state.hidden = false;
    els.state.removeAttribute("data-i18n");
    els.state.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = t("author.loadErrorTitle");
    const text = document.createElement("p");
    text.textContent = apiClient.localizedError(error);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn ghost";
    retry.textContent = t("author.retry");
    retry.addEventListener("click", () => load());
    els.state.append(heading, text, retry);
    els.view.hidden = true;
    els.results.hidden = true;
  }

  function countText() {
    const name = state.author ? state.author.username : username;
    if (state.q) {
      return t("author.countSearch", {
        author: name,
        query: state.q,
        count: state.total,
      });
    }
    return t("author.countAll", { author: name, count: state.total });
  }

  function renderListLoading() {
    state.listStatus = "loading";
    els.grid.replaceChildren();
    const loading = document.createElement("div");
    loading.className = "empty-state";
    loading.textContent = t("author.loading");
    els.grid.appendChild(loading);
    els.count.textContent = t("author.loading");
    els.pager.hidden = true;
  }

  function renderListError(error) {
    state.listStatus = "error";
    state.error = error;
    els.count.textContent = t("author.loadFailed");
    const box = makeEmptyState(
      t("author.loadErrorTitle"),
      apiClient.localizedError(error)
    );
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn ghost";
    retry.textContent = t("author.retry");
    retry.addEventListener("click", () => loadSnippets());
    box.appendChild(retry);
    els.grid.replaceChildren(box);
    els.pager.hidden = true;
  }

  function renderSnippets() {
    els.grid.replaceChildren();
    if (!state.snippets.length) {
      if (state.q) {
        const box = makeEmptyState(
          t("author.emptySearchTitle"),
          t("author.emptySearchDetail")
        );
        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "btn ghost";
        clear.textContent = t("author.clearSearch");
        clear.addEventListener("click", () => {
          state.q = "";
          state.page = 1;
          els.input.value = "";
          syncUrl();
          loadSnippets();
        });
        box.appendChild(clear);
        els.grid.appendChild(box);
      } else {
        els.grid.appendChild(
          makeEmptyState(
            t("author.emptyTitle", { name: state.author.username }),
            t("author.emptyDetail", { name: state.author.username })
          )
        );
      }
      return;
    }
    window.ZzurvanaesCards.renderSnippetCards(els.grid, state.snippets);
  }

  function renderPager() {
    const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
    els.pager.hidden = totalPages <= 1;
    els.pageInfo.textContent = t("library.pageInfo", {
      page: state.page,
      total: totalPages,
    });
    els.prev.disabled = state.page <= 1;
    els.next.disabled = state.page >= totalPages;
  }

  async function loadSnippets() {
    const requestId = ++state.requestId;
    renderListLoading();

    const query = new URLSearchParams({
      page: String(state.page),
      sort: state.sort,
    });
    if (state.q) query.set("q", state.q);

    try {
      const data = await apiClient.request(
        "/api/public/users/" +
          encodeURIComponent(username) +
          "/snippets?" +
          query.toString()
      );
      if (requestId !== state.requestId) return;

      state.total = Number(data.total) || 0;
      state.pageSize = Number(data.page_size) || 20;
      const lastPage = Math.max(1, Math.ceil(state.total / state.pageSize));
      if (state.page > lastPage) {
        state.page = lastPage;
        syncUrl();
        await loadSnippets();
        return;
      }

      syncUrl();
      state.snippets = Array.isArray(data.snippets) ? data.snippets : [];
      state.listStatus = "ready";
      els.count.textContent = countText();
      renderSnippets();
      renderPager();
    } catch (error) {
      if (requestId !== state.requestId) return;
      renderListError(error);
    }
  }

  async function load() {
    if (!username) {
      renderNotFound();
      return;
    }

    renderLoading();
    try {
      const data = await apiClient.request(
        "/api/public/users/" + encodeURIComponent(username)
      );
      state.author = data.author;
      state.stats = data.stats || {};
      state.status = "ready";
      state.error = null;
      els.state.hidden = true;
      els.view.hidden = false;
      els.results.hidden = false;
      renderAuthor();
      await loadSnippets();
    } catch (error) {
      if (error.status === 404) {
        renderNotFound();
      } else {
        renderAuthorError(error);
      }
    }
  }

  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    state.q = els.input.value.trim().slice(0, 100);
    state.page = 1;
    syncUrl();
    loadSnippets();
  });

  els.sort.addEventListener("change", () => {
    state.sort = SORTS.includes(els.sort.value) ? els.sort.value : "newest";
    state.page = 1;
    syncUrl();
    loadSnippets();
  });

  function goToPage(delta) {
    const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
    const next = Math.min(totalPages, Math.max(1, state.page + delta));
    if (next === state.page) return;
    state.page = next;
    syncUrl();
    loadSnippets();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  els.prev.addEventListener("click", () => goToPage(-1));
  els.next.addEventListener("click", () => goToPage(1));

  document.addEventListener("zz:languagechange", () => {
    if (state.status === "ready" && state.author) {
      renderAuthor();
      els.count.textContent = countText();
      if (state.listStatus === "ready") {
        renderSnippets();
        renderPager();
      } else if (state.listStatus === "error") {
        renderListError(state.error);
      } else if (state.listStatus === "loading") {
        renderListLoading();
      }
    } else if (state.status === "notfound") {
      renderNotFound();
    } else if (state.status === "error") {
      renderAuthorError(state.error);
    } else {
      renderLoading();
    }
  });

  load();
})();