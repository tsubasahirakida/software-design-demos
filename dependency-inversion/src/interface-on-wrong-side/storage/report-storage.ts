// インターフェースは保存の側にあり、形は SQL の都合で決まっている
export interface ReportStorage {
  runQuery(sql: string, ...params: string[]): Record<string, unknown>[]
  execute(sql: string, ...params: string[]): void
}
