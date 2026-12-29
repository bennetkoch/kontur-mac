# Try the local MCP interface

[Tool schemas](tools.json) · [Eight example calls](demo.ndjson) · [Expected takeout result](habit.json)

These files describe the standard input and output interface in **Cumulus for Mac 0.6.0**. The API uses the Model Context Protocol over local stdio. It does not need a listening network port.

Download the [signed release](https://github.com/bennetkoch/cumulus/releases/tag/v0.6.0) and open the ZIP. With the app in Applications and the current directory set to this folder, run the complete example against the built-in fictional household.

```sh
/Applications/Cumulus.app/Contents/MacOS/Kontur --mcp < demo.ndjson
```

This command uses only sample data. It reads one JSON-RPC message per line. The requests initialize the session, acknowledge initialization, list tools and call all eight. Response 7 contains the takeout scenario. With four orders a month and a €6 replacement meal, the calculated change is 10,698 cents per month in the bundled example. Actual results depend on the input.

## Choose the data source

| Executable option | When to use it |
| --- | --- |
| `--mcp` | Built-in example household. No personal data. |
| `--personal` | Read a time-limited selection from the personal workspace stored on this Mac. Start in **Devices and sync → Agents**. |
| `--companion` | The main Mac app’s local import or a separately configured owner profile. Check the source before approving. |

The personal companion cannot choose a server or sign in on your behalf. A local client can impersonate a familiar name. Review data and time limits in the app. The companion never needs a recovery key as a command-line argument.

## Connect your own client

Use **Agents** in Cumulus to set up a client for local imports. The `--companion` mode requires a separate approval in the Mac UI. Review the data, tool selection and duration before you approve. A local process does not establish the identity of an AI provider.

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
