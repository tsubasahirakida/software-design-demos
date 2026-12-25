// モノリスの中の、経費申請まわりの組み立て。どの段階でも同じ
import type { DatabaseSync } from 'node:sqlite'
import { note } from '../platform/serve.js'
import {
  createExpenseModule,
  type PublishedReportApproved,
} from './modules/expense/index.js'
import { createNotification } from './modules/notification/index.js'
import { createOrganization } from './modules/organization/index.js'

export function createExpense(
  db: DatabaseSync,
  recordApproved?: (event: PublishedReportApproved) => void,
) {
  return createExpenseModule({
    db,
    organization: createOrganization(db),
    // 通知と監査の行は、書き留めておいて起動役に渡す
    notifier: createNotification(note),
    audit: note,
    ...(recordApproved && { recordApproved }),
  })
}
