import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['{naming,shared-model,bounded}/**/*.test.ts'],
  },
})
