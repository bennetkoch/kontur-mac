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
const js = "'use strict';\n{\n"+read('journal.mjs').replace(/^export /gm,'')+
  '\n\n'+read('reader.js').replace('{{DEMO}}',()=>sample.toString('base64'))+'\n}'
const css = read('reader.css').replace('{{SKY}}',()=>image('horizon.webp','webp'))
const mark = image('mark.svg','svg+xml')
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw Error('Unsafe inline content')
const fields = {JS:js,CSS:css,JS_HASH:digest(js),CSS_HASH:digest(css),MARK:mark}
const output=read('reader.tmpl').replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>fields[k])
if (/{{[A-Z_]+}}/.test(output)) throw Error('Unresolved reference')
if(process.argv.includes('--check')){
  if(read('Kontur-Reader.html')!==output) throw Error('Rebuild with node build.mjs')
}else writeFileSync(file('Kontur-Reader.html'),output)
console.log('Kontur-Reader.html',Buffer.byteLength(output),'bytes',createHash('sha256').update(output).digest('hex'))
