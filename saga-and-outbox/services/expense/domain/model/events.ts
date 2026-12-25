import type { EmployeeId, ReportId } from './ids.js'

// 業務で起きたこと。過去形の名前で、作ったあとは変えない
type Happened<Type extends string> = {
  readonly type: Type
  // 同じ出来事が2回届いたときに、同じと分かる ID
  readonly eventId: string
  readonly occurredAt: string
  readonly reportId: ReportId
  readonly applicantId: EmployeeId
  readonly amountYen: number
}

export type ReportSubmitted = Happened<'ReportSubmitted'>
// 上長が承認し、経理の承認待ちになった
export type ReportForwardedToAccounting =
  Happened<'ReportForwardedToAccounting'>
export type ReportApproved = Happened<'ReportApproved'>
export type ReportRejected = Happened<'ReportRejected'> & {
  readonly reason: string
}
export type ReportPaid = Happened<'ReportPaid'>
// 承認したが支払えなかったので、承認を取り消して差し戻した
export type ReportApprovalRevoked = Happened<'ReportApprovalRevoked'> & {
  readonly reason: string
}

export type DomainEvent =
  | ReportSubmitted
  | ReportForwardedToAccounting
  | ReportApproved
  | ReportRejected
  | ReportPaid
  | ReportApprovalRevoked

export type EventOf<Type extends DomainEvent['type']> = Extract<
  DomainEvent,
  { type: Type }
>
