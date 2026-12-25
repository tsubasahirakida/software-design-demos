import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // テストごとにプロセスを起動するので、長めに待つ
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
