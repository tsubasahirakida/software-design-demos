import * as approvalChanged from './after-csv-changed/approval.js'
import * as noticeChanged from './after-csv-changed/notification.js'
import * as approval from './after/approval.js'
import * as notice from './after/notification.js'
import type { ExpenseReport as AfterReport } from './after/report.js'
import { ExpenseReport as Changed } from './before-csv-changed/report.js'
import { ExpenseReport as Before } from './before/report.js'
import type { Subject } from './spec.js'

const data = (amount: number): AfterReport => ({
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  items: [{ amount }],
})

export const before: Subject = {
  needsAccounting: (a) =>
    new Before('1', 'sato', [{ amount: a }]).needsAccounting(),
  approvedMessage: (a) =>
    new Before('1', 'sato', [{ amount: a }]).approvedMessage(),
}

export const beforeCsvChanged: Subject = {
  needsAccounting: (a) =>
    new Changed('1', 'sato', [{ amount: a }]).needsAccounting(),
  approvedMessage: (a) =>
    new Changed('1', 'sato', [{ amount: a }]).approvedMessage(),
}

export const after: Subject = {
  needsAccounting: (a) => approval.needsAccounting(data(a)),
  approvedMessage: (a) => notice.approvedMessage(data(a)),
}

export const afterCsvChanged: Subject = {
  needsAccounting: (a) => approvalChanged.needsAccounting(data(a)),
  approvedMessage: (a) => noticeChanged.approvedMessage(data(a)),
}
