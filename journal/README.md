# Take your journal with you

[Open the fictional example](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html) · [Deutsches Beispiel](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de) · [Get the offline reader](https://bennetkoch.github.io/kontur-mac/#control)

The browser reader, JavaScript module and command-line tool work on a file you choose. They need no Cumulus app, bank connection, model provider or service. The hosted demos use only fictional data.

1. In a personal workspace, choose **Journal** and one account from **Data → Export and backup** on iPhone or **Devices and sync → Data → Backup & export** on Mac (0.6.1 or later). This saves dates, amounts, currencies, categories, types and status with a neutral account alias and no merchant names. In the separate desktop journal, choose **Data → Export transactions → JSON**. Pick the accounts to include. For a workspace export, consider replacing account aliases with neutral labels. Leave merchant names off unless you need them.
2. Download **Cumulus-Reader.html**. Open that local file in a browser, select **Open JSON** and choose the saved journal. Loading a journal is disabled on the hosted page and inside frames.
3. Pick one currency and month. Check which rows were excluded. **Export monthly totals** shows exactly what the JSON download contains. **Close file** clears the displayed data and file selection. It does not erase files on your device.

These files are plaintext. Use a private folder and check which folders sync to the cloud. Even aggregates can reveal an individual purchase. Check the contents before sharing. The reader cannot attest to a file’s origin or completeness. Browser extensions and operating system backups are outside its control. Keep the original statements.

## Review saved responses from other tools

[Try Finanze](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#finanze) · [Try Open Banking Rails](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html#rails)

The two examples use invented data. The file adapters are experimental and were tested against the referenced public formats with synthetic fixtures, without connecting a live installation. They operate on a copy. They cannot contact either service, log in, request a sync or make changes to the source. Never load a backup, a connection bundle or a file containing credentials.

1. For the example, assign one debit to **Purchase** and pick a category. A credit could be a refund or income, so choose its treatment yourself. **Review totals** only counts explicit assignments. Known pending rows are locked.
2. For a file you already hold, download the reader, open it locally, and expand **Review saved files from Finanze or Open Banking Rails**. Select the saved JSON pages of **one** consistent query from a single installation. One object per file or one array of page objects is supported. The adapter cannot prove their origin or detect every inconsistent snapshot.
3. Review one account and currency at a time. Original descriptions are hidden and can be displayed temporarily. Check signs, dates, completeness, duplicates and settlement against the source. An unresolved row stays out of spending.
4. **Save CSV for Cumulus** creates a local import file for Mac and iPhone. On iPhone, choose **Data → Import or restore**. It includes the dates and amounts of all rows of the chosen group, with neutral payee labels. Repeated labels can still reveal patterns. Import it as a new source. Cumulus may flag similar rows for further review. Use a complete month with at least one non-pending row.
5. **Review totals → Save full journal** saves a working copy for this group. **Export monthly totals** only exports the selected month’s summary. These files are plaintext. Closing, reloading or opening a different file discards unsaved decisions. Save each account separately.

### Review similar debits

In either example, choose **Purchase → Coffee** on the café debit and expand **Review similar debits**. Check only the dates you recognise, then apply the selection. **Undo** reverses the last batch before your next assignment. No rule is saved.

A suggestion needs the same account, currency, complete counterparty name and exact debit amount. Each candidate must be the only such debit in its month. The reader excludes pending, previously assigned and transfer-marked rows. A missing counterparty or a truncated name is insufficient. Up to twelve other months are shown per step. A match does not establish that two purchases were for the same purpose.

### Supported responses

| Saved JSON | Accepted subset | Deliberate limits |
| --- | --- | --- |
| [Finanze example](finanze.example.json) | The bare result object of [search_transactions](https://github.com/finanze/finanze/blob/d1ea3ca158f55bb8954fdfbdf10b4205ad3994b2/finanze/infrastructure/mcp/tools/transactions.py#L128-L190) with page, limit and transactions. Account movements only. | Requires an entity ID, account ID, reference, gross amount, fees and withholding. The reader follows the [documented amount direction](https://github.com/finanze/finanze/blob/d1ea3ca158f55bb8954fdfbdf10b4205ad3994b2/finanze/domain/transactions.py#L240-L257) for supported movements and rejects conflicting net amounts. A final full page requires the next page, even if empty. No settlement status is inferred. |
| [Open Banking Rails example](rails.example.json) | The [transactions response](https://github.com/maciejb2k/open-banking-rails/blob/cd3bf6054b54e7eb84fd4405919c70e41dfa2794/lib/api/resources/transactions.rb#L7-L42) with data and pagination. BankTransaction rows only. | Requires the complete numbered page set, a booking date, an account and a unique source ID. Signed and unsigned cents, direction and currency must agree. Manual cash records are outside this profile. |

The reader accepts up to 250 pages, 12,000 rows and 16 MiB in total. It rejects missing pages, repeated identifiers, ambiguous amounts and unsupported currencies. Finanze dates retain the calendar day of the original timestamp. Provider IDs, merchant names, original descriptions and upstream category labels stay out of the generated CSV and journal. Identical labels may be grouped within one CSV. Account numbers in the interface are positional labels for this session.

The original files remain the record of what the providers returned. There is no automatic migration of investment positions, cash records, documents, linked accounts or credentials. The public reader uses independent code for these formats.

### Auf Deutsch

[Finanze testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#finanze) · [Open Banking Rails testen](https://bennetkoch.github.io/kontur-mac/journal/Cumulus-Reader.html?lang=de#rails)

Die Beispiele sind frei erfunden. Ordne etwa eine Belastung als Kauf ein und wähle eine Kategorie. **Summen prüfen** zeigt die Auswirkung. Der heruntergeladene Leser verarbeitet auch bereits gespeicherte JSON-Antworten der oben genannten Formate. Er verbindet sich mit keinem Anbieter. Wähle alle Seiten derselben Abfrage. Prüfe Buchungsstatus, Datum und Betrag anhand der Quelle. **CSV für Cumulus sichern** erstellt pro Gruppe eine Datei mit neutralen Namen für den lokalen Import auf Mac oder iPhone. Speichere die unverschlüsselten Dateien in einem privaten Ordner.

Bei der Café-Abbuchung kannst du **Kauf → Kaffee → Gleiche Abbuchungen prüfen** wählen. Markiere die passenden Daten und bestätige die Auswahl. **Rückgängig** nimmt die letzte Sammelzuordnung zurück, solange du noch keine weitere Zuordnung geändert hast. Der Leser speichert keine Regel.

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

The generated HTML contains the local reader, three synthetic examples and two embedded images. Its Content Security Policy restricts the script and stylesheet to their exact hashes and disables network connections. The build uses only Node.js modules. No package installation is required.

```sh
node --test test.mjs bridge.test.mjs
node build.mjs --check
node build.mjs
```

## Kurz auf Deutsch

Wähle im persönlichen Bereich ab Version 0.6.1 **Journal** und genau ein Konto. Auf dem iPhone findest du die Funktion unter **Daten → Export und Sicherung**, am Mac unter **Geräte und Sync → Daten → Sicherung & Export**. Im separaten Mac-Journal nutze **Daten → Buchungen exportieren → JSON**. Öffne den heruntergeladenen Leser lokal und dann das Journal. Oben kannst du auf Deutsch wechseln. Im Browser werden Monate und Währungen getrennt ausgewertet. Vor dem Speichern der Monatssummen siehst du die vollständige Datei. Sie enthält keine Kontokürzel, Händler oder Kategorien. Beträge können trotzdem einzelne Zahlungen erkennen lassen. Exporte sind unverschlüsselt. Sie sichern ausgewählte Buchungen, keine Zugangsdaten, Belege oder Regeln.
