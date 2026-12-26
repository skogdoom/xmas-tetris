// The last level builds up to the finale, one step for each line removed.

/** When things happen after the last line, in ms. Picture and sound both follow this. */
export const FINALE = {
  hudGone: 1900, // the board has faded away
  burst: 2300, // the hush ends: flash, music and the first fireworks
  treeGrown: 4300,
  lightsLit: 5600,
  letters: 4600, // the greeting starts to drop in
  prompt: 7600, // score is shown, and the player may start again
};

/** Shown for each line removed on the last level, at most 9 characters a line. */
export const FINALE_SIGNS = [
  ['9 to go', 'The star', 'awakens'],
  ['8 to go', 'Falling', 'stars'],
  ['7 to go', 'Lucia', 'singers'],
  ['6 to go', 'Santas', 'gather'],
  ['5 to go', 'Odin and', 'Santa'],
  ['4 to go', 'Even more', 'Santas'],
  ['3 to go', 'A golden', 'dawn'],
  ['2 to go', 'First', 'rockets'],
  ['1 to go', 'One more', 'line!'],
];

/** How far along something is between two times, from 0 to 1. */
export const progress = (now, from, to) => Math.max(0, Math.min(1, (now - from) / (to - from)));
