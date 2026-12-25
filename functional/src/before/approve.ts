import { sendNotification } from './notify.js'
import type { Actor } from './report.js'
import { reports } from './store.js'

// 読み込み、判定、書き換え、時刻の取得、通知が、1つの関数にある
export function approve(reportId: string, by: Actor): void {
  const report = reports.get(reportId)
  if (!report) throw new Error('申請がありません')
  if (by.role !== 'manager') throw new Error('承認できるのは上長だけです')
  if (report.status !== 'submitted') {
    throw new Error('承認できるのは提出済みだけです')
  }
  if (report.applicantId === by.userId) {
    throw new Error('自分の申請は承認できません')
  }

  report.status = 'approved'
  report.approvedAt = new Date().toISOString()
  sendNotification(report.applicantId, `申請 ${report.id} が承認されました`)
}
