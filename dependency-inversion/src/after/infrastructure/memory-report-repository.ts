import type { ReportRepository } from '../approval/ports.js'
import type { Report } from '../approval/report.js'

export class MemoryReportRepository implements ReportRepository {
  readonly #reports = new Map<string, Report>()

  findById(id: string): Report | undefined {
    return this.#reports.get(id)
  }

  save(report: Report): void {
    this.#reports.set(report.id, report)
  }
}
