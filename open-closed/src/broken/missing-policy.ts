import type { CategoryPolicy } from '../after/category-policy.js'

// 費目の型に training を足して、定義を書き忘れた場合
type Category = 'transport' | 'lodging' | 'meeting' | 'other' | 'training'

export const categoryPolicies: Record<Category, CategoryPolicy> = {
  transport: { label: '交通費', summaryGroup: '旅費', limit: undefined },
  lodging: { label: '宿泊費', summaryGroup: '旅費', limit: 15_000 },
  meeting: { label: '会議費', summaryGroup: '会議費', limit: 5_000 },
  other: { label: 'その他', summaryGroup: '雑費', limit: undefined },
}
