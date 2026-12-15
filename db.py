"""SQLite 数据访问层。"""

from __future__ import annotations

import json
import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("ZZ_DATA_DIR") or (BASE_DIR / "data"))
DB_PATH = DATA_DIR / "zzurvanaes.db"
BACKUP_DIR = DATA_DIR / "backups"

_META_FIELDS = (
    "id, public_id, title, description, is_public, tags, views, copies, "
    "forked_from, created_at, updated_at"
)

PROFILE_COLUMNS = (
    "display_name",
    "headline",
    "bio",
    "location",
    "company",
    "website",
    "github",
    "skills",
)

_PUBLIC_SORTS = {
    "newest": "s.updated_at DESC, s.id DESC",
    "popular": (
        "(s.views + s.copies * 3) DESC, s.views DESC, "
        "s.updated_at DESC, s.id DESC"
    ),
    "viewed": "s.views DESC, s.updated_at DESC, s.id DESC",
    "copied": "s.copies DESC, s.updated_at DESC, s.id DESC",
}

REVISION_LIMIT = 20


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def parse_tags(raw: str | None) -> list[str]:
    return [tag for tag in (raw or "").split(",") if tag]


def serialize_tags(tags: list[str]) -> str:
    return ",".join(tags)


def parse_skills(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        value = json.loads(raw)
    except (TypeError, ValueError):
        return []
    if not isinstance(value, list):
        return []
    return [str(item) for item in value if isinstance(item, str)]


def serialize_skills(skills: list[str]) -> str:
    return json.dumps(skills, ensure_ascii=False, separators=(",", ":"))


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _new_public_id(conn: sqlite3.Connection) -> str:
    while True:
        candidate = secrets.token_urlsafe(9)
        exists = conn.execute(
            "SELECT 1 FROM snippets WHERE public_id = ?", (candidate,)
        ).fetchone()
        if exists is None:
            return candidate


def init_db() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with connect() as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                status TEXT NOT NULL DEFAULT 'active',
                last_login_at TEXT,
                is_official INTEGER NOT NULL DEFAULT 0,
                bio TEXT NOT NULL DEFAULT '',
                display_name TEXT NOT NULL DEFAULT '',
                headline TEXT NOT NULL DEFAULT '',
                location TEXT NOT NULL DEFAULT '',
                company TEXT NOT NULL DEFAULT '',
                website TEXT NOT NULL DEFAULT '',
                github TEXT NOT NULL DEFAULT '',
                skills TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS snippets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                public_id TEXT,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                code TEXT NOT NULL,
                is_public INTEGER NOT NULL DEFAULT 0,
                official_key TEXT,
                forked_from INTEGER,
                tags TEXT NOT NULL DEFAULT '',
                views INTEGER NOT NULL DEFAULT 0,
                copies INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS snippet_revisions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                snippet_id INTEGER NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                code TEXT NOT NULL,
                tags TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                snippet_id INTEGER NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                body TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS favorites (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                snippet_id INTEGER NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                UNIQUE(user_id, snippet_id)
            );

            CREATE TABLE IF NOT EXISTS admin_audit_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                action TEXT NOT NULL,
                target_type TEXT NOT NULL DEFAULT '',
                target_id TEXT NOT NULL DEFAULT '',
                detail TEXT NOT NULL DEFAULT '',
                ip TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                name TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'other',
                message TEXT NOT NULL,
                page TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'open',
                ip TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_snippets_user ON snippets(user_id, updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_snippets_public ON snippets(is_public, updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_snippet_revisions_snippet
                ON snippet_revisions(snippet_id, id DESC);
            CREATE INDEX IF NOT EXISTS idx_comments_snippet
                ON comments(snippet_id, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_favorites_user
                ON favorites(user_id, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_favorites_snippet
                ON favorites(snippet_id);
            CREATE INDEX IF NOT EXISTS idx_admin_audit_created
                ON admin_audit_log(created_at DESC, id DESC);
            CREATE INDEX IF NOT EXISTS idx_feedback_created
                ON feedback(created_at DESC, id DESC);
            CREATE INDEX IF NOT EXISTS idx_feedback_status
                ON feedback(status, created_at DESC);
            """
        )

        columns = {row["name"] for row in conn.execute("PRAGMA table_info(users)")}
        for name, definition in (
            ("role", "TEXT NOT NULL DEFAULT 'user'"),
            ("status", "TEXT NOT NULL DEFAULT 'active'"),
            ("last_login_at", "TEXT"),
            ("is_official", "INTEGER NOT NULL DEFAULT 0"),
            ("bio", "TEXT NOT NULL DEFAULT ''"),
            ("display_name", "TEXT NOT NULL DEFAULT ''"),
            ("headline", "TEXT NOT NULL DEFAULT ''"),
            ("location", "TEXT NOT NULL DEFAULT ''"),
            ("company", "TEXT NOT NULL DEFAULT ''"),
            ("website", "TEXT NOT NULL DEFAULT ''"),
            ("github", "TEXT NOT NULL DEFAULT ''"),
            ("skills", "TEXT NOT NULL DEFAULT ''"),
        ):
            if name not in columns:
                conn.execute(f"ALTER TABLE users ADD COLUMN {name} {definition}")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_users_status ON users(status, role)"
        )

        columns = {row["name"] for row in conn.execute("PRAGMA table_info(snippets)")}
        for name, definition in (
            ("public_id", "TEXT"),
            ("description", "TEXT NOT NULL DEFAULT ''"),
            ("tags", "TEXT NOT NULL DEFAULT ''"),
            ("views", "INTEGER NOT NULL DEFAULT 0"),
            ("copies", "INTEGER NOT NULL DEFAULT 0"),
            ("official_key", "TEXT"),
            ("forked_from", "INTEGER"),
        ):
            if name not in columns:
                conn.execute(f"ALTER TABLE snippets ADD COLUMN {name} {definition}")

        # 注意：新列的索引必须放在 ALTER 之后，旧数据库没有这些列。
        conn.executescript(
            """
            CREATE INDEX IF NOT EXISTS idx_snippets_public_views
                ON snippets(is_public, views DESC);
            CREATE INDEX IF NOT EXISTS idx_snippets_public_copies
                ON snippets(is_public, copies DESC);
            CREATE UNIQUE INDEX IF NOT EXISTS idx_snippets_official_key
                ON snippets(official_key);
            CREATE INDEX IF NOT EXISTS idx_users_official
                ON users(is_official);
            CREATE INDEX IF NOT EXISTS idx_snippets_forked_from
                ON snippets(forked_from);
            """
        )

        # 为历史公开代码补发分享 ID
        legacy = conn.execute(
            "SELECT id FROM snippets WHERE is_public = 1 AND public_id IS NULL"
        ).fetchall()
        for row in legacy:
            conn.execute(
                "UPDATE snippets SET public_id = ? WHERE id = ?",
                (_new_public_id(conn), row["id"]),
            )

        conn.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_snippets_public_id ON snippets(public_id)"
        )


# ---------------------------------------------------------------- users

def create_user(
    username: str,
    password_hash: str,
    role: str = "user",
    display_name: str = "",
) -> int:
    with connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO users
                (username, password_hash, created_at, role, status, display_name)
            VALUES (?, ?, ?, ?, 'active', ?)
            """,
            (username, password_hash, utcnow(), role, display_name),
        )
        return int(cur.lastrowid)


def find_user_by_username(username: str) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()


def get_user_by_id(user_id: int) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()


def update_last_login(user_id: int) -> None:
    with connect() as conn:
        conn.execute(
            "UPDATE users SET last_login_at = ? WHERE id = ?",
            (utcnow(), user_id),
        )


def update_user_profile(
    user_id: int, changes: dict[str, object]
) -> sqlite3.Row | None:
    values: dict[str, str] = {}
    for name in PROFILE_COLUMNS:
        if name not in changes:
            continue
        value = changes[name]
        values[name] = (
            serialize_skills(value) if name == "skills" and isinstance(value, list)
            else str(value)
        )

    with connect() as conn:
        if values:
            assignments = ", ".join(f"{name} = ?" for name in values)
            cur = conn.execute(
                f"UPDATE users SET {assignments} WHERE id = ?",
                (*values.values(), user_id),
            )
            if cur.rowcount == 0:
                return None
        return conn.execute(
            """
            SELECT id, username, role, created_at, bio, display_name, headline,
                   location, company, website, github, skills
            FROM users WHERE id = ?
            """,
            (user_id,),
        ).fetchone()


# ------------------------------------------------------------- sessions

def create_session(token_hash: str, user_id: int, expires_at: str) -> None:
    with connect() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (utcnow(),))
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (token_hash, user_id, utcnow(), expires_at),
        )


def find_session_user(token_hash: str) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            """
            SELECT u.id, u.username, u.role, u.bio, u.created_at, u.status,
                   u.display_name, u.headline, u.location, u.company,
                   u.website, u.github, u.skills
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
              AND u.status = 'active'
            """,
            (token_hash, utcnow()),
        ).fetchone()


def delete_session(token_hash: str) -> None:
    with connect() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))


