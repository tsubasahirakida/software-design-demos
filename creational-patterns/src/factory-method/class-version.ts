// Factory Method をクラスの継承で書いた版
import type { Result } from '../result.js'
import {
  approveReport,
  mailNotifier,
  recordingNotifier,
  type ApprovalError,
  type Notifier,
  type Report,
} from '../shared.js'

export abstract class ApprovalService {
  // これがファクトリメソッド。何を作るかは子クラスが決める
  protected abstract createNotifier(): Notifier

  approve(report: Report, by: string): Result<Report, ApprovalError> {
    const result = approveReport(report, by)
    if (result.ok) {
      this.createNotifier().send(
        report.applicantId,
        `申請 ${report.id} が承認されました`,
      )
    }
    return result
  }
}

export class ProductionApprovalService extends ApprovalService {
  readonly #log: (line: string) => void

  constructor(log: (line: string) => void) {
    super()
    this.#log = log
  }

  protected createNotifier(): Notifier {
    return mailNotifier(this.#log)
  }
}

export class TestApprovalService extends ApprovalService {
  readonly sent: string[] = []

  protected createNotifier(): Notifier {
    return recordingNotifier(this.sent)
  }
}
