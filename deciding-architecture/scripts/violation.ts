// 承認のときにも月の上限を確かめ直す変更を入れて、何が止めるかを見る。
// src をコピーした作業用のフォルダに入れるので、元のコードは変わらない
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const bin = (name: string) => join(root, 'node_modules/.bin', name)
const work = mkdtempSync(join(root, '.violation-'))

function run(name: string, args: string[]): string {
  try {
    return execFileSync(bin(name), args, {
      cwd: work,
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, NO_COLOR: '1' },
    })
  } catch (error) {
    const { stdout, stderr } = error as { stdout: string; stderr: string }
    return stdout + stderr
  }
}

const BEFORE = `    return change(id, async (report) =>
      report.approve(actor, await routeOf(report), now()),
    )`

const AFTER = `    return change(id, async (report) => {
      const others = await reports.findByApplicant(report.applicantId)
      const limit = checkMonthlyLimit(report, others)
      if (!limit.ok) return limit
      return report.approve(actor, await routeOf(report), now())
    })`

try {
  for (const file of [
    'src',
    'checks',
    'tests',
    'tsconfig.json',
    'vitest.config.ts',
    '.dependency-cruiser.cjs',
  ]) {
    cpSync(join(root, file), join(work, file), { recursive: true })
  }

  const service = join(
    work,
    'src/modules/expense/application/report-service.ts',
  )
  const source = readFileSync(service, 'utf8')
  if (!source.includes(BEFORE)) throw new Error('書き換える場所がありません')
  writeFileSync(service, source.replace(BEFORE, AFTER))

  console.log('== 型検査 ==')
  console.log(run('tsc', ['-p', 'tsconfig.json']) || 'エラーなし')
  console.log('== dependency-cruiser ==')
  console.log(
    run('depcruise', ['--config', '.dependency-cruiser.cjs', 'src']).trim(),
  )
  console.log('\n== テスト（失敗と集計の行だけ） ==')
  for (const line of run('vitest', ['run']).split('\n')) {
    if (/FAIL|AssertionError|Test Files|^ +Tests /.test(line)) {
      console.log(line)
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
