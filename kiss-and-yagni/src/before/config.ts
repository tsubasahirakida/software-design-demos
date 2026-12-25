import { readFileSync } from 'node:fs'
import { err, ok, type Result } from '../result.js'
import type { PluginOptions } from './plugin.js'

export type PluginConfig = { name: string; options: PluginOptions }
export type Config = { plugins: PluginConfig[] }

function isPluginConfig(value: unknown): value is PluginConfig {
  if (typeof value !== 'object' || value === null) return false
  if (!('name' in value) || typeof value.name !== 'string') return false
  if (!('options' in value)) return false
  const { options } = value
  if (typeof options !== 'object' || options === null) return false
  return Object.values(options).every((v) => typeof v === 'string')
}

export function loadConfig(url: URL): Result<Config, 'invalid_config'> {
  const data: unknown = JSON.parse(readFileSync(url, 'utf8'))
  if (typeof data !== 'object' || data === null) return err('invalid_config')
  if (!('plugins' in data) || !Array.isArray(data.plugins)) {
    return err('invalid_config')
  }
  const plugins: unknown[] = data.plugins
  return plugins.every(isPluginConfig) ? ok({ plugins }) : err('invalid_config')
}
