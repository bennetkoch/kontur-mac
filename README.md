[![Cumulus for Mac. Agentic Finance. API first. The data is yours.](assets/kontur-mac.png)](https://bennetkoch.github.io/kontur-mac/)

# Cumulus for Mac

[**Open-source project**](https://github.com/bennetkoch/cumulus) · [iPhone app](https://github.com/bennetkoch/cumulus/blob/main/docs/development.md#iphone) · [Self-hosting](https://github.com/bennetkoch/cumulus/blob/main/docs/self-hosting.md) · [Support](support/) · [Privacy](privacy/)

**[Download for Mac ↓](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip)**   ·   [Interactive demo](https://bennetkoch.github.io/kontur-mac/#demo)   ·   [Agent API](https://bennetkoch.github.io/kontur-mac/#api)   ·   [Deutsch](README.de.md)

**You ordered less takeout. Did you actually spend less?** Let an agent compare the categories you choose, suggest a limit and save a dashboard with your permission. Cumulus measures progress against your entries. Check the results here or ask the same question in chat next month.

> Set a €150 monthly limit for deliveries. How did I do in October?

In the example, October deliveries came to **€213.40**, or **€63.40 over the limit**. One November transaction is still pending. [Follow the three questions and inspect each API call.](https://bennetkoch.github.io/kontur-mac/#demo)

[API examples and tool schemas](api/) · [Local journal reader](journal/)

## Install

1. [Download Cumulus-Mac.zip](https://github.com/bennetkoch/kontur-mac/releases/latest/download/Cumulus-Mac.zip) and open the archive. No GitHub login is required.
2. Quit any older version with **⌘Q**. Drag **Cumulus.app** into **Applications**.
3. Open Cumulus. Try the fictional household or import your own statement under **Data**. Use **EN / DE** at the top of the window to switch languages.

Upgrading from Kontur? Open Cumulus after installing. In any manually configured MCP path, change only the app folder to `Cumulus.app`. The executable remains `Kontur`. Existing journal files still use `kontur.journal.v1`.

If you have the desktop plugin, run **Agents → Desktop plugin → Install plugin** again after updating, then restart your client.

**0.7.1** · 11.0 MB · Apple silicon (M1 or later) · macOS 14 or later · Developer ID signed and notarized by Apple

[Release notes and SHA-256](https://github.com/bennetkoch/kontur-mac/releases/latest) · [Installation help](https://bennetkoch.github.io/kontur-mac/#installation)

## Connect an agent

Try **Agents → Preview a sample reply**. No AI account required. You can also [open the sample app in your browser](https://cumulus.bennetk.com/sample/?lang=en).

In your personal workspace, **Devices and sync → Agents** offers a local plugin and instructions for compatible MCP clients. For Codex with Cumulus installed in `/Applications`, run

```sh
codex mcp add cumulus-workspace -- /Applications/Cumulus.app/Contents/MacOS/Kontur --personal
```

Access starts locked. Choose the summaries you want to share and a time limit. Grant dashboard reading and saving separately. An agent cannot edit financial records or send money. Existing file connections using `--companion` stay read-only.

Back up your workspace and update every device to 0.7.0 or later before saving the first dashboard. Older versions can’t read the new format. [See the guide and permissions](https://github.com/bennetkoch/cumulus/blob/main/docs/agent-boards.md)

## Take your data with you

Choose **Data → Export transactions → JSON** on your Mac. Local files use neutral account labels. Merchant names are off by default. CSV is available for spreadsheets. Exports are unencrypted and can reveal personal spending.

[Try the sample journal](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html) or [get the offline reader](https://bennetkoch.github.io/kontur-mac/#control). Open the downloaded HTML file to read your own JSON. The hosted sample never opens your files. Compare adjacent months, check excluded rows and review the exact monthly totals before you save them. No separate service is required.

[Try a Finanze file](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#finanze) · [Try an Open Banking Rails file](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#rails) · [Supported JSON inputs](journal/#review-saved-responses-from-other-tools)

[Reader source and CLI](journal/) · [JSON Schema](journal/schema.json) · [Fictional export](journal/example.json) · [Monthly summary](journal/month.example.json)

This repository keeps existing downloads and website links working. The [main project](https://github.com/bennetkoch/cumulus) includes the native Mac and iPhone apps, API, and encrypted sync schema. You can build the iPhone app in Xcode. Public App Store distribution and managed subscriptions are not yet available.

[Apache-2.0](LICENSE) · [Notices](NOTICE) · [Fonts and other materials](THIRD_PARTY.md)
