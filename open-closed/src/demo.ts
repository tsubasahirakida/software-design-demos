import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { labelOf } from './before-with-training/label.js'
import { summarize } from './before-with-training/monthly-summary.js'
import { printDiff } from './diff.js'

console.log('== switch 版に研修費を足す（before） ==')
printDiff('before', 'before-with-training')
console.log(`研修費の表示名: ${labelOf('training')}`)
console.log(
  `研修費の集計: ${JSON.stringify(summarize([{ category: 'training', amount: 30_000 }]))}`,
)

console.log('\n== 定義を並べた版に研修費を足す（after） ==')
printDiff('after', 'after-with-training')

console.log('\n== 書き忘れを型検査にかける ==')
const root = fileURLToPath(new URL('..', import.meta.url))
const tsc = spawnSync(
  'node_modules/.bin/tsc',
  ['-p', 'tsconfig.broken.json', '--pretty', 'false'],
  { cwd: root, encoding: 'utf8' },
)
process.stdout.write(tsc.stdout)
