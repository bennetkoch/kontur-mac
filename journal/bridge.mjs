// Adapters for deliberately saved JSON responses. There is no HTTP or MCP client here.
// Monetary amounts enter as integer cents or exact decimal tokens. No rounding.
import { MAX_BYTES, CURRENCIES, analyse } from './journal.mjs'

const MAC_CATEGORIES = new Set('home bills groceries transit dining takeaway coffee shopping taxi digital sport travel other'.split(' '))
const LIMIT = 12000
function requireValue(ok,code='format') {
  if (!ok) throw Error(code)
}
const object = o=>!!o && typeof o==='object' && !Array.isArray(o)
const integer = n=>Number.isSafeInteger(n) && n>0
function exactNumber(raw){
  requireValue(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(raw),'amount')
  const value=Number(raw)
  const canonical=raw.includes('.') ? raw.replace(/0+$/,'').replace(/\.$/,'') : raw
  requireValue(String(value)===canonical || (value===0 && canonical==='-0'),'amount')
  return value
}

// Count key tokens in the original document. Object enumeration alone misses
// duplicate fields, including two spellings of the same escaped property.
function decodePage(bytes) {
  let raw,doc
  try{
    raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
    doc=JSON.parse(raw)
  }catch{throw Error('format')}
  requireValue(object(doc)||Array.isArray(doc),'format')
  let n=0
  function count(o,depth=0) {
    requireValue(depth<25,'size')
    if (!o || typeof o!=='object') return
    if(Array.isArray(o)){for(const value of o) count(value,depth+1);return}
    for(const k of Object.keys(o)){
      requireValue(!['__proto__','prototype','constructor'].includes(k))
      n++
      count(o[k],depth+1)
    }
  }
  count(doc)
  for(let i=0;i<raw.length;i++){
    if(raw[i]==='"'){
      const start=i
      while(++i<raw.length && raw[i]!=='"') if(raw[i]==='\\')i++
      requireValue(i-start<=262144,'size')
      let j=i+1
      while(/\s/.test(raw[j]||''))j++
      if(raw[j]===':')n--
    }else if(raw[i]==='-' || /[0-9]/.test(raw[i])){
      const start=i
      while(i+1<raw.length && /[eE+\-.0-9]/.test(raw[i+1]))i++
      requireValue(i-start<36,'amount')
      exactNumber(raw.slice(start,i+1))
    }
  }
  requireValue(n===0,'duplicate')
  return doc
}
function centsOf(value) {
  requireValue(typeof value==='number'||typeof value==='string','amount')
  const parts=/^([0-9]{1,10})(?:\.([0-9]{1,2}))?$/.exec(String(value))
  requireValue(parts,'amount')
  return Number(parts[1])*100 + Number((parts[2]||'').padEnd(2,'0'))
}
function day(value,time=false) {
  requireValue(typeof value==='string','date')
  const iso = value.slice(0,10)
  requireValue(/^20\d\d-\d\d-\d\d$/.test(iso) && Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().slice(0,10)===iso,'date')
  if(value!==iso)requireValue(time && /^T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?$/.test(value.slice(10)),'date')
  return iso
}
function idString(s) {
  requireValue(typeof s==='string' && s.length<=256 && s.trim() && !/[\p{C}\p{Zl}\p{Zp}]/u.test(s),'identity')
  return s
}
function description(str) {
  if(typeof str!=='string')return ''
  return str.slice(0,160).replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').trim()
}
function railsItem(t){
  requireValue(object(t) && t.source_type==='BankTransaction','product')
  requireValue(integer(t.source_id) && integer(t.bank_account_id),'identity')
  requireValue(t.status==='booked'||t.status==='pending','state')
  requireValue(object(t.amount) && object(t.signed_amount) && t.amount.currency===t.signed_amount.currency,'amount')
  const a=t.amount.cents, signed=t.signed_amount.cents
  requireValue(integer(a) && Number.isSafeInteger(signed) &&
    ((t.direction==='debit' && signed===-a) || (t.direction==='credit' && signed===a)),'amount')
  return {identity:String(t.source_id),key:String(t.bank_account_id),date:day(t.booking_date),
    amount:signed,currency:t.amount.currency,sourcePending:t.status==='pending',
    hint:t.counterparty_kind==='self' ? 'internal' : t.direction,
    repeatable:t.direction==='debit' && t.counterparty_kind==='external' && exactPayee(t.counterparty_name),
    label:description(t.counterparty_name || t.title)}
}
function finanzeItem(t){
  requireValue(object(t) && t.product_type==='ACCOUNT','product')
  const key = JSON.stringify([idString(t.entity_id),idString(t.entity_account_id)])
  requireValue(['INFLOW','OUTFLOW','INTEREST','FEE','TRANSFER_IN','TRANSFER_OUT'].includes(t.type),'state')
  // AccountTx carries positive gross amounts. The date is the calendar date
  // recorded by the source, never a conversion through this computer's zone.
  const gross=centsOf(t.amount),fee=centsOf(t.fees),tax=centsOf(t.retentions)
  requireValue(gross>0,'amount')
  const out = ['OUTFLOW','TRANSFER_OUT','FEE'].includes(t.type)
  if(t.type==='FEE'||t.type.startsWith('TRANSFER_'))requireValue(!fee&&!tax,'amount')
  const net = out ? gross+fee+tax : gross-fee-tax
  requireValue(net>0 && (t.net_amount==null || centsOf(t.net_amount)===net),'amount')
  if(t.status!=null)requireValue(['booked','pending'].includes(t.status),'state')
  return {identity:JSON.stringify([idString(t.entity_id),idString(t.ref)]),
    rowID:t.id==null ? null : idString(t.id),key,date:day(t.date,true),amount:out ? -net : net,currency:t.currency,
    sourcePending:t.status==='pending',hint:t.transfer_pair||t.linked_tx||t.type.startsWith('TRANSFER_')?'internal':t.type,
    repeatable:t.type==='OUTFLOW' && !t.transfer_pair && !t.linked_tx && exactPayee(t.counterparty),
    label:description(t.counterparty||t.name)}
}
function pageInfo(doc){
  requireValue(object(doc))
  const keys=Object.keys(doc).sort().join(',')
  if(keys==='data,pagination'){
    const {page,limit,count,pages}=object(doc.pagination)?doc.pagination:{}
    requireValue(integer(count)&&integer(pages)&&integer(page)&&integer(limit)&&pages===Math.ceil(count/limit),'pages')
    return {provider:'Open Banking Rails',page,limit,count,pages,entries:doc.data}
  }
  if(keys==='limit,page,transactions'){
    const {page,limit}=doc
    requireValue(integer(page)&&integer(limit)&&limit<=200,'pages')
    return {provider:'Finanze',page,limit,entries:doc.transactions}
  }
  throw Error('format')
}
export function savedPages(buffers){
  requireValue(Array.isArray(buffers)&&buffers.length>0&&buffers.length<=250,'size')
  let size=0
  const pages=[]
  for(const buf of buffers){
    requireValue(buf instanceof Uint8Array && buf.length && (size+=buf.length)<=MAX_BYTES,'size')
    const payload=decodePage(buf)
    for(const item of Array.isArray(payload)?payload:[payload]){
      requireValue(pages.length<250,'size')
      pages.push(pageInfo(item))
    }
  }
  requireValue(pages.length>0)
  pages.sort((a,b)=>a.page-b.page)
  const first=pages[0],groups=new Map(),seen=new Set(),ids=new Set(),fin=first.provider==='Finanze'
  let count=0
  for(const [i,p] of pages.entries()){
    requireValue(p.provider===first.provider && p.page===i+1 && p.limit===first.limit &&
      p.pages===first.pages && p.count===first.count && Array.isArray(p.entries),'pages')
    const last=i===pages.length-1
    requireValue(p.entries.length<=p.limit && (last || p.entries.length===p.limit),'pages')
    if(fin && last)requireValue(p.entries.length<p.limit,'pages')
    if(!fin)requireValue(p.pages===pages.length && p.entries.length>0,'pages')
    for(const value of p.entries){
      requireValue(++count<=LIMIT,'size')
      const r=fin?finanzeItem(value):railsItem(value)
      requireValue(CURRENCIES.includes(r.currency),'currency')
      requireValue(Math.abs(r.amount)<=999999999999,'amount')
      requireValue(!seen.has(r.identity) && (!r.rowID||!ids.has(r.rowID)),'duplicate')
      seen.add(r.identity)
      if(r.rowID)ids.add(r.rowID)
      const id=JSON.stringify([r.key,r.currency])
      if(!groups.has(id))groups.set(id,{index:groups.size+1,currency:r.currency,rows:[]})
      groups.get(id).rows.push({date:r.date,amount:r.amount,kind:r.sourcePending?'pending':'review',
        pending:r.sourcePending,repeatable:r.repeatable,hint:r.hint,label:r.label,category:'other'})
    }
  }
  requireValue(count && (fin||first.count===count),'pages')
  return {provider:first.provider,count,groups:[...groups.values()]}
}
export function permittedKinds(row){
  if(row.pending)return ['pending']
  return row.amount<0?['review','purchase','transfer','pending']:['review','income','refund','transfer','pending']
}
function validatedRows(group){
  requireValue(integer(group.index)&&CURRENCIES.includes(group.currency)&&Array.isArray(group.rows)&&
    group.rows.length>0&&group.rows.length<=LIMIT)
  for(const r of group.rows){
    day(r.date)
    requireValue(Number.isSafeInteger(r.amount)&&r.amount!==0&&Math.abs(r.amount)<=999999999999,'amount')
    requireValue(permittedKinds(r).includes(r.kind)&&MAC_CATEGORIES.has(r.category),'state')
  }
  return group.rows
}
// An export always represents one selected group and retains no source text.
// Neutral payee numbers only preserve repeated names within this working copy.
export function reviewCSV(group){
  const names=new Map()
  const lines=['date,amount,merchant,currency,category,kind']
  for(const r of validatedRows(group)){
    if(!names.has(r.label))names.set(r.label,names.size+1)
    const merchant=r.label?'Payee '+names.get(r.label):'Unspecified'
    const abs=Math.abs(r.amount)
    const amount=(r.amount<0?'-':'')+Math.floor(abs/100)+'.'+String(abs%100).padStart(2,'0')
    const category=['purchase','refund'].includes(r.kind)?r.category:'other'
    lines.push([r.date,amount,merchant,group.currency,category,r.kind].join(','))
  }
  return lines.join('\r\n')+'\r\n'
}
export function reviewJournal(group,asOf){
  const rows=validatedRows(group).map(r=>{
    const unresolved=r.kind==='review'||r.kind==='pending'
    return {account:'account_'+group.index,date:r.date,amount_minor:r.amount,currency:group.currency,
      status:unresolved?r.kind:'booked',kind:unresolved?'other':r.kind,
      category:['purchase','refund'].includes(r.kind)?r.category:'other'}
  })
  const journal={schema:'kontur.journal.v1',as_of:day(asOf),rows}
  analyse(journal)
  return journal
}


