import { Hono } from 'hono'
import type { ReportRepository } from '../src/domain/services/ports.js'

// 一覧の詰め替えを省き、ドメインの保存用の値をそのまま JSON にする
export function createListApp(reports: ReportRepository) {
  const app = new Hono()
  app.get('/reports', async (c) =>
    c.json((await reports.findAll()).map((report) => report.snapshot())),
  )
  return app
}
