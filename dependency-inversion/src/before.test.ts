import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

// 準備:ここから
// メールは vi.mock で差し替え、DB はテスト用のファイルを用意する
vi.mock('./before/mail.js', () => ({ sendMail: vi.fn() }))
const dir = mkdtempSync(join(tmpdir(), 'expense-'))
process.env.DB_PATH = join(dir, 'test.db')
// sqlite-store は読み込んだ瞬間に DB を開くので、環境変数のあとで読み込む
const { approve } = await import('./before/approve.js')
const { findReport, saveReport, closeDatabase } =
  await import('./before/sqlite-store.js')

beforeEach(() => {
  saveReport({ id: '1', applicantId: 'sato', status: 'submitted' })
})

afterAll(() => {
  closeDatabase()
  rmSync(dir, { recursive: true, force: true })
})
// 準備:ここまで

describe('承認（before）', () => {
  it('上長が承認すると、承認済みになる', () => {
    approve('1', { userId: 'suzuki', role: 'manager' })
    expect(findReport('1')?.status).toBe('approved')
  })

  it('本人は承認できない', () => {
    const result = approve('1', { userId: 'sato', role: 'manager' })
    expect(result).toEqual({ ok: false, error: 'own_report' })
  })
})
