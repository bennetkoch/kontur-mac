# Take your journal with you

[Open the fictional example](https://bennetkoch.github.io/kontur-mac/journal/Kontur-Reader.html) · [Deutsches Beispiel](https://bennetkoch.github.io/kontur-mac/journal/Kontur-Reader.html?lang=de) · [Get the offline reader](https://bennetkoch.github.io/kontur-mac/#control)

The browser reader, JavaScript module and command-line tool work on a file you choose. They need no Kontur app, bank connection, model provider or service. The web demo only shows the fictional household.

1. In Kontur for Mac, choose **Data → Export transactions → JSON**. Pick the accounts to include. For a workspace export, consider replacing account aliases with neutral labels. Leave merchant names off unless you need them.
2. Download **Kontur-Reader.html**. Open that local file in a browser, select **Open JSON** and choose the saved journal. Loading a journal is disabled on the hosted page and inside frames.
3. Pick one currency and month. Check which rows were excluded. **Export monthly totals** shows exactly what the JSON download contains. **Close file** clears the displayed data and file selection. It does not erase files on your device.

These files are plaintext. Use a private folder and check which folders sync to the cloud. Even aggregates can reveal an individual purchase. Check the contents before sharing. The reader cannot attest to a file’s origin or completeness. Browser extensions and operating system backups are outside its control. Keep the original statements.

## A small interface

| File | Purpose |
| --- | --- |
| [example.json](example.json) | 340 synthetic rows from the Mac demo, with one neutral account and no merchants |
| [schema.json](schema.json) | JSON Schema 2020-12 for the reader’s transaction journal profile |
| [journal.mjs](journal.mjs) | Local parser, monthly totals, excluded rows and category changes |
| [month.schema.json](month.schema.json) | Documented monthly output, with no account, category, merchant or row identifiers |
| [month.example.json](month.example.json) | Exact totals for November in the example |
| [read.mjs](read.mjs) | Optional dependency-free CLI for Node.js 22 or later |

From this directory, try the example in a terminal. The first command prints one object, the second an array of all periods with eligible rows. Terminal output can be logged.

```sh
node read.mjs example.json 2026-11 EUR
node read.mjs example.json
```

Or use the three functions directly. The parser takes UTF-8 bytes. The analyser keeps category totals in memory, while the output function selects only the fields in the monthly schema.

```js
import { readFile } from 'node:fs/promises'
import { parseJournal, analyse, summaryOf } from './journal.mjs'

const bytes = await readFile('./example.json')
const report = analyse(parseJournal(bytes))
const period = report.months.find(m => m.month === '2026-11' && m.currency === 'EUR')
if (period?.included) console.log(summaryOf(period))
```

## What the numbers mean

- `kontur.journal.v1` is a selected transaction export. It does not restore settings, rules, receipts, access grants or bank connections. Keep files separate. There is no durable row identifier for merging overlapping exports.
- `as_of` is the date of the snapshot. Each row has its own calendar date. Neither proves a full month of coverage. An account alias only has meaning inside its file.
- `amount_minor` is a signed integer in hundredths for the supported currencies. An expense of €12.34 is −1234. Purchases count as positive spending and refunds reduce spending in the month they occur. Income is separate. Difference equals income minus net spending.
- Only booked purchases with negative amounts and booked income or refunds with positive amounts enter the calculation. Each remaining row gets one exclusion reason. Pending, review and ignored rows are checked before transfer, repayment, other and unexpected signs. Loan movements and transfers are outside this spending view.
- The reader compares observed adjacent calendar months within the same currency. Gaps and months with no eligible rows have no comparison. A category absent from an otherwise eligible month contributes zero to that category. Changes are sorted by absolute amount. No exchange rates or extrapolation are applied.
- The profile accepts up to 16 MiB, 50,000 rows and 1,024 UTF-16 units per label. The runtime checks valid dates, nonblank account labels, permitted currencies, control characters, duplicate keys and integer notation in addition to the schema. It refuses amounts and totals outside JavaScript’s safe integer range. JSON is the supported input. Use CSV in a spreadsheet.

## Verify or rebuild

The generated HTML contains the local reader, its example and two embedded images. Its Content Security Policy restricts the script and stylesheet to their exact hashes and disables network connections. The build uses only Node.js modules. No package installation is required.

```sh
node --test test.mjs
node build.mjs --check
node build.mjs
```

## Kurz auf Deutsch

Wähle am Mac **Daten → Buchungen exportieren → JSON**. Öffne den heruntergeladenen Leser lokal und dann das Journal. Oben kannst du auf Deutsch wechseln. Im Browser werden Monate und Währungen getrennt ausgewertet. Vor dem Speichern der Monatssummen siehst du die vollständige Datei. Sie enthält keine Kontokürzel, Händler oder Kategorien. Beträge können trotzdem einzelne Zahlungen erkennen lassen. Exporte sind unverschlüsselt. Sie sichern ausgewählte Buchungen, keine Zugangsdaten, Belege oder Regeln.
