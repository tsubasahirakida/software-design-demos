import type { ReportSnapshot } from './domain/expense-report.js'
// 組み立ての場所。3つの層をつなぐだけで、層には含めない
import { consoleNotifier } from './data/notifier.js'
import { createReportStore } from './data/report-store.js'
import { createReportService } from './domain/report-service.js'
import { createApp } from './presentation/app.js'

export const buildApp = () =>
  createApp(
    createReportService(createReportStore<ReportSnapshot>(), consoleNotifier),
  )
