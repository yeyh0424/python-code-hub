"""Merge Japanese and Spanish API messages into api_errors.py (build helper)."""

from __future__ import annotations

import ast
import json
import pprint
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "api_errors.py"


def line_offsets(text: str) -> list[int]:
    offsets = [0]
    for line in text.splitlines(keepends=True):
        offsets.append(offsets[-1] + len(line))
    return offsets


def node_span(node: ast.AST, offsets: list[int]) -> tuple[int, int]:
    start = offsets[node.lineno - 1] + node.col_offset
    end = offsets[node.end_lineno - 1] + node.end_col_offset
    return start, end


def find_assignment(tree: ast.Module, name: str) -> ast.AST:
    for node in tree.body:
        if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            if node.target.id == name:
                return node.value
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id == name:
                    return node.value
    raise SystemExit(f"{name} not found")


def ordered(entry: dict[str, str], language: str) -> dict[str, str]:
    return {
        "zh-CN": entry["zh-CN"],
        "zh-TW": entry["zh-TW"],
        "ja": entry["ja"],
        "es": entry["es"],
        "en": entry["en"],
    }


text = SOURCE.read_text(encoding="utf-8")
tree = ast.parse(text)
api_node = find_assignment(tree, "API_MESSAGES")
titles_node = find_assignment(tree, "DEFAULT_TITLES")
api = ast.literal_eval(api_node)
titles = ast.literal_eval(titles_node)

packs = {
    code: json.loads((ROOT / "translations" / f"{code}.json").read_text(encoding="utf-8"))
    for code in ("ja", "es")
}
for code, pack in packs.items():
    missing = set(api) - set(pack["api"])
    extra = set(pack["api"]) - set(api)
    if missing or extra:
        raise SystemExit(f"{code}: api key mismatch {missing} {extra}")
    for key, entry in api.items():
        entry[code] = pack["api"][key]
        if not entry[code].strip():
            raise SystemExit(f"{code}.{key}: empty")
    titles[code] = pack["defaultTitle"]

api = {key: ordered(entry, key) for key, entry in api.items()}
titles = {
    "zh-CN": titles["zh-CN"],
    "zh-TW": titles["zh-TW"],
    "ja": titles["ja"],
    "es": titles["es"],
    "en": titles["en"],
}

offsets = line_offsets(text)
replacements = [
    (
        *node_span(api_node, offsets),
        pprint.pformat(api, width=88, sort_dicts=False, compact=False),
    ),
    (
        *node_span(titles_node, offsets),
        pprint.pformat(titles, width=88, sort_dicts=False, compact=True),
    ),
]
for start, end, replacement in sorted(replacements, reverse=True):
    text = text[:start] + replacement + text[end:]
SOURCE.write_text(text, encoding="utf-8")
print(f"updated {SOURCE} with {len(api)} API codes and {len(titles)} default titles")