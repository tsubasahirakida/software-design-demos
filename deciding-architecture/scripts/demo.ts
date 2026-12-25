import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { measure } from '../checks/scenario.js'

const adrDir = join(import.meta.dirname, '../docs/adr')

console.log('== ADR と、守っている検査 ==')
for (const file of readdirSync(adrDir).sort()) {
  if (!/^\d{4}-/.test(file)) continue
  const text = readFileSync(join(adrDir, file), 'utf8')
  console.log(text.match(/^# (.+)$/m)?.[1])
  console.log(`  検査: ${text.match(/^検査: (.+)$/m)?.[1]}`)
}

console.log('\n== 1回の操作で実行した SELECT の数 ==')
console.log('過去の申請  提出  上長の承認  経理の承認')
for (const past of [0, 10, 100]) {
  const { submit, approve, accounting } = await measure(past, 100_000)
  console.log(
    [
      `${past}件`.padStart(8),
      String(submit.length).padStart(6),
      String(approve.length).padStart(10),
      String(accounting.length).padStart(10),
    ].join('  '),
  )
}

console.log('\n== 承認で実行した SELECT（過去の申請 0件） ==')
for (const sql of (await measure(0)).approve) {
  // 埋め込まれた値は毎回変わるので、? に戻して表示する
  console.log(sql.replace(/'[^']*'/g, '?'))
}
