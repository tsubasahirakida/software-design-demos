import { categoryPolicies, type Category } from './category-policy.js'

export const labelOf = (category: Category): string =>
  categoryPolicies[category].label
