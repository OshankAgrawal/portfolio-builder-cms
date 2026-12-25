"""Export the FastAPI portfolio as a static site for GitHub Pages.

Usage:
    .venv\\Scripts\\python build_static.py
    .venv\\Scripts\\python build_static.py --base-path /Portfolio
    .venv\\Scripts\\python build_static.py --out dist --include-drafts
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
STATIC_SRC = ROOT / "app" / "static"


def rewrite_links(html: str, base_path: str, form_endpoint: str = "") -> str:
    """Prefix root-relative URLs with base_path and add static-mode markers."""
    if base_path:
        # Rewrite href="/...", src="/...", action="/..." (skip protocol-relative "//")
        def _repl(match: re.Match[str]) -> str:
            attr, path = match.group(1), match.group(2)
            if path.startswith("/api/"):
                return match.group(0)
            return f'{attr}="{base_path}{path}"'

        html = re.sub(r'\b(href|src|action|data-image)="(/[^/][^"]*)"', _repl, html)
        html = re.sub(r'\b(href|src)="(/(?:#[^"]*)?)"', _repl, html)
        html = html.replace(
            "mImg.src = `/static/",
            f"mImg.src = `{base_path}/static/",
        )
    # Mark body so site.js knows it is running on static GitHub Pages
    attrs = f'data-static-site="true" data-base-path="{base_path}"'
    if form_endpoint:
        attrs += f' data-form-endpoint="{form_endpoint}"'
    html = html.replace("<body>", f"<body {attrs}>", 1)
    return html


def build(
    out_dir: Path,
    base_path: str = "",
    include_drafts: bool = False,
    form_endpoint: str = "",
) -> None:
    base_path = base_path.rstrip("/")
    if base_path and not base_path.startswith("/"):
        base_path = "/" + base_path

    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    # Copy static assets & root data.json
    shutil.copytree(STATIC_SRC, out_dir / "static")
    data_json_src = ROOT / "data.json"
    if data_json_src.is_file():
        shutil.copy2(data_json_src, out_dir / "data.json")

    # Patch JS asset prefix for modal image loading when using a repo subpath
    if base_path:
        js_path = out_dir / "static" / "site.js"
        js_text = js_path.read_text(encoding="utf-8")
        js_text = js_text.replace(
            "mImg.src = `/static/${slug}.svg`",
            f"mImg.src = `{base_path}/static/${{slug}}.svg`",
        )
        js_text = js_text.replace(
            "mFull.href = `/projects/${slug}`",
            f"mFull.href = `{base_path}/projects/${{slug}}/`",
        )
        js_path.write_text(js_text, encoding="utf-8")

    # Ensure static export runs without requiring PostgreSQL or leaking drafts
    os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
    os.environ["PRODUCTION"] = "false" if include_drafts else "true"

    from fastapi.testclient import TestClient

    from app import content
    from app.main import app

    # Render HTML routes via FastAPI TestClient
    client = TestClient(app)
    projects = [p for p in content.projects if include_drafts or not p.review]
    routes: list[tuple[str, Path]] = [
        ("/", out_dir / "index.html"),
        ("/projects", out_dir / "projects" / "index.html"),
    ]
    for project in projects:
        routes.append(
            (f"/projects/{project.slug}", out_dir / "projects" / project.slug / "index.html")
        )

    for route, target in routes:
        response = client.get(route)
        if response.status_code != 200:
            raise RuntimeError(f"Failed to render {route}: HTTP {response.status_code}")
        target.parent.mkdir(parents=True, exist_ok=True)
        html = rewrite_links(response.text, base_path, form_endpoint=form_endpoint)
        target.write_text(html, encoding="utf-8")

    # Render branded 404.html for GitHub Pages
    not_found = client.get("/__static_404__")
    (out_dir / "404.html").write_text(
        rewrite_links(not_found.text, base_path, form_endpoint=form_endpoint),
        encoding="utf-8",
    )

    # Disable Jekyll processing on GitHub Pages
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Built {len(routes) + 1} pages + static assets into {out_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build a static version of the portfolio for GitHub Pages."
    )
    parser.add_argument("--out", default="dist", help="Output directory (default: dist)")
    parser.add_argument(
        "--base-path",
        default="",
        help="Optional URL subpath, e.g. /Portfolio for project GitHub Pages.",
    )
    parser.add_argument(
        "--include-drafts",
        action="store_true",
        help="Include review-only draft case studies (excluded by default).",
    )
    parser.add_argument(
        "--form-endpoint",
        default=os.environ.get("CONTACT_FORM_ENDPOINT", ""),
        help="Optional Formspree/Web3Forms endpoint URL for static contact delivery.",
    )
    args = parser.parse_args()
    build(
        Path(args.out),
        base_path=args.base_path,
        include_drafts=args.include_drafts,
        form_endpoint=args.form_endpoint.strip(),
    )


if __name__ == "__main__":
    main()
