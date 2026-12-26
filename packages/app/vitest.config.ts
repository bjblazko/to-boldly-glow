import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Whole tours are flown frame by frame: seconds of work, more on a busy machine.
    testTimeout: 30_000,
  },
})
