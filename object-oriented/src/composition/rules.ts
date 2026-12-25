import type { LimitRule } from './report.js'

export const lodgingLimit: LimitRule = (_items, next) =>
  next.category === 'lodging' && next.amount > 15_000
    ? '宿泊費は1件15,000円までです'
    : undefined

export const meetingLimit: LimitRule = (_items, next) =>
  next.category === 'meeting' && next.amount > 5_000
    ? '会議費は1件5,000円までです'
    : undefined
