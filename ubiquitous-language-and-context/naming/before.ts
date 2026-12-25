// 悪い例：テーブルの列名と番号が、そのままコードに出る
export type ExpRec = {
  exp_id: string
  appl_emp_cd: string
  appl_sts: number // 0: 下書き 1: 提出 2: 承認 3: 差し戻し 4: 支払い済み
  flag1: boolean // 経理の確認が要るか（名前からは分からない）
  rmks: string
}

export function updateStatus(rec: ExpRec, sts: number): void {
  rec.appl_sts = sts
}
