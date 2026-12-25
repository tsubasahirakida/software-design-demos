import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as changed from './after-changed/model.js'
import { requestApproval as requestChanged } from './after-changed/notify.js'
import { printDiff } from './diff.js'

const send = (to: string, message: string) =>
  console.log(`[メール] ${to} へ: ${message}`)

console.log('== 上長を複数にする（たどって書いた版）を型検査する ==')
const root = fileURLToPath(new URL('..', import.meta.url))
const tsc = spawnSync(
  'node_modules/.bin/tsc',
  ['-p', 'tsconfig.bypass.json', '--pretty', 'false'],
  { cwd: root, encoding: 'utf8' },
)
process.stdout.write(tsc.stdout)

console.log('\n== 同じ変更（頼む形の版） ==')
printDiff('after', 'after-changed')
const report = new changed.ExpenseReport(
  '1',
  new changed.Employee(
    new changed.Department(
      { id: 'suzuki', email: 'suzuki@example.com' },
      { id: 'tanaka', email: 'tanaka@example.com' },
    ),
  ),
)
requestChanged(report, send)
