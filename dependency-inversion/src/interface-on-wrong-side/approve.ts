import { err, ok, type Result } from '../result.js'
import type { ReportStorage } from './storage/report-storage.js'

export type Actor = Readonly<{ userId: string; role: 'employee' | 'manager' }>
export type ApprovalError =
  'not_found' | 'not_manager' | 'not_submitted' | 'own_report'

// 保存先は引数で受け取る。それでも、SQL と列の名前を知っている
export function approve(
  storage: ReportStorage,
  reportId: string,
  by: Actor,
): Result<undefined, ApprovalError> {
  const [row] = storage.runQuery(
    'SELECT applicant_id, status FROM reports WHERE id = ?',
    reportId,
  )
  if (!row) return err('not_found')
  if (by.role !== 'manager') return err('not_manager')
  if (row.status !== 'submitted') return err('not_submitted')
  if (row.applicant_id === by.userId) return err('own_report')

  storage.execute(
    'UPDATE reports SET status = ? WHERE id = ?',
    'approved',
    reportId,
  )
  return ok(undefined)
}
