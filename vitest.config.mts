import { defineConfig } from 'vitest/config';

// These files run database-wide deadline/OCOP sweeps with different clocks.
// Keep them separate from every other file, and from one another.
const sweeps = [
  'tests/after-sales.test.ts',
  'tests/checkout.test.ts',
  'tests/dispatch.test.ts',
  'tests/production-t65.test.ts',
  'tests/restart-t65.test.ts',
  'tests/vnpay-sandbox.test.ts',
];

export default defineConfig({
  oxc: { jsx: 'automatic' },
  test: {
    projects: [
      { test: { name: 'sweeps', include: sweeps, fileParallelism: false, sequence: { groupOrder: 0 } } },
      { test: { name: 'other', include: ['tests/*.test.{ts,tsx}'], exclude: sweeps, sequence: { groupOrder: 1 } } },
    ],
  },
});
