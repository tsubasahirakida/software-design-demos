// 支払いモジュール。公開 API は、このファイルが export するものだけ
import type { DatabaseSync } from 'node:sqlite'
import type { Hono } from 'hono'
import type { PublishedReportApproved } from '../expense/index.js'
import { createPaymentApp } from './app.js'
import {
  createPayments,
  type Payment,
  type PaymentCompleted,
} from './payments.js'

export type { Payment, PaymentCompleted }

export type PaymentDependencies = {
  db: DatabaseSync
  onCompleted: (event: PaymentCompleted) => Promise<void>
}

export type PaymentModule = {
  routes: Hono
  // 承認されたという知らせを受けて、支払いを作る
  onReportApproved(event: PublishedReportApproved): void
  list(): Payment[]
}

export function createPaymentModule({
  db,
  onCompleted,
}: PaymentDependencies): PaymentModule {
  const payments = createPayments(db, onCompleted)
  return {
    routes: createPaymentApp(payments),
    onReportApproved: (event) => payments.onReportApproved(event),
    list: () => payments.list(),
  }
}
