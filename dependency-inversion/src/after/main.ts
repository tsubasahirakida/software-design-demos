// Node.js 26.11.0 で DatabaseSync は Database に改名された。
// 型定義（@types/node）に新しい名前がないので、旧名を使う
import { DatabaseSync } from 'node:sqlite'
import { approve } from './approval/approve.js'
import { MailNotifier } from './infrastructure/mail-notifier.js'
import { SqliteReportRepository } from './infrastructure/sqlite-report-repository.js'

// 具体的な実装の名前が出るのは、組み立てるこのファイルだけ
const reports = new SqliteReportRepository(new DatabaseSync(':memory:'))
const notifier = new MailNotifier()

reports.save({ id: '1', applicantId: 'sato', status: 'submitted' })
approve({ reports, notifier }, '1', { userId: 'suzuki', role: 'manager' })
console.log(`保存された状態: ${reports.findById('1')?.status}`)
