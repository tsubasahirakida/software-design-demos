import { buildApp } from '../src/main.js'
import { buildApp as buildChangedApp } from '../with-change/main.js'
import { buildApp as buildForgotRejectApp } from '../forgot-reject/main.js'
import { buildApp as buildSqliteApp } from '../with-sqlite/main.js'
import {
  baseline,
  changed,
  rejectAtAccounting,
  withServer,
} from './http-scenarios.js'

console.log('== 3層版 (src) ==')
await withServer(buildApp(), baseline)
console.log('\n== SQLite 版 (with-sqlite) ==')
await withServer(buildSqliteApp(), baseline)
console.log('\n== 変更要求を入れた版 (with-change) ==')
await withServer(buildChangedApp(), changed)
console.log('\n== 経理による差し戻し (with-change) ==')
await withServer(buildChangedApp(), rejectAtAccounting)
console.log('\n== 差し戻しを直し忘れた版 (forgot-reject) ==')
await withServer(buildForgotRejectApp(), rejectAtAccounting)
