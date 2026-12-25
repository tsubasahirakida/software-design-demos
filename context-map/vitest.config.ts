import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['{without-acl,with-acl}/**/*.test.ts'],
  },
})
