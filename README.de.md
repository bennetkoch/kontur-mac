# Kontur für Mac

**[Für Mac laden ↓](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Kontur-Mac.zip)**   ·   [Interaktive Demo](https://bennetkoch.github.io/kontur-mac/?lang=de#demo)   ·   [Agenten-API](https://bennetkoch.github.io/kontur-mac/?lang=de#api)   ·   [English](README.md)

**Wo kannst du 150 € im Monat sparen, ohne auf Reisen zu verzichten?** Kontur verbindet deinen KI-Agenten über eine lokale API mit deinen eigenen Bankdaten. Ein KI-Agent kann dir erklären, warum sich deine Ausgaben verändert haben oder wie du ein Sparziel erreichst. Dafür stellt Kontur über das Model Context Protocol (MCP) acht lokale Werkzeuge mit Lesezugriff bereit.

> Was spare ich, wenn ich höchstens viermal pro Monat bestelle und jede selbst gekochte Mahlzeit 6 € kostet?

Für den Beispielhaushalt ergibt das in den letzten drei Monaten durchschnittlich **106,98 € weniger Ausgaben pro Monat**. [Ändere die Annahmen und sieh dir den API-Aufruf an.](https://bennetkoch.github.io/kontur-mac/?lang=de#demo)

## Installation

1. [Lade Kontur-Mac.zip herunter](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Kontur-Mac.zip) und öffne das Archiv. Du brauchst dafür kein GitHub-Konto.
2. Beende eine ältere Version mit **⌘Q**. Ziehe **Kontur.app** im Finder in den Ordner **Programme**.
3. Öffne Kontur. Oben im Fenster wechselst du mit **EN / DE** die Sprache. Starte mit den Beispieldaten oder importiere unter **Daten** einen eigenen Kontoauszug.

**0.4.1** · 6,3 MB · Apple Silicon (M1 oder neuer) · ab macOS 14 · mit Developer ID signiert und von Apple notarisiert

[Versionshinweise und SHA-256](https://github.com/bennetkoch/kontur-mac/releases/latest) · [Installationshilfe](https://bennetkoch.github.io/kontur-mac/?lang=de#installation)

## Agenten verbinden

Unter **Agenten** findest du die Verbindungseinstellungen für deinen Client. Für Codex mit Kontur im Ordner „Programme“ kannst du diesen Befehl verwenden.

```sh
codex mcp add kontur -- /Applications/Kontur.app/Contents/MacOS/Kontur --companion
```

Bei lokalen Importen kannst du Zusammenfassungen für 15 Minuten freigeben. Dein Agent kann Ausgaben vergleichen, Szenarien berechnen und einen Plan zur Prüfung vorschlagen. Zahlungen sind ausgeschlossen. Dein KI-Client kann freigegebene Ergebnisse an seinen Modellanbieter senden. [Mehr zum Datenschutz.](https://bennetkoch.github.io/kontur-mac/?lang=de#control)

Im Download enthalten sind der lokale Dateiimport und der MCP-Begleiter. Bankanbindungen und gemeinsame Arbeitsbereiche musst du separat einrichten. Bewahre deine Originaldateien auf. Veröffentliche keine privaten Finanzdaten auf GitHub.

Dieses Repository enthält die Download-Seite und die signierten Versionen. Der Quellcode der Mac-App und private Arbeitsbereiche liegen separat.
