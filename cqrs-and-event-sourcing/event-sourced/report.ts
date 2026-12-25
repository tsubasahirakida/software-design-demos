// 申請の状態は保存しない。出来事を順に適用して作る
import type { ReportEvent } from './events.js'

export type State = {
  status: 'none' | 'draft' | 'submitted' | 'approved'
  applicantId: string
  items: { category: string; amount: number; taxRate: number }[]
}

export const initial: State = { status: 'none', applicantId: '', items: [] }

export function apply(state: State, event: ReportEvent): State {
  switch (event.type) {
    case 'ReportCreated':
      return { ...state, status: 'draft', applicantId: event.applicantId }
    case 'ItemAdded': {
      const { category, amount, taxRate } = event
      return {
        ...state,
        items: [...state.items, { category, amount, taxRate }],
      }
    }
    case 'ReportSubmitted':
      return { ...state, status: 'submitted' }
    case 'ReportApproved':
      return { ...state, status: 'approved' }
  }
}

export const restore = (events: readonly ReportEvent[]): State =>
  events.reduce(apply, initial)

// 操作は状態を書き換えず、起きた出来事を返す
export function submit(
  state: State,
  at: string,
): ReportEvent[] | 'submit_only_draft' | 'no_items' {
  if (state.status !== 'draft') return 'submit_only_draft'
  if (state.items.length === 0) return 'no_items'
  return [{ type: 'ReportSubmitted', at }]
}

export function approve(
  state: State,
  approverId: string,
  at: string,
): ReportEvent[] | 'approve_not_pending' | 'approve_own_report' {
  if (state.status !== 'submitted') return 'approve_not_pending'
  if (approverId === state.applicantId) return 'approve_own_report'
  return [{ type: 'ReportApproved', at, approverId }]
}

// 税込みの金額から、税抜きの合計を出す
export const netTotal = (state: State): number =>
  state.items.reduce(
    (sum, { amount, taxRate }) =>
      sum + Math.round((amount * 100) / (100 + taxRate)),
    0,
  )
