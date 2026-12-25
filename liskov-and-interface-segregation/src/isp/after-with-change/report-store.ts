import type { Report } from './report.js'

// 実装は1つのクラスのまま。承認の側は、この中の2つだけを受け取る
export class ReportStore {
  readonly #reports = new Map<string, Report>()

  findById(id: string): Report | undefined {
    return this.#reports.get(id)
  }

  save(report: Report): void {
    this.#reports.set(report.id, report)
  }

  // 経理の要望で、合計だけでなく件数も返すようにした
  monthlyTotal(month: string): { count: number; total: number } {
    const reports = [...this.#reports.values()].filter((r) => r.month === month)
    const total = reports.reduce((sum, r) => sum + r.total, 0)
    return { count: reports.length, total }
  }

  exportAll(): string {
    return JSON.stringify([...this.#reports.values()])
  }
}
