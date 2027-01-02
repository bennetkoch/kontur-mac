# Cumulus für Mac

[**Zum Open-Source-Projekt**](https://github.com/bennetkoch/cumulus/blob/main/README.de.md) · [iPhone-App](https://github.com/bennetkoch/cumulus/blob/main/docs/development.md#iphone) · [Selbst hosten](https://github.com/bennetkoch/cumulus/blob/main/docs/self-hosting.de.md) · [Hilfe](de/support/) · [Datenschutz](de/privacy/)

**[Für Mac laden ↓](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip)**   ·   [Interaktive Demo](https://bennetkoch.github.io/kontur-mac/de/#demo)   ·   [Agenten-API](https://bennetkoch.github.io/kontur-mac/de/#api)   ·   [English](README.md)

**Was hat es gebracht, seltener Essen zu bestellen?** Frag deinen KI-Agenten. Gib ausgewählte Summen für begrenzte Zeit frei. Der Agent kann sie vergleichen, ein Monatslimit vorschlagen und die Analyse mit deiner Erlaubnis als Dashboard speichern. Cumulus prüft die Ziele anhand deiner Buchungen. Frag später im Chat nach oder sieh selbst nach.

> Setz mir ein Limit von 150 € pro Monat für Lieferdienste. Wie lief es im Oktober?

Im Beispiel waren es im Oktober **213,40 €**. Das sind **63,40 € über dem Limit**. Für November steht noch eine Buchung aus. [Öffne die drei Schritte und vergleiche die Antworten mit den API-Aufrufen.](https://bennetkoch.github.io/kontur-mac/de/#demo)

[API-Beispiele und Werkzeugdefinitionen](api/) · [Lokaler Journal-Leser](journal/)

## Installation

1. [Lade Cumulus-Mac.zip herunter](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip) und öffne das Archiv. Du brauchst dafür kein GitHub-Konto.
2. Beende eine ältere Version mit **⌘Q**. Ziehe **Cumulus.app** im Finder in den Ordner **Programme**.
3. Öffne Cumulus. Oben im Fenster wechselst du mit **EN / DE** die Sprache. Starte mit den Beispieldaten oder importiere unter **Daten** einen eigenen Kontoauszug.

Update von Kontur? Öffne nach der Installation Cumulus. Ändere in manuell eingetragenen MCP-Pfaden nur den App-Ordner zu `Cumulus.app`. Der Programmname am Pfadende bleibt `Kontur`. Das bisherige Journalformat `kontur.journal.v1` bleibt gültig.

Bei bestehendem Plugin nach dem Update erneut **Agenten → Desktop-Plugin → Plugin installieren** wählen und den Client neu starten.

**0.7.1** · 11,0 MB · Apple Silicon (M1 oder neuer) · ab macOS 14 · mit Developer ID signiert und von Apple notarisiert

[Versionshinweise und SHA-256](https://github.com/bennetkoch/kontur-mac/releases/latest) · [Installationshilfe](https://bennetkoch.github.io/kontur-mac/de/#installation)

## Agenten verbinden

Öffne **Agenten → Beispielantwort ansehen**. Das funktioniert ohne KI-Konto. Alternativ kannst du die [Beispiel-App im Browser](https://cumulus.bennetk.com/sample/?lang=de) öffnen.

Im persönlichen Bereich unter **Geräte und Sync → Agenten** findest du das lokale Plug-in und die Einstellungen für kompatible MCP-Clients. Für Codex kannst du bei einer Installation unter `/Applications` folgenden Befehl verwenden.

```sh
codex mcp add cumulus-workspace -- /Applications/Cumulus.app/Contents/MacOS/Kontur --personal
```

Der Zugriff startet gesperrt. Wähle die freigegebenen Auswertungen und die Dauer. Erlaube bei Bedarf getrennt das Lesen und Speichern von Dashboards. Ein Agent kann keine Buchungen ändern oder Zahlungen auslösen. Der bestehende Dateizugriff über `--companion` bleibt lesend.

Aktualisiere vor dem ersten Speichern alle Geräte auf mindestens 0.7.0 und sichere deinen Bereich. Alte Versionen können die neuen Dashboards nicht öffnen. [Anleitung und Berechtigungen](https://github.com/bennetkoch/cumulus/blob/main/docs/agent-boards.de.md)

## Deine Daten mitnehmen

Wähle am Mac **Daten → Buchungen exportieren → JSON**. Lokale Konten erhalten neutrale Namen. Händler sind standardmäßig ausgeblendet. Für Tabellen gibt es CSV. Die Dateien sind unverschlüsselt und können persönliche Ausgaben offenlegen.

[Beispieljournal ansehen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de) oder [Offline-Leser laden](https://bennetkoch.github.io/kontur-mac/de/#control). Die heruntergeladene HTML-Datei öffnet dein JSON lokal. Die Online-Demo kann keine eigenen Dateien öffnen. Vergleiche aufeinanderfolgende Monate, prüfe ausgeschlossene Buchungen und sieh dir vor dem Speichern alle exportierten Summen an.

[Finanze testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#finanze) · [Open Banking Rails testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#rails) · [Unterstützte JSON-Formate](journal/#review-saved-responses-from-other-tools)

[Quelltext und CLI](journal/) · [JSON-Schema](journal/schema.json) · [Fiktiver Export](journal/example.json) · [Monatssummen](journal/month.example.json)

Dieses Repository hält bestehende Download-Links und die Website erreichbar. Mac, iPhone, die API und das Schema für den verschlüsselten Abgleich findest du im [Hauptprojekt](https://github.com/bennetkoch/cumulus). Die iPhone-App kannst du in Xcode bauen. Es gibt noch keinen öffentlichen App-Store-Download. Cumulus Cloud ist noch nicht buchbar.

[Apache-2.0](LICENSE) · [Hinweise](NOTICE) · [Schriften und weitere Rechte](THIRD_PARTY.md)
