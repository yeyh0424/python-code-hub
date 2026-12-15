"""Shared helpers for the curated public library examples.

Every example has a stable key/public id and one difficulty tag.  The helpers
validate structure and Python syntax before anything is written to the
database, so a typo in one entry fails seeding instead of shipping broken
content.
"""

from __future__ import annotations

import re
import textwrap

DIFFICULTIES = ("beginner", "intermediate", "advanced")
KEY_RE = re.compile(r"^lib-(?:simple|medium|complex)-\d{3}-[a-z0-9-]+$")
TAG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,23}$")


def make_example(
    key: str,
    title: str,
    description: str,
    tags: list[str] | tuple[str, ...],
    source: str,
    *,
    difficulty: str,
) -> dict[str, object]:
    """Build one seed entry from a readable triple-quoted source block."""
    if difficulty not in DIFFICULTIES:
        raise ValueError(f"Unknown difficulty: {difficulty}")

    clean_tags: list[str] = [difficulty]
    for tag in tags:
        value = str(tag).strip().lower()
        if value and value not in clean_tags:
            clean_tags.append(value)

    return {
        "official_key": key,
        "public_id": key,
        "title": title.strip(),
        "description": description.strip(),
        "tags": clean_tags,
        "code": textwrap.dedent(source).strip() + "\n",
    }


def validate_entries(
    entries: list[dict[str, object]] | tuple[dict[str, object], ...],
    *,
    expected_difficulty: str | None = None,
) -> dict[str, int]:
    """Validate ids, metadata, tags and syntax; return difficulty counts."""
    keys: set[str] = set()
    public_ids: set[str] = set()
    counts = {difficulty: 0 for difficulty in DIFFICULTIES}

    for entry in entries:
        key = str(entry.get("official_key") or "")
        public_id = str(entry.get("public_id") or "")
        title = str(entry.get("title") or "")
        description = str(entry.get("description") or "")
        tags = list(entry.get("tags") or ())
        code = str(entry.get("code") or "")

        if not KEY_RE.fullmatch(key):
            raise ValueError(f"Invalid library key: {key!r}")
        if public_id != key:
            raise ValueError(f"Public id must equal the key for {key!r}")
        if key in keys:
            raise ValueError(f"Duplicate library key: {key}")
        if public_id in public_ids:
            raise ValueError(f"Duplicate public id: {public_id}")
        keys.add(key)
        public_ids.add(public_id)

        if not title or len(title) > 100:
            raise ValueError(f"Title length is invalid for {key}")
        if not description or len(description) > 280:
            raise ValueError(f"Description length is invalid for {key}")
        if len(tags) > 5:
            raise ValueError(f"Too many tags for {key}: {tags}")
        if not code.strip():
            raise ValueError(f"Empty code for {key}")

        found = [tag for tag in tags if tag in DIFFICULTIES]
        if len(found) != 1:
            raise ValueError(f"{key} must have exactly one difficulty tag")
        if expected_difficulty and found[0] != expected_difficulty:
            raise ValueError(f"{key} has difficulty {found[0]}")
        for tag in tags:
            if not TAG_RE.fullmatch(str(tag)):
                raise ValueError(f"Invalid tag {tag!r} for {key}")

        try:
            compile(code, key, "exec")
        except SyntaxError as error:
            raise ValueError(f"Invalid Python in {key}: {error}") from error

        counts[found[0]] += 1

    return counts