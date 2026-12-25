// Iterator：言語のジェネレータで書く
export type Report = { id: string; items: { amount: number }[] }

// 全申請の明細を、1件ずつ取り出す。入れ子の作りは、呼ぶ側に見せない
export function* allItems(reports: Iterable<Report>) {
  for (const report of reports) {
    for (const item of report.items) {
      yield { reportId: report.id, amount: item.amount }
    }
  }
}
