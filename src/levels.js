export const LEVEL_COUNT = 24;
export const LINES_PER_LEVEL = 5;

const SLOWEST_MS = 1000;
const FASTEST_MS = 150;

/** Milliseconds per row. Every level is faster than the last by the same ratio. */
export function gravityMs(level) {
  const t = (level - 1) / (LEVEL_COUNT - 1);
  return SLOWEST_MS * (FASTEST_MS / SLOWEST_MS) ** t;
}
