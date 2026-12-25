// Iterator：明細を1件ずつ取り出す
export type Report = { id: string; amounts: number[] }

export function* allItems(reports: readonly Report[]) {
  for (const report of reports) {
    for (const amount of report.amounts) {
      yield [report.id, amount] as const
    }
  }
}
