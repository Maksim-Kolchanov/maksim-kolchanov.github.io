#!/usr/bin/env python3
"""Статическая проверка сайта maksim-kolchanov.github.io (без внешних зависимостей).

Проверяет: обязательные файлы, внутренние ссылки/якоря/ассеты, дубли id,
заголовки и мета-теги, JSON-LD и совпадение FAQ с видимым текстом, manifest,
sitemap/robots, alt/width/height у картинок, target="_blank" rel="noopener",
баланс скобок CSS и единые версии style.css/site.js/reveal.js/reveal-init.js.

Запуск: python3 scripts/check_site.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://maksim-kolchanov.github.io/"
PAGES = [
    "index.html", "case-egrn.html", "case-skan-ekspert.html", "case-kontragent.html",
    "case-agentpro.html", "privacy.html", "404.html",
]
FAQ_PAGES = ["index.html", "case-egrn.html", "case-skan-ekspert.html", "case-kontragent.html", "case-agentpro.html"]
EXPECTED = PAGES + [
    "README.md", "SITE-MAP.md", "llms.txt", "robots.txt", "sitemap.xml", "site.webmanifest",
    "assets/style.css", "assets/site.js", "assets/theme.js", "assets/theme-init.js",
    "assets/reveal.js", "assets/reveal-init.js", "assets/favicon.svg",
    "assets/img/apple-touch-icon.png", "assets/img/icon-192.png", "assets/img/icon-512.png",
    "assets/og/og-main.png", "assets/og/og-egrn.png", "assets/og/og-skan-ekspert.png",
    "assets/og/og-kontragent.png", "assets/og/og-agentpro.png",
]

issues: list[str] = []


def text_of(html: str) -> str:
    html = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()
    return re.sub(r"\s+([,.!?;:])", r"\1", text)


def main() -> int:
    for rel in EXPECTED:
        if not (ROOT / rel).is_file():
            issues.append(f"нет файла: {rel}")

    html_by_name = {name: (ROOT / name).read_text(encoding="utf-8") for name in PAGES if (ROOT / name).is_file()}

    # версии ассетов должны совпадать на всех страницах
    version_patterns = {
        "style.css": r"style\.css\?v=([^\"]+)",
        "site.js": r"site\.js\?v=([^\"]+)",
        "reveal.js": r"reveal\.js\?v=([^\"]+)",
        "reveal-init.js": r"reveal-init\.js\?v=([^\"]+)",
    }
    for asset, pat in version_patterns.items():
        found = {m for name, html in html_by_name.items() for m in re.findall(pat, html)}
        if len(found) != 1:
            issues.append(f"разные/нет версии у {asset}: {sorted(found)}")

    titles: dict[str, str] = {}
    descriptions: dict[str, str] = {}

    for name, html in html_by_name.items():
        # id-дубли и h1
        ids = re.findall(r'\bid="([^"]+)"', html)
        dups = sorted({x for x in ids if ids.count(x) > 1})
        if dups:
            issues.append(f"{name}: дубли id {dups}")
        h1 = re.findall(r"<h1\b", html)
        if len(h1) != 1:
            issues.append(f"{name}: h1 = {len(h1)}")
        if 'http-equiv="Content-Security-Policy"' not in html:
            issues.append(f"{name}: нет CSP")
        if re.search(r'\sstyle="', html) or re.search(r'\son[a-z]+\s*=\s*"', html):
            issues.append(f"{name}: inline style/обработчик (CSP)")

        # meta
        title = re.search(r"<title>(.*?)</title>", html, re.S)
        desc = re.search(r'<meta name="description" content="([^"]*)"', html)
        if not title or not desc:
            issues.append(f"{name}: нет title/description")
        else:
            titles[name] = title.group(1).strip()
            descriptions[name] = desc.group(1).strip()
            if len(descriptions[name]) > 165:
                issues.append(f"{name}: description длиннее 165 символов ({len(descriptions[name])})")
        if name != "404.html":
            if not re.search(r'<link rel="canonical" href="https://maksim-kolchanov\.github\.io/', html):
                issues.append(f"{name}: нет canonical")
            if not re.search(r'<meta property="og:image" content="https://maksim-kolchanov\.github\.io/', html):
                issues.append(f"{name}: нет og:image")
        if 'rel="manifest"' not in html or 'name="author"' not in html:
            issues.append(f"{name}: нет manifest/author")

        # ссылки/ассеты/якоря
        for m in re.finditer(r'(?:href|src)="([^"]+)"', html):
            ref = m.group(1)
            if ref.startswith(("http://", "https://", "mailto:", "tel:", "data:", "javascript:", "#")):
                continue
            sp = urlsplit(ref)
            target = ROOT / sp.path.lstrip("/") if sp.path else ROOT / name
            if not target.is_file():
                issues.append(f"{name}: нет цели {ref}")
            elif sp.fragment and target.suffix == ".html":
                if f'id="{sp.fragment}"' not in target.read_text(encoding="utf-8"):
                    issues.append(f"{name}: нет якоря {ref}")
        for m in re.finditer(r'srcset="([^"]+)"', html):
            for part in m.group(1).split(","):
                url = part.strip().split(" ")[0]
                if url and not (ROOT / url).is_file():
                    issues.append(f"{name}: нет srcset {url}")
        for m in re.finditer(r"<img\b[^>]*>", html):
            tag = m.group(0)
            for attr in ('alt="', "width=", "height="):
                if attr not in tag:
                    issues.append(f"{name}: у img нет {attr[:-2]} — {tag[:60]}")
        for m in re.finditer(r"<a\b[^>]*>", html):
            tag = m.group(0)
            if 'target="_blank"' in tag and 'rel="noopener' not in tag and 'rel="noreferrer' not in tag:
                issues.append(f"{name}: target=_blank без noopener — {tag[:60]}")

        # JSON-LD
        for block in re.findall(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', html, re.S):
            try:
                json.loads(block)
            except Exception as exc:  # noqa: BLE001
                issues.append(f"{name}: битый JSON-LD: {exc}")

        # FAQ: видимый текст = FAQPage
        if name in FAQ_PAGES:
            visible = [
                (text_of(a), text_of(b))
                for a, b in re.findall(
                    r'<details class="faq-item"><summary>(.*?)</summary><div class="faq-a"><p>(.*?)</p></div></details>',
                    html, re.S,
                )
            ]
            faq = []
            for block in re.findall(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', html, re.S):
                data = json.loads(block)
                if data.get("@type") == "FAQPage":
                    faq = data.get("mainEntity", [])
            if len(visible) != len(faq):
                issues.append(f"{name}: FAQ видимых {len(visible)} != в JSON-LD {len(faq)}")
            else:
                for (q, a), item in zip(visible, faq):
                    if item.get("name") != q or item.get("acceptedAnswer", {}).get("text") != a:
                        issues.append(f"{name}: FAQ не совпадает: {q[:40]}")

    if len(set(titles.values())) != len(titles):
        issues.append("title повторяются")
    if len(set(descriptions.values())) != len(descriptions):
        issues.append("description повторяются")

    # CSS
    css_path = ROOT / "assets/style.css"
    if css_path.is_file():
        css = css_path.read_text(encoding="utf-8")
        if css.count("{") != css.count("}"):
            issues.append(f"style.css: скобки {css.count('{')} / {css.count('}')}")
        dead = ("library-strip", "tools-note", "hero-plate", "cmd-copy", "tool-cmd", "knowledge-strips", "clickable")
        for token in dead:
            if f".{token}" in css:
                issues.append(f"style.css: остался мёртвый класс .{token}")
        for m in re.finditer(r"url\(([\"']?)([^)\"']+)\1\)", css):
            url = m.group(2)
            if re.match(r"^[\w./-]+$", url) and not (ROOT / "assets" / url).is_file():
                issues.append(f"style.css: нет файла {url}")

    # manifest / sitemap / robots
    manifest_path = ROOT / "site.webmanifest"
    if manifest_path.is_file():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            for icon in manifest.get("icons", []):
                if not (ROOT / icon.get("src", "")).is_file():
                    issues.append(f"manifest: нет иконки {icon.get('src')}")
        except Exception as exc:  # noqa: BLE001
            issues.append(f"site.webmanifest: {exc}")

    sitemap_path = ROOT / "sitemap.xml"
    if sitemap_path.is_file():
        locs = re.findall(r"<loc>([^<]+)</loc>", sitemap_path.read_text(encoding="utf-8"))
        for loc in locs:
            if not loc.startswith(BASE):
                issues.append(f"sitemap: чужой URL {loc}")
                continue
            rel = loc[len(BASE):] or "index.html"
            if not (ROOT / rel).is_file():
                issues.append(f"sitemap: нет файла {rel}")
        for p in PAGES:
            if p == "404.html":
                continue
            expected = BASE if p == "index.html" else BASE + p
            if expected not in locs:
                issues.append(f"sitemap: нет {p}")
    robots_path = ROOT / "robots.txt"
    if robots_path.is_file() and "sitemap.xml" not in robots_path.read_text(encoding="utf-8").lower():
        issues.append("robots.txt: нет Sitemap")

    if issues:
        print(f"FAIL: {len(issues)} замечаний")
        for item in issues:
            print(" -", item)
        return 1
    print(f"OK: {len(html_by_name)} страниц, ссылки/якоря, meta, JSON-LD, FAQ, manifest и sitemap проверены")
    return 0


if __name__ == "__main__":
    sys.exit(main())
