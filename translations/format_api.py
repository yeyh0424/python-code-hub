"""Reformat API_MESSAGES/DEFAULT_TITLES in api_errors.py without changing data."""

from __future__ import annotations

import ast
import json
from pathlib import Path

SOURCE = Path(__file__).resolve().parent.parent / "api_errors.py"
text = SOURCE.read_text(encoding="utf-8")
tree = ast.parse(text)


def value_of(name: str):
    for node in tree.body:
        if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            if node.target.id == name:
                return ast.literal_eval(node.value)
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id == name:
                    return ast.literal_eval(node.value)
    raise SystemExit(name + " not found")


api = value_of("API_MESSAGES")
titles = value_of("DEFAULT_TITLES")
order = ["zh-CN", "zh-TW", "ja", "es", "en"]

lines = ["API_MESSAGES: dict[str, dict[str, str]] = {"]
for code, entry in api.items():
    lines.append(f'    "{code}": {{')
    for language in order:
        lines.append(
            f'        "{language}": '
            + json.dumps(entry[language], ensure_ascii=False)
            + ","
        )
    lines.append("    },")
lines.append("}")

start = text.index("API_MESSAGES:")
end = text.index("DEFAULT_TITLES", start)
text = text[:start] + "\n".join(lines) + "\n\n" + text[end:]

title_lines = ["DEFAULT_TITLES = {"]
for language in order:
    title_lines.append(
        f'    "{language}": ' + json.dumps(titles[language], ensure_ascii=False) + ","
    )
title_lines.append("}")

start = text.index("DEFAULT_TITLES")
end = text.index("class ApiError", start)
text = text[:start] + "\n".join(title_lines) + "\n\n\n" + text[end:]

ast.parse(text)
SOURCE.write_text(text, encoding="utf-8")
print(f"reformatted {SOURCE} with {len(api)} codes")