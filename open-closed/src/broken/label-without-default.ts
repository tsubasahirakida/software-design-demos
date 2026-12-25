import type { Category } from '../before-with-training/category.js'

// default を書かない switch。training を書き忘れている
export function labelOf(category: Category): string {
  switch (category) {
    case 'transport':
      return '交通費'
    case 'lodging':
      return '宿泊費'
    case 'meeting':
      return '会議費'
    case 'other':
      return 'その他'
  }
}
