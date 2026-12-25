import type { DatabaseSync } from 'node:sqlite'
import { compose } from '../src/compose.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'

export const buildApp = (db: DatabaseSync) =>
  compose(createSqliteReports(db)).app
