#!/usr/bin/env python3
"""Build the static dashboard assistant with digests of the reviewed SQL."""
import argparse
from hashlib import sha256
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://cumulus.bennetk.com/"
REPO = "https://github.com/bennetkoch/cumulus"


def generate(lang):
    de = lang == "de"
    root = "../../" if de else "../"
    prefix = root + "setup/"
    home = "de/" if de else ""
    manual = REPO + "/blob/main/docs/self-hosting" + (".de" if de else "") + ".md"

    def t(en, deutsch):
        return deutsch if de else en

    def language(code):
        name = "EN · English" if code == "en" else "DE · Deutsch"
        selected = ' aria-current="page"' if code == lang else ''
        path = root + ("de/" if code == "de" else "") + "setup/"
        return f'<a href="{path}" lang="{code}" hreflang="{code}" aria-label="{name}"{selected}>{code.upper()}</a>'

    def sql(name, en, german):
        file = name + ".sql"
        digest = sha256((ROOT / "setup" / file).read_bytes()).hexdigest()
        return f"""<div class="source" data-file="{file}" data-digest="{digest}">
          <div class="sql-row">
            <button class="solid" data-copy type="button" disabled>{t(en, german)}</button>
            <button class="plain" data-show type="button" aria-expanded="false" aria-controls="view-{name}" disabled>{t("Inspect SQL", "SQL ansehen")}</button>
          </div>
          <div id="view-{name}" hidden>
            <p class="checksum">SHA-256 · {digest}</p>
            <pre tabindex="0" aria-label="{file}"><code></code></pre>
          </div>
          <p class="file-status" role="status"></p>
        </div>"""

    brand = f'<a class="wordmark" href="../"><img src="{root}assets/mark.svg" width="38" height="38" alt="">Cumulus</a>'
    titles = [t("Check your project", "Projekt prüfen"), t("Install the schema", "Schema einrichten"),
              t("Enable email codes", "Anmeldecodes einrichten"), t("Connect your devices", "Geräte verbinden")]
    nav = "\n".join(
        f'<li><button type="button" data-step="{i}" disabled><span>{i + 1}</span>{escape(title)}</button></li>'
        for i, title in enumerate(titles))
    heading = t("Sync on your terms.", "Dein eigener Sync.")
    lead = t("Set up encrypted sync between your Mac and iPhone with your own Supabase project.",
             "Verbinde Mac und iPhone über dein eigenes Supabase-Projekt. Cumulus verschlüsselt deine Daten vor dem Abgleich.")
    back = t("Back", "Zurück")
    token = "{{ .Token }}"
    return f"""<!doctype html>
<html lang="{lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#b3deff">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self'; script-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'">
  <title>{t("Set up your server", "Eigenen Server einrichten")} · Cumulus</title>
  <meta name="description" content="{lead}">
  <link rel="canonical" href="{SITE}{home}setup/">
  <link rel="alternate" hreflang="en" href="{SITE}setup/">
  <link rel="alternate" hreflang="de" href="{SITE}de/setup/">
  <link rel="alternate" hreflang="x-default" href="{SITE}setup/">
  <link rel="icon" href="{root}assets/favicon.png" type="image/png">
  <link rel="preload" href="{root}assets/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{root}style.css?v=060-native">
  <link rel="stylesheet" href="{prefix}guide.css">
  <script src="{prefix}guide.js" defer></script>
</head>
<body class="guide configure">
  <a class="skip" href="#content">{t("Skip to setup", "Zur Einrichtung")}</a>
  <header class="wrap">
    {brand}
    <div class="languages" role="group" aria-label="{t("Language", "Sprache")}">{language("en")}<span aria-hidden="true">/</span>{language("de")}</div>
  </header>
  <main class="wrap" id="content">
    <h1>{heading}</h1>
    <p class="lead">{lead}</p>
    <noscript><p><a href="{manual}">{t("Open the command-line guide", "Anleitung für das Terminal öffnen")}</a></p></noscript>
    <div class="guide-layout" hidden>
      <aside aria-label="{t("Progress", "Fortschritt")}">
        <ol>{nav}</ol>
        <p>{t("Your keys stay with you. This guide never connects to your database.", "Die Schlüssel bleiben bei dir. Diese Seite stellt keine Verbindung zu deiner Datenbank her.")}</p>
        <p><a href="{manual}">{t("Use the command line", "Terminal verwenden")} ↗</a></p>
      </aside>
      <div class="panel">
        <section aria-labelledby="title-0">
          <h2 id="title-0" tabindex="-1">{titles[0]}</h2>
          <p>{t('Use a <strong>new, dedicated project</strong>. Never use one with an app, users or stored files. Cumulus charges nothing for self-hosting. Check your provider’s limits and prices first.', 'Nutze ein <strong>neues, separates Projekt</strong>. Verwende kein Projekt mit einer App, Nutzern oder Dateien. Cumulus berechnet für Self-Hosting nichts. Prüfe zuerst Kosten und Limits deines Anbieters.')}</p>
          <p><a href="https://supabase.com/dashboard/new" target="_blank" rel="noreferrer">{t("Create a project at Supabase", "Projekt bei Supabase anlegen")} ↗</a></p>
          <p>{t("Open SQL Editor in that project. Start a new query, paste the complete check below and choose Run. It checks for existing data and permissions. It makes no changes.", "Öffne dort den SQL Editor. Füge die vollständige Prüfung in eine neue Abfrage ein und wähle Run. Sie prüft auf vorhandene Daten und Rechte und ändert nichts.")}</p>
          {sql("check", "Copy project check", "Projektprüfung kopieren")}
          <fieldset>
            <legend>{t("Which result did Supabase show?", "Welches Ergebnis zeigt Supabase?")}</legend>
            <button class="choice" type="button" data-result="empty" disabled><code>CUMULUS_EMPTY</code><span>{t("New project", "Neues Projekt")}</span></button>
            <button class="choice" type="button" data-result="ready" disabled><code>CUMULUS_READY_V1</code><span>{t("Already installed", "Schon installiert")}</span></button>
            <button class="choice" type="button" data-result="stop">{t("Another result or an error", "Anderes Ergebnis oder Fehler")}</button>
          </fieldset>
          <p id="stop" class="warning" role="alert" hidden>{t("Stop here. Don’t run the installer or change any permissions. Check the selected project. A managed, shared or incompatible instance needs a separate review.", "Hier anhalten. Führe die Einrichtung nicht aus und ändere keine Rechte. Prüfe das gewählte Projekt. Ein verwalteter, gemeinsam genutzter oder inkompatibler Server muss separat geprüft werden.")}</p>
        </section>
        <section aria-labelledby="title-1" hidden>
          <h2 id="title-1" tabindex="-1">{titles[1]}</h2>
          <p>{t("Review the SQL first. It creates the encrypted workspace table, private membership records, row policies and access functions in a single transaction. It defines account deletion for later use. Installing it deletes no accounts.", "Lies zuerst das SQL. Es erstellt die Tabelle für verschlüsselte Bereiche, private Mitgliedschaften, Zugriffsregeln und Funktionen in einer Transaktion. Die Funktion zur Kontolöschung wird angelegt. Die Installation löscht keine Konten.")}</p>
          <label class="agree"><input id="fresh" type="checkbox" autocomplete="off"><span>{t("I checked the project name. It’s a new project with no other app, users or files.", "Ich habe den Projektnamen geprüft. Das Projekt ist neu und enthält keine andere App, Nutzer oder Dateien.")}</span></label>
          {sql("install", "Copy installer", "Einrichtung kopieren")}
          <p>{t("In the same project, run the entire installer as one new query. Then run the first read-only check again in a separate query. Only continue if it returns", "Führe die gesamte Einrichtung im selben Projekt als eine neue Abfrage aus. Wiederhole danach die erste Prüfung als separate Abfrage. Gehe nur weiter, wenn die Prüfung Folgendes liefert")} <code>CUMULUS_READY_V1</code>.</p>
          <div class="sql-row">
            <button type="button" class="plain" id="recheck">{t("Copy check again", "Prüfung erneut kopieren")}</button>
            <button type="button" class="solid" id="installed" disabled>{t("Check returned READY", "Prüfung meldet READY")}</button>
          </div>
          <p class="file-status" id="checked" role="status"></p>
          <pre id="repeat" tabindex="0" aria-label="check.sql" hidden><code></code></pre>
          <p>{t("If the editor warns about a change, inspect it. Never bypass an unexpected warning or retry blindly.", "Prüfe jeden Änderungshinweis im Editor. Übergehe keine unerwartete Warnung und wiederhole die Installation nicht ungeprüft.")}</p>
          <button class="back" type="button" data-back>← {back}</button>
        </section>
        <section aria-labelledby="title-2" hidden>
          <h2 id="title-2" tabindex="-1">{titles[2]}</h2>
          <p>{t("In Supabase Authentication, enable email sign-in and confirmation. In Email Templates, add this code to both Confirm signup and Magic link. Keep the braces.", "Aktiviere in Supabase unter Authentication die Anmeldung und Bestätigung per E-Mail. Füge unter Email Templates den folgenden Code in Confirm signup und Magic link ein. Behalte die geschweiften Klammern.")}</p>
          <div class="token"><code>{token}</code><button class="plain" id="copy-token" type="button">{t("Copy", "Kopieren")}</button></div>
          <p class="file-status" id="token-status" role="status"></p>
          <p>{t("Supabase’s default sender is restricted to your project team and has tight rate limits. For other addresses, set up your own SMTP provider in Supabase. Never add people to your admin team just to let them sign in.", "Der Standardversand von Supabase ist auf das Projektteam beschränkt und stark limitiert. Für andere Adressen brauchst du einen eigenen SMTP-Anbieter in Supabase. Gib niemandem für die Anmeldung Adminrechte.")}</p>
          <p><a href="https://supabase.com/docs/guides/auth/auth-smtp" target="_blank" rel="noreferrer">{t("Email delivery at Supabase", "E-Mail-Versand bei Supabase")} ↗</a></p>
          <div class="sql-row"><button type="button" class="solid" id="email">{t("Connect a device", "Gerät verbinden")}</button><button type="button" class="back" data-back>← {back}</button></div>
        </section>
        <section aria-labelledby="title-3" hidden>
          <h2 id="title-3" tabindex="-1">{titles[3]}</h2>
          <ol class="todo">
            <li>{t("Open Connect or API Keys in your project. Copy the project URL and the publishable key beginning with", "Öffne in deinem Projekt Connect oder API Keys. Kopiere die Projekt-URL und den öffentlichen Schlüssel mit dem Anfang")} <code>sb_publishable_</code>. {t("Never use a database password or administrator key in an app.", "Verwende in der App niemals ein Datenbankpasswort oder einen Admin-Schlüssel.")}</li>
            <li>{t("On Mac open Devices and sync. On iPhone open Data → Sync and account. Choose My server if prompted. Enter both values in the app, tap Test connection and check the full address.", "Öffne auf dem Mac Geräte und Sync. Auf dem iPhone wählst du Daten → Sync und Konto. Wähle Eigener Server, falls die Auswahl erscheint. Gib beide Werte ein, tippe auf Verbindung prüfen und kontrolliere die ganze Adresse.")}</li>
            <li>{t("Confirm your email with the code. Save the recovery key in a password manager. A new email code cannot replace a lost key.", "Bestätige die E-Mail mit dem Code. Speichere den Wiederherstellungsschlüssel im Passwortmanager. Ein neuer E-Mail-Code ersetzt keinen verlorenen Schlüssel.")}</li>
            <li>{t("On the connected device, choose Set up another device → Save setup file. In 0.6.1 or later, open this file on the second device. Verify the address before connecting. You can also enter the settings manually.", "Wähle auf dem verbundenen Gerät Weiteres Gerät einrichten → Einrichtungsdatei sichern. Ab 0.6.1 kannst du die Datei am zweiten Gerät öffnen. Prüfe vor dem Verbinden die Adresse. Du kannst die Einstellungen auch manuell eingeben.")}</li>
            <li>{t("Start with a fictional entry. Sync it, sign in on the second device with the same account, enter the recovery key and compare the entry and revision. Make a separate backup before importing statements.", "Beginne mit einer erfundenen Buchung. Synchronisiere sie, melde dich mit demselben Konto auf Gerät zwei an und gib den Wiederherstellungsschlüssel ein. Vergleiche Buchung und Revision. Sichere deinen Bereich vor dem Import von Auszügen separat.")}</li>
          </ol>
          <p><a href="../support/">{t("Troubleshoot a connection", "Verbindungsprobleme lösen")}</a> · <a href="{REPO}/blob/main/docs/portability.md">{t("Back up and move", "Sichern und umziehen")}</a></p>
          <div class="sql-row"><a class="solid" href="../#installation">{t("Get the app", "Zur App")}</a><button type="button" class="back" data-back>← {back}</button></div>
        </section>
      </div>
    </div>
    <p class="help">{t("Questions?", "Fragen?")} <a href="mailto:cumulus@bennetk.com">cumulus@bennetk.com</a> · {t("Never email us a key, a login code or a bank statement.", "Schicke uns keine Schlüssel, Anmeldecodes oder Kontoauszüge.")}</p>
  </main>
  <footer class="wrap">
    {brand}
    <a href="../support/">{t("Support", "Hilfe")}</a>
    <a href="../privacy/">{t("Privacy", "Datenschutz")}</a>
    <a href="../imprint/">{t("Legal", "Impressum")}</a>
    <a href="{REPO}">GitHub</a>
  </footer>
</body>
</html>
"""


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    for lang in ("en", "de"):
        target = ROOT / ("de" if lang == "de" else "") / "setup" / "index.html"
        page = generate(lang)
        if check:
            if not target.exists() or target.read_text(encoding="utf-8") != page:
                raise SystemExit("Regenerate with python3 scripts/render-setup.py")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(page, encoding="utf-8")
    print("Bilingual setup pages checked" if check else "Bilingual setup pages built")
