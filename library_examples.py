"""Curated public library examples and their idempotent seeder.

The original six showcase examples stay in ``official_examples.py``.  This
module adds the larger learning library in difficulty groups.  Running
``python manage.py seed-library`` inserts or updates entries by stable
``official_key`` while preserving public ids, views, copies and comments.
"""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

import db
import security
from library_common import validate_entries
from library_simple import SIMPLE_EXAMPLES as SIMPLE_EXAMPLES_BASE
from library_round7_simple import SIMPLE_EXAMPLES_ROUND7

try:
    from library_medium import MEDIUM_EXAMPLES as MEDIUM_EXAMPLES_BASE
except ImportError:  # Added in round 6 part B.
    MEDIUM_EXAMPLES_BASE = ()

try:
    from library_complex import COMPLEX_EXAMPLES as COMPLEX_EXAMPLES_BASE
except ImportError:  # Added in round 6 part C.
    COMPLEX_EXAMPLES_BASE = ()

from library_round7_medium import MEDIUM_EXAMPLES_ROUND7
from library_round7_complex import COMPLEX_EXAMPLES_ROUND7
from library_round12_simple import SIMPLE_EXAMPLES_ROUND12
from library_round12_medium import MEDIUM_EXAMPLES_ROUND12
from library_round12_complex import COMPLEX_EXAMPLES_ROUND12
from library_round13_simple import SIMPLE_EXAMPLES_ROUND13
from library_round13_medium import MEDIUM_EXAMPLES_ROUND13
from library_round13_complex import COMPLEX_EXAMPLES_ROUND13

SIMPLE_EXAMPLES = (
    tuple(SIMPLE_EXAMPLES_BASE)
    + tuple(SIMPLE_EXAMPLES_ROUND7)
    + tuple(SIMPLE_EXAMPLES_ROUND12)
    + tuple(SIMPLE_EXAMPLES_ROUND13)
)
MEDIUM_EXAMPLES = (
    tuple(MEDIUM_EXAMPLES_BASE)
    + tuple(MEDIUM_EXAMPLES_ROUND7)
    + tuple(MEDIUM_EXAMPLES_ROUND12)
    + tuple(MEDIUM_EXAMPLES_ROUND13)
)
COMPLEX_EXAMPLES = (
    tuple(COMPLEX_EXAMPLES_BASE)
    + tuple(COMPLEX_EXAMPLES_ROUND7)
    + tuple(COMPLEX_EXAMPLES_ROUND12)
    + tuple(COMPLEX_EXAMPLES_ROUND13)
)

OFFICIAL_USERNAME = "zzurvanaes"
LIBRARY_EXAMPLES = (
    tuple(SIMPLE_EXAMPLES) + tuple(MEDIUM_EXAMPLES) + tuple(COMPLEX_EXAMPLES)
)


def _ensure_author(conn) -> int:
    author = conn.execute(
        "SELECT id, is_official FROM users WHERE username = ?",
        (OFFICIAL_USERNAME,),
    ).fetchone()
    if author is None:
        return int(
            conn.execute(
                """
                INSERT INTO users
                    (username, password_hash, created_at, role, status,
                     is_official)
                VALUES (?, ?, ?, 'user', 'active', 1)
                """,
                (
                    OFFICIAL_USERNAME,
                    security.hash_password(secrets.token_urlsafe(32)),
                    db.utcnow(),
                ),
            ).lastrowid
        )
    if not author["is_official"]:
        raise RuntimeError(
            "The username 'zzurvanaes' already belongs to a normal account; "
            "refusing to take it over."
        )
    return int(author["id"])


def seed_library() -> dict[str, object]:
    """Insert or update every curated library example. Safe to run repeatedly."""
    db.init_db()
    validate_entries(LIBRARY_EXAMPLES)
    if SIMPLE_EXAMPLES:
        validate_entries(SIMPLE_EXAMPLES, expected_difficulty="beginner")
    if MEDIUM_EXAMPLES:
        validate_entries(MEDIUM_EXAMPLES, expected_difficulty="intermediate")
    if COMPLEX_EXAMPLES:
        validate_entries(COMPLEX_EXAMPLES, expected_difficulty="advanced")

    base_time = datetime.now(timezone.utc)
    created = 0
    updated = 0
    unchanged = 0

    with db.connect() as conn:
        author_id = _ensure_author(conn)

        for index, example in enumerate(LIBRARY_EXAMPLES):
            key = str(example["official_key"])
            tags = db.serialize_tags(list(example["tags"]))
            created_at = (base_time - timedelta(minutes=index)).isoformat(
                timespec="seconds"
            )
            existing = conn.execute(
                """
                SELECT id, public_id, title, code, description, tags,
                       is_public, user_id
                FROM snippets
                WHERE official_key = ?
                """,
                (key,),
            ).fetchone()

            if existing is None:
                public_id = str(example["public_id"])
                clash = conn.execute(
                    "SELECT 1 FROM snippets WHERE public_id = ?",
                    (public_id,),
                ).fetchone()
                if clash is not None:
                    raise RuntimeError(
                        f"Public id '{public_id}' is already used by another "
                        "snippet; choose a different library key."
                    )
                conn.execute(
                    """
                    INSERT INTO snippets
                        (user_id, public_id, title, description, code,
                         is_public, tags, official_key, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
                    """,
                    (
                        author_id,
                        public_id,
                        example["title"],
                        example["description"],
                        example["code"],
                        tags,
                        key,
                        created_at,
                        created_at,
                    ),
                )
                created += 1
                continue

            public_id = existing["public_id"] or str(example["public_id"])
            if public_id != existing["public_id"]:
                clash = conn.execute(
                    "SELECT 1 FROM snippets WHERE public_id = ? AND id <> ?",
                    (public_id, existing["id"]),
                ).fetchone()
                if clash is not None:
                    raise RuntimeError(
                        f"Public id '{public_id}' is already used by another "
                        f"snippet; cannot repair library entry '{key}'."
                    )

            changed = (
                existing["title"] != example["title"]
                or existing["code"] != example["code"]
                or existing["description"] != example["description"]
                or existing["tags"] != tags
                or existing["is_public"] != 1
                or existing["user_id"] != author_id
                or existing["public_id"] != public_id
            )
            if changed:
                conn.execute(
                    """
                    UPDATE snippets
                    SET user_id = ?, public_id = ?, title = ?, description = ?,
                        code = ?, is_public = 1, tags = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        author_id,
                        public_id,
                        example["title"],
                        example["description"],
                        example["code"],
                        tags,
                        base_time.isoformat(timespec="seconds"),
                        existing["id"],
                    ),
                )
                updated += 1
            else:
                unchanged += 1

    return {
        "author": OFFICIAL_USERNAME,
        "total": len(LIBRARY_EXAMPLES),
        "created": created,
        "updated": updated,
        "unchanged": unchanged,
    }