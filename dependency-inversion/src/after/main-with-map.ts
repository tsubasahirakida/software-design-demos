import { approve } from './approval/approve.js'
import { MailNotifier } from './infrastructure/mail-notifier.js'
import { MemoryReportRepository } from './infrastructure/memory-report-repository.js'

// 具体的な実装の名前が出るのは、組み立てるこのファイルだけ
const reports = new MemoryReportRepository()
const notifier = new MailNotifier()

reports.save({ id: '1', applicantId: 'sato', status: 'submitted' })
approve({ reports, notifier }, '1', { userId: 'suzuki', role: 'manager' })
console.log(`保存された状態: ${reports.findById('1')?.status}`)
