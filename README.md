[![Cumulus for Mac. Agentic Finance. API first. The data is yours.](assets/kontur-mac.png)](https://bennetkoch.github.io/kontur-mac/)

# Cumulus for Mac

[**Open-source project**](https://github.com/bennetkoch/cumulus) · [iPhone app](https://github.com/bennetkoch/cumulus/blob/main/docs/development.md#iphone) · [Self-hosting](https://github.com/bennetkoch/cumulus/blob/main/docs/self-hosting.md) · [Support](support/) · [Privacy](privacy/)

**[Download for Mac ↓](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip)**   ·   [Interactive demo](https://bennetkoch.github.io/kontur-mac/#demo)   ·   [Agent API](https://bennetkoch.github.io/kontur-mac/#api)   ·   [Deutsch](README.de.md)

**Where could you save €150 a month without giving up travel?** Cumulus brings your own bank data to your AI agent through a local API. Ask an agent how your spending changed or what it would take to save more. Cumulus runs the calculations on your Mac through eight read-only tools for the Model Context Protocol (MCP).

> What would I save if I ordered in four times a month and spent €6 on each meal I cooked instead?

With the sample household, the last three months work out to **€106.98 less per month** on average. [Change the assumptions and inspect the API call.](https://bennetkoch.github.io/kontur-mac/#demo)

[API examples and tool schemas](api/) · [Local journal reader](journal/)

## Install

1. [Download Cumulus-Mac.zip](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip) and open the archive. No GitHub login is required.
2. Quit any older version with **⌘Q**. Drag **Cumulus.app** into **Applications**.
3. Open Cumulus. Try the fictional household or import your own statement under **Data**. Use **EN / DE** at the top of the window to switch languages.

Upgrading from Kontur? Open Cumulus after installing. In any manually configured MCP path, change only the app folder to `Cumulus.app`. The executable remains `Kontur`. Existing journal files still use `kontur.journal.v1`.

**0.6.1** · 7.6 MB · Apple silicon (M1 or later) · macOS 14 or later · Developer ID signed and notarized by Apple

[Release notes and SHA-256](https://github.com/bennetkoch/kontur-mac/releases/latest) · [Installation help](https://bennetkoch.github.io/kontur-mac/#installation)

## Connect an agent

Open **Agents** in Cumulus and choose **Connect agent** for your client’s settings. For Codex with Cumulus installed in `/Applications`, run

```sh
codex mcp add kontur -- /Applications/Cumulus.app/Contents/MacOS/Kontur --companion
```

For your imported data, choose which of eight read-only tools the local companion may use. The approval starts with three tools and five minutes selected. You can allow 15 minutes instead, review recent calls or stop access early. The agent can compare spending, test a plan and propose changes for review. It cannot make payments. Your AI client may forward approved results to its model provider. [Read about permissions.](https://bennetkoch.github.io/kontur-mac/#control)

The app includes local imports and the MCP companion. Bank connections and shared workspaces require separate setup. Keep your original files and avoid sharing personal financial data on GitHub.

## Take your data with you

Choose **Data → Export transactions → JSON** on your Mac. Local files use neutral account labels. Merchant names are off by default. CSV is available for spreadsheets. Exports are unencrypted and can reveal personal spending.

[Try the sample journal](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html) or [get the offline reader](https://bennetkoch.github.io/kontur-mac/#control). Open the downloaded HTML file to read your own JSON. The hosted sample never opens your files. Compare adjacent months, check excluded rows and review the exact monthly totals before you save them. No separate service is required.

[Try a Finanze file](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#finanze) · [Try an Open Banking Rails file](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#rails) · [Supported JSON inputs](journal/#review-saved-responses-from-other-tools)

[Reader source and CLI](journal/) · [JSON Schema](journal/schema.json) · [Fictional export](journal/example.json) · [Monthly summary](journal/month.example.json)

This repository keeps existing downloads and website links working. The [main project](https://github.com/bennetkoch/cumulus) includes the native Mac and iPhone apps, API, and encrypted sync schema. You can build the iPhone app in Xcode. Public App Store distribution and managed subscriptions are not yet available.
