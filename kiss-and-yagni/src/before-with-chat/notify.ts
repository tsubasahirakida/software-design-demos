import { chatPlugin } from './chat-plugin.js'
import { loadConfig } from './config.js'
import { createNotificationService } from './factory.js'
import { mailPlugin } from './mail-plugin.js'
import { PluginRegistry } from './registry.js'

const registry = new PluginRegistry()
registry.register('mail', mailPlugin)
registry.register('chat', chatPlugin)

const config = loadConfig(new URL('./config.json', import.meta.url))
if (!config.ok) throw new Error('設定ファイルが壊れています')

const service = createNotificationService(config.value, registry)

export function notifyApproved(applicantId: string, reportId: string): void {
  service.send({ to: applicantId, text: `申請 ${reportId} が承認されました` })
}
