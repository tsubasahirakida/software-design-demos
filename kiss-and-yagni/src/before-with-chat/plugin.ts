export type Message = { to: string; text: string }

export interface NotificationPlugin {
  send(message: Message): void
}

export type PluginOptions = Readonly<Record<string, string>>

export type PluginFactory = (options: PluginOptions) => NotificationPlugin
