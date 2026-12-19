// npm run rogue:report: the run bot's balance report (tests/sim/rogue.report.ts), not part of
// npm test: it plays whole runs and takes minutes. ROGUE_SEEDS (default 20) runs, each up to
// ROGUE_HOLES holes (default 12).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/sim/**/*.report.ts'], testTimeout: 7_200_000 },
});