# ------------------------------------------------------------- snippets

def _insert_snippet_revision(
    conn: sqlite3.Connection,
    snippet_id: int,
    user_id: int,
    title: str,
    description: str,
    code: str,
    tags: str,
) -> None:
    conn.execute(
        """
        INSERT INTO snippet_revisions
            (snippet_id, user_id, title, description, code, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (snippet_id, user_id, title, description, code, tags, utcnow()),
    )
    conn.execute(
        """
        DELETE FROM snippet_revisions
        WHERE snippet_id = ?
          AND id NOT IN (
              SELECT id FROM snippet_revisions
              WHERE snippet_id = ?
              ORDER BY id DESC
              LIMIT ?
          )
        """,
        (snippet_id, snippet_id, REVISION_LIMIT),
    )


def create_snippet(
    user_id: int,
    title: str,
    code: str,
    tags: list[str] | None = None,
    description: str = "",
) -> sqlite3.Row:
    now = utcnow()
    tag_text = serialize_tags(tags or [])
    with connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO snippets
                (user_id, title, description, code, is_public, tags,
                 created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, ?, ?, ?)
            """,
            (
                user_id,
                title,
                description,
                code,
                tag_text,
                now,
                now,
            ),
        )
        snippet_id = int(cur.lastrowid)
        _insert_snippet_revision(
            conn, snippet_id, user_id, title, description, code, tag_text
        )
        return conn.execute(
            f"SELECT {_META_FIELDS} FROM snippets WHERE id = ?",
            (snippet_id,),
        ).fetchone()


def list_snippets(user_id: int) -> list[sqlite3.Row]:
    with connect() as conn:
        return conn.execute(
            f"""
            SELECT {_META_FIELDS}
            FROM snippets
            WHERE user_id = ?
            ORDER BY updated_at DESC, id DESC
            """,
            (user_id,),
        ).fetchall()


def get_snippet(user_id: int, snippet_id: int) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            f"""
            SELECT {_META_FIELDS}, code
            FROM snippets
            WHERE id = ? AND user_id = ?
            """,
            (snippet_id, user_id),
        ).fetchone()


