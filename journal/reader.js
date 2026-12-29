// Bundled with journal.mjs by build.mjs. All text from files uses textContent.
const $ = id => document.getElementById(id)
const hosted = location.protocol !== 'file:'
const canOpen = !hosted && window.self === window.top
const translations = [...document.querySelectorAll('[data-de]')].map(node=>[node,node.textContent,node.dataset.de])
let lang = new URLSearchParams(location.search).get('lang') === 'de' ? 'de' : 'en'
let model, sample, selected, limit = 5, revision = 0, errorCode = ''
const tr = (en,de) => lang === 'en' ? en : de
const locale = () => tr('en-IE','de-DE')
function monthName(m,short=false,withYear=true) {
  return new Date(m+'-01T12:00:00Z').toLocaleDateString(locale(),{month:short?'short':'long',year:withYear?'numeric':undefined,timeZone:'UTC'}).replace(/\.$/,'')
}
function money(amount, signed=false, unit=true,currency=selected?.currency) {
  const sign = amount < 0 ? '−' : signed && amount > 0 ? '+' : ''
  // Keep the last two digits exact even near the safe-integer limit.
  const absolute = BigInt(Math.abs(amount))
  const parts = new Intl.NumberFormat(locale(), {style:unit?'currency':'decimal',currency,
    minimumFractionDigits:2,maximumFractionDigits:2}).formatToParts(absolute/100n)
  return sign + parts.map(p => p.type==='fraction' ? String(absolute%100n).padStart(2,'0') : p.value).join('')
}
const categoryNames = new Map([
  ['takeaway',['Food delivery','Lieferdienste']],['dining',['Dining out','Essen gehen']],
  ['coffee',['Coffee','Kaffee']],['shopping',['Shopping','Einkaufen']],['taxi',['Taxis','Taxifahrten']],
  ['digital',['Digital services','Digitale Dienste']],['sport',['Sports','Sport']],['travel',['Travel','Reisen']],
  ['home',['Housing','Wohnen']],['bills',['Bills','Verträge']],['transit',['Transport','Mobilität']],
  ['groceries',['Groceries','Lebensmittel']],['other',['Other','Sonstiges']],['',['Uncategorised','Ohne Kategorie']]
])
function append(root,tag,label) {
  const el = document.createElement(tag)
  if (label !== undefined) el.textContent = label
  root.append(el)
  return el
}
function pair(root,key,value) {
  const block=append($(root),'div')
  append(block,'dt',key)
  append(block,'dd',value)
}
function option(root,label,value,current) {
  const el = append($(root),'option',label)
  el.value = value
  el.selected = value === current
}
function controls() {
  document.documentElement.lang = lang
  for (const [node,en,de] of translations) node.textContent = tr(en,de)
  for (const l of ['en','de']) $(l).setAttribute('aria-pressed',String(lang===l))
  $('language').setAttribute('aria-label',tr('Language','Sprache'))
  $('load').hidden = !canOpen
  $('pick').disabled = !canOpen
  $('download').hidden = !hosted
  $('reset').hidden = !!sample && !sourceData
  $('forget').hidden = (!model && !sourceData) || sample
  $('info').textContent = hosted ?
    tr('Try the sample here. To open your own journal, download the reader and open the HTML file on your device.',
       'Hier siehst du das Beispiel. Für dein eigenes Journal lade den Leser herunter und öffne die HTML-Datei auf deinem Gerät.') :
    canOpen ? tr('Open a Cumulus JSON export. No account or connection required.',
      'Öffne einen JSON-Export aus Cumulus. Das geht ohne Konto und Internet.') :
    tr('Open the downloaded file in a separate window.','Öffne die geladene Datei in einem eigenen Fenster.')
  const errors = {
    file:tr('The browser could not read this file. Open a local copy in a regular browser window or try another browser.','Der Browser konnte die Datei nicht lesen. Öffne eine lokale Kopie in einem normalen Browserfenster oder nutze einen anderen Browser.'),
    size:tr('Use a non-empty file up to 16 MiB and 50,000 rows.','Nutze eine Datei mit Inhalt, höchstens 16 MiB und 50.000 Zeilen.'),
    amount:tr('Invalid amount or total outside the exact integer range.','Ungültiger Betrag oder Summe außerhalb des präzisen Zahlenbereichs.'),
    date:tr('The journal contains an invalid date.','Das Journal enthält ein ungültiges Datum.'),
    label:tr('Unsupported or ambiguous text in the file.','Unzulässiger oder mehrdeutiger Text in der Datei.'),
    provider:tr('Choose a saved Finanze account query or Open Banking Rails transaction response in JSON.','Wähle eine gespeicherte Finanze-Kontoabfrage oder eine Transaktionsantwort von Open Banking Rails als JSON.'),
    state:tr('Unknown direction, type or status. No rows were imported.','Unbekannte Richtung, Art oder Status. Keine Zeile wurde übernommen.'),
    duplicate:tr('The source contains duplicate fields or rows.','Die Quelle enthält doppelte Felder oder Buchungen.'),
    pages:tr('Check the order and completeness of the pages. A full final Finanze page needs the next page, even if empty.','Prüfe die Reihenfolge und Vollständigkeit der Seiten. Nach einer vollen letzten Finanze-Seite ist die Folgeseite nötig, auch wenn sie leer ist.'),
    bridgeSize:tr('Select up to 250 pages, 12,000 rows and 16 MiB.','Wähle höchstens 250 Seiten, 12.000 Zeilen und 16 MiB.'),
    identity:tr('The account or entry reference is missing. Accounts cannot be grouped safely.','Konto- oder Zeilenkennung fehlt. Die Konten lassen sich nicht sicher trennen.'),
    product:tr('Choose account transactions only. Cash and investment records use other formats.','Wähle nur Kontobuchungen. Bargeld und Anlagen haben eigene Formate.'),
    currency:tr('Unsupported currency. No conversions are performed.','Nicht unterstützte Währung. Es erfolgt keine Umrechnung.'),
    importAmount:tr('Check signs, two-decimal amounts, fees, withholding and net amounts. Nothing has been rounded.','Prüfe Vorzeichen, Nachkommastellen, Gebühren, Abzüge und Nettobeträge. Es wurde nichts gerundet.'),
    format:tr('Choose an original Cumulus journal JSON file (v1).','Wähle ein originales Cumulus-Journal im JSON-Format (v1).')
  }
  $('warning').textContent = errorCode ? errors[errorCode] || errors.format : ''
}
function drawBars(months) {
  const group = $('bars')
  const index = months.indexOf(selected)
  const offset = Math.max(0, Math.min(index-2,months.length-6))
  const range = months.slice(offset,offset+6).reverse()
  // Always include the zero axis. Net refunds draw below it.
  const low = Math.min(0,...range.map(g=>g.net_spending_minor))
  const high = Math.max(0,...range.map(g=>g.net_spending_minor))
  const scale = x => 84-(x-low)/Math.max(1,high-low)*80
  const zero = scale(0)
  $('range').textContent = tr('Observed months · ','Erfasste Monate · ')+selected.currency
  const svgPart = (root,tag,attrs)=>{
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag)
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v))
    root.append(el)
    return el
  }
  for(const g of range){
    const b=append(group,'button')
    b.type='button'
    const title = monthName(g.month)+' · '+(g.included ? money(g.net_spending_minor) : tr('No eligible rows','Keine auswertbaren Zeilen'))
    b.setAttribute('aria-label',monthName(g.month,true,false)+' · '+title)
    b.title=title
    b.setAttribute('aria-current',String(g===selected))
    const chart=svgPart(b,'svg',{viewBox:'0 0 38 88',preserveAspectRatio:'none','aria-hidden':'true'})
    const y=scale(g.net_spending_minor)
    svgPart(chart,'line',{x1:0,x2:38,y1:zero,y2:zero,stroke:'#93a8c5','stroke-width':1})
    if (g.included) svgPart(chart,'rect',{x:6,width:26,y:Math.min(zero,y),height:Math.max(1,Math.abs(y-zero)),rx:3})
    else svgPart(chart,'line',{x1:12,x2:26,y1:40,y2:40,stroke:'#536784','stroke-width':2})
    append(b,'span',monthName(g.month,true,false))
    if (range[0].month.slice(0,4)!==range.at(-1).month.slice(0,4)) append(b,'span',g.month.slice(0,4))
    b.addEventListener('click',()=>{select(g);group.querySelector('[aria-current=true]')?.focus({preventScroll:true})})
  }
}
function drawTable() {
  const g=selected, comparison=g.comparison, tbody=$('categories')
  tbody.replaceChildren()
  $('previous').hidden=$('table').rows[0].cells[3].hidden=!comparison
  $('previous').textContent=comparison ? monthName(comparison.month,true,false) : ''
  $('current').textContent=monthName(g.month,true,false)
  const rows=comparison ? comparison.movements : Array.from(g.categories,([category,after])=>({category,after})).sort((a,b)=>b.after-a.after)
  $('shift').textContent=comparison ? tr('What changed?','Was hat sich verändert?') : tr('Spending by category','Ausgaben nach Kategorie')
  $('basis').textContent = !g.included ? tr('No eligible rows in this month.','Keine auswertbaren Zeilen in diesem Monat.') :
    comparison ? (rows.length ?
      tr('Largest net changes first. Amounts in ','Größte Nettoänderungen zuerst. Beträge in ')+g.currency+'.' :
      tr('No changes by category.','Keine Änderungen pro Kategorie.')) :
      tr('No comparable rows in the previous calendar month. Amounts in ','Keine vergleichbaren Zeilen im vorherigen Kalendermonat. Beträge in ')+g.currency+'.'
  $('table').hidden = !rows.length
  for (const row of rows.slice(0,limit)) {
    const line=append(tbody,'tr'),cell=append(line,'th')
    cell.scope='row'
    const label=categoryNames.get(row.category)
    append(cell,'bdi', label ? tr(...label) : row.category)
    if (comparison) append(line,'td',money(row.before,false,false))
    append(line,'td',money(row.after,false,false))
    if (comparison) append(line,'td',money(row.change,true,false)).className=row.change<0?'down':'up'
  }
  $('expand').hidden = rows.length<=5
  $('expand').dataset.more=String(limit<rows.length)
  $('expand').textContent = limit>=rows.length ? tr('Show fewer','Weniger anzeigen') :
    tr('Show more','Mehr anzeigen')+' ('+limit+'/'+rows.length+')'
}
function draw(){
  controls()
  drawSource()
  $('results').hidden = !model
  for (const id of ['month','currency','bars','categories','value','income','difference','delta','preview','coverage','scope','skipped','calculation','notice','range','counts','previous','current','basis','expand']) $(id).replaceChildren()
  if (!model) return
  const g=selected
  const months=model.months.filter(m=>m.currency===g.currency)
  for (const m of months) option('month',monthName(m.month),m.month,g.month)
  for (const c of new Set(model.months.map(m=>m.currency))) option('currency',c,c,g.currency)
  $('scope').textContent = (sample ? (sourceData ? sourceData.provider+' · ' : '')+tr('Sample data','Beispieldaten') : sourceData ? sourceData.provider+tr(' · Working copy',' · Arbeitskopie') : tr('Local file','Lokale Datei'))+
    ' · '+model.rows+tr(' rows',' Zeilen')+' · '+tr('as of ','Stand ')+model.as_of
  $('value').textContent=g.included ? money(g.net_spending_minor) : '—'
  $('value').classList.toggle('long',$('value').textContent.length>12)
  $('income').textContent=g.included ? money(g.income_minor) : '—'
  $('difference').textContent=g.included ? money(g.difference_minor):'—'
  $('delta').textContent = g.comparison ?
    money(g.comparison.change,true)+tr(' vs ',' ggü. ')+monthName(g.comparison.month) :
    !g.included ? tr('No eligible rows','Keine auswertbaren Zeilen') : tr('No previous month to compare','Kein vergleichbarer Vormonat')
  $('coverage').textContent=tr('Only rows in the file count. Months may be incomplete.','Es zählen nur enthaltene Zeilen. Monate können unvollständig sein.')+
    (model.named ? tr(' Merchant names are present in the source file.','Die Quelldatei enthält Händlerfelder.') : '')
  drawBars(months)
  drawTable()
  const amt=x=>g.included ? money(x) : '—'
  pair('calculation',tr('Purchases','Käufe'),amt(g.purchases_minor))
  pair('calculation',tr('Less refunds','Abzüglich Erstattungen'),amt(-g.refunds_minor))
  pair('calculation',tr('Net spending','Nettoausgaben'),amt(g.net_spending_minor))
  $('counts').textContent=g.included+tr(' included · ',' einbezogen · ')+(g.rows-g.included)+tr(' excluded',' ausgeschlossen')
  for (const [k,en,de] of [
    ['pending','Pending','Vorgemerkt'],['review','Needs review','Zu prüfen'],['ignored','Ignored','Ignoriert'],
    ['transfer','Transfers','Umbuchungen'],['repayment','Repayments','Tilgungen'],['other','Other','Sonstiges'],
    ['invalid_sign','Unexpected sign or zero','Falsches Vorzeichen oder null']
  ]) pair('skipped',tr(en,de),g.excluded[k])
  $('export').hidden=!g.included
  if(g.included) $('preview').textContent=JSON.stringify(summaryOf(g),null,2)+'\n'
  $('notice').textContent=$('scope').textContent+' · '+monthName(g.month)+' · '+$('headline').textContent+' '+$('value').textContent
}
function select(g) {
  selected=g
  limit=5
  for(const detail of document.querySelectorAll('details'))detail.open=false
  draw()
}
function closeFile() {
  revision++
  eraseSource()
  $('pick').value=''
  sample=false
  model=null
  errorCode=''
  select(null)
}
function example() {
  closeFile()
  model=analyse(JSON.parse(atob('{{DEMO}}')))
  sample=true
  select(model.months[0])
}
$('reset').addEventListener('click',()=>{
  if(hosted&&location.hash) history.replaceState(null,'',location.pathname+location.search)
  example()
  $('month').focus()
})
$('forget').addEventListener('click',()=>{closeFile();$('load').focus()})
$('load').addEventListener('click',()=>{if(canOpen)$('pick').click()})
$('currency').addEventListener('change',e=>{
  const options=model.months.filter(m=>m.currency===e.target.value)
  select(options.find(m=>m.month===selected.month)||options[0])
})
$('month').addEventListener('change',e=>select(model.months.find(m=>m.currency===selected.currency&&m.month===e.target.value)))
$('expand').addEventListener('click',()=>{
  limit=$('expand').dataset.more==='true' ? limit+20 : 5
  drawTable()
})
for (const l of ['en','de']) $(l).addEventListener('click',()=>{lang=l;draw()})
$('pick').addEventListener('change',async e=>{
  if(!canOpen)return
  const file=e.target.files[0]
  if (!file) return
  closeFile()
  const ticket=revision
  try {
    if(!file.size || file.size>MAX_BYTES) throw new Error('size')
    const bytes=new Uint8Array(await file.arrayBuffer().catch(()=>{throw new Error('file')}))
    if(ticket!==revision)return
    const data=analyse(parseJournal(bytes))
    model=data
    select(data.months[0])
    $('month').focus()
  } catch (err) {
    if(ticket!==revision)return
    closeFile()
    errorCode=['file','date','size','label','amount'].includes(err.message) ? err.message : 'format'
    draw()
  }
})
$('save').addEventListener('click',()=>{
  if(!selected?.included || !$('export').open)return
  const data=$('preview').textContent
  if(data!==JSON.stringify(summaryOf(selected),null,2)+'\n')return
  finishDownload(data,'cumulus-'+(sample?'sample-':'')+selected.month+'-'+selected.currency+'.json','application/json')
})
addEventListener('pagehide',()=>{if(!sample) closeFile()})
