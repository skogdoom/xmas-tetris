export const LEVEL_COUNT = 24;
export const LINES_PER_LEVEL = 5;
export const LAST_LEVEL_LINES = 10; // the last level is longer, to build up to the finale

const SLOWEST_MS = 1000;
const FASTEST_MS = 150;

/** Lines removed since the start of the game when a level is finished. */
export const linesToFinish = (level) =>
  level * LINES_PER_LEVEL + (level === LEVEL_COUNT ? LAST_LEVEL_LINES - LINES_PER_LEVEL : 0);

/** Milliseconds per row. Every level is faster than the last by the same ratio. */
export function gravityMs(level) {
  const t = (level - 1) / (LEVEL_COUNT - 1);
  return SLOWEST_MS * (FASTEST_MS / SLOWEST_MS) ** t;
}

/** Shown when a level starts: two short lines, at most 9 characters each. */
export const LEVEL_NAMES = [
  ['Starry', 'forest'], ['First', 'frost'], ['Quiet', 'snowfall'], ['A Santa', 'at night'],
  ['Yule', 'bonfire'], ['The Yule', 'goat'], ['Runes and', 'mistletoe'], ['Odin on', 'Sleipnir'],
  ['Village', 'lights'], ['Advent', 'candles'], ['Lucia', 'morning'], ['Rooftop', 'Santas'],
  ['The bare', 'tree'], ['Baubles', 'and light'], ['The', 'star'], ['Dancing', 'Santas'],
  ['Wrapped', 'presents'], ['Ginger-', 'bread'], ['The', 'reindeer'], ['Santa', 'workshop'],
  ['Church', 'bells'], ['The', 'nativity'], ['Angels', 'aloft'], ['Holy', 'night'],
];

export const LEVELS_PER_CHAPTER = 4;

/** chapter counts from 0, step from 1 to 4. */
export function chapterOf(level) {
  return {
    chapter: Math.floor((level - 1) / LEVELS_PER_CHAPTER),
    step: ((level - 1) % LEVELS_PER_CHAPTER) + 1,
  };
}
