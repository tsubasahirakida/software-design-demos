// 前回の申請を写して、下書きを作る
export type Item = { date: string; amount: number; memo: string }
export type Draft = { applicantId: string; items: Item[] }

// スプレッドは1段だけのコピー。items の中身は元と同じもの
export const shallowCopy = (draft: Draft): Draft => ({ ...draft })

// structuredClone は入れ子まで写す
export const deepCopy = (draft: Draft): Draft => structuredClone(draft)

// クラスのインスタンスは、structuredClone ではメソッドが失われる
export class TemplateReport {
  readonly items: Item[]

  constructor(items: Item[]) {
    this.items = items
  }

  total(): number {
    return this.items.reduce((sum, item) => sum + item.amount, 0)
  }
}
