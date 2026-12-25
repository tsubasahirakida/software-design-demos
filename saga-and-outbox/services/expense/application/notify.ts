import type { DomainEvent } from '../domain/model/events.js'

// 出来事を受けて、誰に何を知らせるかを決める
export function notificationOf(event: DomainEvent) {
  const id = event.reportId
  const applicant = `${event.applicantId} さん`
  switch (event.type) {
    case 'ReportSubmitted':
      return { to: '上長', message: `申請 ${id} が提出されました` }
    case 'ReportForwardedToAccounting':
      return { to: '経理', message: `申請 ${id} の承認をお願いします` }
    case 'ReportApproved':
      return { to: applicant, message: `申請 ${id} が承認されました` }
    case 'ReportRejected':
      return {
        to: applicant,
        message: `申請 ${id} が差し戻されました（${event.reason}）`,
      }
    case 'ReportPaid':
      return { to: applicant, message: `申請 ${id} が支払われました` }
    case 'ReportApprovalRevoked':
      return {
        to: applicant,
        message: `申請 ${id} の承認を取り消して差し戻しました（${event.reason}）`,
      }
  }
}
