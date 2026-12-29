import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { parseJournal, analyse, summaryOf } from './journal.mjs'

const file = name => new URL(name,import.meta.url)
const read = name => readFileSync(file(name),'utf8')
const digest = source => createHash('sha256').update(source).digest('base64')
const image = (name,type) => 'data:image/'+type+';base64,'+readFileSync(file('../assets/'+name)).toString('base64')
const sample = readFileSync(file('example.json'))
const demo = analyse(parseJournal(sample))
if (demo.named || demo.rows !== 340 || demo.accounts !== 1 || !/^[\x00-\x7F]+$/.test(sample.toString())) throw Error('Unexpected sample')
if (JSON.stringify(summaryOf(demo.months[0])) !== JSON.stringify(JSON.parse(read('month.example.json')))) throw Error('Check demo totals')
const bridge=read('bridge.mjs').replace(/^import .*$/m,'').replace(/^export /gm,'')
const demoSource=read('review.js')
  .replace('{{FINANZE}}',()=>readFileSync(file('finanze.example.json')).toString('base64'))
  .replace('{{RAILS}}',()=>readFileSync(file('rails.example.json')).toString('base64'))
const js = "'use strict';\n{\n"+read('journal.mjs').replace(/^export /gm,'')+
  '\n'+bridge+'\n'+read('reader.js').replace('{{DEMO}}',()=>sample.toString('base64'))+'\n'+demoSource+'\nexample()\nif(hosted)tryProvider(location.hash.slice(1))\n}'
const css = read('reader.css').replace('{{SKY}}',()=>image('horizon.webp','webp'))
  .replace('{{FIGURES}}',()=> 'data:font/woff2;base64,'+readFileSync(file('../assets/cumulus-figures.woff2')).toString('base64'))
const mark = image('mark.svg','svg+xml')
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw Error('Unsafe inline content')
const fields = {JS:js,CSS:css,JS_HASH:digest(js),CSS_HASH:digest(css),MARK:mark}
const output=read('reader.tmpl').replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>fields[k])
if (/{{[A-Z_]+}}/.test(output)) throw Error('Unresolved reference')
// Keep previous reader bookmarks working, including language, fragment and file access rules.
for (const target of ['Cumulus-Reader.html','Kontur-Reader.html']) {
if(process.argv.includes('--check')){
  if(read(target)!==output) throw Error('Rebuild with node build.mjs')
}else writeFileSync(file(target),output)
}
console.log('Cumulus-Reader.html',Buffer.byteLength(output),'bytes',createHash('sha256').update(output).digest('hex'))
