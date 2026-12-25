import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  ChatNotifier,
  SmsNotifier,
  type Delivery,
} from './lsp/before/notifier.js'
import { violations } from './lsp/notifier-contract.js'
import { afterSubjects, typesOnlySubjects } from './lsp/subjects.js'

console.log('== before：send を直接呼ぶと、実装ごとに起きることが違う ==')
const outbox: Delivery[] = []
const empty = new Map<string, string>()
new ChatNotifier(empty, outbox).send('sato', '承認されました')
console.log(`Chat: 例外なし、届いた件数 ${outbox.length}`)
try {
  new SmsNotifier(new Map([['sato', 'number-of-sato']]), outbox).send(
    'sato',
    '承認されました。'.repeat(20),
  )
} catch (error) {
  console.log(`Sms: 例外「${(error as Error).message}」`)
}

for (const [title, subjects] of [
  ['型だけ合わせた版に、約束の検査をかける', typesOnlySubjects],
  ['直した版', afterSubjects],
] as const) {
  console.log(`\n== ${title} ==`)
  for (const [name, create] of subjects) {
    const broken = violations(create)
    console.log(`${name}: ${broken.length === 0 ? '違反なし' : broken.join()}`)
  }
}

console.log('\n== 約束に書いていない場合：直した版に、空の文面を送る ==')
for (const [name, create] of afterSubjects) {
  const { notifier, outbox } = create()
  const result = notifier.send('sato', '')
  console.log(`${name}: ok ${result.ok}、届いた件数 ${outbox.length}`)
}

console.log('\n== 月次集計の戻り値を変えて、型検査する ==')
const root = fileURLToPath(new URL('..', import.meta.url))
const tsc = spawnSync(
  'node_modules/.bin/tsc',
  ['-p', 'tsconfig.broken.json', '--pretty', 'false'],
  { cwd: root, encoding: 'utf8' },
)
process.stdout.write(tsc.stdout)

console.log('\n== 承認のテスト用の偽物の行数（空行とコメントを除く） ==')
for (const folder of ['before', 'after']) {
  const url = new URL(`./isp/${folder}/fake-store.ts`, import.meta.url)
  const lines = readFileSync(url, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))
  console.log(`${folder}: ${lines.length} 行`)
}
