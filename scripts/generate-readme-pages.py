#!/usr/bin/env python3
"""Render README.md files as UTF-8 HTML pages for the static hub."""

from __future__ import annotations

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGETS = [
    ROOT / "apps" / "character-inspector" / "README.md",
    ROOT / "projects" / "Ollie" / "README.md",
    ROOT / "projects" / "MyCryptoProfile.md" / "README.md",
    ROOT / "projects" / "Ollie-Lee" / "README.md",
    ROOT / "projects" / "legacy-limited" / "README.md",
    ROOT / "projects" / "strait-guard" / "README.md",
]


def inline(text: str) -> str:
    escaped = html.escape(text)
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)
    escaped = re.sub(
        r"\[([^\]]+)\]\(([^)]+)\)",
        r'<a href="\2">\1</a>',
        escaped,
    )
    return escaped


def render_markdown(source: str) -> str:
    lines = source.splitlines()
    parts: list[str] = []
    in_code = False
    in_list = False
    code_lines: list[str] = []

    def close_list() -> None:
        nonlocal in_list
        if in_list:
            parts.append("</ul>")
            in_list = False

    for line in lines:
        if line.startswith("```"):
            close_list()
            if in_code:
                parts.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
                code_lines = []
                in_code = False
            else:
                in_code = True
            continue
        if in_code:
            code_lines.append(line)
            continue
        if not line.strip():
            close_list()
            continue
        if line.startswith("# "):
            close_list()
            parts.append(f"<h1>{inline(line[2:])}</h1>")
        elif line.startswith("## "):
            close_list()
            parts.append(f"<h2>{inline(line[3:])}</h2>")
        elif line.startswith("### "):
            close_list()
            parts.append(f"<h3>{inline(line[4:])}</h3>")
        elif line.startswith("- "):
            if not in_list:
                parts.append("<ul>")
                in_list = True
            parts.append(f"<li>{inline(line[2:])}</li>")
        else:
            close_list()
            parts.append(f"<p>{inline(line)}</p>")
    close_list()
    if in_code:
        parts.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
    return "\n".join(parts)


def css_href(readme: Path) -> str:
    depth = len(readme.parent.relative_to(ROOT).parts)
    return "../" * depth + "hub.css"


def home_href(readme: Path) -> str:
    depth = len(readme.parent.relative_to(ROOT).parts)
    return "../" * depth + "index.html"


def render_page(readme: Path) -> str:
    title = html.escape(readme.parent.name if readme.parent != ROOT else "README")
    body = render_markdown(readme.read_text(encoding="utf-8"))
    return f"""<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title} README</title>
    <link rel="icon" href="{("../" * len(readme.parent.relative_to(ROOT).parts))}favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="{css_href(readme)}" />
  </head>
  <body>
    <header>
      <h1>{title}</h1>
      <p>Project notes from the Super Repo.</p>
      <p class="header-nav"><a href="{home_href(readme)}">Back to Super Repo hub</a></p>
    </header>
    <main class="container">
      <article class="panel readme">
        {body}
      </article>
    </main>
  </body>
</html>
"""


def main() -> None:
    for readme in TARGETS:
        out = readme.with_name("readme.html")
        out.write_text(render_page(readme), encoding="utf-8")
        print(f"wrote {out}")


if __name__ == "__main__":
    main()
