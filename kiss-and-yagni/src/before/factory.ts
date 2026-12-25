import type { Config } from './config.js'
import type { Message, NotificationPlugin } from './plugin.js'
import type { PluginRegistry } from './registry.js'

export function createNotificationService(
  config: Config,
  registry: PluginRegistry,
) {
  const plugins: NotificationPlugin[] = []
  for (const { name, options } of config.plugins) {
    const plugin = registry.create(name, options)
    // 設定ファイルの書き間違いは、プログラムの誤りとして例外にする
    if (!plugin.ok) throw new Error(`未登録のプラグイン: ${name}`)
    plugins.push(plugin.value)
  }

  return {
    send(message: Message): void {
      for (const plugin of plugins) plugin.send(message)
    },
  }
}
