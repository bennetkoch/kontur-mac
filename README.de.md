# Cumulus für Mac

[**Zum Open-Source-Projekt**](https://github.com/bennetkoch/cumulus/blob/main/README.de.md) · [iPhone-App](https://github.com/bennetkoch/cumulus/blob/main/docs/development.md#iphone) · [Selbst hosten](https://github.com/bennetkoch/cumulus/blob/main/docs/self-hosting.de.md) · [Hilfe](de/support/) · [Datenschutz](de/privacy/)

**[Für Mac laden ↓](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip)**   ·   [Interaktive Demo](https://bennetkoch.github.io/kontur-mac/?lang=de#demo)   ·   [Agenten-API](https://bennetkoch.github.io/kontur-mac/?lang=de#api)   ·   [English](README.md)

**Wo kannst du 150 € im Monat sparen, ohne auf Reisen zu verzichten?** Cumulus verbindet deinen KI-Agenten über eine lokale API mit deinen eigenen Bankdaten. Ein KI-Agent kann dir erklären, warum sich deine Ausgaben verändert haben oder wie du ein Sparziel erreichst. Dafür stellt Cumulus über das Model Context Protocol (MCP) acht lokale Werkzeuge mit Lesezugriff bereit.

> Was spare ich, wenn ich höchstens viermal pro Monat bestelle und jede selbst gekochte Mahlzeit 6 € kostet?

Für den Beispielhaushalt ergibt das in den letzten drei Monaten durchschnittlich **106,98 € weniger Ausgaben pro Monat**. [Ändere die Annahmen und sieh dir den API-Aufruf an.](https://bennetkoch.github.io/kontur-mac/?lang=de#demo)

[API-Beispiele und Werkzeugdefinitionen](api/) · [Lokaler Journal-Leser](journal/)

## Installation

1. [Lade Cumulus-Mac.zip herunter](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip) und öffne das Archiv. Du brauchst dafür kein GitHub-Konto.
2. Beende eine ältere Version mit **⌘Q**. Ziehe **Cumulus.app** im Finder in den Ordner **Programme**.
3. Öffne Cumulus. Oben im Fenster wechselst du mit **EN / DE** die Sprache. Starte mit den Beispieldaten oder importiere unter **Daten** einen eigenen Kontoauszug.

Update von Kontur? Öffne nach der Installation Cumulus. Ändere in manuell eingetragenen MCP-Pfaden nur den App-Ordner zu `Cumulus.app`. Der Programmname am Pfadende bleibt `Kontur`. Das bisherige Journalformat `kontur.journal.v1` bleibt gültig.

**0.6.0** · 7,5 MB · Apple Silicon (M1 oder neuer) · ab macOS 14 · mit Developer ID signiert und von Apple notarisiert

[Versionshinweise und SHA-256](https://github.com/bennetkoch/kontur-mac/releases/latest) · [Installationshilfe](https://bennetkoch.github.io/kontur-mac/?lang=de#installation)

## Agenten verbinden

Unter **Agenten** findest du die Verbindungseinstellungen für deinen Client. Für Codex mit Cumulus im Ordner „Programme“ kannst du diesen Befehl verwenden.

```sh
codex mcp add kontur -- /Applications/Cumulus.app/Contents/MacOS/Kontur --companion
```

Bei lokalen Importen bestimmst du, welche der acht Werkzeuge der MCP-Begleiter nutzen darf. Drei Werkzeuge und fünf Minuten sind vorausgewählt. Du kannst bis zu 15 Minuten freigeben, die letzten Aufrufe prüfen und die Freigabe jederzeit beenden. Dein Agent kann Ausgaben vergleichen, Szenarien berechnen und einen Plan zur Prüfung vorschlagen. Zahlungen sind ausgeschlossen. Dein KI-Client kann freigegebene Ergebnisse an seinen Modellanbieter senden. [Mehr zum Datenschutz.](https://bennetkoch.github.io/kontur-mac/?lang=de#control)

Im Download enthalten sind der lokale Dateiimport und der MCP-Begleiter. Bankanbindungen und gemeinsame Arbeitsbereiche musst du separat einrichten. Bewahre deine Originaldateien auf. Veröffentliche keine privaten Finanzdaten auf GitHub.

## Deine Daten mitnehmen

Wähle am Mac **Daten → Buchungen exportieren → JSON**. Lokale Konten erhalten neutrale Namen. Händler sind standardmäßig ausgeblendet. Für Tabellen gibt es CSV. Die Dateien sind unverschlüsselt und können persönliche Ausgaben offenlegen.

[Beispieljournal ansehen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de) oder [Offline-Leser laden](https://bennetkoch.github.io/kontur-mac/?lang=de#control). Die heruntergeladene HTML-Datei öffnet dein JSON lokal. Die Online-Demo kann keine eigenen Dateien öffnen. Vergleiche aufeinanderfolgende Monate, prüfe ausgeschlossene Buchungen und sieh dir vor dem Speichern alle exportierten Summen an.

[Finanze testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#finanze) · [Open Banking Rails testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#rails) · [Unterstützte JSON-Formate](journal/#review-saved-responses-from-other-tools)

[Quelltext und CLI](journal/) · [JSON-Schema](journal/schema.json) · [Fiktiver Export](journal/example.json) · [Monatssummen](journal/month.example.json)

Dieses Repository hält bestehende Download-Links und die Website erreichbar. Mac, iPhone, die API und das Schema für den verschlüsselten Abgleich findest du im [Hauptprojekt](https://github.com/bennetkoch/cumulus). Die iPhone-App kannst du in Xcode bauen. Es gibt noch keinen öffentlichen App-Store-Download. Cumulus Cloud ist noch nicht buchbar.
