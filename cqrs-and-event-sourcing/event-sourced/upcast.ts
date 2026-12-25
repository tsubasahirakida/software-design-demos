// 古い形の出来事を、読むときに今の形に直す。保存した行は書き換えない
import type { ReportEvent } from './events.js'

export function upcast(stored: ReportEvent): ReportEvent {
  if (stored.type === 'ItemAdded' && !('taxRate' in stored)) {
    // 仮の決め：税率を持たなかった出来事は 10% とする
    return { ...(stored as ReportEvent & { type: 'ItemAdded' }), taxRate: 10 }
  }
  return stored
}
