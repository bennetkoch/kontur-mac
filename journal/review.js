// File conversion is only offered in a top-level local copy. The visible
// table is always a single account and currency. External labels are opt-in.
let sourceData=null, groupIndex=0, offset=0, inReview=false
const pageSize=12
const kinds={review:['Needs review','Zu prüfen'],pending:['Pending','Vorgemerkt'],purchase:['Purchase','Kauf'],
  transfer:['Transfer','Umbuchung'],refund:['Refund','Erstattung'],income:['Income','Einnahme']}
const hints={internal:['Possible transfer','Mögliche Umbuchung'],credit:['Credit','Gutschrift'],debit:['Debit','Belastung'],
  INFLOW:['Inflow','Eingang'],OUTFLOW:['Outflow','Ausgang'],FEE:['Fee','Gebühr'],INTEREST:['Interest','Zins']}
const groupNow=()=>sourceData.groups[groupIndex]
const accountName=g=>tr('Account ','Konto ')+g.index+' · '+g.currency+' · '+g.rows.length+tr(' rows',' Zeilen')
function createdDate(){
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function eraseSource(){
  lastBatch=null
  sourceData=null
  groupIndex=offset=0
  inReview=false
  $('source-files').value=''
  $('reveal').checked=false
  $('other-files').open=false
  for(const id of ['source-rows','group','src-heading','src-status','slice','src-note','src-warning','range-label'])$(id).replaceChildren()
  $('review-actions').hidden=true
  $('intake').hidden=true
}
function finishDownload(text,name,mime){
  const dataURL=URL.createObjectURL(new Blob([text],{type:mime}))
  const anchor=append(document.body,'a')
  anchor.href=dataURL
  anchor.download=name
  anchor.click()
  anchor.remove()
  setTimeout(()=>URL.revokeObjectURL(dataURL),1500)
}
function updateCount(){
  const g=groupNow()
  const open=g.rows.filter(r=>r.kind==='review').length
  const pending=g.rows.filter(r=>r.kind==='pending').length
  const decided=g.rows.length-open-pending
  $('src-status').textContent=decided+tr(' assigned · ',' zugeordnet · ')+open+tr(' to review · ',' zu prüfen · ')+pending+tr(' pending',' vorgemerkt')
  $('src-view').disabled=decided===0
  const through=createdDate().slice(0,7)
  $('src-csv').disabled=!g.rows.some(r=>r.kind!=='pending' && r.date.slice(0,7)<through)
  $('src-warning').textContent=$('src-csv').disabled?
    tr('Mac import needs a non-pending entry from a closed month.','Für den Mac-Import brauchst du eine nicht vorgemerkte Zeile aus einem abgeschlossenen Monat.'):''
}
function buildChoice(sel,label,key,selectedValue){
  const o=append(sel,'option',label)
  o.value=key
  o.selected=key===selectedValue
}

// The review step never classifies an entry on file open. A user decision on
// a single purchase can be extended to selected, visible rows in this account.
let lastBatch=null
function drawRepeats() {
  if(!sourceData||!inReview)return
  const g=groupNow()
  for(const slot of $('source-rows').querySelectorAll('.repeat-slot')){
    const index=Number(slot.dataset.index),data=g.rows[index]
    const candidates=repeatChoices(g,index)
    const canUndo=lastBatch?.group===g && lastBatch.from===index
    slot.replaceChildren()
    slot.hidden=!canUndo&&!candidates.length
    if(canUndo){
      const bar=append(slot,'div')
      bar.className='repeat-actions'
      const note=append(bar,'span',lastBatch.count+tr(' more assigned',' weitere zugeordnet'))
      note.setAttribute('role','status')
      const undo=append(bar,'button',tr('Undo','Rückgängig'))
      undo.type='button'
      undo.addEventListener('click',()=>{
        lastBatch.undo()
        lastBatch=null
        drawSource()
        $('row-type-'+index).focus({preventScroll:true})
        $('notice').textContent=tr('Assignments undone.','Zuordnungen rückgängig gemacht.')
      })
    }
    if(!candidates.length)continue
    const details=append(slot,'details')
    append(details,'summary',tr('Review similar debits','Gleiche Abbuchungen prüfen')+' ('+candidates.length+')')
    const cat=tr(...categoryNames.get(data.category))
    append(details,'p',tr('Same payee and amount in other months. Check each date against your statement. Apply “','Gleicher Empfänger und Betrag in anderen Monaten. Prüfe die Daten am Kontoauszug. „')+
      cat+tr('” only to confirmed purchases.','“ nur für bestätigte Käufe übernehmen.'))
    const pick=new Set()
    for(const i of candidates){
      const row=g.rows[i],label=append(details,'label')
      const box=append(label,'input')
      box.type='checkbox'
      append(label,'span',row.date)
      append(label,'b',money(row.amount,false,true,g.currency))
      box.addEventListener('change',()=>{
        if(box.checked)pick.add(i)
        else pick.delete(i)
        update()
      })
    }
    const actions=append(details,'div')
    actions.className='repeat-actions'
    const apply=append(actions,'button')
    apply.type='button'
    apply.className='primary'
    const update=()=>{
      apply.disabled=!pick.size
      apply.textContent=tr('Apply to selection','Auswahl übernehmen')+' ('+pick.size+')'
    }
    update()
    apply.addEventListener('click',()=>{
      if(!pick.size || !slot.isConnected || groupNow()!==g || !inReview)return
      const undo=applyChoices(g,index,[...pick])
      lastBatch={group:g,from:index,count:pick.size,undo}
      drawSource()
      $('match-'+index).querySelector('button').focus({preventScroll:true})
    })
  }
}

function drawSource(){
  $('try-sources').hidden=!hosted || !!sourceData
  $('other-files').hidden=!canOpen || !!sourceData
  $('source-files').disabled=!canOpen
  $('intake').hidden=!inReview
  $('review-actions').hidden=!sourceData||inReview
  if(!sourceData || !inReview) return
  $('info').textContent=sample?
    tr('Choose “Purchase” and “Coffee” on the café debit. Then review the two matching months.',
       'Wähle bei der Abbuchung aus dem Café „Kauf“ und „Kaffee“. Prüfe dann die beiden weiteren Monate.'):
    tr('You are working on a local copy. The original stays unchanged.',
       'Du prüfst eine lokale Kopie. Die Originaldatei bleibt unverändert.')
  const g=groupNow(),end=Math.min(offset+pageSize,g.rows.length)
  $('forget').hidden=!!sample
  $('reveal').closest('label').hidden=!!sample
  $('src-heading').textContent=sourceData.provider+(sample ? tr(' · Sample data',' · Beispieldaten') : tr(' · Review a copy',' · Kopie prüfen'))
  $('src-note').textContent=tr('Only assign confirmed entries. Unresolved items stay out of totals. ','Ordne nur bestätigte Buchungen zu. Ungeklärte Zeilen zählen nicht zu den Summen. ')+
    (sourceData.provider==='Finanze'?tr('These results do not establish settlement. Check the date, fees and booking status against your statement.','Hier fehlt der Buchungsnachweis. Prüfe Datum, Gebühren und Status am Kontoauszug.'):
    tr('Pending rows are locked. A credit may be a refund or transfer.','Vorgemerkte Zeilen sind gesperrt. Eine Gutschrift kann eine Erstattung oder Umbuchung sein.'))
  $('group').replaceChildren()
  for(const [i,account] of sourceData.groups.entries())buildChoice($('group'),accountName(account),String(i),String(groupIndex))
  $('source-rows').replaceChildren()
  const dates=g.rows.map(r=>r.date).sort()
  $('range-label').textContent=dates[0]+' – '+dates.at(-1)
  $('slice').textContent=(offset+1)+'–'+end+' / '+g.rows.length
  $('prev-rows').disabled=offset===0
  $('next-rows').disabled=end===g.rows.length
  for(let index=offset;index<end;index++){
    const data=g.rows[index],row=append($('source-rows'),'div')
    row.className='entry'
    const first=append(row,'div')
    append(first,'b',data.date)
    const amount=append(row,'strong',money(data.amount,false,false,g.currency))
    amount.className='number'
    const desc=data.pending?tr(...kinds.pending):tr(...hints[data.hint])
    append(first,'small',desc)
    if((sample||$('reveal').checked) && data.label)append(first,'bdi',data.label)
    const type=append(row,'select')
    type.id='row-type-'+index
    type.setAttribute('aria-label',tr('Treatment for entry ','Art der Buchung ')+(index+1))
    for(const k of permittedKinds(data))buildChoice(type,tr(...kinds[k]),k,data.kind)
    type.disabled=data.pending
    const category=append(row,'select')
    category.setAttribute('aria-label',tr('Category for entry ','Kategorie der Buchung ')+(index+1))
    for(const k of MAC_CATEGORIES)buildChoice(category,tr(...categoryNames.get(k)),k,data.category)
    const update=()=>{
      category.disabled=!['purchase','refund'].includes(data.kind)
      if(category.disabled)category.value=data.category='other'
    }
    update()
    const slot=append(row,'div')
    slot.className='repeat-slot'
    slot.id='match-'+index
    slot.dataset.index=String(index)
    type.addEventListener('change',()=>{
      lastBatch=null
      data.kind=type.value
      update()
      updateCount()
      drawRepeats()
    })
    category.addEventListener('change',()=>{
      lastBatch=null
      data.category=category.value
      drawRepeats()
    })
  }
  updateCount()
  drawRepeats()
}
function reviewFocus(){
  drawSource()
  $('src-heading').focus()
}
$('group').addEventListener('change',()=>{
  groupIndex=Number($('group').value)
  offset=0
  $('reveal').checked=false
  drawSource()
})
$('reveal').addEventListener('change',drawSource)
$('prev-rows').addEventListener('click',()=>{if(offset>=pageSize){offset-=pageSize;reviewFocus()}})
$('next-rows').addEventListener('click',()=>{if(offset+pageSize<groupNow().rows.length){offset+=pageSize;reviewFocus()}})
$('src-csv').addEventListener('click',()=>{
  if((!canOpen&&!sample)|| !inReview || !sourceData || $('src-csv').disabled)return
  const g=groupNow()
  finishDownload(reviewCSV(g),'cumulus-import-'+(sample?'sample-':'')+g.index+'-'+g.currency+'.csv','text/csv;charset=utf-8')
})
$('src-view').addEventListener('click',()=>{
  if((!canOpen&&!sample)|| !inReview || !sourceData || $('src-view').disabled)return
  const output=reviewJournal(groupNow(),createdDate())
  model=analyse(output)
  inReview=false
  $('reveal').checked=false
  $('source-rows').replaceChildren()
  select(model.months.find(m=>m.included)||model.months[0])
  $('month').focus()
})
$('src-back').addEventListener('click',()=>{
  if(!sourceData)return
  model=null
  inReview=true
  select(null)
  $('src-heading').focus()
})
$('src-journal').addEventListener('click',()=>{
  if((!canOpen&&!sample)|| inReview || !sourceData || !model)return
  const g=groupNow(),file=reviewJournal(g,model.as_of)
  finishDownload(JSON.stringify(file,null,2)+'\n','cumulus-journal-'+(sample?'sample-':'')+g.index+'-'+g.currency+'.json','application/json')
})
$('choose-source').addEventListener('click',()=>{if(canOpen)$('source-files').click()})
$('source-files').addEventListener('change',async e=>{
  if(!canOpen)return
  const files=Array.from(e.target.files)
  if(!files.length)return
  closeFile()
  const savedRevision=revision
  try{
    if(files.length>250 || files.some(f=>!f.size) || files.reduce((sum,f)=>sum+f.size,0)>MAX_BYTES)throw Error('bridgeSize')
    const pages=[]
    for(const file of files){
      const buf=await file.arrayBuffer().catch(()=>{throw Error('file')})
      if(revision!==savedRevision)return
      pages.push(new Uint8Array(buf))
    }
    sourceData=savedPages(pages)
    inReview=true
    draw()
    $('src-heading').focus()
  }catch(err){
    if(revision!==savedRevision)return
    closeFile()
    errorCode=({size:'bridgeSize',file:'file',amount:'importAmount',identity:'identity',date:'date',duplicate:'duplicate',pages:'pages',
      state:'state',product:'product',currency:'currency'})[err.message]||'provider'
    $('other-files').open=true
    draw()
  }
})

function tryProvider(key) {
  if (!hosted || !['finanze','rails'].includes(key))return
  const wire=key==='finanze'?'{{FINANZE}}':'{{RAILS}}'
  closeFile()
  sourceData=savedPages([Uint8Array.from(atob(wire),c=>c.charCodeAt(0))])
  sample=true
  inReview=true
  draw()
  $('src-heading').focus({preventScroll:true})
}
for(const provider of ['finanze','rails']) $(provider).addEventListener('click',()=>{
  if(!hosted)return
  history.replaceState(null,'','#'+provider)
  tryProvider(provider)
})
if(hosted)addEventListener('hashchange',()=>{
  const key=location.hash.slice(1)
  if(['finanze','rails'].includes(key))tryProvider(key)
  else example()
})
