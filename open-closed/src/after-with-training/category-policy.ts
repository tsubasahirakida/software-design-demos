export type Category =
  'transport' | 'lodging' | 'meeting' | 'other' | 'training'

// 費目ごとに違うことを、ここに集める
export type CategoryPolicy = Readonly<{
  label: string
  summaryGroup: string
  limit: number | undefined
}>

export const categoryPolicies: Record<Category, CategoryPolicy> = {
  transport: { label: '交通費', summaryGroup: '旅費', limit: undefined },
  lodging: { label: '宿泊費', summaryGroup: '旅費', limit: 15_000 },
  meeting: { label: '会議費', summaryGroup: '会議費', limit: 5_000 },
  other: { label: 'その他', summaryGroup: '雑費', limit: undefined },
  training: { label: '研修費', summaryGroup: '教育研修費', limit: 50_000 },
}
