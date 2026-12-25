import type { LimitRule } from './report.js'

export const lodgingLimit: LimitRule = (items, next) => {
  if (next.category !== 'lodging') return undefined
  const sameDay = items
    .filter((i) => i.category === 'lodging' && i.date === next.date)
    .reduce((sum, i) => sum + i.amount, 0)
  return sameDay + next.amount > 15_000
    ? '宿泊費は1日15,000円までです'
    : undefined
}

export const meetingLimit: LimitRule = (_items, next) =>
  next.category === 'meeting' && next.amount > 5_000
    ? '会議費は1件5,000円までです'
    : undefined
