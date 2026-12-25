import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { printDiff } from './diff.js'

console.log('== CSV を変える（1クラスの版） ==')
printDiff('before', 'before-csv-changed')

const root = fileURLToPath(new URL('..', import.meta.url))
const vitest = spawnSync(
  'node_modules/.bin/vitest',
  ['run', '--config', 'vitest.broken.config.ts', '--reporter=tap-flat'],
  { cwd: root, encoding: 'utf8' },
)
console.log('そのあとのテスト:')
// TAP の結果の行（ok / not ok）だけを取り出す
const results = vitest.stdout.matchAll(/^(ok|not ok) \d+ - (.+?) # time/gm)
for (const [, status, name] of results) {
  const [, group, title] = String(name).split(' > ')
  console.log(`  ${status === 'ok' ? '成功' : '失敗'} ${group} > ${title}`)
}

console.log('\n== CSV を変える（分けた版） ==')
printDiff('after', 'after-csv-changed')

console.log('\n== 提出のルールを足す（分けた版） ==')
printDiff('after', 'after-submit-changed')

console.log('\n== 提出のルールを足す（動詞で分けた版） ==')
printDiff('too-small', 'too-small-changed')
