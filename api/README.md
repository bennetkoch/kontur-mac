# Try the local MCP interface

[Agent guide](https://github.com/bennetkoch/cumulus/blob/main/docs/agent-boards.md) · [All 11 tools](dashboard-tools.json) · [Original 8 tools](tools.json) · [Sample board](dashboard.json) · [Deutsch](https://github.com/bennetkoch/cumulus/blob/main/docs/agent-boards.de.md)

The Mac app serves the Model Context Protocol over local stdio. The personal server can store agent dashboards with a separate write grant. Use Mac 0.7.1 or later for current desktop clients. Start with a fictional household and an in-memory dashboard. Run from this directory after installing the Mac app.

```sh
/Applications/Cumulus.app/Contents/MacOS/Kontur --agent-demo < boards.ndjson
```

[The session](boards.ndjson) lists the tools, calls `cashflow_summary`, saves a delivery plan with `publish_dashboard` and reads the measured results using `dashboard_progress`. The process forgets this sample on exit. The desktop and iPhone apps can also preview the [English](dashboard.json) or [German](dashboard-de.json) draft without an MCP connection.

The legacy example below is read-only. [Eight example calls](demo.ndjson) · [Expected takeout result](habit.json)

Download the [signed release](https://github.com/bennetkoch/cumulus/releases/latest) and open the ZIP. With the app in Applications and the current directory set to this folder, run the complete example against the built-in fictional household.

```sh
/Applications/Cumulus.app/Contents/MacOS/Kontur --mcp < demo.ndjson
```

This command uses only sample data. It reads one JSON-RPC message per line. The requests initialize the session, acknowledge initialization, list tools and call all eight. Response 7 contains the takeout scenario. With four orders a month and a €6 replacement meal, the calculated change is 10,698 cents per month in the bundled example. Actual results depend on the input.

Source builds from this revision use June–November 2026 for `--mcp`, so the last three months match [habit.json](habit.json) all year. Mac 0.6.1 (build 14) uses rolling month labels with the same example amounts. The website uses the same fixed dates as the API example.

To compare a trusted build from this revision with the published files, run the following command at the repository root with Node.js 22 or later. It checks all eleven tools, read and write boundaries, the complete structured replies for 143 simulated combinations under both protocol versions, and rejection of invalid requests. Only use a binary you built or verified yourself.

```sh
node tests/integration/mcp.mjs /Applications/Cumulus.app/Contents/MacOS/Kontur
```

With a compatible ChatGPT desktop app installed on macOS, you can also check the client handshake and dashboard writes offline. The optional [desktop check](https://github.com/bennetkoch/cumulus/blob/main/tests/integration/desktop.mjs) uses a temporary profile, sample data and the signed local runtime. It does not start a model turn.

```sh
node tests/integration/desktop.mjs /Applications/Cumulus.app/Contents/MacOS/Kontur
```

With MCP 2026-07-28, `server/discover` and `tools/list` return `ttlMs: 0` and `cacheScope: "private"`. A client should refresh discovery when grants change. Authorizations are checked at each call.

## Choose the data source

| Executable option | When to use it |
| --- | --- |
| `--agent-demo` | Sample data with a temporary dashboard library. |
| `--mcp` | Built-in example household. No personal data. |
| `--personal` | Read approved data and optionally write dashboards in a time-limited Mac session. Start in **Devices and sync → Agents**. |
| `--companion` | The main Mac app’s local import or a separately configured owner profile. Check the source before approving. |

The personal companion cannot choose a server or sign in on your behalf. A local client can impersonate a familiar name. Review data and time limits in the app. The companion never needs a recovery key as a command-line argument.

## Connect your own client

Use **Agents** in Cumulus to set up a client for local imports. The extra three dashboard tools require a personal or sample board session. The `--companion` mode requires a separate approval in the Mac UI. Review the data, tool selection and duration before you approve. A local process does not establish the identity of an AI provider.

| Local tool | Purpose | Initially selected for local imports |
| --- | --- | --- |
| `spending_clusters` | Category totals and purchase frequencies | Yes |
| `explain_changes` | Changes in frequency and cost | Yes |
| `recurring_costs` | Recurring patterns and price changes | Yes |
| `compare_strategies` | Compare plan intensities | No |
| `simulate_habit` | Test a monthly cap and replacement cost | No |
| `simulate_savings` | Test a monthly savings target | No |
| `plan_progress` | Compare an accepted plan with observed spending | No |
| `optimize_routine` | Explore a combination of changes | No |

The initial approval is five minutes. You may choose 15 minutes. During an active local grant, discovery and execution enforce the tool selection. A client may cache the catalog. A cached tool name does not grant access. Recent calls to known tools are visible for that session. The in-memory list holds up to 20 entries with the time, tool and decision. It clears on expiry or revocation. The client or model provider may keep responses already delivered.

The local catalog is distinct from a separately configured shared workspace. These tools cannot initiate bank payments. When all you need is one month of totals, the [journal reader](../journal/) lets you inspect a small file without connecting any agent.
