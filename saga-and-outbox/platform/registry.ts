// どのサービスがどの URL にいるか。起動役が書き、各サービスが呼ぶ直前に読む
import { readFileSync } from 'node:fs'

export function urlOf(service: string): string {
  const file = process.env.REGISTRY_FILE
  if (!file) throw new Error('REGISTRY_FILE がありません')
  const registry = JSON.parse(readFileSync(file, 'utf8')) as Record<
    string,
    string
  >
  const url = registry[service]
  if (!url) throw new Error(`${service} の URL がありません`)
  return url
}
