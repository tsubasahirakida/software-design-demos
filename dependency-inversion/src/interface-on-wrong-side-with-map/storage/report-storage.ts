// Map には SQL がないので、インターフェースごと作り直す
export interface ReportStorage {
  get(id: string): Record<string, string> | undefined
  set(id: string, row: Record<string, string>): void
}
