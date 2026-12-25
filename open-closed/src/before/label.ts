import type { Category } from './category.js'

// 画面に出す費目の名前
export function labelOf(category: Category): string {
  switch (category) {
    case 'transport':
      return '交通費'
    case 'lodging':
      return '宿泊費'
    case 'meeting':
      return '会議費'
    default:
      return 'その他'
  }
}
