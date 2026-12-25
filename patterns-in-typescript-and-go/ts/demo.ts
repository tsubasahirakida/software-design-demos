import { spawnSync } from 'node:child_process'
import { AcmeMailClient, acmeNotifier } from './adapter.js'
import { withLogging } from './decorator.js'
import { allItems } from './iterator.js'
import { byAmount, byCategory } from './strategy.js'

const run = (command: string, args: string[]) => {
  const result = spawnSync(command, args, { encoding: 'utf8' })
  return { status: result.status, output: result.stdout + result.stderr }
}

console.log('== TypeScript ==')
const lodging = { total: 20_000, categories: ['lodging'] }
console.log(`金額で決める: ${byAmount(lodging).join(' → ')}`)
console.log(`費目で決める: ${byCategory(lodging).join(' → ')}`)

const client = new AcmeMailClient()
const notifier = acmeNotifier(client)
const send = withLogging(
  (to, message) => notifier.send(to, message),
  (line) => console.log(line),
)
send('sato', '承認されました')
console.log(client.delivered[0])

for (const [id, amount] of allItems([{ id: '1', amounts: [1200, 800] }])) {
  console.log(`申請 ${id}: ${amount} 円`)
}

console.log('\n== Go ==')
process.stdout.write(run('go', ['-C', 'go', 'run', './cmd/demo']).output)

console.log('\n== 状態を足して、直し忘れる：TypeScript の型検査 ==')
process.stdout.write(
  run('node_modules/.bin/tsc', [
    '-p',
    'tsconfig.broken.json',
    '--pretty',
    'false',
  ]).output,
)

console.log('\n== 状態を足して、直し忘れる：Go ==')
console.log(
  `go vet の終了コード: ${run('go', ['-C', 'go', 'vet', './...']).status}`,
)
