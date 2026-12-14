import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['apps/web/src/**/*.ts', 'scripts/**/*.ts'],
      exclude: ['apps/web/src/app/router.ts', 'apps/web/src/routeTree.gen.ts'],
      autoAttachSubprocess: true,
      reporter: ['text', 'html'],
      thresholds: { perFile: true, lines: 90, statements: 90, functions: 90, branches: 85 },
    },
  },
})
