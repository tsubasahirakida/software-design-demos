// 最初の1回だけ失敗する、デモ用の送信
export function flakySend(log: (line: string) => void) {
  let calls = 0
  return (to: string, message: string): void => {
    calls += 1
    if (calls === 1) {
      log('  （1回目の送信は失敗）')
      throw new Error('接続に失敗しました')
    }
    log(`  [メール] ${to} さんへ: ${message}`)
  }
}
