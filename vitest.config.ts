import { configDefaults, defineConfig } from 'vitest/config';

// Astro's tsconfig keeps JSX as-is for its own compiler; tests need it compiled.
export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  // The Playwright suites (npm run e2e, npm run visual) run in a browser through their own runner, not through vitest.
  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**', 'tests/visual/**'],
    // Many tests load a whole registry (about 1,500 calculators and 600 tools) while dozens of workers start at once, so on a busy
    // machine a test that takes 1 s alone can take over 5 s, vitest's default. On 9 Dec four full runs in a row each failed
    // 1 to 4 tests with "timed out in 5000ms", a different set every time, and each passed alone. A limit written inside a test
    // (the slowest whole-registry ones have 60 to 180 s) still wins; this is the default for all the rest.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
