import type { ReportStorage } from './report-storage.js'

export class MapStorage implements ReportStorage {
  readonly #rows = new Map<string, Record<string, string>>()

  get(id: string): Record<string, string> | undefined {
    return this.#rows.get(id)
  }

  set(id: string, row: Record<string, string>): void {
    this.#rows.set(id, row)
  }
}
