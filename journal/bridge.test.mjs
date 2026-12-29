import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { savedPages, reviewJournal, reviewCSV, permittedKinds, repeatChoices, applyChoices } from './bridge.mjs'
import { analyse, summaryOf } from './journal.mjs'

const file=name=>JSON.parse(readFileSync(new URL(name+'.example.json',import.meta.url)))
const bytes=o=>Buffer.from(JSON.stringify(o))
const convert=(...args)=>savedPages(args.map(bytes))
function rails(changes={}) {
  const data=file('rails')
  data.pagination.count=data.data.length=3
  Object.assign(data.data[1],changes)
  return data
}
function finanze(changes={}) {
  const data=file('finanze')
  data.transactions.length=3
  Object.assign(data.transactions[0],changes)
  return data
}
test('Rails checks both amounts and preserves pending items',()=>{
  const a=convert(rails())
  assert.equal(a.provider,'Open Banking Rails')
  const g=a.groups[0]
  assert.deepEqual(g.rows.map(r=>[r.amount,r.kind]),[[-1495,'pending'],[-890,'review'],[189000,'review']])
  assert.deepEqual(permittedKinds(g.rows[0]),['pending'])
  g.rows[0].kind='purchase'
  assert.throws(()=>reviewCSV(g),/state/)
  for (const change of [{direction:'credit'},{status:'open'},{amount:{currency:'USD',cents:890}},
    {signed_amount:{currency:'EUR',cents:-889}},{booking_date:null},{bank_account_id:null},
    {source_type:'ManualTransaction'},{source_id:1}])assert.throws(()=>convert(rails(change)))
})
test('Finanze uses positive gross, fees, withholding and source calendar day',()=>{
  const a=convert(finanze())
  assert.equal(a.provider,'Finanze')
  assert.deepEqual(a.groups[0].rows.map(r=>r.amount),[-1126,-2000,468])
  assert(a.groups[0].rows.every(r=>r.kind==='review'))
  assert.equal(a.groups[0].rows.at(-1).date,'2026-11-01')
  for(const change of [{product_type:'FUND'},{amount:4.001},{fees:-1},{amount:0},{amount:'5,30'},
    {amount:null},{net_amount:1},{fees:null},{entity_account_id:null},{type:'BUY'},{ref:'EXP-1'},
    {date:'2026-11-21T36:00:00'},{currency:'JPY'},{linked_tx:'id',type:'TRANSFER_IN',fees:1}]){
    assert.throws(()=>convert(finanze(change)))
  }
})
test('page continuity, provider boundaries and duplicate IDs',()=>{
  const t=rails()
  const parts=[1,2].map(page=>({data:page===1?t.data.slice(0,2):t.data.slice(2),pagination:{page,limit:2,pages:2,count:3}}))
  assert.equal(convert(...parts.reverse()).count,3)
  assert.throws(()=>convert(parts[1]),/pages/)
  assert.throws(()=>convert(parts[0]),/pages/)
  assert.throws(()=>convert(parts[0],parts[0]),/pages/)
  assert.throws(()=>convert(rails(),finanze()),/pages/)
  const f=finanze()
  f.limit=3
  assert.throws(()=>convert(f),/pages/)
  assert.equal(convert([f,{page:2,limit:3,transactions:[]}]).count,3)
  const s=finanze({id:'test-id'})
  s.transactions[1].id='test-id'
  assert.throws(()=>convert(s),/duplicate/)
})
test('suspicious keys, malformed documents and lossy amounts are rejected',()=>{
  const data=JSON.stringify(finanze())
  for(const text of [data.replace('"page"', '"page":3,"p\\u0061ge"'),data.replace('11.06','11.0600000000000000009'),
    data.replace('11.06','1.106e1'),data.replace('"name"', '"__proto__":{},"name"'),'[]','[{}]','{"data":42}','null']){
    assert.throws(()=>savedPages([Buffer.from(text)]))
  }
  assert.throws(()=>savedPages([Buffer.alloc(16*1024*1024+1)]))
  assert.throws(()=>convert({schema:'kontur.journal.v1',as_of:'2026-01-01',rows:[]}))
})
test('one file per account and currency, preview is distinct from acceptance',()=>{
  const groups=convert(finanze({currency:'USD'})).groups
  assert.equal(groups.length,2)
  assert.equal(convert(rails({bank_account_id:99})).groups.length,2)
  const g=convert(rails()).groups[0]
  const before=reviewJournal(g,'2026-12-01')
  assert.equal(analyse(before).months[0].included,0)
  g.rows[1].kind='purchase'
  g.rows[1].category='coffee'
  g.rows[2].kind='income'
  const after=reviewJournal(g,'2026-12-01')
  const m=summaryOf(analyse(after).months[0])
  assert.equal(m.excluded_rows,1)
  assert.equal(m.difference_minor,188110)
  assert.doesNotMatch(JSON.stringify(after),/title|merchant|cafe|source_id|entity_id/)
  assert.equal(before.rows[1].status,'review')
})
test('no provider text, IDs, formulas or hidden fields in generated files',()=>{
  const g=convert(finanze({name:'=2+5\n@demo-alias',iban:'PRIVATE',ref:'PRIVATE-1',memo:'<script>'})).groups[0]
  g.rows[0].kind='purchase'
  g.rows[0].category='coffee'
  const csv=reviewCSV(g)
  assert.match(csv,/2026-11-21,-11\.26,Payee 1,EUR,coffee,purchase\r\n/)
  assert.doesNotMatch(csv,/PRIVATE|EXP-|@|<script>|=2|name|[A-F0-9]{8}-|interest|transfer/i)
  g.rows[0].kind='income'
  assert.throws(()=>reviewCSV(g))
  g.rows[0].kind='review'
  g.rows[0].category='=2+5'
  assert.throws(()=>reviewCSV(g))
})
test('repeat previews require individual choices and do not persist counterparty names',()=>{
  for(const provider of ['finanze','rails']){
    const g=convert(file(provider)).groups[0], from=provider==='rails'?1:0
    assert.deepEqual(repeatChoices(g,from),[])
    Object.assign(g.rows[from],{kind:'purchase',category:'coffee'})
    const snapshot=reviewCSV(g)
    assert.deepEqual(repeatChoices(g,from),[3,4])
    assert.equal(reviewCSV(g),snapshot)
    for(const invalid of [[],[from],[3,3],[3,20],[3,2]])assert.throws(()=>applyChoices(g,from,invalid),/state/)
    assert.equal(reviewCSV(g),snapshot)
    const undo=applyChoices(g,from,[4])
    assert.equal(g.rows[4].category,'coffee')
    assert.equal(g.rows[3].kind,'review')
    assert.deepEqual(repeatChoices(g,from),[3])
    assert.throws(()=>applyChoices(g,from,[3,4]),/state/)
    assert.doesNotMatch(JSON.stringify(reviewJournal(g,'2026-12-01'))+reviewCSV(g),/Fictional|counterparty|repeatable/)
    undo()
    assert.equal(reviewCSV(g),snapshot)
    const revert=applyChoices(g,from,[3,4])
    g.rows[4].category='sport'
    revert()
    assert.equal(g.rows[4].category,'sport')
    assert.equal(g.rows[3].kind,'review')
    assert.equal(g.rows[from].kind,'purchase')
  }
})
test('duplicate months, transfers, pending debits, imprecise and ambiguous names never become suggestions',()=>{
  const variants=[
    {counterparty:null},{counterparty:'Fictional cafe '},{counterparty:'Fictional Cafe'},
    {counterparty:'Fictional\u200ecafe'},{status:'pending'},{linked_tx:'other'},
    {transfer_pair:{other:true}},{type:'INFLOW'},{entity_account_id:'elsewhere'},
    {date:'2026-11-02'},{currency:'USD'},{fees:0.21},
  ]
  for(const change of variants){
    const doc=file('finanze')
    Object.assign(doc.transactions[3],change)
    const g=convert(doc).groups[0]
    g.rows[0].kind='purchase'
    assert.deepEqual(repeatChoices(g,0).map(i=>g.rows[i].date),change.date?[]:['2026-09-21'])
  }
  const doc=file('rails')
  doc.data[3].counterparty_kind='self'
  doc.data[4].counterparty_kind='unknown'
  const g=convert(doc).groups[0]
  g.rows[1].kind='purchase'
  assert.deepEqual(repeatChoices(g,1),[])
  const f=file('finanze')
  for(const m of f.transactions)m.counterparty='a'.repeat(180)
  const g2=convert(f).groups[0]
  g2.rows[0].kind='purchase'
  assert.deepEqual(repeatChoices(g2,0),[])
})
test('repeat list only offers twelve inspectable months at a time',()=>{
  const doc=file('rails')
  for(let i=0;i<18;i++)doc.data.push({...doc.data[1],source_id:20+i,booking_date:new Date(Date.UTC(2023,i,12)).toISOString().slice(0,10)})
  doc.pagination.count=doc.data.length
  doc.pagination.limit=50
  const g=convert(doc).groups[0]
  g.rows[1].kind='purchase'
  const first=repeatChoices(g,1)
  assert.equal(first.length,12)
  assert.throws(()=>applyChoices(g,1,[5]),/state/)
  applyChoices(g,1,first)
  assert.equal(repeatChoices(g,1).length,8)
})
