// 使う側。どちらの版の組を渡されても動く
import { err, type Result } from '../result.js'
import {
  approveReport,
  type ApprovalError,
  type Notifier,
  type Report,
  type ReportStore,
} from '../shared.js'

type Factory = {
  createNotifier(): Notifier
  createStore(): ReportStore
}

export function setup(factory: Factory) {
  const notifier = factory.createNotifier()
  const store = factory.createStore()

  return {
    store,
    approve(
      id: string,
      by: string,
    ): Result<Report, ApprovalError | 'not_found'> {
      const report = store.find(id)
      if (!report) return err('not_found')
      const result = approveReport(report, by)
      if (!result.ok) return result
      store.save(result.value)
      notifier.send(report.applicantId, `申請 ${id} が承認されました`)
      return result
    },
  }
}
