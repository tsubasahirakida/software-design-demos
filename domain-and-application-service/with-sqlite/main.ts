import type { DatabaseSync } from 'node:sqlite'
import { createReportService } from '../src/application/report-service.js'
import { consoleNotifier } from '../src/infrastructure/notifier.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'
import { createSupervisors } from '../src/infrastructure/supervisors.js'
import { createApp } from '../src/presentation/app.js'

export const buildApp = (db: DatabaseSync) =>
  createApp(
    createReportService(
      createSqliteReports(db),
      createSupervisors({ sato: 'suzuki' }),
      consoleNotifier,
    ),
  )
