// 名詞で分けた3つのサービスの起動
import { startCluster } from '../platform/cluster.js'

export const startByNoun = (env: Record<string, string> = {}) =>
  startCluster(
    ['report', 'item', 'approval'].map((name) => ({
      name,
      entry: `by-noun/services/${name}/main.ts`,
      env,
    })),
  )
