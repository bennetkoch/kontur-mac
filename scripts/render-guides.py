#!/usr/bin/env python3
"""Render the privacy, support, and legal pages in both languages. No cookies."""
import argparse
from html import escape
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
HOME = "https://cumulus.bennetk.com/"
REPO = "https://github.com/bennetkoch/cumulus"
TEXT = json.loads((ROOT / "scripts/site-copy.json").read_text(encoding="utf-8"))
URLS = {
    "build": REPO + "/blob/main/docs/development.md#iphone",
    "repo": REPO,
    "architecture": REPO + "/blob/main/docs/architecture.md",
    "move": REPO + "/blob/main/docs/portability.md",
    "api": REPO + "/tree/main/api",
    "license": REPO + "/blob/main/LICENSE",
    "notices": REPO + "/blob/main/THIRD_PARTY.md",
    "security": REPO + "/security/advisories/new",
    "subscriptions": "https://apps.apple.com/account/subscriptions",
    "mail": "mailto:cumulus@bennetk.com",
    "ldi": "https://www.ldi.nrw.de/",
    "githubpolicy": "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
    "googlepolicy": "https://policies.google.com/privacy",
    "resendpolicy": "https://resend.com/legal/privacy-policy",
    "cfpolicy": "https://www.cloudflare.com/privacypolicy/",
    "applepolicy": "https://www.apple.com/legal/privacy/",
}


def make(name, language):
    i = int(language == "de")
    root = "../../" if i else "../"
    url = ("de/" if i else "") + name + "/"
    links = dict(URLS, **{p: "../" + p + "/" for p in TEXT})
    links["setup"] = "../setup/"
    links["install"] = "../#installation"
    links["boards"] = REPO + "/blob/main/docs/agent-boards" + (".de" if i else "") + ".md"

    def body(pair):
        value = escape(pair[i])
        value = re.sub(r"\[([^]]+)\]\(([a-z]+)\)", lambda m: f'<a href="{links[m[2]]}">{m[1]}</a>', value)
        return re.sub(r"{([^}]+)}", r"<strong>\1</strong>", value).replace("\n", "<br>")

    def switch(lang):
        destination = root + ("de/" if lang == "de" else "") + name + "/"
        active = ' aria-current="page"' if lang == language else ""
        label = "EN · English" if lang == "en" else "DE · Deutsch"
        return f'<a href="{destination}" lang="{lang}" hreflang="{lang}" aria-label="{label}"{active}>{lang.upper()}</a>'

    def nav(key):
        active = ' aria-current="page"' if key == name else ""
        return f'<a href="{links[key]}"{active}>{body(TEXT[key][0])}</a>'

    label, heading, description, *sections = TEXT[name]
    content = []
    for j, (section, *items) in enumerate(sections):
        title_id = f"part-{j + 1}"
        content.append(f'<section aria-labelledby="{title_id}"><h2 id="{title_id}">{body(section)}</h2>')
        content.extend(f"<p>{body(line)}</p>" for line in items)
        content.append("</section>")
    subtitle = body(label)
    mark = f'<a class="wordmark" href="../"><img src="{root}assets/mark.svg" width="38" height="38" alt="">Cumulus</a>'
    items = "\n    ".join(content)
    return url, f'''<!doctype html>
<html lang="{language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#b3deff">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self'; img-src 'self'; font-src 'self'">
  <title>{subtitle} · Cumulus</title>
  <meta name="description" content="{escape(description[i])}">
  <link rel="canonical" href="{HOME}{url}">
  <link rel="alternate" hreflang="en" href="{HOME}{name}/">
  <link rel="alternate" hreflang="de" href="{HOME}de/{name}/">
  <link rel="alternate" hreflang="x-default" href="{HOME}{name}/">
  <link rel="icon" href="{root}assets/favicon.png" type="image/png">
  <link rel="preload" href="{root}assets/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{root}style.css?v=060-native">
</head>
<body class="guide">
  <a class="skip" href="#content">{body(["Skip to content", "Zum Inhalt"])}</a>
  <header class="wrap">
    {mark}
    <div class="languages" role="group" aria-label="{body(["Language", "Sprache"])}">{switch("en")}<span aria-hidden="true">/</span>{switch("de")}</div>
  </header>
  <main class="wrap" id="content">
    <h1>{body(heading)}</h1>
    <p class="lead">{body(description)}</p>
    {items}
  </main>
  <footer class="wrap">
    {mark}
    {" ".join(nav(key) for key in TEXT)}
    <a href="{REPO}">GitHub</a>
  </footer>
</body>
</html>
'''


def generate():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    pages = dict(make(key, lang) for key in TEXT for lang in ("en", "de"))
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap += [f"  <url><loc>{HOME}{url}</loc></url>" for url in ("", "de/", "setup/", "de/setup/", *pages)]
    paths = {key + "index.html": value for key, value in pages.items()}
    paths["sitemap.xml"] = "\n".join(sitemap + ["</urlset>", ""])
    for key, value in paths.items():
        file = ROOT / key
        if check:
            if not file.is_file() or file.read_text(encoding="utf-8") != value:
                sys.exit("Regenerate " + key + " with python3 scripts/render-guides.py")
        else:
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(value, encoding="utf-8")
    print("Public guides verified" if check else "Generated guides and sitemap")


if __name__ == "__main__":
    generate()
