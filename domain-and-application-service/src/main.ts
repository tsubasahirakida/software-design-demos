import { createReportService } from './application/report-service.js'
import { createMemoryReports } from './infrastructure/memory-reports.js'
import { consoleNotifier } from './infrastructure/notifier.js'
import { createSupervisors } from './infrastructure/supervisors.js'
import { createApp } from './presentation/app.js'

export const buildApp = () =>
  createApp(
    createReportService(
      createMemoryReports(),
      createSupervisors({ sato: 'suzuki' }),
      consoleNotifier,
    ),
  )
