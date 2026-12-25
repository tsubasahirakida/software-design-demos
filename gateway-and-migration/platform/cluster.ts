// 起動役。サービスを子プロセスとして起動し、要求を送り、全部を終了させる
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { CallRecord } from './call.js'

export type ServiceSpec = {
  name: string
  entry: string
  env?: Record<string, string>
}

export type Who = { user: string; role?: string }

export type Reply = { status: number; text: string; servedBy?: string }

const root = join(import.meta.dirname, '..')

const alive = (child: ChildProcess) =>
  child.exitCode === null && child.signalCode === null

export async function startCluster(specs: ServiceSpec[]) {
  const dir = mkdtempSync(join(tmpdir(), 'services-'))
  const registryFile = join(dir, 'registry.json')
  const registry: Record<string, string> = {}
  const children = new Map<string, ChildProcess>()
  const started: ChildProcess[] = []

  function start(spec: ServiceSpec): Promise<void> {
    const child = spawn(process.execPath, ['--import', 'tsx', spec.entry], {
      cwd: root,
      env: {
        ...process.env,
        ...spec.env,
        REGISTRY_FILE: registryFile,
        // 各サービスが DB のファイルを置く場所。終了時にまとめて消す
        DATA_DIR: dir,
      },
      stdio: ['pipe', 'pipe', 'inherit'],
    })
    children.set(spec.name, child)
    started.push(child)
    return new Promise((resolve, reject) => {
      createInterface({ input: child.stdout }).on('line', (line) => {
        const port = /^PORT (\d+)$/.exec(line)?.[1]
        if (!port) return
        registry[spec.name] = `http://127.0.0.1:${port}`
        writeFileSync(registryFile, JSON.stringify(registry))
        resolve()
      })
      child.once('exit', () => reject(new Error(`${spec.name} が起動しません`)))
    })
  }

  // プロセスが終わるのを待つ。自分で落ちる実験でも使う
  async function exited(name: string): Promise<void> {
    const child = children.get(name)
    if (!child || !alive(child)) return
    await new Promise((resolve) => child.once('exit', resolve))
  }

  async function stop(name: string): Promise<void> {
    const waiting = exited(name)
    children.get(name)?.kill()
    await waiting
  }

  async function request(
    service: string,
    method: string,
    path: string,
    who?: Who,
    body?: unknown,
  ): Promise<Reply> {
    const headers: Record<string, string> = {}
    if (who) headers['x-user-id'] = who.user
    if (who?.role) headers['x-role'] = who.role
    try {
      const response = await fetch(`${registry[service]}${path}`, {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
      })
      return {
        status: response.status,
        text: await response.text(),
        servedBy: response.headers.get('x-served-by') ?? '',
      }
    } catch {
      return { status: 0, text: `${service} に接続できません` }
    }
  }

  // 前に呼んでから起きた、サービスどうしの呼び出し
  async function calls(): Promise<CallRecord[]> {
    const lists = await Promise.all(
      [...children]
        .filter(([, child]) => alive(child))
        .map(async ([name]) => {
          const reply = await request(name, 'GET', '/_calls')
          return JSON.parse(reply.text) as CallRecord[]
        }),
    )
    return lists.flat().sort((a, b) => a.at - b.at)
  }

  // サービスが書き留めたこと（再試行やブレーカーの切り替わり）
  async function notes(service: string): Promise<string[]> {
    const reply = await request(service, 'GET', '/_notes')
    return JSON.parse(reply.text) as string[]
  }

  // 全部を止めて、残っているプロセスの数を返す
  async function shutdown() {
    await Promise.all([...children.keys()].map(stop))
    rmSync(dir, { recursive: true, force: true })
    const remaining = started.filter((child) => {
      try {
        // シグナル 0 は送らずに、プロセスがあるかだけを調べる
        process.kill(child.pid!, 0)
        return true
      } catch {
        return false
      }
    })
    return { started: started.length, remaining: remaining.length }
  }

  try {
    for (const spec of specs) await start(spec)
  } catch (error) {
    await shutdown()
    throw error
  }
  return { dir, request, calls, notes, exited, stop, start, shutdown }
}

export type Cluster = Awaited<ReturnType<typeof startCluster>>
