import { defineConfig } from 'vitest/config';

/**
 * Unit tests: `test/unit/**` and the card's `card/test/**` (DOM via happy-dom). No database, no network; services run against
 * fake repositories and providers.
 */
export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts', 'card/test/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    coverage: { provider: 'v8', reportsDirectory: 'coverage', include: ['src/**/*.ts'] },
  },
});
