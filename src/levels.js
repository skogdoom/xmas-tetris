export const LEVEL_COUNT = 24;
export const LINES_PER_LEVEL = 5;
export const LAST_LEVEL_LINES = 10; // the last level is longer, to build up to the finale
export const SECRET_LEVEL = 31; // New Year's Eve, played on that day or by asking for it in the address
export const SECRET_LEVEL_LINES = 25; // one for each minute from 23:35 to midnight

const SLOWEST_MS = 1000;
const FASTEST_MS = 150;

/** Lines on a level that ends the game with a finale. 0 for the others. */
export const finaleLines = (level) =>
  ({ [LEVEL_COUNT]: LAST_LEVEL_LINES, [SECRET_LEVEL]: SECRET_LEVEL_LINES })[level] ?? 0;

/** Lines removed since the start of the game when a level is finished. */
export const linesToFinish = (level) => (level - 1) * LINES_PER_LEVEL + (finaleLines(level) || LINES_PER_LEVEL);

/** Whether a game can be started on this level. */
export const isLevel = (level) =>
  level === SECRET_LEVEL || (Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT);

/** Where a game starts on this day, in the player's own time zone: on 31 December it is New Year's Eve. */
export const firstLevel = (now = new Date()) => (now.getMonth() === 11 && now.getDate() === 31 ? SECRET_LEVEL : 1);

/**
 * Milliseconds per row. Every level is faster than the last by the same ratio.
 * The secret level starts as fast as the last one and speeds up with each line (finaleStep).
 */
export function gravityMs(level, finaleStep = 0) {
  if (level === SECRET_LEVEL) return FASTEST_MS - finaleStep * 1.25;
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

const SECRET_NAME = ['New Year', 'Stockholm'];

export const levelName = (level) => (level === SECRET_LEVEL ? SECRET_NAME : LEVEL_NAMES[level - 1]);

export const LEVELS_PER_CHAPTER = 4;

/** chapter counts from 0, step from 1 to 4. The secret level is a chapter of its own. */
export function chapterOf(level) {
  if (level === SECRET_LEVEL) return { chapter: LEVEL_COUNT / LEVELS_PER_CHAPTER, step: 1 };
  return {
    chapter: Math.floor((level - 1) / LEVELS_PER_CHAPTER),
    step: ((level - 1) % LEVELS_PER_CHAPTER) + 1,
  };
}
