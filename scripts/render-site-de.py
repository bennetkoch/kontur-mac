"""Build the German GitHub Pages mirror from index.html, without app dependencies.
After website edits run python3 scripts/render-site-de.py and commit de/index.html.
Use --check for a read-only consistency check. Release details stay on GitHub.
"""
import html
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
out = root / 'de' / 'index.html'
page = (root / 'index.html').read_text(encoding='utf-8')
home = 'https://bennetkoch.github.io/kontur-mac/'
release = 'https://github.com/bennetkoch/kontur-mac/releases/latest'
title = 'Cumulus für Mac – Ausgaben mit KI-Agenten und MCP auswerten'
description = ('Cumulus ist eine Finanz-App für macOS. Teste ein Budget mit einem '
               'fiktiven Haushalt und nutze die lokale, nur lesende MCP-Schnittstelle.')


def localize(page):
    def item(match):
        before, german, after = match.groups()
        return before + after + '>' + html.escape(html.unescape(german), quote=False) + '</'
    page, count = re.subn(r'(<[\w-]+[^<>]*?) data-de="([^"]*)"([^<>]*)>[^<]*</', item, page)
    if count < 30 or ' data-de=' in page:
        raise ValueError('Keep translatable copy in text-only elements')
    page = re.sub(r'aria-label="[^"]*" data-label-de="([^"]*)"', r'aria-label="\1"', page)
    if 'data-label-de=' in page:
        raise ValueError('Check accessible names')
    page = page.replace('<html lang="en">', '<html lang="de">')
    page = re.sub(r'<title>[^<]+</title>', '<title>' + title + '</title>', page)
    for field, value in [('name="description"', description),
                         ('property="og:title"', title),
                         ('property="og:description"', description),
                         ('property="og:url"', home + 'de/'),
                         ('property="og:locale"', 'de_DE'),
                         ('property="og:locale:alternate"', 'en_GB'),
                         ('property="og:image:alt"', 'Cumulus für Mac zeigt den Sparplan eines fiktiven Haushalts.')]:
        page = re.sub('(' + field + r' content=")[^"]*"', r'\g<1>' + value + '"', page)
    page = page.replace('rel="canonical" href="' + home + '"', 'rel="canonical" href="' + home + 'de/"')
    page = page.replace('href="./" aria-current="page"', 'href="../"')
    page = page.replace('href="de/"', 'href="./" aria-current="page"')
    page = re.sub(r'((?:href|src)=")(assets/|style\.css|site\.js|scenarios\.js|journal/|api/)', r'\1../\2', page)
    page = page.replace('assets/en/', 'assets/de/').replace('srcset="assets/', 'srcset="../assets/').replace(', assets/', ', ../assets/')
    page = page.replace('Cumulus sample plan with €162 in potential monthly savings.', 'Beispielplan mit 162 € monatlichem Sparpotenzial.')
    page = page.replace('Overview · Sample data', 'Übersicht · Beispieldaten')
    page = re.sub(r'>€(\d+)(?:\.(\d\d))?<', lambda m: '>' + m[1] + (',' + m[2] if m[2] else '') + ' €<', page)
    page = re.sub(r'(id="(?:journal-demo|show-rails|show-finanze)" href="[^"]+)\?v=', r'\1?lang=de&amp;v=', page)
    # The download link always targets latest. Do not duplicate a stale binary digest.
    page = re.sub(r'<p>Die App ist mit einer Developer ID[^<]+</p>\s*<div class="command"><code id="checksum">.*?</div>',
                  '<p><a href="' + release + '">Aktuelle Version und SHA-256-Prüfsumme auf GitHub prüfen</a></p>', page)
    page = re.sub(r'<p>(?:Version )?\d+\.\d+\.\d+ · [^<]*Apple Silicon[^<]*</p>',
                  '<p>Apple Silicon · macOS 14 oder neuer</p>', page)
    if 'id="checksum"' in page or re.search(r'>[^<>]*\d+\.\d+\.\d+ · ', page):
        raise ValueError('Check the localized link to the current release')
    data = re.search(r'<script type="application/ld\+json">(.+?)</script>', page)[1]
    graph = json.loads(data)
    entry = graph['@graph'][0]
    entry.update({'@id': home + 'de/#page', 'name': title, 'url': home + 'de/', 'inLanguage': 'de'})
    graph['@graph'][1]['description'] = description
    return page.replace(data, json.dumps(graph, ensure_ascii=False, separators=(',', ':')))


rendered = localize(page)
if '--check' in sys.argv:
    if out.read_text(encoding='utf-8') != rendered:
        sys.exit('Regenerate the German landing page with python3 scripts/render-site-de.py')
else:
    out.parent.mkdir(exist_ok=True)
    out.write_text(rendered, encoding='utf-8')
