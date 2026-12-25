export type Report = Readonly<{ id: string; status: string }>

export interface ReportRepository {
  findById(id: string): Report | undefined
  save(report: Report): void
}

// 本体。findById が呼ばれた回数を数える
export function createRepository() {
  const rows = new Map<string, Report>()
  let reads = 0
  return {
    findById(id: string): Report | undefined {
      reads += 1
      return rows.get(id)
    },
    save(report: Report): void {
      rows.set(report.id, report)
    },
    readCount: () => reads,
  }
}

// Proxy：同じ窓口のまま、本体へのアクセスを減らす
export function cachingRepository(inner: ReportRepository): ReportRepository {
  const cache = new Map<string, Report>()
  return {
    findById(id) {
      const cached = cache.get(id)
      if (cached) return cached
      const report = inner.findById(id)
      if (report) cache.set(id, report)
      return report
    },
    save(report) {
      inner.save(report)
      cache.delete(report.id)
    },
  }
}
