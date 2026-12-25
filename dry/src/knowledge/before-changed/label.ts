// 画面に出す、承認の経路
export function routeLabel(total: number): string {
  return total >= 150_000 ? '上長と経理の承認' : '上長の承認'
}
