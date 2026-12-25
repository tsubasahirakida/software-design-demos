import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { setup } from './abstract-factory/approve.js'
import { production } from './abstract-factory/function-version.js'
import { aReport } from './builder/report-builder.js'
import { ExpenseItem } from './factory-function/expense-item.js'
import { TemplateReport } from './prototype/copy.js'

console.log('== ファクトリ関数：確認を通ったものだけが作られる ==')
for (const amount of [12_000, 0]) {
  const item = ExpenseItem.create({
    date: '2026-12-01',
    category: 'lodging',
    amount,
    memo: '',
  })
  console.log(`${amount} 円: ${item.ok ? '作成' : item.error}`)
}

console.log('\n== Abstract Factory：本番の組 ==')
const app = setup(production((line) => console.log(line)))
app.store.save({ id: '1', applicantId: 'sato', status: 'submitted' })
app.approve('1', 'suzuki')

console.log('\n== クラスの版と関数の版の大きさ ==')
for (const pattern of ['factory-method', 'abstract-factory']) {
  for (const version of ['class-version', 'function-version']) {
    const source = readFileSync(
      new URL(`./${pattern}/${version}.ts`, import.meta.url),
      'utf8',
    )
    const lines = source
      .split('\n')
      .filter(
        (line) => line.trim() !== '' && !line.trim().startsWith('//'),
      ).length
    const classes = source.match(/^(export )?(abstract )?class /gm)?.length
    console.log(
      `${pattern}/${version}.ts: ${lines} 行、class ${classes ?? 0} 個`,
    )
  }
}

console.log('\n== Builder：テスト用の申請 ==')
const report = aReport()
  .by('tanaka')
  .withItem({ amount: 120_000 })
  .submitted()
  .build()
console.log(
  `${report.applicantId} / ${report.status} / ${report.items[0]?.amount} 円`,
)

console.log('\n== Prototype：structuredClone ==')
const template = new TemplateReport([
  { date: '2026-11-01', amount: 1200, memo: '' },
])
const copied = structuredClone(template)
console.log(`元の合計: ${template.total()}`)
console.log(`写しに total メソッドがあるか: ${'total' in copied}`)

console.log('\n== Singleton：テストの順番を変える ==')
function runSingletonTest(label: string, args: string[]) {
  const result = spawnSync(
    'npx',
    ['vitest', 'run', 'src/singleton/before', '--reporter=verbose', ...args],
    { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } },
  )
  console.log(`-- ${label} --`)
  for (const line of result.stdout.split('\n')) {
    const text = line.trim()
    // テストの結果の行と、失敗の理由の行だけを出す。ファイル名と時間は省く
    if (/^[✓×→]/.test(text)) {
      console.log(text.replace(/src\/.*?> .*?> /, '').replace(/ \d+ms$/, ''))
    }
  }
}
runSingletonTest('書いた順', [])
runSingletonTest('順番を入れ替える（--sequence.shuffle --sequence.seed=3）', [
  '--sequence.shuffle',
  '--sequence.seed=3',
])
