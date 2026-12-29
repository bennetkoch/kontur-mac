import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { MAX_BYTES, CURRENCIES, parseJournal, analyse, summaryOf } from './journal.mjs'
const path = name => fileURLToPath(new URL(name,import.meta.url))
const sample = read(path('example.json'))
const doc = parseJournal(sample)
const row = {date:'2026-01-01',account:'account_1',category:'home',amount_minor:-5000,currency:'EUR',status:'booked',kind:'purchase'}
const raw = rows=>JSON.stringify({schema:'kontur.journal.v1',as_of:'2026-03-01',rows})
const parse = text=>parseJournal(Buffer.from(text))
const from = rows=>analyse(parse(raw(rows))).months

test('synthetic app export and independently reconciled totals',()=>{
  const data = analyse(doc)
  assert.deepEqual([data.rows,data.accounts,data.named,data.months.length],[340,1,false,6])
  assert.deepEqual(summaryOf(data.months[0]),JSON.parse(read(path('month.example.json'))))
  assert.deepEqual(data.months[0].comparison.movements[0],{category:'travel',before:42750,after:0,change:-42750})
  for(const m of data.months){
    const rows=doc.rows.filter(r=>r.date.startsWith(m.month))
    const net=rows.filter(r=>['purchase','refund'].includes(r.kind)&&r.status==='booked').reduce((s,r)=>s-r.amount_minor,0)
    assert.equal(m.net_spending_minor,net)
    assert.equal(m.rows,m.included+Object.values(m.excluded).reduce((s,x)=>s+x,0))
    assert.equal(net,[...m.categories.values()].reduce((a,b)=>a+b,0))
    if(m.comparison)assert.equal(m.comparison.change,m.comparison.movements.reduce((n,r)=>n+r.change,0))
  }
})
test('every excluded row has exactly one reason',()=>{
  const rows=['review','pending','ignored'].map(status=>({...row,status}))
  rows.push(...['transfer','repayment','other'].map(kind=>({...row,kind})),{...row,amount_minor:500})
  const [m]=from(rows)
  assert.deepEqual(Object.values(m.excluded),Array(7).fill(1))
  assert.equal(m.included,0)
  assert.throws(()=>summaryOf(m),/empty/)
})
test('refunds, income and a negative net amount are separate',()=>{
  const [m]=from([row,{...row,kind:'refund',amount_minor:5010},{...row,kind:'income',amount_minor:12300}])
  assert.equal(m.net_spending_minor,-10)
  assert.equal(m.income_minor,12300)
  assert.equal(m.difference_minor,12310)
})
test('January compares to December across years, no interpolation or FX',()=>{
  const data=from([row,{...row,date:'2025-12-31',amount_minor:-1900},{...row,date:'2025-10-25'},{...row,currency:'USD'}])
  assert.deepEqual(data.map(x=>x.comparison?.change || null),[3100,null,null,null])
  assert.equal(data.at(-1).currency,'USD')
  assert.equal(from([row,{...row,date:'2025-12-31',status:'pending'}])[0].comparison,null)
})
test('month payload is allowlisted even with merchant fields and unusual categories',()=>{
  const [m]=from(['__proto__','constructor','<input>'].map(category=>({...row,category,merchant:'not-for-export',account:'private-label'})))
  assert.equal(m.categories.size,3)
  const summary=summaryOf(m)
  assert.deepEqual(Object.keys(summary).sort(),JSON.parse(read(path('month.schema.json'))).required.sort())
  assert.doesNotMatch(JSON.stringify(summary),/private-label|not-for-export|input|__proto__|constructor|account|merchant|category|2026-01-01/)
  assert.deepEqual(CURRENCIES,JSON.parse(read(path('schema.json'))).properties.rows.items.properties.currency.enum)
})
test('malformed input, invalid Unicode, duplicates and unrecognized keys fail closed',()=>{
  for(const text of ['','[]','null','{}',raw([]),raw([null]),raw([row]).replace('"rows"','"rows":[],"rows"'),
    raw([row]).replace('"amount_minor"','"amoun\\u0074_minor":99,"amount_minor"'),
    raw([row]).replace('"account"','"__proto__":{},"account"')])assert.throws(()=>parse(text))
  assert.throws(()=>parseJournal(Uint8Array.of(0xff,0xfe)))
  for(const change of [{amount_minor:'200'},{category:'\u202E'},{category:'\ud800'},{currency:'JPY'},{kind:'cash'},{status:'unknown'},
    {date:'2026-02-29'},{date:'2026-1-01'},{date:'0000-01-01'},{account:'  '},{merchant:42},{url:'https://example.invalid'}]){
    assert.throws(()=>from([{...row,...change}]))
  }
  assert.equal(from([{...row,date:'2024-02-29',merchant:'test "x":123.5, 😀'}]).length,1)
})
test('fractional tokens, rounded numbers, oversized input and unsafe sums are rejected',()=>{
  for(const s of ['-1.2','9e4','123.0000000000000001','-999999999999999999999'])assert.throws(()=>parse(raw([row]).replace('-5000',s)),/amount/)
  assert.throws(()=>from([row,{...row,amount_minor:-Number.MAX_SAFE_INTEGER}]),/amount/)
  assert.throws(()=>parseJournal(new Uint8Array(MAX_BYTES+1)),/size/)
  assert.throws(()=>analyse({...doc,rows:Array(50001).fill(row)}),/size/)
})
test('CLI emits only exact precomputed monthly totals',()=>{
  const r=spawnSync(process.execPath,[path('read.mjs'),path('example.json'),'2026-11','EUR'])
  assert.equal(r.status,0)
  assert.deepEqual(r.stdout,read(path('month.example.json')))
  const bad=spawnSync(process.execPath,[path('read.mjs'),path('example.json'),'2026-11','USD'])
  assert.equal(bad.status,1)
  assert.equal(bad.stdout.length,0)
  assert(!String(bad.stderr).includes(path('example.json')))
})
