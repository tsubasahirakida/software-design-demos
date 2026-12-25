import { readFileSync } from 'node:fs'
import { approve } from './after/approve.js'
import { approvalMessages } from './after/messages.js'
import type { ExpenseReport } from './after/report.js'
import { approve as approveBefore } from './before/approve.js'
import { reports } from './before/store.js'

console.log('== before：画面に渡した申請が、あとから書き換わる ==')
reports.set('1', {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
})
// 一覧の画面を作る。見出しの件数は、この時点で数える
const rows = [...reports.values()]
const waiting = rows.filter((row) => row.status === 'submitted').length
approveBefore('1', { userId: 'suzuki', role: 'manager' })
console.log(`見出し: 承認待ち ${waiting} 件`)
console.log(`行: 申請 ${rows[0]?.id} ${rows[0]?.status}`)

console.log('\n== after：保存し直しても、渡した値は変わらない ==')
const stored = new Map<string, ExpenseReport>([
  ['1', { id: '1', applicantId: 'sato', status: 'submitted', total: 1200 }],
])
const snapshot = [...stored.values()]
const dependencies = {
  reports: stored,
  notify: ({ to, message }: { to: string; message: string }) =>
    console.log(`[通知] ${to} さんへ: ${message}`),
  now: () => new Date(),
}
approve(dependencies, '1', { userId: 'suzuki', role: 'manager' })
console.log(`渡した値: ${snapshot[0]?.status}`)
console.log(`保存した値: ${stored.get('1')?.status}`)

const denied = approve(dependencies, '1', {
  userId: 'suzuki',
  role: 'manager',
})
if (!denied.ok) {
  console.log(`2回目の承認: ${approvalMessages[denied.error]}`)
}

// テストのコードを数える。空行は除く
console.log('\n== 同じ4つの確認を書いたテスト ==')
for (const file of ['before.test.ts', 'after.test.ts']) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  const lines = source.split('\n').filter((line) => line.trim() !== '').length
  // モジュールの差し替えと、時刻の差し替えを数える
  const fakes = source.match(/vi\.(mock|useFakeTimers)\(/g)?.length ?? 0
  console.log(`${file}: ${lines} 行、差し替え ${fakes} 個`)
}
