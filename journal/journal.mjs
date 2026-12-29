// Cumulus Journal v1. Standalone reader, no runtime dependencies.
// The same functions power the offline HTML and the command-line reader.
export const MAX_BYTES = 16 * 1024 * 1024
export const MAX_ROWS = 50000
export const CURRENCIES = 'EUR USD GBP CHF AUD CAD NZD SEK NOK DKK PLN CZK HUF RON BGN TRY INR HKD SGD BRL CNY MXN ZAR THB AED ILS SAR MYR PHP TWD'.split(' ')
const FIELDS = ['date', 'account', 'amount_minor', 'currency', 'category', 'kind', 'status']
const STATUS = new Set(['booked', 'review', 'pending', 'ignored'])
const KINDS = new Set(['purchase', 'refund', 'transfer', 'income', 'repayment', 'other'])

function check(condition, code = 'format') {
  if (!condition) throw new Error(code)
}
function record(obj, keys) {
  return obj !== null && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k))
}
function dateOK(s) {
  if (typeof s !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s) || s.startsWith('0000')) return false
  const d = new Date(s + 'T00:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0,10) === s
}
function label(s, min) {
  return typeof s === 'string' && s.trim().length >= min && s.length <= 1024 &&
    !/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(s) &&
    !/[\ud800-\udfff]/u.test(s)
}
function add(a,b) {
  check(Number.isSafeInteger(a + b), 'amount')
  return a + b
}
function validate(doc) {
  check(record(doc,['schema','as_of','rows']) && doc.schema === 'kontur.journal.v1')
  check(dateOK(doc.as_of), 'date')
  check(Array.isArray(doc.rows) && doc.rows.length > 0)
  check(doc.rows.length <= MAX_ROWS, 'size')
  let count = 3
  for (const row of doc.rows) {
    const named = row != null && Object.hasOwn(row, 'merchant')
    check(record(row, named ? [...FIELDS, 'merchant'] : FIELDS))
    count += named ? 8 : 7
    check(label(row.account,1) && label(row.category,0) && (!named || label(row.merchant,0)), 'label')
    check(CURRENCIES.includes(row.currency))
    check(dateOK(row.date), 'date')
    check(STATUS.has(row.status) && KINDS.has(row.kind))
    check(Number.isSafeInteger(row.amount_minor),'amount')
  }
  return count
}

// Count all keys in the input, including escaped duplicates that JSON.parse
// would silently overwrite. Require integer tokens before numerical conversion.
export function parseJournal(bytes) {
  check(bytes instanceof Uint8Array && bytes.byteLength > 0 && bytes.byteLength <= MAX_BYTES, 'size')
  let doc, raw
  try {
    raw = new TextDecoder('utf-8', {fatal:true}).decode(bytes)
    doc = JSON.parse(raw)
  } catch {throw new Error('format')}
  const expected = validate(doc)
  let keys = 0, amounts = 0
  for (const m of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|(-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/gu)) {
    if (m[1]) keys++
    if (m[2]) {
      check(/^-?[0-9]+$/.test(m[2]), 'amount')
      amounts++
    }
  }
  check(keys === expected && amounts === doc.rows.length)
  return doc
}
function newMonth(currency, month) {
  return {currency, month, rows:0, included:0, purchases_minor:0, refunds_minor:0, income_minor:0,
    excluded:{pending:0,review:0,ignored:0,transfer:0,repayment:0,other:0,invalid_sign:0},
    categories:new Map()}
}
function priorMonth(key) {
  const year = Number(key.slice(0,4)), m = Number(key.slice(-2))
  return m === 1 ? String(year-1).padStart(4,'0')+'-12' : key.slice(0,5)+String(m-1).padStart(2,'0')
}
// Read only observed rows. Transfers and repayments are never counted as
// consumption. Never combine currencies or fill gaps in the calendar with zero.
export function analyse(doc) {
  validate(doc)
  const groups = new Map(), accounts = new Set()
  let named = false
  for (const r of doc.rows) {
    const {currency, status, kind, category, amount_minor:amount} = r
    named ||= Object.hasOwn(r, 'merchant')
    accounts.add(r.account)
    const month = r.date.slice(0,7), id = currency+' '+month
    if (!groups.has(id)) groups.set(id, newMonth(currency, month))
    const g = groups.get(id)
    g.rows++
    if (status !== 'booked') { g.excluded[status]++; continue }
    if (kind === 'transfer' || kind === 'repayment' || kind === 'other') { g.excluded[kind]++; continue }
    if (kind === 'purchase' ? amount >= 0 : amount <= 0) { g.excluded.invalid_sign++; continue }
    g.included++
    if (kind === 'income') { g.income_minor = add(g.income_minor,amount); continue }
    if (kind === 'refund') g.refunds_minor = add(g.refunds_minor,amount)
    else g.purchases_minor = add(g.purchases_minor,-amount)
    g.categories.set(category, add(g.categories.get(category) || 0,-amount))
  }
  const months = Array.from(groups.values()).sort((a,b) => a.currency.localeCompare(b.currency) || b.month.localeCompare(a.month))
  for (const g of months) {
    g.net_spending_minor = add(g.purchases_minor, -g.refunds_minor)
    g.difference_minor = add(g.income_minor, -g.net_spending_minor)
  }
  for (const g of months) {
    const prev = groups.get(g.currency+' '+priorMonth(g.month))
    g.comparison = null
    if (!prev || !g.included || !prev.included) continue
    const change = add(g.net_spending_minor, -prev.net_spending_minor)
    const movements = []
    for (const category of new Set([...prev.categories.keys(), ...g.categories.keys()])) {
      const before = prev.categories.get(category) || 0, after = g.categories.get(category) || 0
      if (before !== after) movements.push({category,before,after,change:add(after,-before)})
    }
    movements.sort((a,b) => Math.abs(b.change)-Math.abs(a.change) || a.category.localeCompare(b.category,'en'))
    g.comparison = {month:prev.month,change, movements}
  }
  return {months,as_of:doc.as_of, named, accounts:accounts.size, rows:doc.rows.length}
}

// Explicit allowlist. No file name, account, category, person, day, merchant,
// quantity per merchant, balance, transaction ID or series of raw transactions.
export function summaryOf(g) {
  check(g.included > 0, 'empty')
  return {schema:'kontur.month.v1', month:g.month, currency:g.currency,
    included_rows:g.included, excluded_rows:g.rows-g.included,
    purchases_minor:g.purchases_minor, refunds_minor:g.refunds_minor,
    net_spending_minor:g.net_spending_minor, income_minor:g.income_minor,
    difference_minor:g.difference_minor}
}
