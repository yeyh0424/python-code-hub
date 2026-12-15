"""API 错误码、语言协商与多语言文案。

错误响应始终包含稳定的 ``code`` 和多语言文案 ``messages``；``detail`` 按
``X-Zz-Language`` 或 ``Accept-Language`` 返回对应语言，方便前端与 API 调用方。
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import NoReturn

from fastapi import Request
from fastapi.responses import JSONResponse

LANGUAGE_HEADER = "X-Zz-Language"
DEFAULT_LANGUAGE = "en"

API_MESSAGES: dict[str, dict[str, str]] = {
    "login_required": {
        "zh-CN": "请先登录",
        "zh-TW": "請先登入",
        "ja": "先にログインしてください。",
        "es": "Inicia sesión primero.",
        "en": "Please sign in first.",
    },
    "invalid_credentials": {
        "zh-CN": "用户名或密码错误",
        "zh-TW": "使用者名稱或密碼錯誤",
        "ja": "ユーザー名またはパスワードが正しくありません。",
        "es": "Nombre de usuario o contraseña incorrectos.",
        "en": "Incorrect username or password.",
    },
    "username_invalid": {
        "zh-CN": "用户名需为 3–32 位字母、数字、下划线或短横线",
        "zh-TW": "使用者名稱需為 3–32 位字母、數字、底線或連字號",
        "ja": "ユーザー名は 3〜32 文字の半角英字・数字・アンダースコア・ハイフンで入力してください。",
        "es": "El nombre de usuario debe tener entre 3 y 32 letras, números, guiones bajos o guiones.",
        "en": "Username must be 3–32 letters, numbers, underscores, or hyphens.",
    },
    "username_taken": {
        "zh-CN": "用户名已被使用",
        "zh-TW": "使用者名稱已被使用",
        "ja": "このユーザー名はすでに使われています。",
        "es": "Ese nombre de usuario ya está en uso.",
        "en": "That username is already taken.",
    },
    "code_empty": {
        "zh-CN": "代码不能为空",
        "zh-TW": "程式碼不能為空",
        "ja": "コードを入力してください。",
        "es": "El código no puede estar vacío.",
        "en": "Code cannot be empty.",
    },
    "tag_invalid": {
        "zh-CN": "标签只能包含字母、数字、下划线、短横线或中文，每个最多 24 个字符",
        "zh-TW": "標籤只能包含字母、數字、底線、連字號或中文，每個最多 24 個字元",
        "ja": "タグには英数字、アンダースコア、ハイフン、中国語の文字のみ使用できます。各タグは最大 24 文字です。",
        "es": "Las etiquetas solo pueden contener letras, números, guiones bajos, guiones o caracteres chinos; máximo 24 caracteres cada una.",
        "en": "Tags may contain letters, numbers, underscores, hyphens, or Chinese characters; max 24 characters each.",
    },
    "too_many_tags": {
        "zh-CN": "最多添加 5 个标签",
        "zh-TW": "最多新增 5 個標籤",
        "ja": "タグは最大 5 個まで追加できます。",
        "es": "Puedes añadir hasta 5 etiquetas.",
        "en": "You can add up to 5 tags.",
    },
    "profile_field_invalid": {
        "zh-CN": "个人资料包含无效字符或超出长度限制",
        "zh-TW": "個人資料包含無效字元或超出長度限制",
        "ja": "プロフィールに無効な文字が含まれているか、長さの上限を超えています。",
        "es": "Los campos del perfil contienen caracteres no válidos o superan el límite de longitud.",
        "en": "Profile fields contain invalid characters or exceed length limits.",
    },
    "profile_website_invalid": {
        "zh-CN": "个人网站需为有效的 http/https 链接",
        "zh-TW": "個人網站需為有效的 http/https 連結",
        "ja": "ウェブサイトは有効な http/https の URL を入力してください。",
        "es": "El sitio web debe ser una URL válida con http o https.",
        "en": "Website must be a valid http or https URL.",
    },
    "profile_github_invalid": {
        "zh-CN": "GitHub 用户名格式不正确",
        "zh-TW": "GitHub 使用者名稱格式不正確",
        "ja": "GitHub ユーザー名の形式が正しくありません。",
        "es": "El formato del nombre de usuario de GitHub no es válido.",
        "en": "GitHub username format is invalid.",
    },
    "profile_skills_invalid": {
        "zh-CN": "技能标签需为 1–20 个字符，不能包含控制字符",
        "zh-TW": "技能標籤需為 1–20 個字元，不能包含控制字元",
        "ja": "各スキルは 1〜20 文字で、制御文字を含めないでください。",
        "es": "Cada habilidad debe tener entre 1 y 20 caracteres y no puede contener caracteres de control.",
        "en": "Each skill must be 1–20 characters without control characters.",
    },
    "too_many_skills": {
        "zh-CN": "最多添加 8 个技能标签",
        "zh-TW": "最多新增 8 個技能標籤",
        "ja": "スキルは最大 8 個まで追加できます。",
        "es": "Puedes añadir hasta 8 habilidades.",
        "en": "You can add up to 8 skills.",
    },
    "password_incorrect": {
        "zh-CN": "当前密码不正确",
        "zh-TW": "目前密碼不正確",
        "ja": "現在のパスワードが正しくありません。",
        "es": "La contraseña actual es incorrecta.",
        "en": "Current password is incorrect.",
    },
    "snippet_not_found": {
        "zh-CN": "代码不存在",
        "zh-TW": "程式碼不存在",
        "ja": "コードが見つかりません。",
        "es": "No se encontró el fragmento.",
        "en": "Snippet not found.",
    },
    "revision_not_found": {
        "zh-CN": "该历史版本不存在",
        "zh-TW": "該歷史版本不存在",
        "ja": "その履歴バージョンは見つかりません。",
        "es": "No se encontró esa versión del historial.",
        "en": "That history version was not found.",
    },
    "public_snippet_not_found": {
        "zh-CN": "代码不存在或未公开",
        "zh-TW": "程式碼不存在或未公開",
        "ja": "このコードは存在しないか、公開されていません。",
        "es": "Este fragmento no existe o no es público.",
        "en": "This snippet doesn't exist or isn't public.",
    },
    "cannot_fork_own": {
        "zh-CN": "不能 Fork 自己的代码",
        "zh-TW": "不能 Fork 自己的程式碼",
        "ja": "自分のコードはフォークできません。",
        "es": "No puedes bifurcar tu propio fragmento.",
        "en": "You cannot fork your own snippet.",
    },
    "comment_empty": {
        "zh-CN": "评论不能为空",
        "zh-TW": "評論不能為空",
        "ja": "コメントを入力してください。",
        "es": "El comentario no puede estar vacío.",
        "en": "Comment cannot be empty.",
    },
    "comment_not_found": {
        "zh-CN": "评论不存在",
        "zh-TW": "評論不存在",
        "ja": "コメントが見つかりません。",
        "es": "No se encontró el comentario.",
        "en": "Comment not found.",
    },
    "comment_forbidden": {
        "zh-CN": "只能删除自己的评论，或自己代码下的评论",
        "zh-TW": "只能刪除自己的評論，或自己程式碼下的評論",
        "ja": "削除できるのは自分のコメント、または自分のコードへのコメントだけです。",
        "es": "Solo puedes eliminar tus propios comentarios o los comentarios de tus fragmentos.",
        "en": "You can only delete your own comments or comments on your snippets.",
    },
    "feedback_message_invalid": {
        "zh-CN": "反馈内容需为 1–2000 个字符",
        "zh-TW": "意見回饋內容需為 1–2000 個字元",
        "ja": "フィードバックは 1〜2000 文字で入力してください。",
        "es": "Los comentarios deben tener entre 1 y 2000 caracteres.",
        "en": "Feedback must be between 1 and 2000 characters.",
    },
    "feedback_category_invalid": {
        "zh-CN": "反馈类型不正确",
        "zh-TW": "意見回饋類型不正確",
        "ja": "フィードバックの種類が正しくありません。",
        "es": "El tipo de comentario no es válido.",
        "en": "The feedback category is invalid.",
    },
    "feedback_name_invalid": {
        "zh-CN": "称呼最多 40 个字符",
        "zh-TW": "稱呼最多 40 個字元",
        "ja": "名前は 40 文字以内で入力してください。",
        "es": "El nombre puede tener como máximo 40 caracteres.",
        "en": "The name can be at most 40 characters.",
    },
    "feedback_email_invalid": {
        "zh-CN": "请输入有效的邮箱地址（最多 120 个字符）",
        "zh-TW": "請輸入有效的電子郵件地址（最多 120 個字元）",
        "ja": "有効なメールアドレスを入力してください（最大 120 文字）。",
        "es": "Introduce una dirección de correo válida (máximo 120 caracteres).",
        "en": "Enter a valid email address (up to 120 characters).",
    },
    "feedback_not_found": {
        "zh-CN": "该反馈不存在",
        "zh-TW": "該意見回饋不存在",
        "ja": "そのフィードバックは見つかりません。",
        "es": "No se encontró ese comentario.",
        "en": "That feedback was not found.",
    },
    "admin_required": {
        "zh-CN": "需要管理员权限",
        "zh-TW": "需要管理員權限",
        "ja": "管理者権限が必要です。",
        "es": "Se requiere acceso de administrador.",
        "en": "Administrator access required.",
    },
    "account_disabled": {
        "zh-CN": "该账号已被禁用，请联系管理员",
        "zh-TW": "該帳號已被停用，請聯絡管理員",
        "ja": "このアカウントは無効になっています。管理者にお問い合わせください。",
        "es": "Esta cuenta está deshabilitada. Contacta al administrador.",
        "en": "This account has been disabled. Contact the administrator.",
    },
    "user_not_found": {
        "zh-CN": "用户不存在",
        "zh-TW": "使用者不存在",
        "ja": "ユーザーが見つかりません。",
        "es": "No se encontró el usuario.",
        "en": "User not found.",
    },
    "cannot_modify_self": {
        "zh-CN": "不能在这里修改自己的账号状态或角色",
        "zh-TW": "不能在這裡修改自己的帳號狀態或角色",
        "ja": "ここで自分のアカウント状態や役割は変更できません。",
        "es": "No puedes cambiar tu propio estado de cuenta ni tu rol aquí.",
        "en": "You cannot change your own account status or role here.",
    },
    "last_admin": {
        "zh-CN": "至少需要保留一名可用的管理员",
        "zh-TW": "至少需要保留一名可用的管理員",
        "ja": "有効な管理者を少なくとも 1 人残す必要があります。",
        "es": "Debe quedar al menos un administrador activo.",
        "en": "At least one active administrator must remain.",
    },
    "confirmation_mismatch": {
        "zh-CN": "输入的确认用户名不匹配",
        "zh-TW": "輸入的確認使用者名稱不匹配",
        "ja": "確認用ユーザー名が一致しません。",
        "es": "El nombre de usuario de confirmación no coincide.",
        "en": "The confirmation username does not match.",
    },
    "backup_not_found": {
        "zh-CN": "备份文件不存在",
        "zh-TW": "備份檔案不存在",
        "ja": "バックアップファイルが見つかりません。",
        "es": "No se encontró el respaldo.",
        "en": "Backup not found.",
    },
    "backup_invalid": {
        "zh-CN": "备份文件无效或已损坏",
        "zh-TW": "備份檔案無效或已損壞",
        "ja": "バックアップファイルが無効か、破損しています。",
        "es": "El respaldo no es válido o está dañado.",
        "en": "The backup is invalid or corrupted.",
    },
    "backup_no_admin": {
        "zh-CN": "该备份中没有可用的管理员，已拒绝恢复",
        "zh-TW": "該備份中沒有可用的管理員，已拒絕還原",
        "ja": "このバックアップには有効な管理者がいないため、復元は拒否されました。",
        "es": "Ese respaldo no contiene ningún administrador activo, por lo que se rechazó.",
        "en": "That backup has no active administrator, so it was rejected.",
    },
    "backup_failed": {
        "zh-CN": "创建备份失败",
        "zh-TW": "建立備份失敗",
        "ja": "バックアップの作成に失敗しました。",
        "es": "No se pudo crear el respaldo.",
        "en": "Could not create the backup.",
    },
    "rate_limited": {
        "zh-CN": "尝试过于频繁，请稍后再试",
        "zh-TW": "嘗試過於頻繁，請稍後再試",
        "ja": "試行回数が多すぎます。しばらくしてから再試行してください。",
        "es": "Demasiados intentos. Vuelve a intentarlo más tarde.",
        "en": "Too many attempts. Please try again later.",
    },
    "csrf_rejected": {
        "zh-CN": "跨站请求被拒绝",
        "zh-TW": "跨站請求被拒絕",
        "ja": "クロスサイトリクエストを拒否しました。",
        "es": "Se rechazó la solicitud entre sitios.",
        "en": "Cross-site request rejected.",
    },
    "validation_error": {
        "zh-CN": "请求格式不正确",
        "zh-TW": "請求格式不正確",
        "ja": "リクエストの形式が正しくありません。",
        "es": "La solicitud no es válida.",
        "en": "The request is invalid.",
    },
    "not_found": {
        "zh-CN": "请求的内容不存在",
        "zh-TW": "請求的內容不存在",
        "ja": "要求されたリソースが見つかりません。",
        "es": "No se encontró el recurso solicitado.",
        "en": "The requested resource was not found.",
    },
    "method_not_allowed": {
        "zh-CN": "请求方法不被允许",
        "zh-TW": "請求方法不被允許",
        "ja": "このリクエストメソッドは許可されていません。",
        "es": "Método no permitido.",
        "en": "Method not allowed.",
    },
    "forbidden": {
        "zh-CN": "请求被拒绝",
        "zh-TW": "請求被拒絕",
        "ja": "リクエストが拒否されました。",
        "es": "Solicitud denegada.",
        "en": "Request denied.",
    },
    "bad_request": {
        "zh-CN": "请求不正确",
        "zh-TW": "請求不正確",
        "ja": "リクエストが正しくありません。",
        "es": "Solicitud incorrecta.",
        "en": "Bad request.",
    },
    "request_failed": {
        "zh-CN": "请求失败",
        "zh-TW": "請求失敗",
        "ja": "リクエストに失敗しました。",
        "es": "La solicitud falló.",
        "en": "Request failed.",
    },
    "server_error": {
        "zh-CN": "服务器内部错误",
        "zh-TW": "伺服器內部錯誤",
        "ja": "サーバー内部エラーが発生しました。",
        "es": "Error interno del servidor.",
        "en": "Internal server error.",
    },
}

DEFAULT_TITLES = {
    "zh-CN": "未命名",
    "zh-TW": "未命名",
    "ja": "無題",
    "es": "Sin título",
    "en": "Untitled",
}


class ApiError(Exception):
    """带错误码的业务异常，由应用级处理器统一序列化。"""

    def __init__(
        self,
        status_code: int,
        code: str,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(code)
        self.status_code = status_code
        self.code = code
        self.headers = dict(headers) if headers else None


def fail(
    status_code: int,
    code: str,
    headers: Mapping[str, str] | None = None,
) -> NoReturn:
    raise ApiError(status_code, code, headers)


def normalize_language(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    lowered = value.strip().lower().replace("_", "-")
    if not lowered:
        return None
    parts = lowered.split("-")
    if parts[0] == "zh":
        # 明确脚本优先于地区：zh-Hans-TW 仍属于简体中文。
        if "hans" in parts:
            return "zh-CN"
        if "hant" in parts:
            return "zh-TW"
        if any(region in parts for region in ("tw", "hk", "mo")):
            return "zh-TW"
        return "zh-CN"
    if parts[0] == "en":
        return "en"
    if parts[0] == "ja":
        return "ja"
    if parts[0] == "es":
        return "es"
    return None


def resolve_language(request: Request) -> str:
    header_language = normalize_language(request.headers.get(LANGUAGE_HEADER))
    if header_language:
        return header_language

    candidates: list[tuple[float, int, str]] = []
    for index, raw in enumerate(
        request.headers.get("accept-language", "").split(",")
    ):
        parts = [part.strip() for part in raw.split(";")]
        language = normalize_language(parts[0])
        if language is None:
            continue
        quality = 1.0
        for parameter in parts[1:]:
            if parameter.lower().startswith("q="):
                try:
                    quality = max(0.0, min(1.0, float(parameter[2:])))
                except ValueError:
                    quality = 0.0
        candidates.append((quality, -index, language))

    if candidates:
        candidates.sort(reverse=True)
        return candidates[0][2]
    return DEFAULT_LANGUAGE


def error_response(
    request: Request,
    status_code: int,
    code: str,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    messages = API_MESSAGES.get(code) or API_MESSAGES["request_failed"]
    language = resolve_language(request)
    payload = {
        "detail": messages.get(language) or messages[DEFAULT_LANGUAGE],
        "code": code,
        "messages": dict(messages),
    }
    response = JSONResponse(payload, status_code=status_code, headers=headers)
    response.headers["Vary"] = f"{LANGUAGE_HEADER}, Accept-Language"
    return response