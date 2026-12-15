"""Zzurvanaes Code — 本机 FastAPI 服务入口。"""

from __future__ import annotations

import html
import json
import re
import sqlite3
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from urllib.parse import quote, urlparse, urlsplit, urlunsplit
from xml.sax.saxutils import escape as xml_escape

from fastapi import Depends, FastAPI, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import (
    FileResponse,
    JSONResponse,
    PlainTextResponse,
    RedirectResponse,
)
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

import db
import security
from api_errors import (
    ApiError,
    DEFAULT_TITLES,
    error_response,
    fail,
    resolve_language,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
SITE_URL = "https://zzurvanaes.info"

SESSION_COOKIE = "zz_session"
SESSION_DAYS = 30
USERNAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,32}$")
TAG_RE = re.compile(r"^[A-Za-z0-9_\-一-鿿]{1,24}$")
GITHUB_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$")
SKILL_RE = re.compile(r"^[\w .+#-]{1,20}$")
CONTROL_RE = re.compile(r"[\x00-\x1f\x7f]")
MAX_TAGS = 5
MAX_BIO_LENGTH = 500
MAX_SKILLS = 8
MAX_DISPLAY_NAME_LENGTH = 40
MAX_HEADLINE_LENGTH = 80
MAX_LOCATION_LENGTH = 80
MAX_COMPANY_LENGTH = 80
MAX_WEBSITE_LENGTH = 200
PUBLIC_PAGE_SIZE = 20
COMMENT_MAX_LENGTH = 1000
COMMENT_LIST_LIMIT = 200
FEEDBACK_MAX_LENGTH = 2000
FEEDBACK_NAME_MAX_LENGTH = 40
FEEDBACK_EMAIL_MAX_LENGTH = 120
FEEDBACK_PAGE_MAX_LENGTH = 200
FEEDBACK_CATEGORIES = {"bug", "feature", "content", "other"}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
FEEDBACK_CONTROL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
ADMIN_PAGE_SIZE = 20
ADMIN_AUDIT_LIMIT = 100
PUBLIC_HOSTS = {"zzurvanaes.info", "www.zzurvanaes.info"}

# Pyodide 需要 wasm-unsafe-eval（WebAssembly）与 unsafe-eval（解释器动态执行），
# 同时只放行代码编辑器 / Pyodide 使用的 jsDelivr 与 PyPI 源。
# Cloudflare 代理会在 HTML 中注入 Web Analytics beacon，因此额外放行其脚本与上报域。
CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' "
    "https://cdn.jsdelivr.net https://static.cloudflareinsights.com; "
    "worker-src 'self' blob:; "
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
    "img-src 'self' data: blob:; "
    "font-src 'self' data:; "
    "connect-src 'self' https://cdn.jsdelivr.net https://pypi.org "
    "https://files.pythonhosted.org https://cloudflareinsights.com; "
    "object-src 'none'; base-uri 'self'; form-action 'self'; "
    "frame-src 'none'; frame-ancestors 'none'"
)

_DUMMY_HASH = security.hash_password("zzurvanaes-dummy-timing-password")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.init_db()
    yield


app = FastAPI(
    title="Zzurvanaes Code",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
    lifespan=lifespan,
)


# ---------------------------------------------------------------- API 错误

@app.exception_handler(ApiError)
async def handle_api_error(request: Request, exc: ApiError) -> JSONResponse:
    return error_response(request, exc.status_code, exc.code, exc.headers)


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    request: Request, _exc: RequestValidationError
) -> JSONResponse:
    return error_response(request, 422, "validation_error")


_HTTP_STATUS_CODES = {
    400: "bad_request",
    401: "login_required",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    422: "validation_error",
    429: "rate_limited",
    500: "server_error",
}


@app.exception_handler(StarletteHTTPException)
async def handle_http_exception(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    code = _HTTP_STATUS_CODES.get(exc.status_code, "request_failed")
    return error_response(request, exc.status_code, code, headers=exc.headers)


# ---------------------------------------------------------------- 安全中间件

@app.middleware("http")
async def security_middleware(request: Request, call_next):
    host = request.headers.get("host", "").split(":", 1)[0].strip().lower()
    if host in PUBLIC_HOSTS and not _is_https(request):
        target = request.url.replace(scheme="https", netloc=host)
        return RedirectResponse(str(target), status_code=308)

    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        origin = request.headers.get("origin")
        if origin and urlparse(origin).netloc != request.headers.get("host", ""):
            return error_response(request, 403, "csrf_rejected")

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Permissions-Policy"] = (
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    )
    response.headers["Content-Security-Policy"] = CONTENT_SECURITY_POLICY

    if request.url.path.startswith("/api/"):
        response.headers["Vary"] = "X-Zz-Language, Accept-Language"
    elif request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "public, max-age=300, must-revalidate"
    elif response.headers.get("content-type", "").startswith("text/html"):
        response.headers["Cache-Control"] = "no-cache"

    if request.url.path.startswith(("/api/auth", "/api/me", "/api/snippets", "/api/admin")):
        response.headers["Cache-Control"] = "no-store"
    if request.url.path == "/admin":
        response.headers["Cache-Control"] = "no-store"

    if _is_https(request):
        response.headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains"
        )
    return response


# ---------------------------------------------------------------- 工具函数

def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("cf-connecting-ip")
    if forwarded:
        return forwarded.strip()
    return request.client.host if request.client else "unknown"


def _clean_single_line(raw: object, limit: int, code: str) -> str:
    value = CONTROL_RE.sub(" ", str(raw or ""))
    value = re.sub(r"\s+", " ", value).strip()
    if len(value) > limit:
        fail(422, code)
    return value


def _clean_bio(raw: object) -> str:
    value = (
        str(raw or "")
        .replace("\r\n", "\n")
        .replace("\r", "\n")
        .replace("\x00", "")
        .strip()
    )
    if len(value) > MAX_BIO_LENGTH:
        fail(422, "profile_field_invalid")
    return value


def _normalize_website(raw: object) -> str:
    value = _clean_single_line(raw, MAX_WEBSITE_LENGTH, "profile_website_invalid")
    if not value:
        return ""
    if value.startswith("//"):
        value = "https:" + value
    if "://" not in value:
        if ":" in value.split("/", 1)[0]:
            fail(422, "profile_website_invalid")
        value = "https://" + value
    try:
        parsed = urlsplit(value)
        _ = parsed.port
    except ValueError:
        fail(422, "profile_website_invalid")
    if (
        parsed.scheme.lower() not in {"http", "https"}
        or not parsed.netloc
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
    ):
        fail(422, "profile_website_invalid")
    if any(character.isspace() for character in parsed.netloc):
        fail(422, "profile_website_invalid")
    normalized = urlunsplit(
        (
            parsed.scheme.lower(),
            parsed.netloc,
            parsed.path,
            parsed.query,
            parsed.fragment,
        )
    )
    if len(normalized) > MAX_WEBSITE_LENGTH:
        fail(422, "profile_website_invalid")
    return normalized


