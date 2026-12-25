import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // src/broken は、失敗することを demo で見せるためのテスト
    exclude: [...configDefaults.exclude, 'src/broken/**'],
  },
})
