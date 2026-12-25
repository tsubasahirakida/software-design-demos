import type { PluginFactory } from './plugin.js'

export const chatPlugin: PluginFactory = (options) => ({
  send({ to, text }) {
    console.log(`[${options['label'] ?? 'チャット'}] @${to} ${text}`)
  },
})
