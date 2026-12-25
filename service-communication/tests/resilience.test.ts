import { describe, expect, it } from 'vitest'
import { RemoteError, type Call } from '../platform/call.js'
import { withCircuitBreaker, withRetry } from '../platform/resilience.js'

const down = () => new RemoteError('organization', '接続できません', true)

// 指定した回数だけ失敗してから成功する呼び出し
function flaky(failTimes: number, error: () => RemoteError = down) {
  let calls = 0
  const call: Call = () => {
    calls++
    return calls <= failTimes ? Promise.reject(error()) : Promise.resolve('ok')
  }
  return { call, count: () => calls }
}

const get = (call: Call) => call('organization', 'GET', '/employees')
const noSleep = () => Promise.resolve()

describe('リトライ', () => {
  it('一時的な失敗は、送り直して成功する', async () => {
    const target = flaky(2)
    const call = withRetry(target.call, { retries: 2, sleep: noSleep })
    await expect(get(call)).resolves.toBe('ok')
    expect(target.count()).toBe(3)
  })

  it('送り直しても変わらない失敗は、送り直さない', async () => {
    const target = flaky(
      1,
      () => new RemoteError('organization', 'HTTP 404', false),
    )
    const call = withRetry(target.call, { retries: 2, sleep: noSleep })
    await expect(get(call)).rejects.toThrow('HTTP 404')
    expect(target.count()).toBe(1)
  })

  it('待ち時間の上限は倍々に伸びて、頭打ちになる', async () => {
    const waits: number[] = []
    const call = withRetry(flaky(5).call, {
      retries: 5,
      baseMs: 100,
      capMs: 500,
      random: () => 0.999,
      sleep: (ms) => {
        waits.push(ms)
        return Promise.resolve()
      },
    })
    await get(call)
    expect(waits).toEqual([99, 199, 399, 499, 499])
  })
})

describe('サーキットブレーカー', () => {
  function setup(failTimes: number) {
    let time = 0
    const changes: string[] = []
    const target = flaky(failTimes)
    const call = withCircuitBreaker(target.call, {
      threshold: 3,
      resetMs: 1000,
      now: () => time,
      onChange: (from, to) => changes.push(`${from} → ${to}`),
    })
    const advance = (ms: number) => (time += ms)
    return { call, target, changes, advance }
  }

  it('続けて3回失敗すると開いて、相手を呼ばなくなる', async () => {
    const { call, target, changes } = setup(10)
    for (let i = 0; i < 3; i++) await expect(get(call)).rejects.toThrow()
    await expect(get(call)).rejects.toThrow('遮断中')
    expect(target.count()).toBe(3)
    expect(changes).toEqual(['closed → open'])
  })

  it('時間がたつと1回だけ試して、成功すれば閉じる', async () => {
    const { call, changes, advance } = setup(3)
    for (let i = 0; i < 3; i++) await expect(get(call)).rejects.toThrow()
    advance(1000)
    await expect(get(call)).resolves.toBe('ok')
    expect(changes).toEqual([
      'closed → open',
      'open → half-open',
      'half-open → closed',
    ])
  })

  it('試した1回が失敗すると、また開く', async () => {
    const { call, target, changes, advance } = setup(10)
    for (let i = 0; i < 3; i++) await expect(get(call)).rejects.toThrow()
    advance(1000)
    await expect(get(call)).rejects.toThrow('接続できません')
    await expect(get(call)).rejects.toThrow('遮断中')
    expect(target.count()).toBe(4)
    expect(changes.at(-1)).toBe('half-open → open')
  })
})
