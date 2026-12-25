import { ExpenseReport } from './report.js'
import { lodgingLimit, meetingLimit } from './rules.js'

// 種類の違いは、持たせる部品の違いで表す
export const travelReport = () => new ExpenseReport([lodgingLimit])
export const meetingReport = () => new ExpenseReport([meetingLimit])
export const trainingReport = () =>
  new ExpenseReport([lodgingLimit, meetingLimit])
