import { equal } from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// ドメインが保存する値の名前を変えた版を一時ディレクトリに作り、HTTP のテストをかける
const root = join(import.meta.dirname, '..')
const directory = mkdtempSync(join(tmpdir(), 'onion-rename-'))

try {
  for (const name of [
    'src',
    'without-mapping',
    'tests/http.test.ts',
    'package.json',
    'tsconfig.json',
    'vitest.config.ts',
  ]) {
    cpSync(join(root, name), join(directory, name), { recursive: true })
  }
  symlinkSync(
    join(root, 'node_modules'),
    join(directory, 'node_modules'),
    'junction',
  )
  execFileSync('git', ['apply', join(root, 'changes/rename-applicant.patch')], {
    cwd: directory,
  })

  const run = (...args: string[]) =>
    spawnSync(process.execPath, args, { cwd: directory, stdio: 'inherit' })
  equal(run('node_modules/typescript/bin/tsc').status, 0)
  console.log('型検査は通る')
  equal(run('node_modules/vitest/vitest.mjs', 'run').status, 1)
} finally {
  rmSync(directory, { recursive: true, force: true })
}
