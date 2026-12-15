"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.ZzurvanaesI18n;
  const apiClient = window.ZzurvanaesApi;
  const t = (key, params) => i18n.t(key, params);

  const els = {
    form: $("search-form"),
    input: $("search-input"),
    grid: $("snippet-grid"),
    count: $("library-count"),
    pager: $("library-pager"),
    prev: $("page-prev"),
    next: $("page-next"),
    pageInfo: $("page-info"),
    sort: $("sort-select"),
    tagFilter: $("tag-filter"),
  };

  const SORTS = ["newest", "popular", "viewed", "copied"];
  const TAG_PATTERN = /^[a-z0-9_\-一-鿿]{1,24}$/;
  const DIFFICULTIES = new Set(["beginner", "intermediate", "advanced"]);

  function tagDisplay(tag) {
    const label = i18n.tagLabel(tag);
    return label.startsWith("#") ? tag : label;
  }

  function normalizeTagParam(raw) {
    const tag = (raw || "").trim().replace(/^#+/, "").trim().toLowerCase();
    return TAG_PATTERN.test(tag) ? tag : "";
  }

  const state = {
    q: "",
    page: 1,
    sort: "newest",
    tag: "",
    official: false,
    officialCount: 0,
    total: 0,
    pageSize: 20,
    requestId: 0,
    status: "loading",
    snippets: [],
    tags: [],
    error: null,
  };

  const params = new URLSearchParams(location.search);
  state.q = (params.get("q") || "").trim().slice(0, 100);
  state.page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const urlSort = (params.get("sort") || "").trim();
  if (SORTS.includes(urlSort)) state.sort = urlSort;
  state.tag = normalizeTagParam(params.get("tag"));
  state.official = params.get("official") === "1";
  els.input.value = state.q;
  els.sort.value = state.sort;
  syncRobots();

  function syncUrl() {
    const query = new URLSearchParams();
    if (state.q) query.set("q", state.q);
    if (state.sort !== "newest") query.set("sort", state.sort);
    if (state.tag) query.set("tag", state.tag);
    if (state.official) query.set("official", "1");
    if (state.page > 1) query.set("page", String(state.page));
    const suffix = query.toString();
    history.replaceState(null, "", suffix ? "/library?" + suffix : "/library");
    syncRobots();
  }

  function syncRobots() {
    const meta = document.querySelector('meta[name="robots"]');
    if (!meta) return;
    const filtered =
      Boolean(state.q) ||
      Boolean(state.tag) ||
      state.official ||
      state.sort !== "newest" ||
      state.page > 1;
    meta.setAttribute("content", filtered ? "noindex,follow" : "index,follow");
  }

  function makeEmptyState(title, detail, action) {
    const box = document.createElement("div");
    box.className = "empty-state";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const text = document.createElement("p");
    text.textContent = detail;

    box.append(heading, text);

    if (action === "search") {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "btn ghost";
      clear.textContent = t("library.clearSearch");
      clear.addEventListener("click", () => {
        state.q = "";
        state.page = 1;
        els.input.value = "";
        syncUrl();
        load();
      });
      box.appendChild(clear);
    } else if (action === "tag") {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "btn ghost";
      clear.textContent = t("library.clearTag");
      clear.addEventListener("click", () => selectTag(""));
      box.appendChild(clear);
    } else if (action === "official") {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "btn ghost";
      clear.textContent = t("library.clearOfficialFilters");
      clear.addEventListener("click", () => {
        state.q = "";
        state.tag = "";
        state.official = false;
        state.page = 1;
        els.input.value = "";
        syncUrl();
        renderTagFilter();
        load();
      });
      box.appendChild(clear);
    } else if (action === "write") {
      const link = document.createElement("a");
      link.className = "btn ghost";
      link.href = "/";
      link.textContent = t("library.goWrite");
      box.appendChild(link);
    }

    return box;
  }

  function renderSnippets(snippets) {
    if (snippets.length) {
      window.ZzurvanaesCards.renderSnippetCards(els.grid, snippets);
      return;
    }

    els.grid.replaceChildren();
    if (state.official) {
      els.grid.appendChild(
        makeEmptyState(
          t("library.emptyOfficialTitle"),
          t("library.emptyOfficialDetail"),
          "official"
        )
      );
    } else if (state.q) {
      els.grid.appendChild(
        makeEmptyState(
          t("library.emptySearchTitle"),
          t("library.emptySearchDetail"),
          "search"
        )
      );
    } else if (state.tag) {
      els.grid.appendChild(
        makeEmptyState(
          t("library.emptyTagTitle"),
          t("library.emptyTagDetail"),
          "tag"
        )
      );
    } else {
      els.grid.appendChild(
        makeEmptyState(
          t("library.emptyTitle"),
          t("library.emptyDetail"),
          "write"
        )
      );
    }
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

  function renderTagFilter() {
    const active = state.tag;
    const tags = state.tags.slice();
    if (active && !tags.some((item) => item.tag === active)) {
      tags.unshift({ tag: active, count: 0 });
    }
    els.tagFilter.replaceChildren();
    els.tagFilter.hidden = tags.length === 0 && state.officialCount === 0;

    const makeChip = (label, value, count, className = "") => {
      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "tag-filter-chip" + (className ? " " + className : "");
      if (DIFFICULTIES.has(String(value).toLocaleLowerCase())) {
        button.classList.add("difficulty", "difficulty-" + value);
      }
      button.classList.toggle("active", value === active);
      button.setAttribute(
        "aria-pressed",
        value === active ? "true" : "false"
      );
      button.textContent = count === null ? label : `${label} ${count}`;
      button.addEventListener("click", () => selectTag(value));
      return button;
    };

    els.tagFilter.appendChild(makeChip(t("library.tagAll"), "", null));

    if (state.officialCount > 0) {
      const officialChip = document.createElement("button");
      officialChip.type = "button";
      officialChip.className =
        "tag-filter-chip official-filter" +
        (state.official ? " active" : "");
      officialChip.setAttribute(
        "aria-pressed",
        state.official ? "true" : "false"
      );
      officialChip.textContent = t("library.officialFilter", {
        count: state.officialCount,
      });
      officialChip.addEventListener("click", () => {
        state.official = !state.official;
        state.page = 1;
        syncUrl();
        renderTagFilter();
        load();
      });
      els.tagFilter.appendChild(officialChip);
    }

    for (const item of tags) {
      els.tagFilter.appendChild(
        makeChip(i18n.tagLabel(item.tag), item.tag, item.count)
      );
    }
  }

  function selectTag(tag) {
    state.tag = tag;
    state.page = 1;
    syncUrl();
    renderTagFilter();
    load();
  }

  async function loadTags() {
    try {
      const data = await apiClient.request("/api/public/tags");
      state.tags = Array.isArray(data.tags) ? data.tags : [];
      state.officialCount = Number(data.official_count) || 0;
    } catch (_) {
      state.tags = [];
      state.officialCount = 0;
    }
    renderTagFilter();
  }

  function countText() {
    if (state.official) {
      if (state.q && state.tag) {
        return t("library.countOfficialSearchTag", {
          query: state.q,
          tag: tagDisplay(state.tag),
          count: state.total,
        });
      }
      if (state.q) {
        return t("library.countOfficialSearch", {
          query: state.q,
          count: state.total,
        });
      }
      if (state.tag) {
        return t("library.countOfficialTag", {
          tag: tagDisplay(state.tag),
          count: state.total,
        });
      }
      return t("library.countOfficial", { count: state.total });
    }
    if (state.q && state.tag) {
      return t("library.countSearchTag", {
        query: state.q,
        tag: tagDisplay(state.tag),
        count: state.total,
      });
    }
    if (state.q) {
      return t("library.countSearch", { query: state.q, count: state.total });
    }
    if (state.tag) {
      return t("library.countTag", { tag: tagDisplay(state.tag), count: state.total });
    }
    return t("library.countAll", { count: state.total });
  }

  function renderLoading() {
    state.status = "loading";
    els.grid.replaceChildren();
    const loading = document.createElement("div");
    loading.className = "empty-state";
    loading.textContent = t("library.loading");
    els.grid.appendChild(loading);
    els.count.textContent = t("library.loading");
    els.pager.hidden = true;
  }

  function renderLoadError(error) {
    state.status = "error";
    state.error = error;
    els.count.textContent = t("library.loadFailed");
    const box = document.createElement("div");
    box.className = "empty-state";
    const heading = document.createElement("h3");
    heading.textContent = t("library.loadErrorTitle");
    const text = document.createElement("p");
    text.textContent = apiClient.localizedError(error);
    box.append(heading, text);
    els.grid.replaceChildren(box);
    els.pager.hidden = true;
  }

  async function load() {
    const requestId = ++state.requestId;

    renderLoading();

    const query = new URLSearchParams({
      page: String(state.page),
      sort: state.sort,
    });
    if (state.q) query.set("q", state.q);
    if (state.tag) query.set("tag", state.tag);
    if (state.official) query.set("official", "1");

    try {
      const data = await apiClient.request(
        "/api/public/snippets?" + query.toString()
      );
      if (requestId !== state.requestId) return;

      state.total = data.total;
      state.pageSize = data.page_size || 20;

      const lastPage = Math.max(1, Math.ceil(state.total / state.pageSize));
      if (state.page > lastPage) {
        state.page = lastPage;
        syncUrl();
        await load();
        return;
      }

      syncUrl();
      state.snippets = data.snippets;
      state.status = "ready";
      state.error = null;
      els.count.textContent = countText();
      renderSnippets(state.snippets);
      renderPager();
    } catch (error) {
      if (requestId !== state.requestId) return;
      renderLoadError(error);
    }
  }

  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    state.q = els.input.value.trim().slice(0, 100);
    state.page = 1;
    syncUrl();
    load();
  });

  els.sort.addEventListener("change", () => {
    state.sort = SORTS.includes(els.sort.value) ? els.sort.value : "newest";
    state.page = 1;
    syncUrl();
    load();
  });

  function goToPage(delta) {
    const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
    const next = Math.min(totalPages, Math.max(1, state.page + delta));
    if (next === state.page) return;
    state.page = next;
    syncUrl();
    load();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  els.prev.addEventListener("click", () => goToPage(-1));
  els.next.addEventListener("click", () => goToPage(1));

  document.addEventListener("zz:languagechange", () => {
    if (state.status === "ready") {
      els.count.textContent = countText();
      renderSnippets(state.snippets);
      renderPager();
    } else if (state.status === "error") {
      renderLoadError(state.error);
    } else {
      renderLoading();
    }
    renderTagFilter();
  });

  loadTags();
  load();
})();