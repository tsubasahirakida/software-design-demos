import { describe, expect, it } from 'vitest'
import { createExecutor, type Command, type Status } from './command.js'

describe('Command', () => {
  it('成功も失敗も記録する。値なので JSON にして保存できる', () => {
    const executor = createExecutor(
      new Map<string, Status>([['1', 'submitted']]),
    )
    const approve: Command = { type: 'approve', reportId: '1', by: 'suzuki' }

    executor.execute(approve)
    executor.execute(approve)

    expect(executor.audit.map((entry) => entry.outcome)).toEqual([
      'done',
      'not_submitted',
    ])
    expect(JSON.parse(JSON.stringify(approve))).toEqual(approve)
  })
})
