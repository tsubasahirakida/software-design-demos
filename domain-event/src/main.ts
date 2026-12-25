import { compose } from './compose.js'
import { createMemoryReports } from './infrastructure/memory-reports.js'

export const buildApp = () => compose(createMemoryReports()).app
