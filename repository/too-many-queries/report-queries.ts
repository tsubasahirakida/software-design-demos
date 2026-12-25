// 読み取りは別の窓口にする。集約を組み立てず、画面の形を SQL で返す
import type { DatabaseSync } from 'node:sqlite'

export type CategoryTotal = { category: string; total: number }

export interface ReportQueries {
  totalByCategory(): Promise<CategoryTotal[]>
}

export function createSqliteReportQueries(db: DatabaseSync): ReportQueries {
  const totals = db.prepare(`
    SELECT category, SUM(amount) AS total FROM report_items
    GROUP BY category ORDER BY category
  `)
  return {
    totalByCategory: () =>
      Promise.try(() =>
        totals.all().map((row) => ({
          category: String(row.category),
          total: Number(row.total),
        })),
      ),
  }
}
