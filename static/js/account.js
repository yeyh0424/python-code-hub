"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const i18n = window.ZzurvanaesI18n;
  const apiClient = window.ZzurvanaesApi;
  const t = (key, params) => i18n.t(key, params);

  const codeApi = window.Zzurvanaes || {
    getCode: () => "",
    setCode: () => {},
    getStarterCode: () => "",
  };

  const state = {
    user: null,
    currentSnippet: null,
    pendingSave: false,
    pendingNext: null,
    authMode: "login",
    accountData: null,
    profileDirty: false,
  };

  function consumeAuthIntent() {
    const params = new URLSearchParams(location.search);
    if (params.get("login") !== "1") return null;

    const rawNext = params.get("next") || "";
    let next = "";
    if (rawNext) {
      try {
        const url = new URL(rawNext, location.origin);
        if (
          url.origin === location.origin &&
          rawNext.startsWith("/") &&
          !rawNext.startsWith("//")
        ) {
          next = url.pathname + url.search + url.hash;
        }
      } catch (_) {
        next = "";
      }
    }

    params.delete("login");
    params.delete("next");
    const query = params.toString();
    history.replaceState(
      null,
      "",
      location.pathname + (query ? "?" + query : "") + location.hash
    );
    return { next };
  }

  const authIntent = consumeAuthIntent();
  const bootParams = new URLSearchParams(location.search);
  const snippetIntent = Number.parseInt(bootParams.get("snippet") || "", 10);
  const accountIntent = bootParams.get("account") === "1";

  function clearBootParams(keys) {
    const url = new URL(location.href);
    for (const key of keys) url.searchParams.delete(key);
    history.replaceState(
      null,
      "",
      url.pathname + url.search + url.hash
    );
  }

  const els = {
    btnAuth: $("btn-auth"),
    userMenu: $("user-menu"),
    userAvatar: $("user-avatar"),
    userName: $("user-name"),
    btnMyCodes: $("btn-my-codes"),
    btnFavorites: $("btn-favorites"),
    btnAccount: $("btn-account"),
    btnAdmin: $("btn-admin"),
    btnLogout: $("btn-logout"),
    editorTab: $("editor-tab"),
    forkLineage: $("fork-lineage"),
    btnSave: $("btn-save"),

    authDialog: $("auth-dialog"),
    authForm: $("auth-form"),
    authTitle: $("auth-title"),
    authTabs: Array.from(document.querySelectorAll(".auth-tab")),
    authIntro: $("auth-intro"),
    authDisplayField: $("auth-display-field"),
    authDisplayName: $("auth-display-name"),
    authUsername: $("auth-username"),
    authUsernameState: $("auth-username-state"),
    authPassword: $("auth-password"),
    authPassword2: $("auth-password2"),
    authConfirmField: $("auth-confirm-field"),
    authStrength: $("auth-strength"),
    authStrengthLabel: $("auth-strength-label"),
    authHint: $("auth-hint"),
    authPasswordToggles: Array.from(
      document.querySelectorAll("[data-toggle-password]")
    ),
    authError: $("auth-error"),
    authSubmit: $("auth-submit"),

    saveDialog: $("save-dialog"),
    saveForm: $("save-form"),
    saveTitle: $("save-title"),
    saveDescription: $("save-description"),
    saveTags: $("save-tags"),
    saveHint: $("save-hint"),
    saveError: $("save-error"),
    saveSubmit: $("save-submit"),

    codesDialog: $("codes-dialog"),
    codesList: $("codes-list"),
    btnNewCode: $("btn-new-code"),

    revisionsDialog: $("revisions-dialog"),
    revisionsList: $("revisions-list"),
    revisionsState: $("revisions-state"),
    revisionsSubtitle: $("revisions-subtitle"),

    favoritesDialog: $("favorites-dialog"),
    favoritesList: $("favorites-list"),
    favoritesCount: $("favorites-count"),

    shareDialog: $("share-dialog"),
    shareLink: $("share-link"),
    shareOpen: $("share-open"),
    shareCopy: $("share-copy"),

    accountDialog: $("account-dialog"),
    accountAvatar: $("account-avatar"),
    accountDisplayName: $("account-display-name"),
    accountHandle: $("account-handle"),
    accountPublicLink: $("account-public-link"),
    accountProgress: $("account-progress"),
    accountProgressFill: $("account-progress-fill"),
    accountProgressLabel: $("account-progress-label"),
    accountJoined: $("account-joined"),
    accountStats: $("account-stats"),
    accountError: $("account-error"),
    profileForm: $("profile-form"),
    profileDisplayName: $("profile-display-name"),
    profileHeadline: $("profile-headline"),
    profileLocation: $("profile-location"),
    profileCompany: $("profile-company"),
    profileWebsite: $("profile-website"),
    profileGithub: $("profile-github"),
    profileSkills: $("profile-skills"),
    profileBio: $("profile-bio"),
    profileCounter: $("profile-counter"),
    profileError: $("profile-error"),
    profileSubmit: $("profile-submit"),
    passwordForm: $("password-form"),
    passwordCurrent: $("password-current"),
    passwordNew: $("password-new"),
    passwordConfirm: $("password-confirm"),
    passwordError: $("password-error"),
    passwordSubmit: $("password-submit"),

    toast: $("toast"),
  };

  /* ----------------------------------------------------------- 通用 */

  async function api(path, options = {}) {
    return apiClient.request(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  }

  function errorStateText(meta) {
    if (!meta) return "";
    if (meta.error) return apiClient.localizedError(meta.error);
    if (meta.key) return t(meta.key, meta.params);
    return meta.text || "";
  }

  function setBusy(button, busy, label) {
    if (busy) {
      button.dataset.idleLabel = button.textContent;
      button.textContent = label;
      button.disabled = true;
    } else {
      button.textContent = button.dataset.idleLabel || button.textContent;
      button.disabled = false;
    }
  }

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

  function formatTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(i18n.getLanguage(), {
      hour12: false,
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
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

  function parseTagsInput(value) {
    const seen = [];
    for (const part of value.split(/[,，\s]+/)) {
      const tag = part.trim().replace(/^#+/, "").trim().toLowerCase();
      if (tag && !seen.includes(tag)) seen.push(tag);
    }
    return seen;
  }

  function shareUrl(publicId) {
    return location.origin + "/s/" + encodeURIComponent(publicId);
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

  function openShareDialog(publicId) {
    if (!publicId) {
      showToast(t("share.unavailable"), "error");
      return false;
    }
    const url = shareUrl(publicId);
    els.shareLink.value = url;
    els.shareOpen.href = url;
    if (!els.shareDialog.open) els.shareDialog.showModal();
    setTimeout(() => {
      els.shareLink.focus();
      els.shareLink.select();
    }, 0);
    return true;
  }

  function syncSnippetMeta(meta) {
    if (!state.currentSnippet || state.currentSnippet.id !== meta.id) return;
    state.currentSnippet = {
      id: meta.id,
      title: meta.title,
      description: meta.description || "",
      is_public: meta.is_public,
      public_id: meta.public_id,
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      forked_from_source:
        meta.forked_from_source !== undefined
          ? meta.forked_from_source
          : state.currentSnippet.forked_from_source || null,
    };
    updateEditorTab();
  }

  /* ----------------------------------------------------------- 账户 UI */

  function updateForkLineage() {
    const source =
      state.currentSnippet && state.currentSnippet.forked_from_source;
    els.forkLineage.replaceChildren();
    if (!source) {
      els.forkLineage.hidden = true;
      return;
    }

    const icon = document.createElement("span");
    icon.className = "fork-lineage-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "⑂";

    const link = document.createElement("a");
    link.href =
      source.is_public === false
        ? "/u/" + encodeURIComponent(source.author)
        : "/s/" + encodeURIComponent(source.public_id);
    link.textContent = t("editor.forkedFrom", {
      author: source.author,
      title: source.title,
    });
    link.title = link.textContent;

    els.forkLineage.append(icon, link);
    els.forkLineage.hidden = false;
  }

  function updateEditorTab() {
    if (state.currentSnippet) {
      els.editorTab.textContent = state.currentSnippet.title;
      els.editorTab.title = state.currentSnippet.title;
      els.editorTab.classList.add("has-snippet");
    } else {
      els.editorTab.textContent = "main.py";
      els.editorTab.title = "";
      els.editorTab.classList.remove("has-snippet");
    }
    updateForkLineage();
  }

  function renderUser() {
    const loggedIn = Boolean(state.user);
    els.btnAuth.hidden = loggedIn;
    els.userMenu.hidden = !loggedIn;
    if (loggedIn) {
      const displayName =
        (state.user.display_name || "").trim() || state.user.username;
      els.userName.textContent = displayName;
      els.userAvatar.textContent = displayName.slice(0, 1).toUpperCase();
    }
    els.btnAdmin.hidden = !(loggedIn && state.user.role === "admin");
    updateEditorTab();
  }

  /* ----------------------------------------------------------- 我的收藏 */

  let favoritesCache = null;
  let favoritesLoading = false;
  let favoritesError = null;

  function renderFavorites(snippets) {
    favoritesCache = snippets;
    favoritesError = null;
    favoritesLoading = false;
    els.favoritesList.replaceChildren();
    els.favoritesCount.hidden = false;
    els.favoritesCount.textContent = t("favorites.count", {
      count: snippets.length,
    });

    if (!snippets.length) {
      const empty = document.createElement("div");
      empty.className = "favorites-empty";
      const title = document.createElement("strong");
      title.textContent = t("favorites.empty");
      const hint = document.createElement("span");
      hint.textContent = t("favorites.emptyHint");
      empty.append(title, hint);
      els.favoritesList.appendChild(empty);
      return;
    }

    for (const snippet of snippets) {
      const item = document.createElement("a");
      item.className = "favorite-item";
      item.href = "/s/" + encodeURIComponent(snippet.public_id);
      item.target = "_blank";
      item.rel = "noopener";

      const title = document.createElement("span");
      title.className = "favorite-title";
      title.textContent = snippet.title;

      const meta = document.createElement("span");
      meta.className = "favorite-meta";
      meta.textContent = t("favorites.meta", {
        author: snippet.author,
        time: formatTime(snippet.updated_at),
      });

      item.append(title, meta);

      if (Array.isArray(snippet.tags) && snippet.tags.length) {
        const tags = document.createElement("span");
        tags.className = "code-tags";
        tags.textContent = snippet.tags.map((tag) => "#" + tag).join(" ");
        item.appendChild(tags);
      }

      const stats = document.createElement("span");
      stats.className = "favorite-stats";
      stats.textContent = t("library.cardStats", {
        views: snippet.views || 0,
        copies: snippet.copies || 0,
      });
      item.appendChild(stats);

      els.favoritesList.appendChild(item);
    }
  }

  function renderFavoritesError(error) {
    favoritesCache = null;
    favoritesError = error;
    favoritesLoading = false;
    els.favoritesCount.hidden = true;
    els.favoritesList.replaceChildren();

    const box = document.createElement("div");
    box.className = "favorites-empty error";
    const text = document.createElement("span");
    text.textContent = apiClient.localizedError(error);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn ghost mini";
    retry.textContent = t("favorites.retry");
    retry.addEventListener("click", () => refreshFavorites());
    box.append(text, retry);
    els.favoritesList.appendChild(box);
  }

  async function refreshFavorites() {
    favoritesLoading = true;
    favoritesCache = null;
    favoritesError = null;
    els.favoritesCount.hidden = true;
    els.favoritesList.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "empty";
    loading.textContent = t("favorites.loading");
    els.favoritesList.appendChild(loading);

    try {
      const data = await api("/api/me/favorites");
      const snippets = Array.isArray(data.snippets) ? data.snippets : [];
      renderFavorites(snippets);
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        renderUser();
        if (els.favoritesDialog.open) els.favoritesDialog.close();
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
        return;
      }
      renderFavoritesError(error);
    }
  }

  async function openFavoritesDialog() {
    if (!state.user) return;
    if (!els.favoritesDialog.open) els.favoritesDialog.showModal();
    await refreshFavorites();
  }

  els.btnFavorites.addEventListener("click", () => {
    els.userMenu.open = false;
    openFavoritesDialog();
  });

  /* ----------------------------------------------------------- 账户设置 */

  let accountErrorState = null;
  let passwordErrorState = null;
  let profileErrorState = null;

  const BIO_LIMIT = 500;
  const COMPLETENESS_FIELDS = [
    "display_name",
    "headline",
    "bio",
    "location",
    "company",
    "website",
    "github",
    "skills",
  ];

  function parseSkillsInput(value) {
    const seen = new Set();
    const skills = [];
    for (const raw of value.split(/[,，]/)) {
      const skill = raw.trim().replace(/^#+/, "").trim();
      if (!skill) continue;
      const key = skill.toLocaleLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      skills.push(skill);
    }
    return skills;
  }

  function updateProfileCounter() {
    els.profileCounter.textContent = `${els.profileBio.value.length} / ${BIO_LIMIT}`;
  }

  function updateProfileCompleteness() {
    const values = {
      display_name: els.profileDisplayName.value.trim(),
      headline: els.profileHeadline.value.trim(),
      bio: els.profileBio.value.trim(),
      location: els.profileLocation.value.trim(),
      company: els.profileCompany.value.trim(),
      website: els.profileWebsite.value.trim(),
      github: els.profileGithub.value.trim(),
      skills: parseSkillsInput(els.profileSkills.value).length,
    };
    const filled = COMPLETENESS_FIELDS.filter((key) =>
      Boolean(values[key])
    ).length;
    const percent = Math.round((filled / COMPLETENESS_FIELDS.length) * 100);
    els.accountProgress.setAttribute("aria-valuenow", String(percent));
    els.accountProgressFill.style.width = percent + "%";
    els.accountProgressLabel.textContent = t("account.completeness", {
      percent,
    });
  }

  function renderProfileSummary() {
    const user = state.accountData ? state.accountData.user : state.user;
    if (!user) {
      els.accountDisplayName.textContent = "";
      els.accountHandle.textContent = "";
      els.accountAvatar.textContent = "?";
      return;
    }
    const displayName =
      (user.display_name || "").trim() || user.username;
    els.accountAvatar.textContent = displayName.slice(0, 1).toUpperCase();
    els.accountDisplayName.textContent = displayName;
    els.accountHandle.textContent = "@" + user.username;
    els.accountPublicLink.href = "/u/" + encodeURIComponent(user.username);
  }

  function syncProfileInput(force = false) {
    if (!force && state.profileDirty) return;
    const user = state.user || {};
    const values = {
      display_name: user.display_name || "",
      headline: user.headline || "",
      bio: user.bio || "",
      location: user.location || "",
      company: user.company || "",
      website: user.website || "",
      github: user.github || "",
      skills: Array.isArray(user.skills) ? user.skills.join(", ") : "",
    };
    els.profileDisplayName.value = values.display_name;
    els.profileHeadline.value = values.headline;
    els.profileBio.value = values.bio;
    els.profileLocation.value = values.location;
    els.profileCompany.value = values.company;
    els.profileWebsite.value = values.website;
    els.profileGithub.value = values.github;
    els.profileSkills.value = values.skills;
    updateProfileCounter();
    updateProfileCompleteness();
  }

  function renderAccount() {
    els.accountStats.replaceChildren();
    renderProfileSummary();
    if (!state.accountData) {
      els.accountJoined.textContent = "";
      return;
    }

    const stats = state.accountData.stats || {};
    els.accountJoined.textContent = state.accountData.user.created_at
      ? t("account.joined", {
          date: formatDate(state.accountData.user.created_at),
        })
      : "";

    const items = [
      ["account.totalSnippets", stats.snippet_count || 0],
      ["account.publicSnippets", stats.public_count || 0],
      ["account.totalViews", stats.views || 0],
      ["account.totalCopies", stats.copies || 0],
    ];

    const title = document.createElement("h3");
    title.className = "dialog-subtitle";
    title.textContent = t("account.statsTitle");
    els.accountStats.appendChild(title);

    const grid = document.createElement("div");
    grid.className = "stat-grid";
    for (const [labelKey, value] of items) {
      const card = document.createElement("div");
      card.className = "stat-card";
      const strong = document.createElement("strong");
      strong.textContent = String(value);
      const label = document.createElement("span");
      label.textContent = t(labelKey);
      card.append(strong, label);
      grid.appendChild(card);
    }
    els.accountStats.appendChild(grid);
  }

  async function refreshAccount() {
    accountErrorState = null;
    els.accountError.hidden = true;
    els.accountStats.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "empty";
    loading.textContent = t("codes.loading");
    els.accountStats.appendChild(loading);

    try {
      const data = await api("/api/me");
      state.user = data.user;
      state.accountData = { user: data.user, stats: data.stats || {} };
      renderUser();
      renderAccount();
      syncProfileInput();
    } catch (error) {
      state.accountData = null;
      renderAccount();
      if (error.status === 401) {
        state.user = null;
        renderUser();
        if (els.accountDialog.open) els.accountDialog.close();
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
        return;
      }
      accountErrorState = { error };
      els.accountError.textContent = apiClient.localizedError(error);
      els.accountError.hidden = false;
    }
  }

  function openAccountDialog() {
    if (!state.user) return;
    accountErrorState = null;
    passwordErrorState = null;
    profileErrorState = null;
    els.accountError.hidden = true;
    els.passwordError.hidden = true;
    els.profileError.hidden = true;
    els.passwordForm.reset();
    state.profileDirty = false;
    syncProfileInput(true);
    if (!els.accountDialog.open) els.accountDialog.showModal();
    refreshAccount();
  }

  els.btnAccount.addEventListener("click", () => {
    els.userMenu.open = false;
    openAccountDialog();
  });

  els.profileForm.addEventListener("input", () => {
    state.profileDirty = true;
    updateProfileCounter();
    updateProfileCompleteness();
    if (!els.profileError.hidden) {
      els.profileError.hidden = true;
      profileErrorState = null;
    }
  });

  els.profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.user) return;

    const payload = {
      display_name: els.profileDisplayName.value.trim(),
      headline: els.profileHeadline.value.trim(),
      bio: els.profileBio.value.trim(),
      location: els.profileLocation.value.trim(),
      company: els.profileCompany.value.trim(),
      website: els.profileWebsite.value.trim(),
      github: els.profileGithub.value.trim(),
      skills: parseSkillsInput(els.profileSkills.value),
    };
    profileErrorState = null;
    els.profileError.hidden = true;

    setBusy(els.profileSubmit, true, t("account.profileSaving"));
    try {
      const data = await api("/api/me/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      state.user = data.user;
      if (state.accountData) {
        state.accountData.user = { ...state.accountData.user, ...data.user };
      }
      state.profileDirty = false;
      syncProfileInput(true);
      renderUser();
      renderAccount();
      showToast(t("account.profileSaved"));
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        renderUser();
        if (els.accountDialog.open) els.accountDialog.close();
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
      } else {
        profileErrorState = { error };
        els.profileError.textContent = apiClient.localizedError(error);
        els.profileError.hidden = false;
      }
    } finally {
      setBusy(els.profileSubmit, false);
    }
  });

  els.passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const current = els.passwordCurrent.value;
    const next = els.passwordNew.value;
    const confirm = els.passwordConfirm.value;

    function failPassword(message, key) {
      passwordErrorState = { key };
      els.passwordError.textContent = message;
      els.passwordError.hidden = false;
    }

    els.passwordError.hidden = true;
    if (next.length < 8) {
      failPassword(t("auth.passwordRule"), "auth.passwordRule");
      return;
    }
    if (next !== confirm) {
      failPassword(t("account.passwordMismatch"), "account.passwordMismatch");
      return;
    }
    if (current === next) {
      failPassword(t("account.passwordSame"), "account.passwordSame");
      return;
    }

    setBusy(els.passwordSubmit, true, t("account.changing"));
    try {
      await api("/api/auth/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: current,
          new_password: next,
        }),
      });
      passwordErrorState = null;
      els.passwordError.hidden = true;
      els.passwordForm.reset();
      showToast(t("account.changed"));
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        renderUser();
        if (els.accountDialog.open) els.accountDialog.close();
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
      } else {
        passwordErrorState = { error };
        els.passwordError.textContent = apiClient.localizedError(error);
        els.passwordError.hidden = false;
      }
    } finally {
      setBusy(els.passwordSubmit, false);
    }
  });

  /* ----------------------------------------------------------- 登录注册 */

  let authUsernameStatus = "";
  let authUsernameTimer = 0;
  let authUsernameSequence = 0;

  function passwordStrength(value) {
    if (!value) return 0;
    if (value.length < 8) return 1;
    const variety = [
      /[a-z]/.test(value),
      /[A-Z]/.test(value),
      /\d/.test(value),
      /[^A-Za-z0-9]/.test(value),
    ].filter(Boolean).length;
    if (value.length >= 12 && variety >= 3) return 3;
    if (value.length >= 10 && variety >= 2) return 3;
    return 2;
  }

  function updateAuthStrength() {
    if (!els.authStrength) return;
    const visible = state.authMode === "register";
    const level = visible ? passwordStrength(els.authPassword.value) : 0;
    els.authStrength.hidden = !level;
    if (!level) {
      els.authStrength.removeAttribute("data-level");
      els.authStrengthLabel.textContent = "";
      return;
    }
    const key =
      level === 1
        ? "auth.strengthWeak"
        : level === 2
          ? "auth.strengthMedium"
          : "auth.strengthStrong";
    els.authStrength.dataset.level = String(level);
    els.authStrengthLabel.textContent = t(key);
  }

  function renderAuthUsernameState() {
    if (!els.authUsernameState) return;
    const value = els.authUsername.value.trim();
    if (state.authMode !== "register" || !value) {
      els.authUsernameState.textContent = "";
      els.authUsernameState.removeAttribute("data-state");
      return;
    }
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(value)) {
      els.authUsernameState.textContent = t("auth.usernameRule");
      els.authUsernameState.dataset.state = "bad";
      return;
    }
    if (authUsernameStatus === "checking") {
      els.authUsernameState.textContent = t("auth.usernameChecking");
      els.authUsernameState.removeAttribute("data-state");
      return;
    }
    if (authUsernameStatus === "available") {
      els.authUsernameState.textContent = t("auth.usernameAvailable");
      els.authUsernameState.dataset.state = "ok";
      return;
    }
    if (authUsernameStatus === "taken") {
      els.authUsernameState.textContent = t("auth.usernameTaken");
      els.authUsernameState.dataset.state = "bad";
      return;
    }
    els.authUsernameState.textContent = "";
    els.authUsernameState.removeAttribute("data-state");
  }

  function clearUsernameCheck() {
    window.clearTimeout(authUsernameTimer);
    authUsernameTimer = 0;
    authUsernameSequence += 1;
    authUsernameStatus = "";
    renderAuthUsernameState();
  }

  function scheduleUsernameCheck() {
    authUsernameStatus = "";
    renderAuthUsernameState();
    if (state.authMode !== "register") return;
    const username = els.authUsername.value.trim();
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(username)) return;
    const sequence = ++authUsernameSequence;
    authUsernameStatus = "checking";
    renderAuthUsernameState();
    window.clearTimeout(authUsernameTimer);
    authUsernameTimer = window.setTimeout(async () => {
      try {
        const data = await api(
          "/api/auth/username-available?username=" +
            encodeURIComponent(username)
        );
        if (
          sequence !== authUsernameSequence ||
          state.authMode !== "register" ||
          els.authUsername.value.trim() !== username
        ) {
          return;
        }
        authUsernameStatus = data && data.available ? "available" : "taken";
      } catch (_) {
        if (sequence !== authUsernameSequence) return;
        authUsernameStatus = "";
      }
      renderAuthUsernameState();
    }, 420);
  }

  function syncPasswordToggles() {
    els.authPasswordToggles.forEach((button) => {
      const input = $(button.dataset.togglePassword);
      if (!input) return;
      const visible = input.type === "text";
      const label = t(visible ? "auth.hidePassword" : "auth.showPassword");
      button.textContent = label;
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", visible ? "true" : "false");
    });
  }

  function refreshAuthTexts() {
    const register = state.authMode === "register";
    els.authTitle.textContent = t(
      register ? "auth.registerTitle" : "auth.loginTitle"
    );
    els.authSubmit.textContent = t(
      register ? "auth.registerSubmit" : "auth.loginSubmit"
    );
    els.authHint.textContent = t(
      register ? "auth.registerHint" : "auth.hint"
    );
    renderAuthUsernameState();
    updateAuthStrength();
    syncPasswordToggles();
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const register = mode === "register";
    els.authTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.mode === mode);
      tab.setAttribute("aria-selected", tab.dataset.mode === mode ? "true" : "false");
    });
    els.authDialog.classList.toggle("register-mode", register);
    els.authIntro.hidden = !register;
    els.authDisplayField.hidden = !register;
    els.authConfirmField.hidden = !register;
    els.authPassword.autocomplete = register ? "new-password" : "current-password";
    els.authPassword.type = "password";
    els.authPassword2.type = "password";
    clearUsernameCheck();
    authErrorState = null;
    els.authError.hidden = true;
    refreshAuthTexts();
  }

  function openAuth(mode = "login") {
    setAuthMode(mode);
    els.authForm.reset();
    authUsernameStatus = "";
    els.authUsernameState.textContent = "";
    els.authUsernameState.removeAttribute("data-state");
    updateAuthStrength();
    if (!els.authDialog.open) els.authDialog.showModal();
    setTimeout(() => els.authUsername.focus(), 0);
  }

  let authErrorState = null;

  function showAuthError(message, i18nMeta = null) {
    authErrorState = i18nMeta || { text: message };
    els.authError.textContent = message;
    els.authError.hidden = false;
  }

  els.authTabs.forEach((tab) => {
    tab.addEventListener("click", () => setAuthMode(tab.dataset.mode));
  });

  els.authUsername.addEventListener("input", scheduleUsernameCheck);
  els.authPassword.addEventListener("input", updateAuthStrength);
  els.authPasswordToggles.forEach((button) => {
    button.addEventListener("click", () => {
      const input = $(button.dataset.togglePassword);
      if (!input) return;
      const cursor =
        input.selectionStart === null ? input.value.length : input.selectionStart;
      input.type = input.type === "password" ? "text" : "password";
      syncPasswordToggles();
      input.focus();
      try {
        input.setSelectionRange(cursor, cursor);
      } catch (_) {
        // 某些输入类型不支持选区恢复
      }
    });
  });

  els.btnAuth.addEventListener("click", () => {
    state.pendingSave = false;
    openAuth("login");
  });

  els.authDialog.addEventListener("close", () => {
    if (!state.user) {
      state.pendingSave = false;
      state.pendingNext = null;
    }
  });

  els.authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = els.authUsername.value.trim();
    const password = els.authPassword.value;
    const displayName = els.authDisplayName.value.trim();
    const register = state.authMode === "register";

    if (!/^[A-Za-z0-9_-]{3,32}$/.test(username)) {
      showAuthError(t("auth.usernameRule"), { key: "auth.usernameRule" });
      return;
    }
    if (register && authUsernameStatus === "taken") {
      showAuthError(t("auth.usernameTaken"), { key: "auth.usernameTaken" });
      return;
    }
    if (password.length < 8) {
      showAuthError(t("auth.passwordRule"), { key: "auth.passwordRule" });
      return;
    }
    if (register && password !== els.authPassword2.value) {
      showAuthError(t("auth.passwordMismatch"), {
        key: "auth.passwordMismatch",
      });
      return;
    }

    window.clearTimeout(authUsernameTimer);
    setBusy(
      els.authSubmit,
      true,
      t(register ? "auth.registering" : "auth.signingIn")
    );
    try {
      const payload = { username, password };
      if (register && displayName) payload.display_name = displayName;
      const data = await api(register ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.user = data.user;
      els.authDialog.close();
      els.authForm.reset();
      authUsernameStatus = "";
      authErrorState = null;
      els.authError.hidden = true;
      els.authUsernameState.textContent = "";
      updateAuthStrength();
      renderUser();
      showToast(
        register
          ? t("auth.welcomeNew", { name: state.user.username })
          : t("auth.welcomeBack", { name: state.user.username })
      );

      if (state.pendingSave) {
        state.pendingSave = false;
        state.pendingNext = null;
        openSaveDialog();
        return;
      }

      if (state.pendingNext) {
        const next = state.pendingNext;
        state.pendingNext = null;
        location.assign(next);
      }
    } catch (error) {
      showAuthError(apiClient.localizedError(error), { error });
    } finally {
      setBusy(els.authSubmit, false);
    }
  });

  /* ----------------------------------------------------------- 退出 */

  els.btnLogout.addEventListener("click", async () => {
    els.userMenu.open = false;
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch (_) {
      // 即使请求失败也回到未登录状态展示
    }
    state.user = null;
    state.currentSnippet = null;
    state.accountData = null;
    state.pendingNext = null;
    state.profileDirty = false;
    syncProfileInput(true);
    favoritesCache = null;
    favoritesError = null;
    if (els.codesDialog.open) els.codesDialog.close();
    if (els.favoritesDialog.open) els.favoritesDialog.close();
    if (els.shareDialog.open) els.shareDialog.close();
    if (els.accountDialog.open) els.accountDialog.close();
    renderUser();
    showToast(t("auth.signedOut"));
  });

  /* ----------------------------------------------------------- 保存 */

  let saveErrorState = null;

  function showSaveError(message, i18nMeta = null) {
    saveErrorState = i18nMeta || { text: message };
    els.saveError.textContent = message;
    els.saveError.hidden = false;
  }

  function refreshSaveHint() {
    if (state.currentSnippet) {
      els.saveHint.textContent = t(
        state.currentSnippet.is_public
          ? "save.hintUpdatePublic"
          : "save.hintUpdatePrivate",
        { title: state.currentSnippet.title }
      );
    } else {
      els.saveHint.textContent = t("save.hintNew");
    }
  }

  function openSaveDialog() {
    if (!state.user) return;
    saveErrorState = null;
    els.saveError.hidden = true;
    els.saveTitle.value = state.currentSnippet ? state.currentSnippet.title : "";
    els.saveDescription.value = state.currentSnippet
      ? state.currentSnippet.description || ""
      : "";
    els.saveTags.value =
      state.currentSnippet && Array.isArray(state.currentSnippet.tags)
        ? state.currentSnippet.tags.join(", ")
        : "";
    refreshSaveHint();
    els.saveDialog.showModal();
    setTimeout(() => els.saveTitle.focus(), 0);
  }

  els.btnSave.addEventListener("click", () => {
    if (!state.user) {
      state.pendingSave = true;
      openAuth("login");
      return;
    }
    openSaveDialog();
  });

  els.saveForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const code = codeApi.getCode();
    if (!code.trim()) {
      showSaveError(t("save.emptyCode"), { key: "save.emptyCode" });
      return;
    }
    const title = els.saveTitle.value.trim() || t("save.untitled");
    const description = els.saveDescription.value.trim();
    const tags = parseTagsInput(els.saveTags.value);

    setBusy(els.saveSubmit, true, t("save.saving"));
    try {
      const isUpdate = Boolean(state.currentSnippet);
      const forkSource = state.currentSnippet
        ? state.currentSnippet.forked_from_source
        : null;
      const path = isUpdate
        ? "/api/snippets/" + state.currentSnippet.id
        : "/api/snippets";
      const data = await api(path, {
        method: isUpdate ? "PUT" : "POST",
        body: JSON.stringify({ title, description, code, tags }),
      });

      state.currentSnippet = {
        id: data.snippet.id,
        title: data.snippet.title,
        description: data.snippet.description || description,
        is_public: data.snippet.is_public,
        public_id: data.snippet.public_id,
        tags: Array.isArray(data.snippet.tags) ? data.snippet.tags : tags,
        forked_from_source: forkSource,
      };
      updateEditorTab();
      document.dispatchEvent(
        new CustomEvent("zz:snippet-saved", {
          detail: { id: data.snippet.id, code },
        })
      );
      els.saveDialog.close();
      showToast(t("save.saved", { title: data.snippet.title }));
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        renderUser();
        els.saveDialog.close();
        state.pendingSave = true;
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
      } else {
        showSaveError(apiClient.localizedError(error), { error });
      }
    } finally {
      setBusy(els.saveSubmit, false);
    }
  });

  /* ----------------------------------------------------------- 我的代码 */

  async function publishSnippet(snippet) {
    try {
      const data = await api("/api/snippets/" + snippet.id + "/publish", {
        method: "POST",
      });
      syncSnippetMeta(data.snippet);
      await refreshCodes();
      if (openShareDialog(data.snippet.public_id)) {
        const copied = await copyText(els.shareLink.value);
        showToast(
          copied ? t("share.publishedCopied") : t("share.publishedManual")
        );
      }
    } catch (error) {
      showToast(apiClient.localizedError(error), "error");
    }
  }

  async function unpublishSnippet(snippet) {
    const confirmed = window.confirm(
      t("share.unpublishConfirm", { title: snippet.title })
    );
    if (!confirmed) return;
    try {
      const data = await api("/api/snippets/" + snippet.id + "/unpublish", {
        method: "POST",
      });
      syncSnippetMeta(data.snippet);
      if (els.shareDialog.open) els.shareDialog.close();
      await refreshCodes();
      showToast(t("share.unpublished"));
    } catch (error) {
      showToast(apiClient.localizedError(error), "error");
    }
  }

  let codesCache = null;
  let codesLoading = false;
  let codesError = null;

  function renderCodes(snippets) {
    codesCache = snippets;
    els.codesList.replaceChildren();

    if (!snippets.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = t("codes.empty");
      els.codesList.appendChild(empty);
      return;
    }

    for (const snippet of snippets) {
      const item = document.createElement("div");
      item.className = "code-item";

      const main = document.createElement("button");
      main.type = "button";
      main.className = "code-main";

      const title = document.createElement("span");
      title.className = "code-title";
      title.textContent = snippet.title;

      const meta = document.createElement("span");
      meta.className = "code-meta";
      meta.textContent = t(
        snippet.is_public ? "codes.metaPublic" : "codes.metaPrivate",
        { time: formatTime(snippet.updated_at) }
      );

      main.append(title, meta);

      if (Array.isArray(snippet.tags) && snippet.tags.length) {
        const tags = document.createElement("span");
        tags.className = "code-tags";
        tags.textContent = snippet.tags
          .map((tag) => "#" + tag)
          .join(" ");
        main.appendChild(tags);
      }
      main.addEventListener("click", () => loadSnippet(snippet.id));

      const actions = document.createElement("div");
      actions.className = "code-actions";

      const versions = document.createElement("button");
      versions.type = "button";
      versions.className = "btn ghost mini btn-versions";
      versions.textContent = t("codes.versions");
      versions.title = t("codes.versionsTitle");
      versions.addEventListener("click", () => openRevisionsDialog(snippet));
      actions.append(versions);

      if (snippet.is_public) {
        const share = document.createElement("button");
        share.type = "button";
        share.className = "btn ghost mini btn-share";
        share.textContent = t("codes.share");
        share.title = t("codes.shareTitle");
        share.addEventListener("click", async () => {
          if (!openShareDialog(snippet.public_id)) return;
          const copied = await copyText(els.shareLink.value);
          showToast(
            copied ? t("share.linkCopied") : t("share.copyManual"),
            copied ? "ok" : "error"
          );
        });

        const hide = document.createElement("button");
        hide.type = "button";
        hide.className = "btn ghost mini btn-unpublish";
        hide.textContent = t("codes.unpublish");
        hide.title = t("codes.unpublishTitle");
        hide.addEventListener("click", () => unpublishSnippet(snippet));

        actions.append(share, hide);
      } else {
        const publish = document.createElement("button");
        publish.type = "button";
        publish.className = "btn ghost mini btn-publish";
        publish.textContent = t("codes.publish");
        publish.title = t("codes.publishTitle");
        publish.addEventListener("click", () => publishSnippet(snippet));
        actions.append(publish);
      }

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn ghost mini danger btn-delete";
      remove.textContent = t("codes.delete");
      remove.title = t("codes.deleteTitle");
      remove.addEventListener("click", () => removeSnippet(snippet));
      actions.append(remove);

      item.append(main, actions);
      els.codesList.appendChild(item);
    }
  }

  /* --------------------------------------------------------- 版本历史 */

  let revisionsCache = null;
  let revisionsSnippet = null;
  let revisionsLoading = false;
  let revisionsError = null;
  const revisionFullCache = new Map();
  const revisionOpenIds = new Set();

  function openRevisionsDialog(snippet) {
    revisionsSnippet = snippet;
    revisionsCache = null;
    revisionsError = null;
    revisionsLoading = false;
    revisionFullCache.clear();
    revisionOpenIds.clear();
    els.revisionsSubtitle.textContent = snippet.title || "";
    renderRevisionsState();
    if (!els.revisionsDialog.open) els.revisionsDialog.showModal();
    refreshRevisions();
  }

  function revisionMetaText(revision) {
    return t("revisions.meta", {
      time: formatTime(revision.created_at),
      chars: Number(revision.code_length || 0).toLocaleString(
        i18n.getLanguage()
      ),
      lines: Number(revision.line_count || 0).toLocaleString(
        i18n.getLanguage()
      ),
    });
  }

  function appendRevisionLabel(container, text) {
    const label = document.createElement("h3");
    label.className = "revision-label";
    label.textContent = text;
    container.appendChild(label);
  }

  function renderRevisionItem(revision, index) {
    const item = document.createElement("article");
    item.className = "revision-item";
    item.dataset.revisionId = String(revision.id);

    const details = document.createElement("details");
    details.className = "revision-entry";
    details.open = revisionOpenIds.has(String(revision.id));
    details.addEventListener("toggle", () => {
      if (details.open) revisionOpenIds.add(String(revision.id));
      else revisionOpenIds.delete(String(revision.id));
    });

    const summary = document.createElement("summary");
    summary.className = "revision-summary";

    const title = document.createElement("span");
    title.className = "revision-title";
    title.textContent = revision.title || t("save.untitled");

    summary.appendChild(title);
    if (index === 0) {
      const latest = document.createElement("span");
      latest.className = "revision-latest";
      latest.textContent = t("revisions.latest");
      summary.appendChild(latest);
    }

    const meta = document.createElement("span");
    meta.className = "revision-meta";
    meta.textContent = revisionMetaText(revision);
    summary.appendChild(meta);
    details.appendChild(summary);

    const body = document.createElement("div");
    body.className = "revision-body";

    if (revision.description) {
      const description = document.createElement("div");
      description.className = "revision-description";
      appendRevisionLabel(description, t("revisions.descriptionLabel"));
      const text = document.createElement("p");
      text.textContent = revision.description;
      description.appendChild(text);
      body.appendChild(description);
    }

    if (Array.isArray(revision.tags) && revision.tags.length) {
      const tags = document.createElement("div");
      tags.className = "revision-tags";
      appendRevisionLabel(tags, t("revisions.tagsLabel"));
      const list = document.createElement("p");
      list.textContent = revision.tags.map((tag) => "#" + tag).join(" ");
      tags.appendChild(list);
      body.appendChild(tags);
    }

    const codeBlock = document.createElement("div");
    codeBlock.className = "revision-code-block";
    appendRevisionLabel(codeBlock, t("revisions.codeLabel"));
    const pre = document.createElement("pre");
    pre.className = "revision-code";
    const fullCode = revisionFullCache.get(String(revision.id));
    pre.textContent = fullCode || revision.code_excerpt || "";
    codeBlock.appendChild(pre);
    if (!fullCode && revision.code_truncated) {
      const note = document.createElement("p");
      note.className = "revision-note";
      note.textContent = t("revisions.truncated");
      codeBlock.appendChild(note);
    }
    body.appendChild(codeBlock);

    const actions = document.createElement("div");
    actions.className = "revision-actions";

    if (revision.code_truncated && !fullCode) {
      const view = document.createElement("button");
      view.type = "button";
      view.className = "btn ghost mini revision-view";
      view.textContent = t("revisions.viewFull");
      view.addEventListener("click", async () => {
        view.disabled = true;
        try {
          const data = await api(
            "/api/snippets/" +
              revisionsSnippet.id +
              "/revisions/" +
              revision.id
          );
          revisionFullCache.set(String(revision.id), data.revision.code);
          pre.textContent = data.revision.code;
          const currentNote = codeBlock.querySelector(".revision-note");
          if (currentNote) currentNote.remove();
          view.remove();
        } catch (error) {
          view.disabled = false;
          showToast(apiClient.localizedError(error), "error");
        }
      });
      actions.appendChild(view);
    }

    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "btn ghost mini primary revision-restore";
    restore.textContent = t("revisions.restore");
    restore.addEventListener("click", () => restoreRevision(revision));
    actions.appendChild(restore);
    body.appendChild(actions);
    details.appendChild(body);
    item.appendChild(details);
    return item;
  }

  function renderRevisionsState() {
    if (!els.revisionsDialog) return;
    els.revisionsSubtitle.textContent = revisionsSnippet
      ? revisionsSnippet.title || ""
      : "";
    els.revisionsState.replaceChildren();
    els.revisionsList.replaceChildren();
    els.revisionsState.hidden = false;

    if (revisionsLoading) {
      els.revisionsState.textContent = t("revisions.loading");
      return;
    }
    if (revisionsError) {
      const text = document.createElement("span");
      text.textContent = t("revisions.loadFailed");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn ghost mini revisions-retry";
      retry.textContent = t("favorites.retry");
      retry.addEventListener("click", refreshRevisions);
      els.revisionsState.append(text, " ", retry);
      return;
    }
    if (!revisionsCache) {
      els.revisionsState.hidden = true;
      return;
    }
    if (!revisionsCache.length) {
      els.revisionsState.textContent = t("revisions.empty");
      return;
    }

    els.revisionsState.hidden = true;
    const fragment = document.createDocumentFragment();
    revisionsCache.forEach((revision, index) => {
      fragment.appendChild(renderRevisionItem(revision, index));
    });
    els.revisionsList.appendChild(fragment);
  }

  async function refreshRevisions() {
    if (!revisionsSnippet) return;
    const snippetId = revisionsSnippet.id;
    revisionsLoading = true;
    revisionsError = null;
    renderRevisionsState();
    try {
      const data = await api("/api/snippets/" + snippetId + "/revisions");
      if (!revisionsSnippet || revisionsSnippet.id !== snippetId) return;
      revisionsCache = Array.isArray(data.revisions) ? data.revisions : [];
      revisionsLoading = false;
      renderRevisionsState();
    } catch (error) {
      if (!revisionsSnippet || revisionsSnippet.id !== snippetId) return;
      revisionsLoading = false;
      revisionsError = error;
      renderRevisionsState();
    }
  }

  async function restoreRevision(revision) {
    if (!revisionsSnippet) return;
    const time = formatTime(revision.created_at);
    if (!window.confirm(t("revisions.restoreConfirm", { time }))) return;

    const isCurrent =
      state.currentSnippet && state.currentSnippet.id === revisionsSnippet.id;
    if (
      isCurrent &&
      typeof codeApi.isDirty === "function" &&
      codeApi.isDirty() &&
      !window.confirm(t("revisions.restoreCurrentConfirm"))
    ) {
      return;
    }

    try {
      const data = await api(
        "/api/snippets/" +
          revisionsSnippet.id +
          "/revisions/" +
          revision.id +
          "/restore",
        { method: "POST" }
      );
      const snippet = data.snippet;
      if (isCurrent) {
        state.currentSnippet = {
          ...state.currentSnippet,
          title: snippet.title,
          description: snippet.description || "",
          is_public: snippet.is_public,
          public_id: snippet.public_id,
          tags: Array.isArray(snippet.tags) ? snippet.tags : [],
        };
        codeApi.setCode(snippet.code);
        updateEditorTab();
      }
      await refreshCodes();
      await refreshRevisions();
      showToast(
        isCurrent
          ? t("revisions.restored", { time })
          : t("revisions.restoredOpen", { time })
      );
    } catch (error) {
      showToast(apiClient.localizedError(error), "error");
    }
  }

  function renderCodesError(error) {
    codesCache = null;
    codesError = error;
    els.codesList.replaceChildren();
    const failed = document.createElement("p");
    failed.className = "empty error";
    failed.textContent = apiClient.localizedError(error);
    els.codesList.appendChild(failed);
  }

  async function refreshCodes() {
    codesLoading = true;
    codesCache = null;
    codesError = null;
    els.codesList.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "empty";
    loading.textContent = t("codes.loading");
    els.codesList.appendChild(loading);

    try {
      const data = await api("/api/snippets");
      renderCodes(data.snippets);
    } catch (error) {
      renderCodesError(error);
    } finally {
      codesLoading = false;
    }
  }

  async function openCodesDialog() {
    if (!state.user) return;
    if (!els.codesDialog.open) els.codesDialog.showModal();
    await refreshCodes();
  }

  async function loadSnippet(id) {
    try {
      const data = await api("/api/snippets/" + id);
      const snippet = data.snippet;
      state.currentSnippet = {
        id: snippet.id,
        title: snippet.title,
        description: snippet.description || "",
        is_public: snippet.is_public,
        public_id: snippet.public_id,
        tags: Array.isArray(snippet.tags) ? snippet.tags : [],
        forked_from_source: snippet.forked_from_source || null,
      };
      codeApi.setCode(snippet.code);
      updateEditorTab();
      els.codesDialog.close();
      showToast(t("codes.loaded", { title: snippet.title }));
      return true;
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        renderUser();
        state.pendingNext = location.pathname + location.search;
        openAuth("login");
        showAuthError(t("auth.sessionExpired"), {
          key: "auth.sessionExpired",
        });
      } else {
        showToast(apiClient.localizedError(error), "error");
      }
      return false;
    }
  }

  async function removeSnippet(snippet) {
    if (!window.confirm(t("codes.deleteConfirm", { title: snippet.title }))) {
      return;
    }
    try {
      await api("/api/snippets/" + snippet.id, { method: "DELETE" });
      if (state.currentSnippet && state.currentSnippet.id === snippet.id) {
        state.currentSnippet = null;
        updateEditorTab();
      }
      showToast(t("codes.deleted", { title: snippet.title }));
      await refreshCodes();
    } catch (error) {
      showToast(apiClient.localizedError(error), "error");
    }
  }

  els.btnMyCodes.addEventListener("click", () => {
    els.userMenu.open = false;
    openCodesDialog();
  });

  els.btnNewCode.addEventListener("click", () => {
    if (!window.confirm(t("codes.newConfirm"))) return;
    state.currentSnippet = null;
    codeApi.setCode(codeApi.getStarterCode());
    updateEditorTab();
    els.codesDialog.close();
    showToast(t("codes.newDone"));
  });

  /* ----------------------------------------------------------- 对话框通用 */

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => {
      const dialog = $(button.dataset.close);
      if (dialog && dialog.open) dialog.close();
    });
  });

  els.shareCopy.addEventListener("click", async () => {
    const copied = await copyText(els.shareLink.value);
    if (copied) {
      showToast(t("share.linkCopied"));
    } else {
      els.shareLink.focus();
      els.shareLink.select();
      showToast(t("share.copyKeyHint"), "error");
    }
  });

  [els.authDialog, els.saveDialog, els.codesDialog, els.revisionsDialog, els.favoritesDialog, els.shareDialog, els.accountDialog].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  document.addEventListener("click", (event) => {
    if (els.userMenu.open && !els.userMenu.contains(event.target)) {
      els.userMenu.open = false;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.userMenu.open) {
      els.userMenu.open = false;
      const summary = els.userMenu.querySelector("summary");
      if (summary) summary.focus();
    }
  });

  document.addEventListener("zz:toast", (event) => {
    const detail = event.detail || {};
    if (typeof detail.message !== "string" || !detail.message) return;
    showToast(detail.message, detail.kind === "error" ? "error" : "ok");
  });

  document.addEventListener("zz:languagechange", () => {
    updateForkLineage();
    if (els.authDialog.open) {
      refreshAuthTexts();
      if (authErrorState && !els.authError.hidden) {
        els.authError.textContent = errorStateText(authErrorState);
      }
    }
    if (els.saveDialog.open) {
      refreshSaveHint();
      if (saveErrorState && !els.saveError.hidden) {
        els.saveError.textContent = errorStateText(saveErrorState);
      }
    }
    if (els.codesDialog.open) {
      if (codesCache) renderCodes(codesCache);
      else if (codesError) renderCodesError(codesError);
      else if (!codesLoading) refreshCodes();
    }
    if (els.revisionsDialog.open) {
      renderRevisionsState();
    }
    if (els.favoritesDialog.open) {
      if (favoritesCache) renderFavorites(favoritesCache);
      else if (favoritesError) renderFavoritesError(favoritesError);
      else if (!favoritesLoading) refreshFavorites();
    }
    if (els.accountDialog.open) {
      if (state.accountData) renderAccount();
      updateProfileCompleteness();
      if (accountErrorState && !els.accountError.hidden) {
        els.accountError.textContent = errorStateText(accountErrorState);
      }
      if (passwordErrorState && !els.passwordError.hidden) {
        els.passwordError.textContent = errorStateText(passwordErrorState);
      }
      if (profileErrorState && !els.profileError.hidden) {
        els.profileError.textContent = errorStateText(profileErrorState);
      }
    }
  });

  /* ----------------------------------------------------------- 初始化 */

  async function loadMe() {
    try {
      const data = await api("/api/me");
      state.user = data.user;
    } catch (_) {
      state.user = null;
    }
    renderUser();
  }

  async function handleSnippetIntent() {
    if (!snippetIntent) return;
    if (!state.user) {
      state.pendingNext = location.pathname + location.search;
      openAuth("login");
      return;
    }
    await loadSnippet(snippetIntent);
    clearBootParams(["snippet"]);
  }

  function handleAccountIntent() {
    if (!state.user) {
      state.pendingNext = location.pathname + location.search;
      openAuth("login");
      return;
    }
    openAccountDialog();
    clearBootParams(["account"]);
  }

  loadMe().then(() => {
    if (authIntent) {
      if (state.user) {
        if (authIntent.next) location.assign(authIntent.next);
        return;
      }
      state.pendingNext = authIntent.next;
      openAuth("login");
      return;
    }
    if (snippetIntent) {
      handleSnippetIntent();
      return;
    }
    if (accountIntent) handleAccountIntent();
  });
})();