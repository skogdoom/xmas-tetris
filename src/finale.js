// The last level, and the secret one, build up to a finale, one step for each line removed.
import { SECRET_LEVEL, SECRET_LEVEL_LINES } from './levels.js';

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

/** New Year's Eve counts down from ten first, so everything happens later. */
export const NEW_YEAR = {
  hudGone: 1900,
  countdown: 2200, // ten is shown
  count: 620, // time for each number
  burst: 2200 + 10 * 620, // midnight
  horseUp: 11400,
  year: 11800, // the new year is written with fireworks
  letters: 14200,
  prompt: 18200,
};

/** The clock in Stockholm, in minutes before (negative) midnight. */
export const minutesToMidnight = (step) => step - SECRET_LEVEL_LINES;
const clock = (step) => `23:${60 + minutesToMidnight(step)}`;

export const NEW_YEAR_SIGNS = [
  ['Cold', 'bubbly'], ['Sparklers', 'out'], ['Metro on', 'time?!'], ['A moose', 'arrives'],
  ['Cinnamon', 'bun wheel'], ['Swans in', 'hats'], ['Disco', 'quartet'], ['Same pro-', 'cedure...'],
  ['Disco', 'globe'], ['The royal', 'ship Vasa'], ['...sinks', 'again'], ['One more', 'bun'],
  ['Flat-pack', 'rockets'], ['A screw', 'missing'], ['Little', 'frogs'], ['Fermented', 'herring!'],
  ['Three', 'crowns'], ['Flying', 'horses'], ['Whose is', 'that sub?'], ['City hall', 'lasers'],
  ['Fountains', 'of fire'], ['Everybody', 'outside'], ['Glasses', 'up!'], ['One last', 'line!'],
].map((lines, i) => [clock(i + 1), ...lines]);

/** The year that is about to begin, or that just has. */
export const newYear = (now = new Date()) => now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);

/**
 * What the view and the sound need to know about each finale. star: where the last blocks gather, in the scene.
 * greeting: which text of the layout to show. rockets: how many go up in the finale, compared to the usual.
 * early: how long before the burst the first ones take off.
 */
export const finaleOf = (level) => (level === SECRET_LEVEL
  ? { times: NEW_YEAR, signs: NEW_YEAR_SIGNS, star: { x: 240, y: 112 }, greeting: 'newYear', look: 'sweden', rockets: 2.6, early: 650 }
  : { times: FINALE, signs: FINALE_SIGNS, star: { x: 240, y: 73 }, greeting: 'finale', look: 'candy', rockets: 1, early: 0 });

/** How far along something is between two times, from 0 to 1. */
export const progress = (now, from, to) => Math.max(0, Math.min(1, (now - from) / (to - from)));