def update_snippet(
    user_id: int,
    snippet_id: int,
    title: str,
    code: str,
    tags: list[str] | None = None,
    description: str = "",
) -> sqlite3.Row | None:
    tag_text = serialize_tags(tags or [])
    with connect() as conn:
        current = conn.execute(
            """
            SELECT title, description, code, tags
            FROM snippets
            WHERE id = ? AND user_id = ?
            """,
            (snippet_id, user_id),
        ).fetchone()
        if current is None:
            return None
        cur = conn.execute(
            """
            UPDATE snippets
            SET title = ?, description = ?, code = ?, tags = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                title,
                description,
                code,
                tag_text,
                utcnow(),
                snippet_id,
                user_id,
            ),
        )
        if cur.rowcount == 0:
            return None
        changed = (
            current["title"] != title
            or current["description"] != description
            or current["code"] != code
            or current["tags"] != tag_text
        )
        if changed:
            _insert_snippet_revision(
                conn, snippet_id, user_id, title, description, code, tag_text
            )
        return conn.execute(
            f"SELECT {_META_FIELDS} FROM snippets WHERE id = ?",
            (snippet_id,),
        ).fetchone()


def list_snippet_revisions(
    user_id: int, snippet_id: int
) -> list[sqlite3.Row] | None:
    with connect() as conn:
        exists = conn.execute(
            "SELECT 1 FROM snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        if exists is None:
            return None
        return conn.execute(
            """
            SELECT
                id,
                title,
                description,
                tags,
                created_at,
                substr(code, 1, 500) AS code_excerpt,
                length(code) AS code_length,
                length(code) - length(replace(code, char(10), '')) + 1
                    AS line_count
            FROM snippet_revisions
            WHERE snippet_id = ? AND user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (snippet_id, user_id, REVISION_LIMIT),
        ).fetchall()


def get_snippet_revision(
    user_id: int, snippet_id: int, revision_id: int
) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            """
            SELECT id, snippet_id, title, description, code, tags, created_at
            FROM snippet_revisions
            WHERE id = ? AND snippet_id = ? AND user_id = ?
            """,
            (revision_id, snippet_id, user_id),
        ).fetchone()


def restore_snippet_revision(
    user_id: int, snippet_id: int, revision_id: int
) -> sqlite3.Row | None:
    with connect() as conn:
        snippet = conn.execute(
            """
            SELECT title, description, code, tags
            FROM snippets
            WHERE id = ? AND user_id = ?
            """,
            (snippet_id, user_id),
        ).fetchone()
        if snippet is None:
            return None
        revision = conn.execute(
            """
            SELECT title, description, code, tags
            FROM snippet_revisions
            WHERE id = ? AND snippet_id = ? AND user_id = ?
            """,
            (revision_id, snippet_id, user_id),
        ).fetchone()
        if revision is None:
            return None
        changed = any(
            snippet[field] != revision[field]
            for field in ("title", "description", "code", "tags")
        )
        if changed:
            conn.execute(
                """
                UPDATE snippets
                SET title = ?, description = ?, code = ?, tags = ?,
                    updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (
                    revision["title"],
                    revision["description"],
                    revision["code"],
                    revision["tags"],
                    utcnow(),
                    snippet_id,
                    user_id,
                ),
            )
            _insert_snippet_revision(
                conn,
                snippet_id,
                user_id,
                revision["title"],
                revision["description"],
                revision["code"],
                revision["tags"],
            )
        return conn.execute(
            f"SELECT {_META_FIELDS}, code FROM snippets WHERE id = ?",
            (snippet_id,),
        ).fetchone()


def publish_snippet(user_id: int, snippet_id: int) -> sqlite3.Row | None:
    now = utcnow()
    with connect() as conn:
        row = conn.execute(
            "SELECT id, public_id FROM snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        if row is None:
            return None
        public_id = row["public_id"] or _new_public_id(conn)
        conn.execute(
            """
            UPDATE snippets
            SET is_public = 1, public_id = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (public_id, now, snippet_id, user_id),
        )
        return conn.execute(
            f"SELECT {_META_FIELDS} FROM snippets WHERE id = ?",
            (snippet_id,),
        ).fetchone()


