import { readdirSync, readFileSync } from 'node:fs'
import { acmeNotifier } from './adapter/acme-notifier.js'
import { notifyApproved } from './adapter/approve.js'
import { postalNotifier } from './adapter/postal-notifier.js'
import { AcmeMailClient } from './adapter/vendor/acme-mail.js'
import { createPostal } from './adapter/vendor/postal.js'
import { needsAccounting } from './composite/condition.js'
import { flakySend } from './decorator/flaky.js'
import { withLogging, withRetry } from './decorator/function-version.js'
import {
  createAccountDirectory,
  createPaymentLedger,
  createTransferScheduler,
} from './facade/parts.js'
import { createPaymentService } from './facade/payment.js'
import { cachingRepository, createRepository } from './proxy/repository.js'

const log = (line: string) => console.log(line)
const report = { id: '1', applicantId: 'sato' }

console.log('== Adapter：2つの SDK を、同じ Notifier として使う ==')
const acme = new AcmeMailClient()
notifyApproved(report, acmeNotifier(acme))
console.log(`Acme に渡した件名: ${acme.requests[0]?.subject}`)
const postal = createPostal()
notifyApproved(report, postalNotifier(postal))
console.log(`Postal に渡した本文: ${postal.messages[0]?.text}`)

console.log('\n== SDK を import しているファイル ==')
const adapterDir = new URL('./adapter/', import.meta.url)
for (const name of readdirSync(adapterDir).sort()) {
  if (!name.endsWith('.ts') || name.endsWith('.test.ts')) continue
  const source = readFileSync(new URL(name, adapterDir), 'utf8')
  const sdk = source.match(/from '\.\/vendor\/([a-z-]+)\.js'/)?.[1]
  console.log(`${name}: ${sdk ?? 'なし'}`)
}

console.log('\n== Facade：窓口は requestPayment だけ ==')
const payments = createPaymentService(
  createAccountDirectory({ sato: { bank: 'みどり銀行', number: '1234567' } }),
  createTransferScheduler(log),
  createPaymentLedger(log),
)
payments.requestPayment({ ...report, status: 'approved', total: 12_000 })

console.log('\n== Decorator：withRetry(withLogging(send)) ==')
withRetry(withLogging(flakySend(log), log), 3)('sato', '承認されました')
console.log('\n== Decorator：withLogging(withRetry(send)) ==')
withLogging(withRetry(flakySend(log), 3), log)('sato', '承認されました')

console.log('\n== Proxy：キャッシュを通して3回読む ==')
const inner = createRepository()
const repository = cachingRepository(inner)
repository.save({ id: '1', status: 'submitted' })
for (let i = 0; i < 3; i += 1) repository.findById('1')
console.log(`本体が読まれた回数: ${inner.readCount()}`)
inner.save({ id: '1', status: 'approved' })
console.log(`本体を直接更新したあと: ${repository.findById('1')?.status}`)

console.log('\n== Composite：経理の承認が要るか ==')
for (const target of [
  { total: 40_000, categories: ['lodging'] },
  { total: 40_000, categories: ['meeting'] },
]) {
  console.log(
    `${target.total} 円 ${target.categories.join(',')}: ${needsAccounting.isSatisfiedBy(target)}`,
  )
}
