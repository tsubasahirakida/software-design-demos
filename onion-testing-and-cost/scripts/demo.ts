import { spawnSync } from 'node:child_process'

const run = (...args: string[]) => {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const suites = ['domain', 'application', 'repository', 'http']
for (const suite of suites) {
  console.log(`\n== ${suite} ==`)
  run('node_modules/vitest/vitest.mjs', 'run', `tests/${suite}.test.ts`)
}

console.log('\n== 内部フィールドの改名 ==')
run('--import', 'tsx', 'scripts/rename.ts')
