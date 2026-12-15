"use strict";

/* Zzurvanaes 管理后台：注册用户、内容审核、数据库维护与审计。 */
(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.ZzurvanaesI18n;
  const apiClient = window.ZzurvanaesApi;
  const t = (key, params) => i18n.t(key, params);

  const PAGE_SIZE = 20;
  const AUDIT_ACTION_KEYS = {
    "user.status": "admin.action.userStatus",
    "user.role": "admin.action.userRole",
    "user.delete": "admin.action.userDelete",
    "snippet.visibility": "admin.action.snippetVisibility",
    "snippet.delete": "admin.action.snippetDelete",
    "comment.delete": "admin.action.commentDelete",
    "feedback.status": "admin.action.feedbackStatus",
    "feedback.delete": "admin.action.feedbackDelete",
    "database.backup": "admin.action.databaseBackup",
    "database.download": "admin.action.databaseDownload",
    "database.restore": "admin.action.databaseRestore",
    "database.vacuum": "admin.action.databaseVacuum"
  };

  const els = {
    loading: $("admin-loading"),
    denied: $("admin-denied"),
    app: $("admin-app"),
    signedIn: $("admin-signed-in"),
    refresh: $("admin-refresh"),
    tabs: Array.from(document.querySelectorAll(".admin-tab")),
    panels: {
      overview: $("admin-panel-overview"),
      users: $("admin-panel-users"),
      snippets: $("admin-panel-snippets"),
      comments: $("admin-panel-comments"),
      feedback: $("admin-panel-feedback"),
      database: $("admin-panel-database"),
      audit: $("admin-panel-audit")
    },
    views: {
      overview: $("admin-overview-view"),
      users: $("admin-users-view"),
      snippets: $("admin-snippets-view"),
      comments: $("admin-comments-view"),
      feedback: $("admin-feedback-view"),
      database: $("admin-database-view"),
      audit: $("admin-audit-view")
    },
    usersFilter: $("admin-users-filter"),
    usersQ: $("admin-users-q"),
    usersStatus: $("admin-users-status"),
    usersRole: $("admin-users-role"),
    snippetsFilter: $("admin-snippets-filter"),
    snippetsQ: $("admin-snippets-q"),
    snippetsVisibility: $("admin-snippets-visibility"),
    commentsFilter: $("admin-comments-filter"),
    commentsQ: $("admin-comments-q"),
    feedbackFilter: $("admin-feedback-filter"),
    feedbackQ: $("admin-feedback-q"),
    feedbackStatus: $("admin-feedback-status"),
    secureDialog: $("admin-secure-dialog"),
    secureForm: $("admin-secure-form"),
    secureTitle: $("admin-secure-title"),
    secureMessage: $("admin-secure-message"),
    secureConfirmField: $("admin-secure-confirm-field"),
    secureConfirmLabel: $("admin-secure-confirm-label"),
    secureConfirm: $("admin-secure-confirm"),
    securePassword: $("admin-secure-password"),
    secureError: $("admin-secure-error"),
    secureSubmit: $("admin-secure-submit"),
    toast: $("toast")
  };

  const state = {
    admin: null,
    tab: "overview",
    loading: {},
    data: {},
    errors: {},
    pages: { users: 1, snippets: 1, comments: 1, feedback: 1 },
    filters: {
      users: { q: "", status: "all", role: "all" },
      snippets: { q: "", visibility: "all" },
      comments: { q: "" },
      feedback: { q: "", status: "all" }
    },
    integrity: null,
    secure: null,
    toastTimer: null
  };

  /* ----------------------------------------------------------- 通用 */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function button(label, className, onClick, title) {
    const node = el("button", className, label);
    node.type = "button";
    if (title) node.title = title;
    node.addEventListener("click", onClick);
    return node;
  }

  function badge(text, kind = "muted") {
    return el("span", "admin-badge " + kind, text);
  }

  function api(path, options = {}) {
    return apiClient.request(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });
  }

  function setBusy(target, busy, label) {
    if (busy) {
      target.dataset.idleLabel = target.textContent;
      target.textContent = label || t("admin.working");
      target.disabled = true;
    } else {
      target.textContent = target.dataset.idleLabel || target.textContent;
      target.disabled = false;
    }
  }

  function showToast(message, kind = "ok") {
    els.toast.textContent = message;
    els.toast.className = "toast" + (kind === "error" ? " error" : "");
    els.toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3200);
  }

  function formatBytes(bytes) {
    const value = Number(bytes) || 0;
    if (value < 1024) return value + " B";
    const units = ["KB", "MB", "GB", "TB"];
    let size = value / 1024;
    let index = 0;
    while (size >= 1024 && index < units.length - 1) {
      size /= 1024;
      index += 1;
    }
    return size.toFixed(size >= 10 ? 1 : 2) + " " + units[index];
  }

  function formatTime(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString(i18n.getLanguage(), {
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function shortTime(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString(i18n.getLanguage(), {
      hour12: false,
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function handleAdminError(error) {
    if (error && error.status === 401) {
      location.assign("/?login=1&next=%2Fadmin");
      return true;
    }
    if (error && error.status === 403 && error.code === "admin_required") {
      showDenied();
      return true;
    }
    return false;
  }

  function showDenied() {
    els.loading.hidden = true;
    els.app.hidden = true;
    els.denied.hidden = false;
  }

  function showLoading(view) {
    view.replaceChildren(
      el("p", "admin-state", t("admin.loading"))
    );
  }

  function errorBlock(error, retry) {
    const box = el("div", "admin-state error");
    box.append(
      el("h3", "", t("admin.loadFailed")),
      el("p", "", apiClient.localizedError(error))
    );
    if (retry) {
      box.appendChild(button(t("admin.retry"), "btn ghost", retry));
    }
    return box;
  }

  function emptyBlock(message) {
    return el("p", "admin-empty", message);
  }

  function buildTable(headers, rows) {
    const wrap = el("div", "admin-table-wrap");
    const table = el("table", "admin-table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    for (const header of headers) {
      headRow.appendChild(el("th", "", header));
    }
    thead.appendChild(headRow);
    const tbody = document.createElement("tbody");
    for (const cells of rows) {
      const tr = document.createElement("tr");
      for (const cell of cells) {
        const td = document.createElement("td");
        if (cell instanceof Node) {
          td.appendChild(cell);
        } else {
          td.textContent = cell === null || cell === undefined ? "—" : String(cell);
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.append(thead, tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function buildPager(total, page, onPage) {
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const nav = el("nav", "admin-pager");
    const prev = button(t("admin.prev"), "btn ghost", () => onPage(page - 1));
    prev.disabled = page <= 1;
    const next = button(t("admin.next"), "btn ghost", () => onPage(page + 1));
    next.disabled = page >= pages;
    nav.append(prev, el("span", "admin-page-info", t("admin.pageInfo", { page, pages })), next);
    return nav;
  }

  function countLine(key, total) {
    return el("p", "admin-count", t(key, { total }));
  }

  function section(title, extra) {
    const box = el("section", "admin-section");
    const head = el("div", "admin-section-head");
    head.appendChild(el("h3", "", title));
    if (extra) head.appendChild(extra);
    box.appendChild(head);
    return box;
  }

  function metric(label, value, detail) {
    const card = el("div", "admin-metric");
    card.append(
      el("span", "admin-metric-label", label),
      el("strong", "", value)
    );
    if (detail) card.appendChild(el("span", "admin-metric-detail", detail));
    return card;
  }

  function stat(label, value) {
    const card = el("div", "admin-stat");
    card.append(el("strong", "", String(value)), el("span", "", label));
    return card;
  }

  function metricsGrid(metrics) {
    const grid = el("div", "admin-metrics");
    grid.append(
      metric(t("admin.db.file"), formatBytes(metrics.database_bytes)),
      metric(t("admin.db.wal"), formatBytes(metrics.wal_bytes)),
      metric(t("admin.db.backups"), formatBytes(metrics.backup_bytes), t("admin.db.backupCount", { count: metrics.backup_count || 0 })),
      metric(
        t("admin.db.pages"),
        metrics.page_count || 0,
        t("admin.db.pageSize", { size: formatBytes(metrics.page_size || 0) })
      ),
      metric(t("admin.db.freelist"), metrics.freelist_count || 0),
      metric(t("admin.db.journal"), metrics.journal_mode || "—")
    );
    return grid;
  }

  function backupTable(backups, withActions) {
    if (!backups.length) return emptyBlock(t("admin.database.empty"));
    const headers = [
      t("admin.database.colName"),
      t("admin.database.colSize"),
      t("admin.database.colTime")
    ];
    if (withActions) headers.push(t("admin.database.colActions"));
    const rows = backups.map((backup) => {
      const cells = [
        el("code", "admin-code", backup.name),
        formatBytes(backup.bytes),
        formatTime(backup.created_at)
      ];
      if (withActions) {
        const actions = el("div", "admin-actions");
        actions.append(
          button(t("admin.database.download"), "btn ghost mini", () => askDownloadBackup(backup)),
          button(t("admin.database.restore"), "btn ghost mini danger", () => askRestoreBackup(backup))
        );
        cells.push(actions);
      }
      return cells;
    });
    return buildTable(headers, rows);
  }

  /* ----------------------------------------------------------- 概览 */

  async function loadOverview(force = false) {
    if (state.loading.overview) return;
    if (!force && state.data.overview) {
      renderOverview();
      return;
    }
    state.loading.overview = true;
    showLoading(els.views.overview);
    try {
      const data = await api("/api/admin/overview");
      state.data.overview = data;
      state.errors.overview = null;
      state.admin = data.admin;
      renderOverview();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.overview = error;
      els.views.overview.replaceChildren(
        errorBlock(error, () => loadOverview(true))
      );
    } finally {
      state.loading.overview = false;
    }
  }

  function renderOverview() {
    const data = state.data.overview;
    if (!data) return;
    state.admin = data.admin;
    els.signedIn.textContent = t("admin.signedInAs", {
      name: data.admin.username
    });

    const view = els.views.overview;
    view.replaceChildren();

    const o = data.overview;
    const stats = el("div", "admin-stats");
    const items = [
      ["admin.overview.users", o.users_total],
      ["admin.overview.activeUsers", o.users_active],
      ["admin.overview.disabledUsers", o.users_disabled],
      ["admin.overview.admins", o.admins_total],
      ["admin.overview.snippets", o.snippets_total],
      ["admin.overview.publicSnippets", o.snippets_public],
      ["admin.overview.privateSnippets", o.snippets_private],
      ["admin.overview.comments", o.comments_total],
      ["admin.overview.feedbackOpen", o.feedback_open],
      ["admin.overview.feedback", o.feedback_total],
      ["admin.overview.favorites", o.favorites_total],
      ["admin.overview.sessions", o.sessions_total],
      ["admin.overview.audit", o.audit_total]
    ];
    for (const [key, value] of items) {
      stats.appendChild(stat(t(key), value));
    }
    view.appendChild(stats);

    const dbSection = section(t("admin.overview.dbTitle"));
    dbSection.appendChild(metricsGrid(data.database));
    view.appendChild(dbSection);

    const backupSection = section(
      t("admin.overview.recentBackups"),
      button(t("admin.database.manage"), "btn ghost mini", () => switchTab("database"))
    );
    backupSection.appendChild(
      backupTable((data.backups || []).slice(0, 5), false)
    );
    view.appendChild(backupSection);
  }

  /* ----------------------------------------------------------- 用户 */

  async function loadUsers(force = false) {
    if (state.loading.users) return;
    if (!force && state.data.users) {
      renderUsers();
      return;
    }
    const page = state.pages.users;
    const filters = state.filters.users;
    const params = new URLSearchParams({
      q: filters.q,
      status: filters.status,
      role: filters.role,
      page: String(page)
    });
    state.loading.users = true;
    showLoading(els.views.users);
    try {
      const data = await api("/api/admin/users?" + params.toString());
      state.data.users = data;
      state.errors.users = null;
      renderUsers();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.users = error;
      els.views.users.replaceChildren(
        errorBlock(error, () => loadUsers(true))
      );
    } finally {
      state.loading.users = false;
    }
  }

  function userActions(user) {
    const box = el("div", "admin-actions");
    if (state.admin && user.id === state.admin.id) {
      box.appendChild(badge(t("admin.users.self"), "info"));
      return box;
    }

    const disable = user.status === "active";
    box.appendChild(
      button(
        t(disable ? "admin.users.disable" : "admin.users.enable"),
        "btn ghost mini" + (disable ? " danger" : ""),
        () => toggleUserStatus(user, disable)
      )
    );
    box.appendChild(
      button(
        t(user.role === "admin" ? "admin.users.demote" : "admin.users.promote"),
        "btn ghost mini",
        () => toggleUserRole(user)
      )
    );
    box.appendChild(
      button(
        t("admin.users.delete"),
        "btn ghost mini danger",
        () => askDeleteUser(user)
      )
    );
    return box;
  }

  function renderUsers() {
    const data = state.data.users;
    if (!data) return;
    const view = els.views.users;
    view.replaceChildren(countLine("admin.users.count", data.total));
    if (!data.users.length) {
      view.appendChild(emptyBlock(t("admin.users.empty")));
      return;
    }

    const rows = data.users.map((user) => {
      const identity = el("div", "admin-identity-cell");
      identity.append(
        el("strong", "", user.username),
        el("span", "admin-muted", "#" + user.id)
      );
      const content = el("span", "", (user.snippet_count || 0) + " / " + (user.public_count || 0));
      return [
        identity,
        badge(
          t(user.role === "admin" ? "admin.users.roleAdmin" : "admin.users.roleUser"),
          user.role === "admin" ? "accent" : "muted"
        ),
        badge(
          t(user.status === "active" ? "admin.users.statusActive" : "admin.users.statusDisabled"),
          user.status === "active" ? "ok" : "danger"
        ),
        content,
        user.comment_count || 0,
        user.favorite_count || 0,
        user.last_login_at ? shortTime(user.last_login_at) : t("admin.users.never"),
        shortTime(user.created_at),
        userActions(user)
      ];
    });

    view.appendChild(
      buildTable(
        [
          t("admin.users.colUser"),
          t("admin.users.colRole"),
          t("admin.users.colStatus"),
          t("admin.users.colContent"),
          t("admin.users.colComments"),
          t("admin.users.colFavorites"),
          t("admin.users.colLastLogin"),
          t("admin.users.colCreated"),
          t("admin.users.colActions")
        ],
        rows
      )
    );
    view.appendChild(
      buildPager(data.total, data.page, (page) => {
        state.pages.users = page;
        loadUsers(true);
      })
    );
  }

  async function toggleUserStatus(user, disable) {
    const key = disable ? "admin.users.disableConfirm" : "admin.users.enableConfirm";
    if (!window.confirm(t(key, { name: user.username }))) return;
    try {
      await api("/api/admin/users/" + user.id + "/status", {
        method: "PATCH",
        body: JSON.stringify({ status: disable ? "disabled" : "active" })
      });
      showToast(t(disable ? "admin.users.disabledDone" : "admin.users.enabledDone"));
      state.data.users = null;
      await loadUsers(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  async function toggleUserRole(user) {
    const makeAdmin = user.role !== "admin";
    const key = makeAdmin ? "admin.users.promoteConfirm" : "admin.users.demoteConfirm";
    if (!window.confirm(t(key, { name: user.username }))) return;
    try {
      await api("/api/admin/users/" + user.id + "/role", {
        method: "PATCH",
        body: JSON.stringify({ role: makeAdmin ? "admin" : "user" })
      });
      showToast(t("admin.users.roleDone"));
      state.data.users = null;
      await loadUsers(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  function askDeleteUser(user) {
    openSecure({
      title: t("admin.users.deleteTitle"),
      message: t("admin.users.deleteMessage", { name: user.username }),
      confirmLabel: t("admin.users.confirmLabel", { name: user.username }),
      confirmValue: user.username,
      action: (password, confirmation) =>
        api("/api/admin/users/" + user.id, {
          method: "DELETE",
          body: JSON.stringify({
            password,
            confirm_username: confirmation
          })
        }),
      onSuccess: async () => {
        showToast(t("admin.users.deletedDone"));
        state.data.users = null;
        await loadUsers(true);
        if (state.data.overview) await loadOverview(true);
      }
    });
  }

  /* ----------------------------------------------------------- 代码 */

  async function loadSnippets(force = false) {
    if (state.loading.snippets) return;
    if (!force && state.data.snippets) {
      renderSnippets();
      return;
    }
    const page = state.pages.snippets;
    const filters = state.filters.snippets;
    const params = new URLSearchParams({
      q: filters.q,
      visibility: filters.visibility,
      page: String(page)
    });
    state.loading.snippets = true;
    showLoading(els.views.snippets);
    try {
      const data = await api("/api/admin/snippets?" + params.toString());
      state.data.snippets = data;
      state.errors.snippets = null;
      renderSnippets();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.snippets = error;
      els.views.snippets.replaceChildren(
        errorBlock(error, () => loadSnippets(true))
      );
    } finally {
      state.loading.snippets = false;
    }
  }

  function snippetActions(snippet) {
    const box = el("div", "admin-actions");
    if (snippet.is_public && snippet.public_id) {
      const link = el("a", "btn ghost mini", t("admin.snippets.view"));
      link.href = "/s/" + encodeURIComponent(snippet.public_id);
      link.target = "_blank";
      link.rel = "noopener";
      box.appendChild(link);
    }
    box.appendChild(
      button(
        t(snippet.is_public ? "admin.snippets.unpublish" : "admin.snippets.publish"),
        "btn ghost mini",
        () => askToggleVisibility(snippet)
      )
    );
    box.appendChild(
      button(
        t("admin.snippets.delete"),
        "btn ghost mini danger",
        () => askDeleteSnippet(snippet)
      )
    );
    return box;
  }

  function renderSnippets() {
    const data = state.data.snippets;
    if (!data) return;
    const view = els.views.snippets;
    view.replaceChildren(countLine("admin.snippets.count", data.total));
    if (!data.snippets.length) {
      view.appendChild(emptyBlock(t("admin.snippets.empty")));
      return;
    }

    const rows = data.snippets.map((snippet) => {
      const title = el("div", "admin-identity-cell");
      const strong = el("strong", "", snippet.title);
      strong.title = snippet.title;
      title.appendChild(strong);
      if (Array.isArray(snippet.tags) && snippet.tags.length) {
        title.appendChild(
          el("span", "admin-muted", snippet.tags.map((tag) => "#" + tag).join(" "))
        );
      }
      return [
        title,
        snippet.author,
        badge(
          t(snippet.is_public ? "admin.snippets.public" : "admin.snippets.private"),
          snippet.is_public ? "ok" : "muted"
        ),
        (snippet.views || 0) + " / " + (snippet.copies || 0),
        (snippet.code_length || 0).toLocaleString(i18n.getLanguage()),
        shortTime(snippet.updated_at),
        snippetActions(snippet)
      ];
    });

    view.appendChild(
      buildTable(
        [
          t("admin.snippets.colTitle"),
          t("admin.snippets.colAuthor"),
          t("admin.snippets.colVisibility"),
          t("admin.snippets.colStats"),
          t("admin.snippets.colLength"),
          t("admin.snippets.colUpdated"),
          t("admin.snippets.colActions")
        ],
        rows
      )
    );
    view.appendChild(
      buildPager(data.total, data.page, (page) => {
        state.pages.snippets = page;
        loadSnippets(true);
      })
    );
  }

  async function askToggleVisibility(snippet) {
    const publish = !snippet.is_public;
    const key = publish
      ? "admin.snippets.publishConfirm"
      : "admin.snippets.unpublishConfirm";
    if (!window.confirm(t(key, { title: snippet.title }))) return;
    try {
      await api("/api/admin/snippets/" + snippet.id + "/visibility", {
        method: "PATCH",
        body: JSON.stringify({ is_public: publish })
      });
      showToast(t("admin.snippets.done"));
      state.data.snippets = null;
      await loadSnippets(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  async function askDeleteSnippet(snippet) {
    if (!window.confirm(t("admin.snippets.deleteConfirm", { title: snippet.title }))) {
      return;
    }
    try {
      await api("/api/admin/snippets/" + snippet.id, { method: "DELETE" });
      showToast(t("admin.snippets.deleted"));
      state.data.snippets = null;
      await loadSnippets(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  /* ----------------------------------------------------------- 评论 */

  async function loadComments(force = false) {
    if (state.loading.comments) return;
    if (!force && state.data.comments) {
      renderComments();
      return;
    }
    const page = state.pages.comments;
    const params = new URLSearchParams({
      q: state.filters.comments.q,
      page: String(page)
    });
    state.loading.comments = true;
    showLoading(els.views.comments);
    try {
      const data = await api("/api/admin/comments?" + params.toString());
      state.data.comments = data;
      state.errors.comments = null;
      renderComments();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.comments = error;
      els.views.comments.replaceChildren(
        errorBlock(error, () => loadComments(true))
      );
    } finally {
      state.loading.comments = false;
    }
  }

  function renderComments() {
    const data = state.data.comments;
    if (!data) return;
    const view = els.views.comments;
    view.replaceChildren(countLine("admin.comments.count", data.total));
    if (!data.comments.length) {
      view.appendChild(emptyBlock(t("admin.comments.empty")));
      return;
    }

    const rows = data.comments.map((comment) => {
      const body = el("div", "admin-comment-body", comment.body);
      const snippet = el("div", "admin-identity-cell");
      if (comment.is_public && comment.public_id) {
        const link = el("a", "", comment.snippet_title);
        link.href = "/s/" + encodeURIComponent(comment.public_id);
        link.target = "_blank";
        link.rel = "noopener";
        snippet.appendChild(link);
      } else {
        snippet.appendChild(el("span", "", comment.snippet_title));
        snippet.appendChild(
          el("span", "admin-muted", t("admin.comments.privateSnippet"))
        );
      }
      const actions = el("div", "admin-actions");
      actions.appendChild(
        button(
          t("admin.comments.delete"),
          "btn ghost mini danger",
          () => askDeleteComment(comment)
        )
      );
      return [
        body,
        comment.author,
        snippet,
        shortTime(comment.created_at),
        actions
      ];
    });

    view.appendChild(
      buildTable(
        [
          t("admin.comments.colBody"),
          t("admin.comments.colAuthor"),
          t("admin.comments.colSnippet"),
          t("admin.comments.colTime"),
          t("admin.comments.colActions")
        ],
        rows
      )
    );
    view.appendChild(
      buildPager(data.total, data.page, (page) => {
        state.pages.comments = page;
        loadComments(true);
      })
    );
  }

  async function askDeleteComment(comment) {
    if (!window.confirm(t("admin.comments.deleteConfirm"))) return;
    try {
      await api("/api/admin/comments/" + comment.id, { method: "DELETE" });
      showToast(t("admin.comments.deleted"));
      state.data.comments = null;
      await loadComments(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  /* ----------------------------------------------------------- 用户反馈 */

  const FEEDBACK_CATEGORY_KEYS = {
    bug: "feedback.categoryBug",
    feature: "feedback.categoryFeature",
    content: "feedback.categoryContent",
    other: "feedback.categoryOther"
  };

  async function loadFeedback(force = false) {
    if (state.loading.feedback) return;
    if (!force && state.data.feedback) {
      renderFeedback();
      return;
    }
    const page = state.pages.feedback;
    const params = new URLSearchParams({
      q: state.filters.feedback.q,
      status: state.filters.feedback.status,
      page: String(page)
    });
    state.loading.feedback = true;
    showLoading(els.views.feedback);
    try {
      const data = await api("/api/admin/feedback?" + params.toString());
      state.data.feedback = data;
      state.errors.feedback = null;
      renderFeedback();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.feedback = error;
      els.views.feedback.replaceChildren(
        errorBlock(error, () => loadFeedback(true))
      );
    } finally {
      state.loading.feedback = false;
    }
  }

  function feedbackCategoryLabel(category) {
    return t(FEEDBACK_CATEGORY_KEYS[category] || "feedback.categoryOther");
  }

  function feedbackStatusBadge(status) {
    return status === "resolved"
      ? badge(t("admin.feedback.statusResolved"), "ok")
      : badge(t("admin.feedback.statusOpen"), "info");
  }

  function renderFeedback() {
    const data = state.data.feedback;
    if (!data) return;
    const view = els.views.feedback;
    view.replaceChildren(countLine("admin.feedback.count", data.total));
    if (!data.feedback.length) {
      view.appendChild(emptyBlock(t("admin.feedback.empty")));
      return;
    }

    const rows = data.feedback.map((item) => {
      const message = el("div", "admin-feedback-message");
      message.appendChild(el("div", "admin-comment-body", item.message));
      if (item.page) {
        const source = el("div", "admin-feedback-page");
        source.appendChild(
          el("span", "admin-muted", t("admin.feedback.pageLabel") + "：")
        );
        source.appendChild(el("code", "admin-muted", item.page));
        message.appendChild(source);
      }

      const submitter = el("div", "admin-identity-cell");
      submitter.appendChild(
        el(
          "strong",
          "",
          item.name || item.username || t("admin.feedback.anonymous")
        )
      );
      if (item.username && item.username !== item.name) {
        submitter.appendChild(el("span", "admin-muted", "@" + item.username));
      }
      if (item.email) {
        submitter.appendChild(el("span", "admin-muted", item.email));
      }

      const actions = el("div", "admin-actions");
      if (item.status === "open") {
        actions.appendChild(
          button(
            t("admin.feedback.resolve"),
            "btn ghost mini",
            () => setFeedbackStatus(item, "resolved")
          )
        );
      } else {
        actions.appendChild(
          button(
            t("admin.feedback.reopen"),
            "btn ghost mini",
            () => setFeedbackStatus(item, "open")
          )
        );
      }
      actions.appendChild(
        button(
          t("admin.feedback.delete"),
          "btn ghost mini danger",
          () => askDeleteFeedback(item)
        )
      );

      return [
        message,
        submitter,
        badge(feedbackCategoryLabel(item.category), "accent"),
        feedbackStatusBadge(item.status),
        shortTime(item.created_at),
        actions
      ];
    });

    view.appendChild(
      buildTable(
        [
          t("admin.feedback.colMessage"),
          t("admin.feedback.colUser"),
          t("admin.feedback.colCategory"),
          t("admin.feedback.colStatus"),
          t("admin.feedback.colTime"),
          t("admin.feedback.colActions")
        ],
        rows
      )
    );
    view.appendChild(
      buildPager(data.total, data.page, (page) => {
        state.pages.feedback = page;
        loadFeedback(true);
      })
    );
  }

  async function setFeedbackStatus(item, status) {
    try {
      await api("/api/admin/feedback/" + item.id, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      showToast(
        t(
          status === "resolved"
            ? "admin.feedback.resolvedDone"
            : "admin.feedback.reopenedDone"
        )
      );
      state.data.feedback = null;
      await loadFeedback(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  async function askDeleteFeedback(item) {
    if (!window.confirm(t("admin.feedback.deleteConfirm"))) return;
    try {
      await api("/api/admin/feedback/" + item.id, { method: "DELETE" });
      showToast(t("admin.feedback.deleted"));
      state.data.feedback = null;
      await loadFeedback(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    }
  }

  /* ----------------------------------------------------------- 数据库 */

  async function loadDatabase(force = false) {
    if (state.loading.database) return;
    if (!force && state.data.database) {
      renderDatabase();
      return;
    }
    state.loading.database = true;
    showLoading(els.views.database);
    try {
      const data = await api("/api/admin/database");
      state.data.database = data;
      state.errors.database = null;
      renderDatabase();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.database = error;
      els.views.database.replaceChildren(
        errorBlock(error, () => loadDatabase(true))
      );
    } finally {
      state.loading.database = false;
    }
  }

  function renderDatabase() {
    const data = state.data.database;
    if (!data) return;
    const view = els.views.database;
    view.replaceChildren();

    const sectionBox = section(t("admin.database.title"));
    sectionBox.appendChild(el("p", "admin-note", t("admin.database.desc")));

    const actions = el("div", "admin-db-actions");
    const backupButton = button(t("admin.database.backup"), "btn primary", () =>
      createBackup(backupButton)
    );
    const integrityButton = button(
      t("admin.database.integrity"),
      "btn ghost",
      () => runIntegrity(integrityButton)
    );
    const vacuumButton = button(
      t("admin.database.vacuum"),
      "btn ghost danger",
      askVacuum
    );
    actions.append(backupButton, integrityButton, vacuumButton);
    sectionBox.appendChild(actions);

    if (state.integrity) {
      const result = el(
        "div",
        "admin-integrity " + (state.integrity.ok ? "ok" : "error")
      );
      result.appendChild(
        el(
          "strong",
          "",
          t(
            state.integrity.ok
              ? "admin.database.integrityOk"
              : "admin.database.integrityBad"
          )
        )
      );
      if (!state.integrity.ok) {
        result.appendChild(
          el("code", "admin-code", (state.integrity.messages || []).join("\n"))
        );
      }
      sectionBox.appendChild(result);
    }

    sectionBox.appendChild(metricsGrid(data.metrics));
    view.appendChild(sectionBox);

    const backupsSection = section(t("admin.database.backupsTitle"));
    backupsSection.appendChild(
      backupTable(data.backups || [], true)
    );
    view.appendChild(backupsSection);
  }

  async function createBackup(target) {
    setBusy(target, true, t("admin.working"));
    try {
      const data = await api("/api/admin/database/backup", { method: "POST" });
      showToast(t("admin.database.backupDone") + " · " + data.backup.name);
      await loadDatabase(true);
      if (state.data.overview) await loadOverview(true);
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    } finally {
      setBusy(target, false);
    }
  }

  async function runIntegrity(target) {
    setBusy(target, true, t("admin.database.integrityRunning"));
    try {
      const data = await api("/api/admin/database/integrity");
      state.integrity = data;
      renderDatabase();
      showToast(
        t(data.ok ? "admin.database.integrityOk" : "admin.database.integrityBad"),
        data.ok ? "ok" : "error"
      );
    } catch (error) {
      if (handleAdminError(error)) return;
      showToast(apiClient.localizedError(error), "error");
    } finally {
      setBusy(target, false);
    }
  }

  function askVacuum() {
    openSecure({
      title: t("admin.database.vacuumTitle"),
      message: t("admin.database.vacuumMessage"),
      action: (password) =>
        api("/api/admin/database/vacuum", {
          method: "POST",
          body: JSON.stringify({ password })
        }),
      onSuccess: async () => {
        showToast(t("admin.database.vacuumDone"));
        await loadDatabase(true);
        if (state.data.overview) await loadOverview(true);
      }
    });
  }

  function askDownloadBackup(backup) {
    openSecure({
      title: t("admin.database.downloadTitle"),
      message: t("admin.database.downloadMessage"),
      action: async (password) => {
        await requestBackupBlob(backup.name, password);
      },
      onSuccess: () => {
        showToast(t("admin.database.downloadDone"));
      }
    });
  }

  function askRestoreBackup(backup) {
    openSecure({
      title: t("admin.database.restoreTitle"),
      message: t("admin.database.restoreMessage", { name: backup.name }),
      action: (password) =>
        api("/api/admin/database/restore", {
          method: "POST",
          body: JSON.stringify({ password, backup: backup.name })
        }),
      onSuccess: async () => {
        showToast(t("admin.database.restoreDone"));
        state.data = {};
        state.errors = {};
        state.integrity = null;
        state.pages = { users: 1, snippets: 1, comments: 1 };
        await loadOverview(true);
        if (state.data.overview) {
          switchTab("database");
          await loadDatabase(true);
        }
      }
    });
  }

  async function requestBackupBlob(name, password) {
    const path =
      "/api/admin/database/backups/" + encodeURIComponent(name) + "/download";
    let response;
    try {
      response = await fetch(path, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/vnd.sqlite3, application/json",
          "Content-Type": "application/json",
          "X-Zz-Language": i18n.getLanguage()
        },
        body: JSON.stringify({ password })
      });
    } catch (_) {
      throw new apiClient.ApiError(t("common.networkError"), {
        code: "network_error",
        fallbackKey: "common.networkError"
      });
    }
    if (!response.ok) {
      let data = null;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }
      throw new apiClient.ApiError(
        (data && data.detail) || t("common.requestFailed", { status: response.status }),
        {
          status: response.status,
          code: data && data.code ? data.code : "request_failed",
          messages: data && data.messages ? data.messages : null,
          detail: data && data.detail ? data.detail : null
        }
      );
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ----------------------------------------------------------- 审计 */

  async function loadAudit(force = false) {
    if (state.loading.audit) return;
    if (!force && state.data.audit) {
      renderAudit();
      return;
    }
    state.loading.audit = true;
    showLoading(els.views.audit);
    try {
      const data = await api("/api/admin/audit");
      state.data.audit = data;
      state.errors.audit = null;
      renderAudit();
    } catch (error) {
      if (handleAdminError(error)) return;
      state.errors.audit = error;
      els.views.audit.replaceChildren(
        errorBlock(error, () => loadAudit(true))
      );
    } finally {
      state.loading.audit = false;
    }
  }

  function renderAudit() {
    const data = state.data.audit;
    if (!data) return;
    const view = els.views.audit;
    view.replaceChildren();
    view.appendChild(
      el("p", "admin-note", t("admin.audit.desc"))
    );
    if (!data.entries.length) {
      view.appendChild(emptyBlock(t("admin.audit.empty")));
      return;
    }

    const rows = data.entries.map((entry) => {
      const actionKey = AUDIT_ACTION_KEYS[entry.action];
      const action = el("div", "admin-identity-cell");
      action.appendChild(
        el("strong", "", actionKey ? t(actionKey) : entry.action)
      );
      action.appendChild(el("code", "admin-muted", entry.action));

      const detail = el(
        "code",
        "admin-code admin-detail",
        entry.detail || "—"
      );
      if (entry.detail) detail.title = entry.detail;

      return [
        shortTime(entry.created_at),
        entry.admin,
        action,
        entry.target_type ? entry.target_type + " #" + entry.target_id : "—",
        entry.ip || "—",
        detail
      ];
    });

    view.appendChild(
      buildTable(
        [
          t("admin.audit.colTime"),
          t("admin.audit.colAdmin"),
          t("admin.audit.colAction"),
          t("admin.audit.colTarget"),
          t("admin.audit.colIp"),
          t("admin.audit.colDetail")
        ],
        rows
      )
    );
  }

  /* ----------------------------------------------------------- 敏感操作对话框 */

  function openSecure(options) {
    state.secure = options;
    els.secureTitle.textContent = options.title;
    els.secureMessage.textContent = options.message;
    els.secureError.hidden = true;
    els.securePassword.value = "";
    if (options.confirmLabel) {
      els.secureConfirmField.hidden = false;
      els.secureConfirmLabel.textContent = options.confirmLabel;
      els.secureConfirm.value = "";
    } else {
      els.secureConfirmField.hidden = true;
      els.secureConfirm.value = "";
    }
    if (!els.secureDialog.open) els.secureDialog.showModal();
    setTimeout(() => {
      els.securePassword.focus();
    }, 0);
  }

  els.secureForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.secure) return;
    const password = els.securePassword.value;
    const confirmation = els.secureConfirm.value.trim();
    if (!password) {
      els.secureError.textContent = t("admin.passwordRequired");
      els.secureError.hidden = false;
      els.securePassword.focus();
      return;
    }
    if (
      state.secure.confirmValue !== undefined &&
      confirmation !== state.secure.confirmValue
    ) {
      els.secureError.textContent = t("admin.confirmMismatch");
      els.secureError.hidden = false;
      els.secureConfirm.focus();
      return;
    }

    els.secureError.hidden = true;
    setBusy(els.secureSubmit, true, t("admin.working"));
    try {
      await state.secure.action(password, confirmation);
      const success = state.secure.onSuccess;
      els.secureDialog.close();
      if (success) await success();
    } catch (error) {
      if (handleAdminError(error)) return;
      els.secureError.textContent = apiClient.localizedError(error);
      els.secureError.hidden = false;
      els.securePassword.select();
    } finally {
      setBusy(els.secureSubmit, false);
    }
  });

  els.secureDialog.addEventListener("close", () => {
    state.secure = null;
    els.securePassword.value = "";
    els.secureConfirm.value = "";
    els.secureError.hidden = true;
  });

  /* ----------------------------------------------------------- 标签页 */

  function switchTab(name, force = false) {
    if (!els.panels[name]) return;
    state.tab = name;
    for (const tab of els.tabs) {
      const active = tab.dataset.tab === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    }
    for (const [key, panel] of Object.entries(els.panels)) {
      panel.hidden = key !== name;
    }

    if (name === "overview") loadOverview(force);
    else if (name === "users") loadUsers(force);
    else if (name === "snippets") loadSnippets(force);
    else if (name === "comments") loadComments(force);
    else if (name === "feedback") loadFeedback(force);
    else if (name === "database") loadDatabase(force);
    else if (name === "audit") loadAudit(force);
  }

  for (const tab of els.tabs) {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  }

  function reloadCurrent() {
    const name = state.tab;
    if (name === "overview") loadOverview(true);
    else if (name === "users") loadUsers(true);
    else if (name === "snippets") loadSnippets(true);
    else if (name === "comments") loadComments(true);
    else if (name === "feedback") loadFeedback(true);
    else if (name === "database") loadDatabase(true);
    else if (name === "audit") loadAudit(true);
  }

  els.refresh.addEventListener("click", reloadCurrent);

  /* ----------------------------------------------------------- 过滤器 */

  els.usersFilter.addEventListener("submit", (event) => {
    event.preventDefault();
    state.filters.users = {
      q: els.usersQ.value.trim(),
      status: els.usersStatus.value,
      role: els.usersRole.value
    };
    state.pages.users = 1;
    state.data.users = null;
    loadUsers(true);
  });

  els.snippetsFilter.addEventListener("submit", (event) => {
    event.preventDefault();
    state.filters.snippets = {
      q: els.snippetsQ.value.trim(),
      visibility: els.snippetsVisibility.value
    };
    state.pages.snippets = 1;
    state.data.snippets = null;
    loadSnippets(true);
  });

  els.commentsFilter.addEventListener("submit", (event) => {
    event.preventDefault();
    state.filters.comments = { q: els.commentsQ.value.trim() };
    state.pages.comments = 1;
    state.data.comments = null;
    loadComments(true);
  });

  els.feedbackFilter.addEventListener("submit", (event) => {
    event.preventDefault();
    state.filters.feedback = {
      q: els.feedbackQ.value.trim(),
      status: els.feedbackStatus.value
    };
    state.pages.feedback = 1;
    state.data.feedback = null;
    loadFeedback(true);
  });

  /* ----------------------------------------------------------- 对话框关闭 */

  document.querySelectorAll("[data-close]").forEach((item) => {
    item.addEventListener("click", () => {
      const dialog = $(item.dataset.close);
      if (dialog && dialog.open) dialog.close();
    });
  });

  els.secureDialog.addEventListener("click", (event) => {
    if (event.target === els.secureDialog) els.secureDialog.close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.secureDialog.open) {
      els.secureDialog.close();
    }
  });

  /* ----------------------------------------------------------- 语言切换 */

  document.addEventListener("zz:languagechange", () => {
    if (state.data.overview) {
      els.signedIn.textContent = t("admin.signedInAs", {
        name: state.data.overview.admin.username
      });
    }
    const renderers = {
      overview: renderOverview,
      users: renderUsers,
      snippets: renderSnippets,
      comments: renderComments,
      feedback: renderFeedback,
      database: renderDatabase,
      audit: renderAudit
    };
    if (state.data[state.tab]) {
      renderers[state.tab]();
    } else if (state.errors[state.tab] && !state.loading[state.tab]) {
      reloadCurrent();
    }
  });

  /* ----------------------------------------------------------- 初始化 */

  async function init() {
    try {
      await loadOverview(true);
      if (state.data.overview || state.errors.overview) {
        els.loading.hidden = true;
        els.denied.hidden = true;
        els.app.hidden = false;
      } else {
        // 未登录或权限不足时，loadOverview 已经触发跳转或显示拒绝页面。
        els.loading.hidden = true;
      }
    } catch (_) {
      els.loading.hidden = true;
      els.denied.hidden = false;
    }
  }

  init();
})();