def _normalize_github(raw: object) -> str:
    value = _clean_single_line(raw, 200, "profile_github_invalid")
    if not value:
        return ""
    value = value.removeprefix("@")
    if "://" in value:
        parsed = urlsplit(value)
        if (
            parsed.scheme.lower() not in {"http", "https"}
            or (parsed.hostname or "").lower() not in {"github.com", "www.github.com"}
            or parsed.query
            or parsed.fragment
        ):
            fail(422, "profile_github_invalid")
        parts = [part for part in parsed.path.split("/") if part]
        if len(parts) != 1:
            fail(422, "profile_github_invalid")
        value = parts[0]
    elif value.lower().startswith(("github.com/", "www.github.com/")):
        tail = value.split("/", 1)[1].rstrip("/")
        if not tail or "/" in tail:
            fail(422, "profile_github_invalid")
        value = tail
    if not GITHUB_RE.fullmatch(value):
        fail(422, "profile_github_invalid")
    return value


def _normalize_skills(raw_skills: object) -> list[str]:
    if not isinstance(raw_skills, list):
        fail(422, "profile_skills_invalid")
    if len(raw_skills) > MAX_SKILLS:
        fail(422, "too_many_skills")
    normalized: list[str] = []
    seen: set[str] = set()
    for raw in raw_skills:
        if not isinstance(raw, str):
            fail(422, "profile_skills_invalid")
        skill = re.sub(r"\s+", " ", raw.strip().lstrip("#").strip())
        if not skill:
            continue
        if not SKILL_RE.fullmatch(skill):
            fail(422, "profile_skills_invalid")
        key = skill.casefold()
        if key in seen:
            continue
        seen.add(key)
        normalized.append(skill)
    if len(normalized) > MAX_SKILLS:
        fail(422, "too_many_skills")
    return normalized


def _profile_user(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "username": row["username"],
        "bio": row["bio"],
        "display_name": row["display_name"],
        "headline": row["headline"],
        "location": row["location"],
        "company": row["company"],
        "website": row["website"],
        "github": row["github"],
        "skills": db.parse_skills(row["skills"]),
        "created_at": row["created_at"],
        "role": row["role"],
    }


def _public_author_payload(row: sqlite3.Row) -> dict:
    return {
        "username": row["username"],
        "bio": row["bio"],
        "display_name": row["display_name"],
        "headline": row["headline"],
        "location": row["location"],
        "company": row["company"],
        "website": row["website"],
        "github": row["github"],
        "skills": db.parse_skills(row["skills"]),
        "is_official": bool(row["is_official"]),
        "created_at": row["created_at"],
    }


def _normalize_tags(tags: list[str]) -> list[str]:
    if len(tags) > MAX_TAGS:
        fail(400, "too_many_tags")
    normalized: list[str] = []
    for raw in tags:
        tag = str(raw).strip().lstrip("#").strip().lower()
        if not tag:
            continue
        if not TAG_RE.fullmatch(tag):
            fail(400, "tag_invalid")
        if tag not in normalized:
            normalized.append(tag)
    if len(normalized) > MAX_TAGS:
        fail(400, "too_many_tags")
    return normalized


def _normalize_tag_filter(raw: str) -> str:
    tag = raw.strip().lstrip("#").strip().lower()
    if tag and not TAG_RE.fullmatch(tag):
        fail(400, "tag_invalid")
    return tag


_attempts: dict[str, list[float]] = {}


def _check_rate(key: str, limit: int, window: float) -> None:
    now = time.monotonic()
    bucket = [t for t in _attempts.get(key, []) if now - t < window]
    if len(bucket) >= limit:
        fail(429, "rate_limited")
    bucket.append(now)
    _attempts[key] = bucket
    if len(_attempts) > 2048:
        stale = [k for k, v in _attempts.items() if not v or now - v[-1] > 3600]
        for k in stale:
            _attempts.pop(k, None)


def _is_https(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto.split(",")[0].strip().lower() == "https"


def _issue_session(response: Response, request: Request, user_id: int) -> None:
    token = security.new_session_token()
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    ).isoformat(timespec="seconds")
    db.create_session(security.hash_token(token), user_id, expires_at)
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=SESSION_DAYS * 24 * 3600,
        httponly=True,
        samesite="lax",
        secure=_is_https(request),
        path="/",
    )


def current_user(request: Request) -> dict | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    row = db.find_session_user(security.hash_token(token))
    if row is None:
        return None
    return _profile_user(row)


def require_user(request: Request) -> dict:
    user = current_user(request)
    if user is None:
        fail(401, "login_required")
    return user


def require_admin(request: Request) -> dict:
    user = require_user(request)
    if user.get("role") != "admin":
        fail(403, "admin_required")
    return user


def _verify_admin_password(
    request: Request, admin: dict, password: str
) -> None:
    _check_rate(
        "admin-password:" + _client_ip(request) + ":" + str(admin["id"]),
        10,
        600,
    )
    row = db.find_user_by_username(admin["username"])
    if row is None or not security.verify_password(
        password, row["password_hash"]
    ):
        fail(400, "password_incorrect")


def _admin_guard(request: Request, admin: dict) -> None:
    _check_rate(
        "admin:" + _client_ip(request) + ":" + str(admin["id"]), 300, 3600
    )