// Purely local hints. Compare the complete counterparty, never a truncated
// title, a normalised spelling, a model output or an exported Payee number.
function exactPayee(value) {
  return typeof value==='string' && value.length>1 && value.length<=160 &&
    value===description(value) && !/^(?:unknown|unspecified|n\/a|unbekannt|-+)$/i.test(value)
}

export function repeatChoices(group,from) {
  const start=group.rows[from]
  if(!start?.repeatable || start.kind!=='purchase' || start.amount>=0 ||
    start.pending || !MAC_CATEGORIES.has(start.category))return []
  const months=new Map()
  group.rows.forEach((row,i)=>{
    if(!row.repeatable || row.hint!==start.hint || row.label!==start.label ||
      row.amount!==start.amount)return
    const month=row.date.slice(0,7)
    months.set(month,months.has(month)?null:i)
  })
  if(months.get(start.date.slice(0,7))!==from)return []
  const candidates=[...months.values()].filter(i=>i!==null && i!==from &&
    !group.rows[i].pending && group.rows[i].kind==='review')
  return candidates.sort((a,b)=>group.rows[b].date.localeCompare(group.rows[a].date)).slice(0,12)
}

export function applyChoices(group,from,requested) {
  const allowed=new Set(repeatChoices(group,from))
  requireValue(Array.isArray(requested) && requested.length && new Set(requested).size===requested.length &&
    requested.every(i=>allowed.has(i)),'state')
  const category=group.rows[from].category
  const edits=requested.map(i=>({row:group.rows[i],was:group.rows[i].category}))
  for(const {row} of edits){
    row.kind='purchase'
    row.category=category
  }
  // Undo is scoped to these choices. Preserve any subsequent manual correction.
  let active=true
  return ()=>{
    if(!active)return
    active=false
    for(const {row,was} of edits){
      if(row.kind==='purchase' && row.category===category){
        row.kind='review'
        row.category=was
      }
    }
  }
}
