#!/usr/bin/env python3
"""Generate static browse pages so the hub can list imported project files."""

from __future__ import annotations

import html
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECTS = ROOT / "projects"
SKIP_NAMES = {".git", "node_modules", "__pycache__", "dist"}
SKIP_SUFFIXES = {".pyc"}


def iter_files(project_dir: Path) -> list[Path]:
    files: list[Path] = []
    for path in sorted(project_dir.rglob("*")):
        if any(part in SKIP_NAMES for part in path.parts):
            continue
        if path.is_file() and path.suffix not in SKIP_SUFFIXES and path.name != "browse.html":
            files.append(path)
    return files


def render_page(project_dir: Path) -> str:
    rows = []
    for path in iter_files(project_dir):
        rel = path.relative_to(project_dir).as_posix()
        href = "readme.html" if path.name == "README.md" and (project_dir / "readme.html").exists() else rel
        rows.append(
            f'<li><a href="{html.escape(href)}">{html.escape(rel)}</a></li>'
        )
    listing = "\n".join(rows) if rows else "<li>No files found.</li>"
    name = html.escape(project_dir.name)
    return f"""<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{name} files</title>
    <link rel="icon" href="../../favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="../../hub.css" />
  </head>
  <body>
    <header>
      <h1>{name}</h1>
      <p>Imported project files in this Super Repo.</p>
      <p class="header-nav"><a href="../../index.html">Back to Super Repo hub</a></p>
    </header>
    <main class="container">
      <section class="panel">
        <h2>Files</h2>
        <ul class="file-list">
          {listing}
        </ul>
      </section>
    </main>
  </body>
</html>
"""


def main() -> None:
    for project_dir in sorted(PROJECTS.iterdir()):
        if project_dir.is_dir():
            (project_dir / "browse.html").write_text(render_page(project_dir), encoding="utf-8")
            print(f"wrote {project_dir / 'browse.html'}")


if __name__ == "__main__":
    main()
