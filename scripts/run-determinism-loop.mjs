/**
 * Content: Runs the unit, property, SQLite WAL, and contract test suite 5 consecutive
 * times to detect flaky or order-dependent tests.
 * Functions: runLoop(iterations)
 */
import { spawnSync } from 'node:child_process';

const ITERATIONS = Number(process.env.DETERMINISM_RUNS || 5);
const TEST_COMMAND = process.env.DETERMINISM_CMD || 'npm test';

for (let i = 1; i <= ITERATIONS; i += 1) {
  console.log(`\n[determinism] Run ${i}/${ITERATIONS}`);
  const result = spawnSync(TEST_COMMAND, {
    stdio: 'inherit',
    shell: true,
  });
  if (result.status !== 0) {
    console.error(`[determinism] FAILED on run ${i}/${ITERATIONS}`);
    process.exit(result.status ?? 1);
  }
}

console.log(`\n[determinism] PASSED ${ITERATIONS}/${ITERATIONS} consecutive runs.`);
