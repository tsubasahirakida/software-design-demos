import type { PluginFactory } from './plugin.js'

export const mailPlugin: PluginFactory = (options) => ({
  send({ to, text }) {
    console.log(`[${options['label'] ?? 'メール'}] ${to} さんへ: ${text}`)
  },
})
