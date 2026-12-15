"""Shared helpers for the round-12 library expansion.

Round 12 grows the curated library from 200 to 500 examples.  Every new entry
is still built by :func:`library_common.make_example`, so ids, tags and Python
syntax are validated by the same seeder checks as the earlier rounds.
"""

from __future__ import annotations

import textwrap

from library_common import make_example


def render(template: str, **values: object) -> str:
    """Dedent one code template and substitute ``__TOKEN__`` placeholders."""
    text = textwrap.dedent(template).strip("\n").strip()
    for name, value in values.items():
        text = text.replace("__" + name.upper() + "__", str(value))
    return text + "\n"


def build_examples(
    *,
    difficulty: str,
    prefix: str,
    start: int,
    families: list[dict[str, object]],
) -> tuple[dict[str, object], ...]:
    """Expand family definitions into validated library entries."""
    entries: list[dict[str, object]] = []
    number = start
    for family in families:
        for variant in family["variants"]:  # type: ignore[union-attr]
            title = variant.get("title") or family["title"].format(
                topic=variant["topic"]
            )
            description = variant.get("desc") or family["desc"].format(
                topic=variant["topic"]
            )
            tags = list(family["tags"]) + list(variant.get("tags", ()))
            code = family["build"](variant)  # type: ignore[operator]
            key = (
                f"{prefix}-{number:03d}-"
                f"{family['slug']}-{variant['slug']}"
            )
            entries.append(
                make_example(
                    key,
                    title,
                    description,
                    tags,
                    code,
                    difficulty=difficulty,
                )
            )
            number += 1
    return tuple(entries)