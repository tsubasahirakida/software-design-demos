import { deepStrictEqual } from 'node:assert/strict'
import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { buildApp as byFeature } from '../by-feature/main.js'
import { buildApp as byLayer } from '../by-layer/main.js'
import { approvalTrace } from './scenario.js'

async function run(app: Hono) {
  const { server, port } = await new Promise<{
    server: ReturnType<typeof serve>
    port: number
  }>((resolve, reject) => {
    const server = serve(
      { fetch: app.fetch, hostname: '127.0.0.1', port: 0 },
      (info) => resolve({ server, port: info.port }),
    )
    server.once('error', reject)
  })

  try {
    const trace = await approvalTrace((path, init) =>
      fetch(`http://127.0.0.1:${port}${path}`, init),
    )
    for (const { path, status, body } of trace)
      console.log(`${path} -> ${status} ${body}`)
    return trace
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
}

console.log('== 層で分けた版 ==')
const byLayerTrace = await run(byLayer())
console.log('\n== 機能で分けた版 ==')
const byFeatureTrace = await run(byFeature())
deepStrictEqual(byLayerTrace, byFeatureTrace)
console.log('\nHTTP のステータスと JSON が一致')
