import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { approveAndNotify } from './after/approve-and-notify.js'
import { bulkApprove as bulkApproveAfter } from './after/bulk-approve.js'
import { ChatNotifier, MailNotifier } from './after/notifier.js'
import { ExpenseReport, type Actor } from './after/report.js'
import { bulkApprove as bulkApproveBefore } from './before/bulk-approve.js'
import type { ExpenseReport as OpenReport } from './before/report.js'
import { printDiff } from './diff.js'
import { TravelReport } from './inheritance-parent-changed/travel.js'
import { TravelReport as OriginalTravelReport } from './inheritance/travel.js'

const sato: Actor = { userId: 'sato', role: 'employee' }
const satoAsManager: Actor = { userId: 'sato', role: 'manager' }
const suzuki: Actor = { userId: 'suzuki', role: 'manager' }
const item = {
  date: '2026-12-01',
  category: 'other' as const,
  amount: 1200,
  memo: '',
}

console.log('== 本人が一括承認する ==')
const open: OpenReport = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  items: [item],
}
bulkApproveBefore([open], satoAsManager)
console.log(`before: ${open.status}`)

const submitted = (id: string) => {
  const report = ExpenseReport.create(id, 'sato')
  report.addItem(sato, item)
  report.submit(sato)
  return report
}
const closed = submitted('1')
const skipped = bulkApproveAfter([closed], satoAsManager)
console.log(`after: ${closed.status}（承認しなかった申請: ${skipped.join()}）`)

console.log('\n== after の状態を直接書き換えるコードを型検査する ==')
const root = fileURLToPath(new URL('..', import.meta.url))
const tsc = spawnSync(
  'node_modules/.bin/tsc',
  ['-p', 'tsconfig.bypass.json', '--pretty', 'false'],
  { cwd: root, encoding: 'utf8' },
)
process.stdout.write(tsc.stdout)

console.log('\n== 送り先を差し替える ==')
approveAndNotify(submitted('2'), suzuki, new MailNotifier())
approveAndNotify(submitted('3'), suzuki, new ChatNotifier())

console.log('\n== 宿泊費の上限を「1日の合計」に変える（継承版） ==')
printDiff('inheritance', 'inheritance-with-change')
console.log('\n== 同じ変更（合成版） ==')
printDiff('composition', 'composition-with-change')

console.log('\n== 親の addItems を書き換える ==')
const lodging = {
  date: '2026-12-01',
  category: 'lodging' as const,
  amount: 30_000,
}
try {
  new OriginalTravelReport().addItems([lodging])
} catch (error) {
  console.log(`書き換え前: ${(error as Error).message}`)
}
const broken = new TravelReport()
broken.addItems([lodging])
console.log(`書き換え後: 追加できてしまう（合計 ${broken.total} 円）`)
