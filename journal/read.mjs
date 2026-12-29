import { open } from 'node:fs/promises'
import { MAX_BYTES, parseJournal, analyse, summaryOf } from './journal.mjs'

async function main([file,month,currency,...extra]) {
  if (!file || (month && !currency) || extra.length) {
    console.error('Usage: node read.mjs journal.json [YYYY-MM EUR]')
    return 2
  }
  const f = await open(file,'r')
  let data
  try {
    const st = await f.stat()
    if (!st.isFile() || !st.size || st.size > MAX_BYTES) throw new Error('size')
    const bytes = new Uint8Array(st.size + 1)
    let cursor = 0
    while (cursor < bytes.length) {
      const n = (await f.read(bytes,cursor,bytes.length-cursor,cursor)).bytesRead
      if (!n) break
      cursor += n
    }
    if (cursor !== st.size) throw new Error('size')
    data = analyse(parseJournal(bytes.subarray(0,cursor)))
  } finally { await f.close() }
  const result = data.months.filter(m => m.included && (!month || (m.month === month && m.currency === currency)))
  if (!result.length) throw new Error('empty')
  console.log(JSON.stringify(month ? summaryOf(result[0]) : result.map(summaryOf),null,2))
  return 0
}
try { process.exitCode = await main(process.argv.slice(2)) }
catch (e) {
  const reason = ['date','amount','size','empty','label','format'].includes(e.message) ? e.message : 'file'
  console.error('Cannot read journal ('+reason+'). Check input, currency, period and limits.')
  process.exitCode = 1
}
