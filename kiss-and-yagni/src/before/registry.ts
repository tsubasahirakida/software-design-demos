import { err, ok, type Result } from '../result.js'
import type {
  NotificationPlugin,
  PluginFactory,
  PluginOptions,
} from './plugin.js'

export class PluginRegistry {
  #factories = new Map<string, PluginFactory>()

  register(name: string, factory: PluginFactory): void {
    this.#factories.set(name, factory)
  }

  create(
    name: string,
    options: PluginOptions,
  ): Result<NotificationPlugin, 'unknown_plugin'> {
    const factory = this.#factories.get(name)
    return factory ? ok(factory(options)) : err('unknown_plugin')
  }
}