def _snippet_meta(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "public_id": row["public_id"],
        "title": row["title"],
        "description": row["description"],
        "is_public": bool(row["is_public"]),
        "tags": db.parse_tags(row["tags"]),
        "views": row["views"],
        "copies": row["copies"],
        "forked_from": row["forked_from"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _revision_list_item(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "tags": db.parse_tags(row["tags"]),
        "code_excerpt": row["code_excerpt"],
        "code_truncated": row["code_length"] > 500,
        "code_length": row["code_length"],
        "line_count": row["line_count"],
        "created_at": row["created_at"],
    }


def _revision_full(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "snippet_id": row["snippet_id"],
        "title": row["title"],
        "description": row["description"],
        "tags": db.parse_tags(row["tags"]),
        "code": row["code"],
        "created_at": row["created_at"],
    }


def _fork_source_meta(row: sqlite3.Row) -> dict:
    return {
        "public_id": row["public_id"],
        "title": row["title"],
        "author": row["username"],
        "is_public": bool(row["is_public"]),
    }


def _public_fork_source_meta(row: sqlite3.Row) -> dict:
    return {
        "public_id": row["public_id"],
        "title": row["title"],
        "author": row["username"],
        "is_public": True,
    }


def _public_meta(row: sqlite3.Row) -> dict:
    return {
        "public_id": row["public_id"],
        "title": row["title"],
        "description": row["description"],
        "author": row["username"],
        "is_official": bool(row["is_official"]),
        "excerpt": row["excerpt"],
        "code_length": row["code_length"],
        "tags": db.parse_tags(row["tags"]),
        "views": row["views"],
        "copies": row["copies"],
        "updated_at": row["updated_at"],
    }


def _comment_meta(row: sqlite3.Row, viewer_id: int | None) -> dict:
    return {
        "id": row["id"],
        "body": row["body"],
        "author": row["username"],
        "created_at": row["created_at"],
        "can_delete": bool(
            viewer_id is not None
            and viewer_id in (row["user_id"], row["owner_id"])
        ),
    }


def _admin_user_meta(row: sqlite3.Row) -> dict:
    keys = row.keys()
    data = {
        "id": row["id"],
        "username": row["username"],
        "role": row["role"],
        "status": row["status"],
        "created_at": row["created_at"],
        "last_login_at": row["last_login_at"] if "last_login_at" in keys else None,
    }
    for key in (
        "snippet_count",
        "public_count",
        "comment_count",
        "favorite_count",
    ):
        if key in keys:
            data[key] = int(row[key])
    return data


def _admin_snippet_meta(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "public_id": row["public_id"],
        "title": row["title"],
        "description": row["description"],
        "author": row["username"],
        "user_id": row["user_id"],
        "is_public": bool(row["is_public"]),
        "is_official": bool(row["is_official"]),
        "tags": db.parse_tags(row["tags"]),
        "views": row["views"],
        "copies": row["copies"],
        "code_length": row["code_length"],
        "excerpt": row["excerpt"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _admin_comment_meta(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "body": row["body"],
        "author": row["username"],
        "user_id": row["user_id"],
        "snippet_id": row["snippet_id"],
        "snippet_title": row["snippet_title"],
        "public_id": row["public_id"],
        "is_public": bool(row["is_public"]),
        "created_at": row["created_at"],
    }


def _admin_feedback_meta(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "username": row["username"],
        "name": row["name"],
        "email": row["email"],
        "category": row["category"],
        "message": row["message"],
        "page": row["page"],
        "status": row["status"],
        "ip": row["ip"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _admin_audit_meta(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "action": row["action"],
        "admin": row["admin_username"] or "deleted-admin",
        "target_type": row["target_type"],
        "target_id": row["target_id"],
        "detail": row["detail"],
        "ip": row["ip"],
        "created_at": row["created_at"],
    }


# ---------------------------------------------------------------- 数据模型

class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    password: str = Field(min_length=8, max_length=128)


class RegisterInput(Credentials):
    display_name: str = Field(default="", max_length=MAX_DISPLAY_NAME_LENGTH)


class SnippetInput(BaseModel):
    title: str = Field(default="", max_length=100)
    description: str = Field(default="", max_length=280)
    code: str = Field(min_length=1, max_length=100_000)
    tags: list[str] = Field(default_factory=list)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileInput(BaseModel):
    display_name: str | None = Field(default=None, max_length=MAX_DISPLAY_NAME_LENGTH)
    headline: str | None = Field(default=None, max_length=MAX_HEADLINE_LENGTH)
    bio: str | None = Field(default=None, max_length=MAX_BIO_LENGTH)
    location: str | None = Field(default=None, max_length=MAX_LOCATION_LENGTH)
    company: str | None = Field(default=None, max_length=MAX_COMPANY_LENGTH)
    website: str | None = Field(default=None, max_length=MAX_WEBSITE_LENGTH)
    github: str | None = Field(default=None, max_length=200)
    skills: list[str] | None = None


class CommentInput(BaseModel):
    body: str = Field(min_length=1, max_length=COMMENT_MAX_LENGTH)


class FeedbackInput(BaseModel):
    name: str = Field(default="", max_length=200)
    email: str = Field(default="", max_length=300)
    category: str = Field(default="other", max_length=30)
    message: str = Field(default="", max_length=6000)
    page: str = Field(default="", max_length=600)


class AdminFeedbackStatus(BaseModel):
    status: Literal["open", "resolved"]


class AdminUserStatus(BaseModel):
    status: Literal["active", "disabled"]


class AdminUserRole(BaseModel):
    role: Literal["user", "admin"]


class AdminDeleteUser(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    confirm_username: str = Field(min_length=1, max_length=32)


class AdminSnippetVisibility(BaseModel):
    is_public: bool


class AdminPasswordAction(BaseModel):
    password: str = Field(min_length=1, max_length=128)


class AdminRestoreAction(AdminPasswordAction):
    backup: str = Field(min_length=1, max_length=160)


# ---------------------------------------------------------------- 认证接口

@app.get("/api/auth/username-available")
def username_available(
    request: Request, response: Response, username: str = ""
):
    _check_rate("username-check:" + _client_ip(request), 120, 3600)
    candidate = username.strip()
    response.headers["Cache-Control"] = "no-store"
    if not USERNAME_RE.fullmatch(candidate):
        return {"valid": False, "available": False}
    return {
        "valid": True,
        "available": db.find_user_by_username(candidate) is None,
    }


@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterInput, request: Request, response: Response):
    username = payload.username.strip()
    if not USERNAME_RE.fullmatch(username):
        fail(400, "username_invalid")
    _check_rate("register:" + _client_ip(request), 5, 3600)

    if db.find_user_by_username(username) is not None:
        fail(409, "username_taken")

    display_name = _clean_single_line(
        payload.display_name, MAX_DISPLAY_NAME_LENGTH, "profile_field_invalid"
    )
    try:
        user_id = db.create_user(
            username,
            security.hash_password(payload.password),
            display_name=display_name,
        )
    except sqlite3.IntegrityError:
        fail(409, "username_taken")

    _issue_session(response, request, user_id)
    row = db.get_user_by_id(user_id)
    if row is None:
        fail(500, "server_error")
    return {"user": _profile_user(row)}


@app.post("/api/auth/login")
def login(payload: Credentials, request: Request, response: Response):
    username = payload.username.strip()
    _check_rate(
        "login:" + _client_ip(request) + ":" + username.lower(), 10, 300
    )

    row = db.find_user_by_username(username)
    if row is None:
        security.verify_password(payload.password, _DUMMY_HASH)
        fail(401, "invalid_credentials")
    if not security.verify_password(payload.password, row["password_hash"]):
        fail(401, "invalid_credentials")
    if row["status"] != "active":
        fail(403, "account_disabled")

    _issue_session(response, request, row["id"])
    db.update_last_login(row["id"])
    return {"user": _profile_user(row)}


@app.post("/api/auth/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        db.delete_session(security.hash_token(token))
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}


@app.get("/api/me")
def me(user: dict = Depends(require_user)):
    return {"user": user, "stats": db.get_user_stats(user["id"])}


@app.put("/api/me/profile")
def update_profile(
    payload: ProfileInput,
    request: Request,
    user: dict = Depends(require_user),
):
    _check_rate(
        "profile:" + _client_ip(request) + ":" + str(user["id"]), 30, 3600
    )
    provided = payload.model_dump(exclude_unset=True)
    changes: dict[str, object] = {}
    if "display_name" in provided:
        changes["display_name"] = _clean_single_line(
            payload.display_name, MAX_DISPLAY_NAME_LENGTH, "profile_field_invalid"
        )
    if "headline" in provided:
        changes["headline"] = _clean_single_line(
            payload.headline, MAX_HEADLINE_LENGTH, "profile_field_invalid"
        )
    if "bio" in provided:
        changes["bio"] = _clean_bio(payload.bio)
    if "location" in provided:
        changes["location"] = _clean_single_line(
            payload.location, MAX_LOCATION_LENGTH, "profile_field_invalid"
        )
    if "company" in provided:
        changes["company"] = _clean_single_line(
            payload.company, MAX_COMPANY_LENGTH, "profile_field_invalid"
        )
    if "website" in provided:
        changes["website"] = _normalize_website(payload.website)
    if "github" in provided:
        changes["github"] = _normalize_github(payload.github)
    if "skills" in provided:
        changes["skills"] = _normalize_skills(payload.skills or [])

    row = db.update_user_profile(user["id"], changes)
    if row is None:
        fail(404, "user_not_found")
    return {"user": _profile_user(row)}


@app.get("/api/me/favorites")
def my_favorites(user: dict = Depends(require_user)):
    items = []
    for row in db.list_favorites(user["id"]):
        item = _public_meta(row)
        item["favorited_at"] = row["favorited_at"]
        items.append(item)
    return {"snippets": items}


@app.post("/api/auth/password")
def change_password(
    payload: PasswordChange,
    request: Request,
    user: dict = Depends(require_user),
):
    _check_rate("password:" + _client_ip(request) + ":" + str(user["id"]), 5, 3600)
    row = db.find_user_by_username(user["username"])
    if row is None or not security.verify_password(
        payload.current_password, row["password_hash"]
    ):
        fail(400, "password_incorrect")

    token = request.cookies.get(SESSION_COOKIE)
    db.change_password(
        user["id"],
        security.hash_password(payload.new_password),
        security.hash_token(token) if token else None,
    )
    return {"ok": True}


@app.post("/api/feedback", status_code=201)
def submit_feedback(
    payload: FeedbackInput,
    request: Request,
    user: dict | None = Depends(current_user),
):
    category = (
        _clean_single_line(
            payload.category, 30, "feedback_category_invalid"
        ).lower()
        or "other"
    )
    if category not in FEEDBACK_CATEGORIES:
        fail(400, "feedback_category_invalid")

    name = _clean_single_line(
        payload.name, FEEDBACK_NAME_MAX_LENGTH, "feedback_name_invalid"
    )
    if not name and user is not None:
        name = user["username"]
    email = _clean_single_line(
        payload.email, FEEDBACK_EMAIL_MAX_LENGTH, "feedback_email_invalid"
    )
    if email and not EMAIL_RE.fullmatch(email):
        fail(422, "feedback_email_invalid")

    message = (
        FEEDBACK_CONTROL_RE.sub(" ", str(payload.message or ""))
        .replace("\r\n", "\n")
        .replace("\r", "\n")
        .strip()
    )
    if not message:
        fail(400, "feedback_message_invalid")
    if len(message) > FEEDBACK_MAX_LENGTH:
        fail(422, "feedback_message_invalid")

    page = CONTROL_RE.sub("", str(payload.page or "")).strip()[
        :FEEDBACK_PAGE_MAX_LENGTH
    ]
    ip = _client_ip(request)
    _check_rate("feedback:" + ip, 5, 600)
    feedback_id = db.create_feedback(
        user["id"] if user is not None else None,
        name,
        email,
        category,
        message,
        page,
        ip,
    )
    return {"ok": True, "id": feedback_id}


# ---------------------------------------------------------------- 管理后台 API

@app.get("/api/admin/overview")
def admin_overview(
    response: Response, admin: dict = Depends(require_admin)
):
    overview = db.get_admin_overview()
    backups = db.list_backups()
    response.headers["Cache-Control"] = "no-store"
    return {
        "admin": {
            "id": admin["id"],
            "username": admin["username"],
        },
        "overview": overview,
        "database": db.database_metrics(),
        "backups": backups[:5],
        "backup_count": len(backups),
        "server_time": db.utcnow(),
    }


@app.get("/api/admin/users")
def admin_users(
    response: Response,
    q: str = Query(default="", max_length=100),
    status: Literal["all", "active", "disabled"] = "all",
    role: Literal["all", "user", "admin"] = "all",
    page: int = Query(default=1, ge=1, le=10000),
    _admin: dict = Depends(require_admin),
):
    offset = (page - 1) * ADMIN_PAGE_SIZE
    rows, total = db.list_admin_users(
        q.strip(), status, role, ADMIN_PAGE_SIZE, offset
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "users": [_admin_user_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": ADMIN_PAGE_SIZE,
    }


@app.patch("/api/admin/users/{user_id}/status")
def admin_set_user_status(
    user_id: int,
    payload: AdminUserStatus,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    target = db.get_user_by_id(user_id)
    if target is None:
        fail(404, "user_not_found")
    if target["id"] == admin["id"]:
        fail(400, "cannot_modify_self")
    if (
        payload.status != "active"
        and target["role"] == "admin"
        and target["status"] == "active"
        and db.count_active_admins(target["id"]) == 0
    ):
        fail(400, "last_admin")

    row = db.set_user_status(user_id, payload.status)
    if row is None:
        fail(404, "user_not_found")
    db.log_admin_action(
        admin["id"],
        "user.status",
        "user",
        str(user_id),
        json.dumps(
            {"username": target["username"], "status": payload.status},
            ensure_ascii=False,
        ),
        _client_ip(request),
    )
    return {"user": _admin_user_meta(row)}


@app.patch("/api/admin/users/{user_id}/role")
def admin_set_user_role(
    user_id: int,
    payload: AdminUserRole,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    target = db.get_user_by_id(user_id)
    if target is None:
        fail(404, "user_not_found")
    if target["id"] == admin["id"]:
        fail(400, "cannot_modify_self")
    if (
        payload.role != "admin"
        and target["role"] == "admin"
        and target["status"] == "active"
        and db.count_active_admins(target["id"]) == 0
    ):
        fail(400, "last_admin")

    row = db.set_user_role(user_id, payload.role)
    if row is None:
        fail(404, "user_not_found")
    db.log_admin_action(
        admin["id"],
        "user.role",
        "user",
        str(user_id),
        json.dumps(
            {"username": target["username"], "role": payload.role},
            ensure_ascii=False,
        ),
        _client_ip(request),
    )
    return {"user": _admin_user_meta(row)}


@app.delete("/api/admin/users/{user_id}")
def admin_delete_user(
    user_id: int,
    payload: AdminDeleteUser,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    _verify_admin_password(request, admin, payload.password)
    target = db.get_user_by_id(user_id)
    if target is None:
        fail(404, "user_not_found")
    if target["id"] == admin["id"]:
        fail(400, "cannot_modify_self")
    if payload.confirm_username.strip() != target["username"]:
        fail(400, "confirmation_mismatch")
    if (
        target["role"] == "admin"
        and target["status"] == "active"
        and db.count_active_admins(target["id"]) == 0
    ):
        fail(400, "last_admin")

    deleted = db.delete_user(user_id)
    if deleted is None:
        fail(404, "user_not_found")
    db.log_admin_action(
        admin["id"],
        "user.delete",
        "user",
        str(user_id),
        json.dumps(deleted, ensure_ascii=False),
        _client_ip(request),
    )
    return {"ok": True, "deleted": deleted}


@app.get("/api/admin/snippets")
def admin_snippets(
    response: Response,
    q: str = Query(default="", max_length=100),
    visibility: Literal["all", "public", "private"] = "all",
    page: int = Query(default=1, ge=1, le=10000),
    _admin: dict = Depends(require_admin),
):
    offset = (page - 1) * ADMIN_PAGE_SIZE
    rows, total = db.list_admin_snippets(
        q.strip(), visibility, ADMIN_PAGE_SIZE, offset
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "snippets": [_admin_snippet_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": ADMIN_PAGE_SIZE,
    }


@app.patch("/api/admin/snippets/{snippet_id}/visibility")
def admin_set_snippet_visibility(
    snippet_id: int,
    payload: AdminSnippetVisibility,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    if not db.set_snippet_visibility(snippet_id, payload.is_public):
        fail(404, "snippet_not_found")
    db.log_admin_action(
        admin["id"],
        "snippet.visibility",
        "snippet",
        str(snippet_id),
        json.dumps({"is_public": payload.is_public}),
        _client_ip(request),
    )
    return {"ok": True, "id": snippet_id, "is_public": payload.is_public}


@app.delete("/api/admin/snippets/{snippet_id}")
def admin_delete_snippet(
    snippet_id: int,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    if not db.delete_snippet_admin(snippet_id):
        fail(404, "snippet_not_found")
    db.log_admin_action(
        admin["id"],
        "snippet.delete",
        "snippet",
        str(snippet_id),
        "",
        _client_ip(request),
    )
    return {"ok": True, "id": snippet_id}


@app.get("/api/admin/comments")
def admin_comments(
    response: Response,
    q: str = Query(default="", max_length=100),
    page: int = Query(default=1, ge=1, le=10000),
    _admin: dict = Depends(require_admin),
):
    offset = (page - 1) * ADMIN_PAGE_SIZE
    rows, total = db.list_admin_comments(q.strip(), ADMIN_PAGE_SIZE, offset)
    response.headers["Cache-Control"] = "no-store"
    return {
        "comments": [_admin_comment_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": ADMIN_PAGE_SIZE,
    }


@app.delete("/api/admin/comments/{comment_id}")
def admin_delete_comment(
    comment_id: int,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    if not db.delete_comment_admin(comment_id):
        fail(404, "comment_not_found")
    db.log_admin_action(
        admin["id"],
        "comment.delete",
        "comment",
        str(comment_id),
        "",
        _client_ip(request),
    )
    return {"ok": True, "id": comment_id}


@app.get("/api/admin/feedback")
def admin_feedback(
    response: Response,
    q: str = Query(default="", max_length=100),
    status: Literal["all", "open", "resolved"] = "all",
    page: int = Query(default=1, ge=1, le=10000),
    _admin: dict = Depends(require_admin),
):
    offset = (page - 1) * ADMIN_PAGE_SIZE
    rows, total = db.list_admin_feedback(
        q.strip(), status, ADMIN_PAGE_SIZE, offset
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "feedback": [_admin_feedback_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": ADMIN_PAGE_SIZE,
    }


@app.patch("/api/admin/feedback/{feedback_id}")
def admin_set_feedback_status(
    feedback_id: int,
    payload: AdminFeedbackStatus,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    if not db.set_feedback_status(feedback_id, payload.status):
        fail(404, "feedback_not_found")
    db.log_admin_action(
        admin["id"],
        "feedback.status",
        "feedback",
        str(feedback_id),
        json.dumps({"status": payload.status}),
        _client_ip(request),
    )
    return {"ok": True, "id": feedback_id, "status": payload.status}


@app.delete("/api/admin/feedback/{feedback_id}")
def admin_delete_feedback(
    feedback_id: int,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    if not db.delete_feedback_admin(feedback_id):
        fail(404, "feedback_not_found")
    db.log_admin_action(
        admin["id"],
        "feedback.delete",
        "feedback",
        str(feedback_id),
        "",
        _client_ip(request),
    )
    return {"ok": True, "id": feedback_id}


@app.get("/api/admin/audit")
def admin_audit(
    response: Response,
    _admin: dict = Depends(require_admin),
):
    response.headers["Cache-Control"] = "no-store"
    return {
        "entries": [
            _admin_audit_meta(row)
            for row in db.list_admin_audit(ADMIN_AUDIT_LIMIT)
        ]
    }


@app.get("/api/admin/database")
def admin_database(
    response: Response, _admin: dict = Depends(require_admin)
):
    response.headers["Cache-Control"] = "no-store"
    return {
        "metrics": db.database_metrics(),
        "backups": db.list_backups(),
    }


@app.get("/api/admin/database/integrity")
def admin_database_integrity(
    response: Response, _admin: dict = Depends(require_admin)
):
    ok, messages = db.integrity_check_database()
    response.headers["Cache-Control"] = "no-store"
    return {"ok": ok, "messages": messages}


@app.post("/api/admin/database/backup")
def admin_create_backup(
    request: Request, admin: dict = Depends(require_admin)
):
    _admin_guard(request, admin)
    try:
        backup = db.create_backup("manual")
    except sqlite3.Error:
        fail(500, "backup_failed")
    db.log_admin_action(
        admin["id"],
        "database.backup",
        "database",
        str(backup["name"]),
        json.dumps(backup, ensure_ascii=False),
        _client_ip(request),
    )
    return {"backup": backup}


@app.post("/api/admin/database/backups/{name}/download")
def admin_download_backup(
    name: str,
    payload: AdminPasswordAction,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    _verify_admin_password(request, admin, payload.password)
    path = db.get_backup_path(name)
    if path is None:
        fail(404, "backup_not_found")
    db.log_admin_action(
        admin["id"],
        "database.download",
        "database",
        name,
        "",
        _client_ip(request),
    )
    return FileResponse(
        path,
        media_type="application/vnd.sqlite3",
        filename=name,
        headers={"Cache-Control": "no-store"},
    )


@app.post("/api/admin/database/restore")
def admin_restore_database(
    payload: AdminRestoreAction,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    _verify_admin_password(request, admin, payload.password)
    pre_restore, status = db.restore_backup(payload.backup)
    if status == "not_found":
        fail(404, "backup_not_found")
    if status == "no_admin":
        fail(400, "backup_no_admin")
    if status != "ok":
        fail(400, "backup_invalid")

    try:
        db.log_admin_action(
            admin["id"],
            "database.restore",
            "database",
            payload.backup,
            json.dumps({"pre_restore": pre_restore}, ensure_ascii=False),
            _client_ip(request),
        )
    except sqlite3.Error:
        # 恢复后的备份可能不包含当前管理员，审计写入失败不影响恢复结果。
        pass
    return {
        "ok": True,
        "backup": payload.backup,
        "pre_restore": pre_restore,
    }


@app.post("/api/admin/database/vacuum")
def admin_vacuum_database(
    payload: AdminPasswordAction,
    request: Request,
    admin: dict = Depends(require_admin),
):
    _admin_guard(request, admin)
    _verify_admin_password(request, admin, payload.password)
    result = db.vacuum_database()
    db.log_admin_action(
        admin["id"],
        "database.vacuum",
        "database",
        "",
        json.dumps(result, ensure_ascii=False),
        _client_ip(request),
    )
    return {"ok": True, **result}


# ---------------------------------------------------------------- 代码接口

@app.get("/api/snippets")
def list_snippets(user: dict = Depends(require_user)):
    rows = db.list_snippets(user["id"])
    return {"snippets": [_snippet_meta(row) for row in rows]}


@app.post("/api/snippets", status_code=201)
def create_snippet(
    payload: SnippetInput,
    request: Request,
    user: dict = Depends(require_user),
):
    if not payload.code.strip():
        fail(400, "code_empty")
    title = payload.title.strip() or DEFAULT_TITLES[resolve_language(request)]
    description = payload.description.strip()
    tags = _normalize_tags(payload.tags)
    row = db.create_snippet(
        user["id"], title, payload.code, tags, description
    )
    return {"snippet": {**_snippet_meta(row), "code": payload.code}}


@app.get("/api/snippets/{snippet_id}")
def get_snippet(snippet_id: int, user: dict = Depends(require_user)):
    row = db.get_snippet(user["id"], snippet_id)
    if row is None:
        fail(404, "snippet_not_found")
    source = db.get_fork_source(row["forked_from"])
    return {
        "snippet": {
            **_snippet_meta(row),
            "code": row["code"],
            "forked_from_source": _fork_source_meta(source)
            if source is not None
            else None,
        }
    }


@app.put("/api/snippets/{snippet_id}")
def update_snippet(
    snippet_id: int,
    payload: SnippetInput,
    request: Request,
    user: dict = Depends(require_user),
):
    if not payload.code.strip():
        fail(400, "code_empty")
    title = payload.title.strip() or DEFAULT_TITLES[resolve_language(request)]
    description = payload.description.strip()
    tags = _normalize_tags(payload.tags)
    row = db.update_snippet(
        user["id"], snippet_id, title, payload.code, tags, description
    )
    if row is None:
        fail(404, "snippet_not_found")
    return {"snippet": {**_snippet_meta(row), "code": payload.code}}


@app.get("/api/snippets/{snippet_id}/revisions")
def list_snippet_revisions(snippet_id: int, user: dict = Depends(require_user)):
    rows = db.list_snippet_revisions(user["id"], snippet_id)
    if rows is None:
        fail(404, "snippet_not_found")
    return {"revisions": [_revision_list_item(row) for row in rows]}


@app.get("/api/snippets/{snippet_id}/revisions/{revision_id}")
def get_snippet_revision(
    snippet_id: int, revision_id: int, user: dict = Depends(require_user)
):
    row = db.get_snippet_revision(user["id"], snippet_id, revision_id)
    if row is None:
        fail(404, "revision_not_found")
    return {"revision": _revision_full(row)}


@app.post("/api/snippets/{snippet_id}/revisions/{revision_id}/restore")
def restore_snippet_revision(
    snippet_id: int, revision_id: int, user: dict = Depends(require_user)
):
    if db.get_snippet(user["id"], snippet_id) is None:
        fail(404, "snippet_not_found")
    if db.get_snippet_revision(user["id"], snippet_id, revision_id) is None:
        fail(404, "revision_not_found")
    row = db.restore_snippet_revision(user["id"], snippet_id, revision_id)
    if row is None:
        fail(404, "snippet_not_found")
    return {
        "snippet": {**_snippet_meta(row), "code": row["code"]},
        "revision_id": revision_id,
    }


@app.post("/api/snippets/{snippet_id}/publish")
def publish_snippet(snippet_id: int, user: dict = Depends(require_user)):
    row = db.publish_snippet(user["id"], snippet_id)
    if row is None:
        fail(404, "snippet_not_found")
    return {
        "snippet": _snippet_meta(row),
        "share_path": "/s/" + row["public_id"],
    }


@app.post("/api/snippets/{snippet_id}/unpublish")
def unpublish_snippet(snippet_id: int, user: dict = Depends(require_user)):
    row = db.unpublish_snippet(user["id"], snippet_id)
    if row is None:
        fail(404, "snippet_not_found")
    return {"snippet": _snippet_meta(row)}


@app.delete("/api/snippets/{snippet_id}")
def delete_snippet(snippet_id: int, user: dict = Depends(require_user)):
    if not db.delete_snippet(user["id"], snippet_id):
        fail(404, "snippet_not_found")
    return {"ok": True}


# ---------------------------------------------------------------- 公开代码库

@app.get("/api/public/snippets")
def public_snippets(
    response: Response,
    q: str = Query(default="", max_length=100),
    page: int = Query(default=1, ge=1, le=1000),
    sort: Literal["newest", "popular", "viewed", "copied"] = "newest",
    tag: str = Query(default="", max_length=24),
    official: bool = Query(default=False),
):
    query = q.strip()
    tag_value = _normalize_tag_filter(tag)
    offset = (page - 1) * PUBLIC_PAGE_SIZE
    rows, total = db.list_public_snippets(
        query, PUBLIC_PAGE_SIZE, offset, sort, tag_value, official
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "snippets": [_public_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": PUBLIC_PAGE_SIZE,
        "sort": sort,
        "tag": tag_value,
        "official": official,
    }


@app.get("/api/public/tags")
def public_tags(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return {
        "tags": [
            {"tag": tag, "count": count}
            for tag, count in db.list_public_tags()
        ],
        "official_count": db.count_public_official(),
    }


@app.get("/api/public/users/{username}")
def public_author(
    username: str,
    response: Response,
    user: dict | None = Depends(current_user),
):
    row = db.get_public_author(username)
    if row is None:
        fail(404, "user_not_found")
    response.headers["Cache-Control"] = "no-store"
    author = _public_author_payload(row)
    author["is_self"] = bool(user is not None and user["id"] == row["id"])
    return {
        "author": author,
        "stats": db.get_public_author_stats(row["id"]),
    }


@app.get("/api/public/users/{username}/snippets")
def public_author_snippets(
    username: str,
    response: Response,
    q: str = Query(default="", max_length=100),
    page: int = Query(default=1, ge=1, le=1000),
    sort: Literal["newest", "popular"] = "newest",
):
    author = db.get_public_author(username)
    if author is None:
        fail(404, "user_not_found")
    offset = (page - 1) * PUBLIC_PAGE_SIZE
    rows, total = db.list_public_author_snippets(
        author["username"], q.strip(), PUBLIC_PAGE_SIZE, offset, sort
    )
    response.headers["Cache-Control"] = "no-store"
    return {
        "author": author["username"],
        "snippets": [_public_meta(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": PUBLIC_PAGE_SIZE,
        "sort": sort,
    }


@app.get("/api/public/snippets/{public_id}")
def public_snippet(
    public_id: str,
    response: Response,
    user: dict | None = Depends(current_user),
):
    row = db.get_public_snippet(public_id)
    if row is None:
        fail(404, "public_snippet_not_found")
    favorites = db.get_favorite_status(
        public_id, user["id"] if user is not None else None
    ) or (0, False)
    fork_source = db.get_public_fork_source(row["forked_from"])
    response.headers["Cache-Control"] = "no-store"
    return {
        "snippet": {
            "public_id": row["public_id"],
            "title": row["title"],
            "description": row["description"],
            "code": row["code"],
            "author": row["username"],
            "is_official": bool(row["is_official"]),
            "is_own": bool(
                user is not None and user["id"] == row["user_id"]
            ),
            "tags": db.parse_tags(row["tags"]),
            "views": row["views"],
            "copies": row["copies"],
            "favorite_count": favorites[0],
            "favorited": favorites[1],
            "forked_from_source": _public_fork_source_meta(fork_source)
            if fork_source is not None
            else None,
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }
    }


@app.post("/api/public/snippets/{public_id}/fork", status_code=201)
def fork_public_snippet(
    public_id: str,
    request: Request,
    user: dict = Depends(require_user),
):
    _check_rate(
        "fork:" + _client_ip(request) + ":" + str(user["id"]), 20, 3600
    )
    source, row, status = db.fork_public_snippet(user["id"], public_id)
    if status == "not_found":
        fail(404, "public_snippet_not_found")
    if status == "own":
        fail(400, "cannot_fork_own")
    return {
        "snippet": {
            **_snippet_meta(row),
            "code": row["code"],
            "forked_from_source": _public_fork_source_meta(source),
        }
    }


@app.get("/api/public/snippets/{public_id}/comments")
def public_comments(
    public_id: str,
    response: Response,
    user: dict | None = Depends(current_user),
):
    result = db.list_public_comments(public_id, COMMENT_LIST_LIMIT)
    if result is None:
        fail(404, "public_snippet_not_found")
    rows, total = result
    viewer_id = user["id"] if user is not None else None
    response.headers["Cache-Control"] = "no-store"
    return {
        "comments": [_comment_meta(row, viewer_id) for row in rows],
        "total": total,
        "displayed": len(rows),
    }


@app.post("/api/public/snippets/{public_id}/comments", status_code=201)
def create_comment(
    public_id: str,
    payload: CommentInput,
    request: Request,
    user: dict = Depends(require_user),
):
    body = payload.body.strip()
    if not body:
        fail(400, "comment_empty")
    _check_rate(
        "comment:" + _client_ip(request) + ":" + str(user["id"]), 10, 600
    )
    row = db.create_public_comment(public_id, user["id"], body)
    if row is None:
        fail(404, "public_snippet_not_found")
    return {"comment": _comment_meta(row, user["id"])}


@app.delete("/api/comments/{comment_id}")
def delete_comment(comment_id: int, user: dict = Depends(require_user)):
    result = db.delete_comment_as(comment_id, user["id"])
    if result == "not_found":
        fail(404, "comment_not_found")
    if result == "forbidden":
        fail(403, "comment_forbidden")
    return {"ok": True, "id": comment_id}


@app.post("/api/public/snippets/{public_id}/favorite")
def toggle_public_favorite(
    public_id: str,
    request: Request,
    user: dict = Depends(require_user),
):
    _check_rate(
        "favorite:" + _client_ip(request) + ":" + str(user["id"]), 120, 3600
    )
    result = db.toggle_favorite(user["id"], public_id)
    if result is None:
        fail(404, "public_snippet_not_found")
    favorited, count = result
    return {"favorited": favorited, "count": count}


@app.post("/api/public/snippets/{public_id}/view")
def record_public_view(public_id: str, request: Request):
    _check_rate("view:" + _client_ip(request) + ":" + public_id, 60, 3600)
    row = db.increment_public_views(public_id)
    if row is None:
        fail(404, "public_snippet_not_found")
    return {"views": row["views"], "copies": row["copies"]}


@app.post("/api/public/snippets/{public_id}/copy")
def record_public_copy(public_id: str, request: Request):
    _check_rate("copy:" + _client_ip(request) + ":" + public_id, 120, 3600)
    row = db.increment_public_copies(public_id)
    if row is None:
        fail(404, "public_snippet_not_found")
    return {"views": row["views"], "copies": row["copies"]}


# ---------------------------------------------------------------- 静态页面

_SHARE_DESCRIPTIONS = {
    "zh-CN": "查看 @{author} 在 Zzurvanaes 分享的 Python 代码「{title}」，支持在线运行与复制。",
    "zh-TW": "檢視 @{author} 在 Zzurvanaes 分享的 Python 程式碼「{title}」，支援線上執行與複製。",
    "ja": "Zzurvanaes で @{author} が共有した公開 Python コード「{title}」を表示します。オンラインで実行・コピーできます。",
    "es": "Mira un fragmento público de Python «{title}» compartido por @{author} en Zzurvanaes. Ejecútalo o cópialo en línea.",
    "en": (
        "View a public Python snippet “{title}” shared by @{author} on "
        "Zzurvanaes. Run or copy it online."
    ),
}
_SHARE_MISSING_TITLES = {
    "zh-CN": "页面不存在 · Zzurvanaes",
    "zh-TW": "頁面不存在 · Zzurvanaes",
    "ja": "ページが見つかりません · Zzurvanaes",
    "es": "Página no encontrada · Zzurvanaes",
    "en": "Page not found · Zzurvanaes",
}
_SHARE_MISSING_DESCRIPTIONS = {
    "zh-CN": "这段分享的 Python 代码不存在或已取消公开。",
    "zh-TW": "這段分享的 Python 程式碼不存在或已取消公開。",
    "ja": "この共有 Python コードは存在しないか、公開が終了しています。",
    "es": "Este fragmento de Python compartido no existe o ya no es público.",
    "en": "This shared Python snippet does not exist or is no longer public.",
}
_AUTHOR_DESCRIPTIONS = {
    "zh-CN": "浏览 @{username} 在 Zzurvanaes 公开分享的 Python 代码：在线查看、复制和运行。",
    "zh-TW": "瀏覽 @{username} 在 Zzurvanaes 公開分享的 Python 程式碼：線上檢視、複製和執行。",
    "ja": "Zzurvanaes で @{username} が公開している Python コードを閲覧できます。オンラインで表示・コピー・実行できます。",
    "es": "Explora los fragmentos públicos de Python que @{username} comparte en Zzurvanaes. Consulta, copia y ejecuta el código en línea.",
    "en": (
        "Browse public Python snippets shared by @{username} on Zzurvanaes. "
        "View, copy, and run the code online."
    ),
}
_AUTHOR_MISSING_TITLES = {
    "zh-CN": "作者不存在 · Zzurvanaes",
    "zh-TW": "作者不存在 · Zzurvanaes",
    "ja": "作者が見つかりません · Zzurvanaes",
    "es": "Autor no encontrado · Zzurvanaes",
    "en": "Author not found · Zzurvanaes",
}
_AUTHOR_MISSING_DESCRIPTIONS = {
    "zh-CN": "这位作者不存在，或账号已被禁用。",
    "zh-TW": "這位作者不存在，或帳號已被停用。",
    "ja": "この作者は存在しないか、アカウントが無効になっています。",
    "es": "Este autor no existe o la cuenta está deshabilitada.",
    "en": "This author does not exist or the account is disabled.",
}

_SHARE_PLACEHOLDER_RE = re.compile(r"__[A-Z][A-Z_]*__")


def _fill_share_placeholders(template: str, values: dict[str, str]) -> str:
    """单次替换 SEO 占位符，避免用户标题中的占位符被二次展开。"""
    return _SHARE_PLACEHOLDER_RE.sub(
        lambda match: values.get(match.group(0), match.group(0)),
        template,
    )


def _render_share_page(public_id: str, language: str) -> tuple[str, int]:
    template = (STATIC_DIR / "view.html").read_text(encoding="utf-8")
    row = db.get_public_snippet(public_id)
    canonical = SITE_URL + "/s/" + quote(
        row["public_id"] if row is not None else public_id, safe=""
    )

    if row is None:
        title = _SHARE_MISSING_TITLES[language]
        description = _SHARE_MISSING_DESCRIPTIONS[language]
        values = {
            "__PAGE_TITLE__": html.escape(title, quote=False),
            "__PAGE_DESCRIPTION__": html.escape(description, quote=True),
            "__PAGE_ROBOTS__": "noindex,nofollow",
            "__CANONICAL_URL__": html.escape(canonical, quote=True),
            "__OG_TITLE__": html.escape(title, quote=True),
        }
        return _fill_share_placeholders(template, values), 404

    title = f"{row['title']} · Zzurvanaes"
    snippet_description = (row["description"] or "").strip()
    if snippet_description:
        description = snippet_description
    else:
        description = _SHARE_DESCRIPTIONS[language].format(
            title=row["title"],
            author=row["username"],
        )
    values = {
        "__PAGE_TITLE__": html.escape(title, quote=False),
        "__PAGE_DESCRIPTION__": html.escape(description, quote=True),
        "__PAGE_ROBOTS__": "index,follow",
        "__CANONICAL_URL__": html.escape(canonical, quote=True),
        "__OG_TITLE__": html.escape(title, quote=True),
    }
    return _fill_share_placeholders(template, values), 200


def _render_author_page(
    username: str, language: str, filtered: bool
) -> tuple[str, int]:
    template = (STATIC_DIR / "author.html").read_text(encoding="utf-8")
    row = db.get_public_author(username)
    canonical = SITE_URL + "/u/" + quote(
        row["username"] if row is not None else username, safe=""
    )

    if row is None:
        title = _AUTHOR_MISSING_TITLES[language]
        description = _AUTHOR_MISSING_DESCRIPTIONS[language]
        values = {
            "__PAGE_TITLE__": html.escape(title, quote=False),
            "__PAGE_DESCRIPTION__": html.escape(description, quote=True),
            "__PAGE_ROBOTS__": "noindex,nofollow",
            "__CANONICAL_URL__": html.escape(canonical, quote=True),
            "__OG_TITLE__": html.escape(title, quote=True),
        }
        return _fill_share_placeholders(template, values), 404

    display_name = (row["display_name"] or "").strip()
    headline = (row["headline"] or "").strip()
    title = f"{display_name or row['username']} · Zzurvanaes"
    bio = (row["bio"] or "").strip()
    description = bio or headline or _AUTHOR_DESCRIPTIONS[language].format(
        username=row["username"]
    )
    values = {
        "__PAGE_TITLE__": html.escape(title, quote=False),
        "__PAGE_DESCRIPTION__": html.escape(description, quote=True),
        "__PAGE_ROBOTS__": "noindex,follow" if filtered else "index,follow",
        "__CANONICAL_URL__": html.escape(canonical, quote=True),
        "__OG_TITLE__": html.escape(title, quote=True),
    }
    return _fill_share_placeholders(template, values), 200


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/library", include_in_schema=False)
async def library_page() -> FileResponse:
    return FileResponse(STATIC_DIR / "library.html")


@app.get("/admin", include_in_schema=False)
async def admin_page(request: Request) -> Response:
    user = current_user(request)
    if user is None:
        return RedirectResponse(
            "/?login=1&next=%2Fadmin", status_code=303
        )
    if user.get("role") != "admin":
        return PlainTextResponse(
            "403 Forbidden - administrator access required",
            status_code=403,
            headers={
                "X-Robots-Tag": "noindex, nofollow",
                "Cache-Control": "no-store",
            },
        )
    return FileResponse(
        STATIC_DIR / "admin.html",
        headers={
            "X-Robots-Tag": "noindex, nofollow",
            "Cache-Control": "no-store",
        },
    )


@app.get("/s/{public_id}", include_in_schema=False)
async def shared_page(public_id: str, request: Request) -> Response:
    content, status_code = _render_share_page(
        public_id, resolve_language(request)
    )
    headers = {"X-Robots-Tag": "noindex, nofollow"} if status_code == 404 else {}
    return Response(
        content,
        status_code=status_code,
        media_type="text/html",
        headers=headers,
    )


@app.get("/u/{username}", include_in_schema=False)
async def author_page(username: str, request: Request) -> Response:
    content, status_code = _render_author_page(
        username, resolve_language(request), bool(request.query_params)
    )
    headers = {"X-Robots-Tag": "noindex, nofollow"} if status_code == 404 else {}
    return Response(
        content,
        status_code=status_code,
        media_type="text/html",
        headers=headers,
    )


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "zzurvanaes-code"}


@app.get("/robots.txt", include_in_schema=False)
async def robots_txt() -> PlainTextResponse:
    body = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /api/\n"
        "Disallow: /admin\n"
        "\n"
        f"Sitemap: {SITE_URL}/sitemap.xml\n"
    )
    return PlainTextResponse(
        body, headers={"Cache-Control": "public, max-age=3600"}
    )


@app.get("/sitemap.xml", include_in_schema=False)
async def sitemap_xml() -> Response:
    entries = [
        f"<url><loc>{SITE_URL}/</loc></url>",
        f"<url><loc>{SITE_URL}/library</loc></url>",
    ]
    for row in db.list_public_sitemap():
        location = xml_escape(
            SITE_URL + "/s/" + quote(row["public_id"], safe="")
        )
        updated = (row["updated_at"] or "")[:10]
        lastmod = f"<lastmod>{xml_escape(updated)}</lastmod>" if updated else ""
        entries.append(
            f"<url><loc>{location}</loc>{lastmod}</url>"
        )
    for row in db.list_public_sitemap_authors():
        location = xml_escape(
            SITE_URL + "/u/" + quote(row["username"], safe="")
        )
        updated = (row["updated_at"] or "")[:10]
        lastmod = f"<lastmod>{xml_escape(updated)}</lastmod>" if updated else ""
        entries.append(
            f"<url><loc>{location}</loc>{lastmod}</url>"
        )
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(f"  {entry}" for entry in entries)
        + "\n</urlset>\n"
    )
    return Response(
        body,
        media_type="application/xml",
        headers={"Cache-Control": "public, max-age=300"},
    )


@app.get("/{full_path:path}", include_in_schema=False)
async def fallback(full_path: str) -> Response:
    if full_path == "api" or full_path.startswith("api/"):
        fail(404, "not_found")
    if full_path == "static" or full_path.startswith("static/"):
        return PlainTextResponse("Not Found", status_code=404)
    return FileResponse(
        STATIC_DIR / "404.html",
        status_code=404,
        headers={"X-Robots-Tag": "noindex, nofollow"},
    )