"use strict";

/* 统一的 API 请求：附加当前语言，并保留服务端错误码与双语文案。 */
(() => {
  const i18n = window.ZzurvanaesI18n;

  class ApiError extends Error {
    constructor(message, options = {}) {
      super(message);
      this.name = "ApiError";
      this.status = Number(options.status) || 0;
      this.code = options.code || "request_failed";
      this.messages =
        options.messages && typeof options.messages === "object"
          ? options.messages
          : null;
      this.detail =
        typeof options.detail === "string" ? options.detail : null;
      this.fallbackKey = options.fallbackKey || null;
      this.fallbackParams = options.fallbackParams || null;
    }
  }

  function localizedError(error) {
    if (!(error instanceof ApiError)) {
      return error && error.message
        ? error.message
        : i18n.t("common.unknownError");
    }

    if (error.messages) {
      const language = i18n.getLanguage();
      const translated =
        error.messages[language] ||
        error.messages["zh-CN"] ||
        error.messages.en;
      if (translated) return translated;
    }
    if (error.fallbackKey) {
      return i18n.t(error.fallbackKey, error.fallbackParams);
    }
    return error.message || i18n.t("common.unknownError");
  }

  async function request(path, options = {}) {
    const headers = {
      Accept: "application/json",
      "X-Zz-Language": i18n.getLanguage(),
      ...(options.headers || {}),
    };

    let response;
    try {
      response = await fetch(path, {
        credentials: "same-origin",
        ...options,
        headers,
      });
    } catch (_) {
      throw new ApiError(i18n.t("common.networkError"), {
        code: "network_error",
        fallbackKey: "common.networkError",
      });
    }

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("json")) {
      try {
        data = await response.json();
      } catch (_) {
        // 服务器返回了无效 JSON
      }
    }

    if (!response.ok) {
      const detail =
        data && typeof data.detail === "string" ? data.detail : null;
      const messages =
        data && data.messages && typeof data.messages === "object"
          ? data.messages
          : null;
      const code =
        data && typeof data.code === "string" ? data.code : "request_failed";
      throw new ApiError(
        detail || i18n.t("common.requestFailed", { status: response.status }),
        {
          status: response.status,
          code,
          messages,
          detail,
          fallbackKey: messages ? null : "common.requestFailed",
          fallbackParams: { status: response.status },
        }
      );
    }

    return data;
  }

  window.ZzurvanaesApi = {
    request,
    localizedError,
    ApiError,
  };
})();