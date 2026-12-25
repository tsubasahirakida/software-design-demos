import { printDiff } from './diff.js'
import { afterManagerApproval } from './knowledge/before-forgot/decide.js'
import { routeLabel } from './knowledge/before-forgot/label.js'
import { submittedMessage } from './knowledge/before-forgot/message.js'

console.log('== 基準を15万円にする（3か所に書いた版） ==')
printDiff('knowledge/before', 'knowledge/before-changed')

console.log('\n== 基準を15万円にする（1か所にした版） ==')
printDiff('knowledge/after', 'knowledge/after-changed')

console.log('\n== label.ts を直し忘れた版で、12万円の申請 ==')
console.log(`上長が承認したあと: ${afterManagerApproval(120_000)}`)
console.log(`画面の表示: ${routeLabel(120_000)}`)
console.log(`提出の文面: ${submittedMessage('1', 120_000)}`)

console.log('\n== 形が同じ検証に、別々の変更が来る（まとめた版） ==')
printDiff('coincidence/before', 'coincidence/before-changed')

console.log('\n== 同じ変更（別々の版） ==')
printDiff('coincidence/after', 'coincidence/after-changed')
