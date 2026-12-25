import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { compose } from './observer/main-with-audit.js'
import { approve as approveWithEvents } from './observer/approve.js'
import * as forgot from './state/forgot-strings/report.js'
import { byAmount, byCategory, nextRoute } from './strategy/route.js'

const log = (line: string) => console.log(line)
const run = (command: string, args: string[]) =>
  spawnSync(command, args, { encoding: 'utf8' }).stdout

console.log('== Strategy：決め方を渡し替える ==')
const lodging = { total: 20_000, categories: ['lodging'] }
console.log(`金額で決める: ${nextRoute(lodging, byAmount).join(' → ')}`)
console.log(`費目で決める: ${nextRoute(lodging, byCategory).join(' → ')}`)

console.log('\n== State (a)：差し戻しを直し忘れた版を動かす ==')
const waiting: forgot.Report = {
  applicantId: 'sato',
  total: 120_000,
  status: 'awaiting_accounting',
}
const rejected = forgot.reject(
  waiting,
  // 経理の承認待ちを差し戻すのは、経理
  { userId: 'takahashi', role: 'accounting' },
  '金額の確認',
)
console.log(
  `経理が、経理の承認待ちを差し戻す: ${rejected.ok ? '成功' : rejected.error}`,
)

console.log('\n== State (a)：直し忘れた版の型検査 ==')
const all = spawnSync('node_modules/.bin/tsc', ['--pretty', 'false'])
console.log(`tsc の終了コード: ${all.status}`)

console.log('\n== State (c)：直し忘れた版の型検査 ==')
process.stdout.write(
  run('node_modules/.bin/tsc', [
    '-p',
    'tsconfig.forgot.json',
    '--pretty',
    'false',
  ]),
)

console.log('\n== Observer：受ける側を1つ足した版 ==')
approveWithEvents(
  { id: '1', applicantId: 'sato', total: 1200, status: 'submitted' },
  'suzuki',
  compose(log).publish,
)
console.log('main.ts と main-with-audit.ts の差分（追加 削除）:')
const numstat = run('git', [
  'diff',
  '--no-index',
  '--numstat',
  'src/observer/main.ts',
  'src/observer/main-with-audit.ts',
])
console.log(numstat.split('\t').slice(0, 2).join(' '))

console.log('\n== クラスの版と関数の版の行数（空行とコメントを除く） ==')
const countLines = (source: string) =>
  source
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))
    .length
const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

// route.ts は、1ファイルを「// 関数の版」の行で2つに分けて数える
const [classPart = '', functionPart = ''] = read('./strategy/route.ts').split(
  '// 関数の版',
)
const classStart = classPart.slice(classPart.indexOf('// クラスの版'))
console.log(
  `Strategy: クラス ${countLines(classStart)} 行、関数 ${countLines(functionPart)} 行`,
)
console.log(
  `Template Method: クラス ${countLines(read('./template-method/class-version.ts'))} 行、関数 ${countLines(read('./template-method/function-version.ts'))} 行`,
)
