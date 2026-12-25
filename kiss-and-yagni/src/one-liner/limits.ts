export type Category = 'transport' | 'lodging' | 'meeting' | 'other'
export type Item = { category: Category; amount: number }

export const limits: Readonly<Partial<Record<Category, number>>> = {
  lodging: 15_000,
  meeting: 5_000,
}
