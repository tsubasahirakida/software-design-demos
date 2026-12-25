import { notifyApproved as after } from './after/notify.js'
import { notifyApproved as afterWithChat } from './after-with-chat/notify.js'
import { notifyApproved as before } from './before/notify.js'
import { printDiff, printSize } from './diff.js'
import { overLimit as clever } from './one-liner/clever.js'
import type { Item } from './one-liner/limits.js'
import { overLimit as plain } from './one-liner/plain.js'

console.log('== 同じ通知を送る ==')
before('sato', '1')
after('sato', '1')

console.log('\n== 大きさ ==')
printSize('before')
printSize('after')

console.log('\n== チャットを足す（プラグイン機構がある版） ==')
printDiff('before', 'before-with-chat')
printSize('before-with-chat')

console.log('\n== チャットを足す（関数だけの版） ==')
printDiff('after', 'after-with-chat')
printSize('after-with-chat')
afterWithChat('sato', '1')

console.log('\n== 費目の上限の判定 ==')
const items: Item[] = [
  { category: 'lodging', amount: 9_000 },
  { category: 'lodging', amount: 9_000 },
  { category: 'meeting', amount: 5_000 },
]
console.log(`1つの式: ${clever(items).join()}`)
console.log(`素直な数行: ${plain(items).join()}`)