def unpublish_snippet(user_id: int, snippet_id: int) -> sqlite3.Row | None:
    with connect() as conn:
        cur = conn.execute(
            "UPDATE snippets SET is_public = 0 WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        )
        if cur.rowcount == 0:
            return None
        return conn.execute(
            f"SELECT {_META_FIELDS} FROM snippets WHERE id = ?",
            (snippet_id,),
        ).fetchone()


def delete_snippet(user_id: int, snippet_id: int) -> bool:
    with connect() as conn:
        row = conn.execute(
            "SELECT id FROM snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        if row is None:
            return False
        # 无外键约束，删除源代码时手动断开其他用户的 Fork 来源。
        conn.execute(
            "UPDATE snippets SET forked_from = NULL WHERE forked_from = ?",
            (snippet_id,),
        )
        conn.execute("DELETE FROM snippets WHERE id = ?", (snippet_id,))
        return True


# --------------------------------------------------------- 公开代码库

def _like_pattern(query: str) -> str:
    escaped = query.replace("!", "!!").replace("%", "!%").replace("_", "!_")
    return "%" + escaped + "%"


def list_public_snippets(
    query: str,
    limit: int,
    offset: int,
    sort: str = "newest",
    tag: str = "",
    official: bool = False,
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE s.is_public = 1"
    params: list[object] = []

    if query:
        pattern = _like_pattern(query)
        clause += (
            " AND (s.title LIKE ? ESCAPE '!'"
            " OR s.description LIKE ? ESCAPE '!'"
            " OR u.username LIKE ? ESCAPE '!'"
            " OR s.tags LIKE ? ESCAPE '!')"
        )
        params.extend([pattern, pattern, pattern, pattern])

    if tag:
        clause += " AND (',' || s.tags || ',') LIKE ? ESCAPE '!'"
        params.append("%," + _like_pattern(tag)[1:-1] + ",%")

    if official:
        clause += " AND s.official_key IS NOT NULL"

    order = _PUBLIC_SORTS.get(sort, _PUBLIC_SORTS["newest"])

    with connect() as conn:
        total = conn.execute(
            f"""
            SELECT COUNT(*)
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            {clause}
            """,
            params,
        ).fetchone()[0]
        rows = conn.execute(
            f"""
            SELECT s.public_id, s.title, s.description, u.username,
                   s.official_key IS NOT NULL AS is_official,
                   substr(s.code, 1, 220) AS excerpt,
                   length(s.code) AS code_length,
                   s.tags, s.views, s.copies, s.updated_at
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            {clause}
            ORDER BY {order}
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()

    return rows, int(total)


def count_public_official() -> int:
    with connect() as conn:
        return int(
            conn.execute(
                """
                SELECT COUNT(*) FROM snippets
                WHERE is_public = 1 AND official_key IS NOT NULL
                """
            ).fetchone()[0]
        )


def list_public_tags(limit: int = 20) -> list[tuple[str, int]]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT tags FROM snippets WHERE is_public = 1"
        ).fetchall()
    counts: dict[str, int] = {}
    for row in rows:
        for tag in parse_tags(row["tags"]):
            counts[tag] = counts.get(tag, 0) + 1
    ordered = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return ordered[:limit]


# --------------------------------------------------------- 作者主页与 Fork

def get_public_author(username: str) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            """
            SELECT id, username, bio, display_name, headline, location,
                   company, website, github, skills, created_at, is_official
            FROM users
            WHERE username = ? AND status = 'active'
            """,
            (username,),
        ).fetchone()


def get_public_author_stats(user_id: int) -> dict[str, int]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) AS public_snippets,
                   COALESCE(SUM(views), 0) AS views,
                   COALESCE(SUM(copies), 0) AS copies,
                   COALESCE(SUM(CASE WHEN official_key IS NOT NULL THEN 1 ELSE 0 END), 0)
                       AS official_snippets,
                   (SELECT COUNT(*)
                    FROM favorites f
                    JOIN snippets fs ON fs.id = f.snippet_id
                    WHERE fs.user_id = ? AND fs.is_public = 1) AS favorites
            FROM snippets
            WHERE user_id = ? AND is_public = 1
            """,
            (user_id, user_id),
        ).fetchone()
    return {
        "public_snippets": int(row["public_snippets"]),
        "views": int(row["views"]),
        "copies": int(row["copies"]),
        "favorites": int(row["favorites"]),
        "official_snippets": int(row["official_snippets"]),
    }


def list_public_author_snippets(
    username: str,
    query: str,
    limit: int,
    offset: int,
    sort: str = "newest",
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE s.is_public = 1 AND u.username = ?"
    params: list[object] = [username]
    if query:
        pattern = _like_pattern(query)
        clause += (
            " AND (s.title LIKE ? ESCAPE '!'"
            " OR s.description LIKE ? ESCAPE '!'"
            " OR s.tags LIKE ? ESCAPE '!')"
        )
        params.extend([pattern, pattern, pattern])

    order = _PUBLIC_SORTS.get(sort, _PUBLIC_SORTS["newest"])

    with connect() as conn:
        total = int(
            conn.execute(
                f"""
                SELECT COUNT(*)
                FROM snippets s
                JOIN users u ON u.id = s.user_id
                {clause}
                """,
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT s.public_id, s.title, s.description, u.username,
                   s.official_key IS NOT NULL AS is_official,
                   substr(s.code, 1, 220) AS excerpt,
                   length(s.code) AS code_length,
                   s.tags, s.views, s.copies, s.updated_at
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            {clause}
            ORDER BY {order}
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    return rows, total


def get_fork_source(forked_from: int | None) -> sqlite3.Row | None:
    if not forked_from:
        return None
    with connect() as conn:
        return conn.execute(
            """
            SELECT s.public_id, s.title, s.is_public, u.username
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            WHERE s.id = ?
            """,
            (forked_from,),
        ).fetchone()


def get_public_fork_source(forked_from: int | None) -> sqlite3.Row | None:
    if not forked_from:
        return None
    with connect() as conn:
        return conn.execute(
            """
            SELECT s.public_id, s.title, u.username
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            WHERE s.id = ? AND s.is_public = 1
            """,
            (forked_from,),
        ).fetchone()


def fork_public_snippet(
    user_id: int, public_id: str
) -> tuple[sqlite3.Row | None, sqlite3.Row | None, str]:
    """复制公开代码为当前用户的私有副本。返回 (来源, 新代码, 状态)。"""
    with connect() as conn:
        source = conn.execute(
            """
            SELECT s.id, s.user_id, s.public_id, s.title, s.description,
                   s.code, s.tags, u.username
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            WHERE s.public_id = ? AND s.is_public = 1
            """,
            (public_id,),
        ).fetchone()
        if source is None:
            return None, None, "not_found"
        if source["user_id"] == user_id:
            return source, None, "own"

        now = utcnow()
        cur = conn.execute(
            """
            INSERT INTO snippets
                (user_id, title, description, code, is_public, tags,
                 forked_from, created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)
            """,
            (
                user_id,
                source["title"],
                source["description"],
                source["code"],
                source["tags"],
                source["id"],
                now,
                now,
            ),
        )
        row = conn.execute(
            f"SELECT {_META_FIELDS}, code FROM snippets WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
    return source, row, "ok"


def get_public_snippet(public_id: str) -> sqlite3.Row | None:
    with connect() as conn:
        return conn.execute(
            """
            SELECT s.public_id, s.title, s.description, s.code, s.tags,
                   s.official_key IS NOT NULL AS is_official,
                   s.views, s.copies, s.forked_from, s.user_id,
                   u.username, s.created_at, s.updated_at
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            WHERE s.public_id = ? AND s.is_public = 1
            """,
            (public_id,),
        ).fetchone()


def increment_public_views(public_id: str) -> sqlite3.Row | None:
    with connect() as conn:
        cur = conn.execute(
            "UPDATE snippets SET views = views + 1 "
            "WHERE public_id = ? AND is_public = 1",
            (public_id,),
        )
        if cur.rowcount == 0:
            return None
        return conn.execute(
            "SELECT views, copies FROM snippets WHERE public_id = ?",
            (public_id,),
        ).fetchone()


def increment_public_copies(public_id: str) -> sqlite3.Row | None:
    with connect() as conn:
        cur = conn.execute(
            "UPDATE snippets SET copies = copies + 1 "
            "WHERE public_id = ? AND is_public = 1",
            (public_id,),
        )
        if cur.rowcount == 0:
            return None
        return conn.execute(
            "SELECT views, copies FROM snippets WHERE public_id = ?",
            (public_id,),
        ).fetchone()


# --------------------------------------------------------- 评论与收藏

def list_public_comments(
    public_id: str, limit: int = 200
) -> tuple[list[sqlite3.Row], int] | None:
    with connect() as conn:
        snippet = conn.execute(
            "SELECT id FROM snippets WHERE public_id = ? AND is_public = 1",
            (public_id,),
        ).fetchone()
        if snippet is None:
            return None

        total = conn.execute(
            "SELECT COUNT(*) FROM comments WHERE snippet_id = ?",
            (snippet["id"],),
        ).fetchone()[0]
        rows = conn.execute(
            """
            SELECT c.id, c.body, c.created_at, c.user_id,
                   u.username, s.user_id AS owner_id
            FROM comments c
            JOIN snippets s ON s.id = c.snippet_id
            JOIN users u ON u.id = c.user_id
            WHERE c.snippet_id = ?
            ORDER BY c.created_at DESC, c.id DESC
            LIMIT ?
            """,
            (snippet["id"], limit),
        ).fetchall()

    return rows, int(total)


def create_public_comment(
    public_id: str, user_id: int, body: str
) -> sqlite3.Row | None:
    with connect() as conn:
        snippet = conn.execute(
            "SELECT id FROM snippets WHERE public_id = ? AND is_public = 1",
            (public_id,),
        ).fetchone()
        if snippet is None:
            return None

        cur = conn.execute(
            """
            INSERT INTO comments (snippet_id, user_id, body, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (snippet["id"], user_id, body, utcnow()),
        )
        return conn.execute(
            """
            SELECT c.id, c.body, c.created_at, c.user_id,
                   u.username, s.user_id AS owner_id
            FROM comments c
            JOIN snippets s ON s.id = c.snippet_id
            JOIN users u ON u.id = c.user_id
            WHERE c.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()


def delete_comment_as(comment_id: int, user_id: int) -> str:
    """删除评论：评论作者或代码作者可删。返回 deleted / forbidden / not_found。"""
    with connect() as conn:
        row = conn.execute(
            """
            SELECT c.user_id, s.user_id AS owner_id
            FROM comments c
            JOIN snippets s ON s.id = c.snippet_id
            WHERE c.id = ?
            """,
            (comment_id,),
        ).fetchone()
        if row is None:
            return "not_found"
        if user_id not in (row["user_id"], row["owner_id"]):
            return "forbidden"
        conn.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
        return "deleted"


def get_favorite_status(
    public_id: str, user_id: int | None
) -> tuple[int, bool] | None:
    with connect() as conn:
        snippet = conn.execute(
            "SELECT id FROM snippets WHERE public_id = ? AND is_public = 1",
            (public_id,),
        ).fetchone()
        if snippet is None:
            return None
        count = conn.execute(
            "SELECT COUNT(*) FROM favorites WHERE snippet_id = ?",
            (snippet["id"],),
        ).fetchone()[0]
        favorited = False
        if user_id is not None:
            favorited = (
                conn.execute(
                    "SELECT 1 FROM favorites WHERE user_id = ? AND snippet_id = ?",
                    (user_id, snippet["id"]),
                ).fetchone()
                is not None
            )
    return int(count), favorited


def toggle_favorite(
    user_id: int, public_id: str
) -> tuple[bool, int] | None:
    with connect() as conn:
        snippet = conn.execute(
            "SELECT id FROM snippets WHERE public_id = ? AND is_public = 1",
            (public_id,),
        ).fetchone()
        if snippet is None:
            return None

        existing = conn.execute(
            "SELECT id FROM favorites WHERE user_id = ? AND snippet_id = ?",
            (user_id, snippet["id"]),
        ).fetchone()
        if existing is None:
            conn.execute(
                """
                INSERT INTO favorites (user_id, snippet_id, created_at)
                VALUES (?, ?, ?)
                """,
                (user_id, snippet["id"], utcnow()),
            )
            favorited = True
        else:
            conn.execute(
                "DELETE FROM favorites WHERE id = ?", (existing["id"],)
            )
            favorited = False

        count = conn.execute(
            "SELECT COUNT(*) FROM favorites WHERE snippet_id = ?",
            (snippet["id"],),
        ).fetchone()[0]
    return favorited, int(count)


def list_favorites(user_id: int) -> list[sqlite3.Row]:
    with connect() as conn:
        return conn.execute(
            """
            SELECT s.public_id, s.title, s.description, u.username,
                   s.official_key IS NOT NULL AS is_official,
                   substr(s.code, 1, 220) AS excerpt,
                   length(s.code) AS code_length,
                   s.tags, s.views, s.copies, s.updated_at,
                   f.created_at AS favorited_at
            FROM favorites f
            JOIN snippets s ON s.id = f.snippet_id AND s.is_public = 1
            JOIN users u ON u.id = s.user_id
            WHERE f.user_id = ?
            ORDER BY f.created_at DESC, f.id DESC
            """,
            (user_id,),
        ).fetchall()


def get_user_stats(user_id: int) -> dict[str, int]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) AS snippet_count,
                   COALESCE(SUM(CASE WHEN is_public = 1 THEN 1 ELSE 0 END), 0)
                       AS public_count,
                   COALESCE(SUM(views), 0) AS views,
                   COALESCE(SUM(copies), 0) AS copies
            FROM snippets
            WHERE user_id = ?
            """,
            (user_id,),
        ).fetchone()
    return {
        "snippet_count": int(row["snippet_count"]),
        "public_count": int(row["public_count"]),
        "views": int(row["views"]),
        "copies": int(row["copies"]),
    }


def change_password(
    user_id: int, password_hash: str, keep_token_hash: str | None
) -> None:
    with connect() as conn:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (password_hash, user_id),
        )
        if keep_token_hash:
            conn.execute(
                "DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?",
                (user_id, keep_token_hash),
            )
        else:
            conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))


# --------------------------------------------------------- 用户反馈

def create_feedback(
    user_id: int | None,
    name: str,
    email: str,
    category: str,
    message: str,
    page: str,
    ip: str,
) -> int:
    now = utcnow()
    with connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO feedback
                (user_id, name, email, category, message, page, status, ip,
                 created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)
            """,
            (user_id, name, email, category, message, page, ip, now, now),
        )
        return int(cur.lastrowid)


def list_admin_feedback(
    query: str,
    status: str,
    limit: int,
    offset: int,
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE 1 = 1"
    params: list[object] = []
    if query:
        pattern = _like_pattern(query)
        clause += (
            " AND (f.message LIKE ? ESCAPE '!'"
            " OR f.name LIKE ? ESCAPE '!'"
            " OR f.email LIKE ? ESCAPE '!'"
            " OR f.page LIKE ? ESCAPE '!'"
            " OR u.username LIKE ? ESCAPE '!')"
        )
        params.extend([pattern] * 5)
    if status in {"open", "resolved"}:
        clause += " AND f.status = ?"
        params.append(status)

    with connect() as conn:
        total = int(
            conn.execute(
                f"""
                SELECT COUNT(*)
                FROM feedback f
                LEFT JOIN users u ON u.id = f.user_id
                {clause}
                """,
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT f.id, f.user_id, f.name, f.email, f.category, f.message,
                   f.page, f.status, f.ip, f.created_at, f.updated_at,
                   u.username
            FROM feedback f
            LEFT JOIN users u ON u.id = f.user_id
            {clause}
            ORDER BY f.status = 'open' DESC, f.created_at DESC, f.id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    return rows, total


def set_feedback_status(feedback_id: int, status: str) -> bool:
    with connect() as conn:
        cur = conn.execute(
            "UPDATE feedback SET status = ?, updated_at = ? WHERE id = ?",
            (status, utcnow(), feedback_id),
        )
        return cur.rowcount > 0


def delete_feedback_admin(feedback_id: int) -> bool:
    with connect() as conn:
        cur = conn.execute("DELETE FROM feedback WHERE id = ?", (feedback_id,))
        return cur.rowcount > 0


# --------------------------------------------------------- 管理员后台

def count_active_admins(exclude_user_id: int = 0) -> int:
    with connect() as conn:
        return int(
            conn.execute(
                """
                SELECT COUNT(*) FROM users
                WHERE role = 'admin' AND status = 'active' AND id <> ?
                """,
                (exclude_user_id,),
            ).fetchone()[0]
        )


def list_admin_users(
    query: str,
    status: str,
    role: str,
    limit: int,
    offset: int,
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE 1 = 1"
    params: list[object] = []
    if query:
        pattern = _like_pattern(query)
        clause += " AND (u.username LIKE ? ESCAPE '!'"
        params.append(pattern)
        if query.isdigit():
            clause += " OR u.id = ?"
            params.append(int(query))
        clause += ")"
    if status in {"active", "disabled"}:
        clause += " AND u.status = ?"
        params.append(status)
    if role in {"user", "admin"}:
        clause += " AND u.role = ?"
        params.append(role)

    with connect() as conn:
        total = int(
            conn.execute(
                f"SELECT COUNT(*) FROM users u {clause}", params
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT u.id, u.username, u.role, u.status,
                   u.created_at, u.last_login_at,
                   (SELECT COUNT(*) FROM snippets s WHERE s.user_id = u.id)
                       AS snippet_count,
                   (SELECT COUNT(*) FROM snippets s
                    WHERE s.user_id = u.id AND s.is_public = 1)
                       AS public_count,
                   (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id)
                       AS comment_count,
                   (SELECT COUNT(*) FROM favorites f WHERE f.user_id = u.id)
                       AS favorite_count
            FROM users u
            {clause}
            ORDER BY u.id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    return rows, total


def set_user_status(user_id: int, status: str) -> sqlite3.Row | None:
    with connect() as conn:
        row = conn.execute(
            "SELECT id, username, role, status FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            return None
        conn.execute(
            "UPDATE users SET status = ? WHERE id = ?", (status, user_id)
        )
        if status != "active":
            conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
        return conn.execute(
            "SELECT id, username, role, status, created_at, last_login_at"
            " FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()


def set_user_role(user_id: int, role: str) -> sqlite3.Row | None:
    with connect() as conn:
        row = conn.execute(
            "SELECT id, username, role, status FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            return None
        conn.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
        return conn.execute(
            "SELECT id, username, role, status, created_at, last_login_at"
            " FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()


def delete_user(user_id: int) -> dict[str, object] | None:
    with connect() as conn:
        row = conn.execute(
            "SELECT id, username, role, status FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            return None
        # 该用户的公开代码可能已被其他人 Fork；删除前断开这些来源。
        conn.execute(
            """
            UPDATE snippets SET forked_from = NULL
            WHERE forked_from IN (SELECT id FROM snippets WHERE user_id = ?)
            """,
            (user_id,),
        )
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        return {
            "id": row["id"],
            "username": row["username"],
            "role": row["role"],
            "status": row["status"],
        }


def get_admin_overview() -> dict[str, int]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM users) AS users_total,
                (SELECT COUNT(*) FROM users WHERE status = 'active')
                    AS users_active,
                (SELECT COUNT(*) FROM users WHERE status = 'disabled')
                    AS users_disabled,
                (SELECT COUNT(*) FROM users WHERE role = 'admin')
                    AS admins_total,
                (SELECT COUNT(*) FROM snippets) AS snippets_total,
                (SELECT COUNT(*) FROM snippets WHERE is_public = 1)
                    AS snippets_public,
                (SELECT COUNT(*) FROM snippets WHERE is_public = 0)
                    AS snippets_private,
                (SELECT COUNT(*) FROM comments) AS comments_total,
                (SELECT COUNT(*) FROM favorites) AS favorites_total,
                (SELECT COUNT(*) FROM sessions) AS sessions_total,
                (SELECT COUNT(*) FROM admin_audit_log) AS audit_total,
                (SELECT COUNT(*) FROM feedback) AS feedback_total,
                (SELECT COUNT(*) FROM feedback WHERE status = 'open')
                    AS feedback_open,
                (SELECT COUNT(*) FROM feedback WHERE status = 'resolved')
                    AS feedback_resolved
            """
        ).fetchone()
    return {key: int(row[key]) for key in row.keys()}


def list_admin_snippets(
    query: str,
    visibility: str,
    limit: int,
    offset: int,
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE 1 = 1"
    params: list[object] = []
    if query:
        pattern = _like_pattern(query)
        clause += (
            " AND (s.title LIKE ? ESCAPE '!'"
            " OR u.username LIKE ? ESCAPE '!'"
            " OR s.tags LIKE ? ESCAPE '!')"
        )
        params.extend([pattern, pattern, pattern])
    if visibility == "public":
        clause += " AND s.is_public = 1"
    elif visibility == "private":
        clause += " AND s.is_public = 0"

    with connect() as conn:
        total = int(
            conn.execute(
                f"""
                SELECT COUNT(*)
                FROM snippets s JOIN users u ON u.id = s.user_id
                {clause}
                """,
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT s.id, s.public_id, s.title, s.description, s.is_public,
                   s.tags, s.official_key IS NOT NULL AS is_official,
                   s.views, s.copies, length(s.code) AS code_length,
                   substr(s.code, 1, 220) AS excerpt,
                   s.created_at, s.updated_at,
                   u.id AS user_id, u.username
            FROM snippets s
            JOIN users u ON u.id = s.user_id
            {clause}
            ORDER BY s.updated_at DESC, s.id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    return rows, total


def set_snippet_visibility(snippet_id: int, is_public: bool) -> bool:
    with connect() as conn:
        row = conn.execute(
            "SELECT id, public_id FROM snippets WHERE id = ?", (snippet_id,)
        ).fetchone()
        if row is None:
            return False
        if is_public:
            public_id = row["public_id"] or _new_public_id(conn)
            conn.execute(
                """
                UPDATE snippets
                SET is_public = 1, public_id = ?, updated_at = ?
                WHERE id = ?
                """,
                (public_id, utcnow(), snippet_id),
            )
        else:
            conn.execute(
                "UPDATE snippets SET is_public = 0, updated_at = ? WHERE id = ?",
                (utcnow(), snippet_id),
            )
    return True


def delete_snippet_admin(snippet_id: int) -> bool:
    with connect() as conn:
        row = conn.execute(
            "SELECT id FROM snippets WHERE id = ?", (snippet_id,)
        ).fetchone()
        if row is None:
            return False
        conn.execute(
            "UPDATE snippets SET forked_from = NULL WHERE forked_from = ?",
            (snippet_id,),
        )
        conn.execute("DELETE FROM snippets WHERE id = ?", (snippet_id,))
        return True


def list_admin_comments(
    query: str, limit: int, offset: int
) -> tuple[list[sqlite3.Row], int]:
    clause = "WHERE 1 = 1"
    params: list[object] = []
    if query:
        pattern = _like_pattern(query)
        clause += (
            " AND (c.body LIKE ? ESCAPE '!'"
            " OR u.username LIKE ? ESCAPE '!'"
            " OR s.title LIKE ? ESCAPE '!')"
        )
        params.extend([pattern, pattern, pattern])

    with connect() as conn:
        total = int(
            conn.execute(
                f"""
                SELECT COUNT(*)
                FROM comments c
                JOIN users u ON u.id = c.user_id
                JOIN snippets s ON s.id = c.snippet_id
                {clause}
                """,
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT c.id, c.body, c.created_at,
                   u.id AS user_id, u.username,
                   s.id AS snippet_id, s.public_id, s.title AS snippet_title,
                   s.is_public
            FROM comments c
            JOIN users u ON u.id = c.user_id
            JOIN snippets s ON s.id = c.snippet_id
            {clause}
            ORDER BY c.created_at DESC, c.id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    return rows, total


def delete_comment_admin(comment_id: int) -> bool:
    with connect() as conn:
        cur = conn.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
        return cur.rowcount > 0


def log_admin_action(
    admin_id: int,
    action: str,
    target_type: str = "",
    target_id: str = "",
    detail: str = "",
    ip: str = "",
) -> None:
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO admin_audit_log
                (admin_id, action, target_type, target_id, detail, ip, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                admin_id,
                action,
                target_type,
                target_id,
                detail[:2000],
                ip,
                utcnow(),
            ),
        )


def list_admin_audit(limit: int = 100) -> list[sqlite3.Row]:
    with connect() as conn:
        return conn.execute(
            """
            SELECT a.id, a.action, a.target_type, a.target_id, a.detail,
                   a.ip, a.created_at, u.username AS admin_username
            FROM admin_audit_log a
            LEFT JOIN users u ON u.id = a.admin_id
            ORDER BY a.created_at DESC, a.id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()


# --------------------------------------------------------- 数据库备份

_BACKUP_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,140}\.db$")


def _file_size(path: Path) -> int:
    try:
        return path.stat().st_size
    except OSError:
        return 0


def database_metrics() -> dict[str, object]:
    backup_bytes = 0
    if BACKUP_DIR.exists():
        backup_bytes = sum(
            _file_size(path) for path in BACKUP_DIR.glob("*.db")
        )
    metrics: dict[str, object] = {
        "database_bytes": _file_size(DB_PATH),
        "wal_bytes": _file_size(DB_PATH.with_name(DB_PATH.name + "-wal")),
        "shm_bytes": _file_size(DB_PATH.with_name(DB_PATH.name + "-shm")),
        "backup_bytes": backup_bytes,
        "backup_count": len(list(BACKUP_DIR.glob("*.db")))
        if BACKUP_DIR.exists()
        else 0,
    }
    try:
        conn = sqlite3.connect(DB_PATH, timeout=10)
        try:
            page_count = conn.execute("PRAGMA page_count").fetchone()[0]
            page_size = conn.execute("PRAGMA page_size").fetchone()[0]
            freelist = conn.execute("PRAGMA freelist_count").fetchone()[0]
            journal_mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        finally:
            conn.close()
        metrics.update(
            {
                "page_count": int(page_count),
                "page_size": int(page_size),
                "freelist_count": int(freelist),
                "journal_mode": str(journal_mode),
            }
        )
    except sqlite3.Error:
        metrics.update(
            {
                "page_count": 0,
                "page_size": 0,
                "freelist_count": 0,
                "journal_mode": "unknown",
            }
        )
    return metrics


def _backup_info(path: Path) -> dict[str, object]:
    stat = path.stat()
    return {
        "name": path.name,
        "bytes": stat.st_size,
        "created_at": datetime.fromtimestamp(
            stat.st_mtime, timezone.utc
        ).isoformat(timespec="seconds"),
    }


def create_backup(prefix: str = "manual") -> dict[str, object]:
    safe_prefix = re.sub(r"[^A-Za-z0-9_-]", "-", prefix)[:24] or "manual"
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    target = BACKUP_DIR / (
        f"zzurvanaes-{safe_prefix}-{stamp}-{secrets.token_hex(3)}.db"
    )
    source = sqlite3.connect(DB_PATH, timeout=30)
    dest = sqlite3.connect(target, timeout=30)
    try:
        source.backup(dest)
    finally:
        dest.close()
        source.close()
    if not target.exists() or target.stat().st_size == 0:
        raise sqlite3.DatabaseError("backup file is empty")
    return _backup_info(target)


def list_backups() -> list[dict[str, object]]:
    if not BACKUP_DIR.exists():
        return []
    items = sorted(
        (path for path in BACKUP_DIR.glob("*.db") if path.is_file()),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    return [_backup_info(path) for path in items]


def get_backup_path(name: str) -> Path | None:
    if not _BACKUP_RE.fullmatch(name or ""):
        return None
    path = (BACKUP_DIR / name).resolve()
    try:
        if path.parent != BACKUP_DIR.resolve():
            return None
    except OSError:
        return None
    return path if path.is_file() else None


def _inspect_backup(path: Path) -> str:
    """返回 ok / invalid / no_admin。"""
    try:
        source = sqlite3.connect(
            "file:" + path.as_posix() + "?mode=ro", uri=True, timeout=10
        )
        try:
            check = source.execute("PRAGMA integrity_check").fetchone()
            if not check or check[0] != "ok":
                return "invalid"
            tables = {
                row[0]
                for row in source.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                )
            }
            if not {"users", "snippets", "sessions"}.issubset(tables):
                return "invalid"
            columns = {
                row[1] for row in source.execute("PRAGMA table_info(users)")
            }
            if not {"role", "status"}.issubset(columns):
                return "no_admin"
            admins = source.execute(
                """
                SELECT COUNT(*) FROM users
                WHERE role = 'admin' AND status = 'active'
                """
            ).fetchone()[0]
            if int(admins) == 0:
                return "no_admin"
        finally:
            source.close()
    except sqlite3.Error:
        return "invalid"
    return "ok"


def restore_backup(name: str) -> tuple[dict[str, object] | None, str]:
    """恢复备份，返回 (恢复前自动备份, 状态)。状态为 ok/not_found/invalid/no_admin。"""
    path = get_backup_path(name)
    if path is None:
        return None, "not_found"
    inspection = _inspect_backup(path)
    if inspection != "ok":
        return None, inspection

    pre_backup = create_backup("pre-restore")

    source = sqlite3.connect(
        "file:" + path.as_posix() + "?mode=ro", uri=True, timeout=30
    )
    target = sqlite3.connect(DB_PATH, timeout=30)
    try:
        source.backup(target)
    finally:
        target.close()
        source.close()

    init_db()
    return pre_backup, "ok"


def vacuum_database() -> dict[str, object]:
    conn = sqlite3.connect(DB_PATH, timeout=30)
    try:
        checkpoint = conn.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()
        conn.execute("VACUUM")
    finally:
        conn.close()
    return {
        "checkpoint": [int(value) for value in checkpoint],
        "metrics": database_metrics(),
    }


def integrity_check_database() -> tuple[bool, list[str]]:
    conn = sqlite3.connect(DB_PATH, timeout=30)
    try:
        rows = conn.execute("PRAGMA integrity_check").fetchall()
    finally:
        conn.close()
    messages = [str(row[0]) for row in rows]
    return len(messages) == 1 and messages[0] == "ok", messages


def list_public_sitemap() -> list[sqlite3.Row]:
    with connect() as conn:
        return conn.execute(
            """
            SELECT public_id, updated_at
            FROM snippets
            WHERE is_public = 1 AND public_id IS NOT NULL
            ORDER BY updated_at DESC, id DESC
            """
        ).fetchall()


def list_public_sitemap_authors() -> list[sqlite3.Row]:
    with connect() as conn:
        return conn.execute(
            """
            SELECT u.username, MAX(s.updated_at) AS updated_at
            FROM users u
            JOIN snippets s ON s.user_id = u.id
            WHERE u.status = 'active' AND s.is_public = 1
            GROUP BY u.id, u.username
            ORDER BY updated_at DESC, u.id DESC
            """
        ).fetchall()