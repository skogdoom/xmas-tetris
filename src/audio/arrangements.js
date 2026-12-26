import { SECRET_LEVEL, chapterOf } from '../levels.js';

// Each step of a chapter adds the parts in its own list to those before it.
const CHAPTERS = [
  { song: 'godRest', bpm: 76, lead: 'box', wind: 1, add: [[], ['lead'], ['pad'], ['bass', 'sleigh']] },
  { song: 'yule', bpm: 200, lead: 'flute', wind: 0.4, add: [['lead', 'drum'], ['bass'], ['pad'], ['echo', 'sleigh']] },
  { song: 'wenceslas', bpm: 112, lead: 'flute', wind: 0.2, add: [['lead', 'bass'], ['pluck'], ['choir'], ['sleigh', 'drum']] },
  { song: 'deck', bpm: 132, lead: 'bell', wind: 0, add: [['lead', 'bass'], ['pluck', 'sleigh'], ['pad'], ['drum', 'echo']] },
  { song: 'jingle', bpm: 168, lead: 'box', wind: 0, add: [['lead', 'bass', 'pluck'], ['sleigh'], ['echo'], ['drum']] },
  { song: 'silent', bpm: 84, lead: 'bell', wind: 0, add: [['lead', 'pad'], ['bass'], ['choir', 'echo'], []] },
];

// The last level grows with each line removed, by a part or just in speed. The last entry is for the finale itself.
const LAST = { song: 'joy', lead: 'bell', wind: 0 };
const LAST_STEPS = [
  { bpm: 118, add: ['lead', 'bass', 'pad'] },
  { bpm: 120, add: ['pluck'] },
  { bpm: 122, add: ['sleigh'] },
  { bpm: 124, add: ['choir'] },
  { bpm: 127, add: ['drum'] },
  { bpm: 130, add: ['echo'] },
  { bpm: 133, add: ['flute'] },
  { bpm: 136, add: [] },
  { bpm: 140, add: ['roll'] },
  { bpm: 146, add: [] },
  { bpm: 126, add: ['tower'] },
];

// New Year's Eve starts with one nyckelharpa and a ticking clock, and ends with the whole village.
const SECRET_SONGS = [[23, 'helan'], [19, 'appelbo'], [10, 'slangpolska'], [0, 'appelbo']]; // from which step
const SECRET_PARTS = {
  0: ['harpa', 'tick'], 1: ['drone'], 3: ['bass'], 5: ['pluck'], 7: ['dragspel'], 9: ['stomp'], 12: ['second'],
  15: ['flute'], 17: ['choir'], 19: ['echo'], 23: ['claps', 'roll', 'piano', 'stack'], 25: ['tower'],
};
/** On these lines the band stops and people sing by themselves, before the last glass. */
export const QUIET_STEPS = [21, 22];

function newYearsEve(step) {
  if (QUIET_STEPS.includes(step)) return { song: 'appelbo', wind: 0.4, bpm: 70, parts: new Set(['voices', 'tick']) };
  const [, song] = SECRET_SONGS.find(([from]) => step >= from);
  const parts = Object.entries(SECRET_PARTS).filter(([from]) => Number(from) <= step).flatMap(([, add]) => add);
  return { song, wind: 0.25, bpm: 88 + step * 1.6, parts: new Set(parts) };
}

/** What to play on a level. finaleStep: lines removed on a level with a finale. */
export function arrangementFor(level, finaleStep = 0) {
  if (level === SECRET_LEVEL) return newYearsEve(finaleStep);
  const { chapter, step } = chapterOf(level);
  if (chapter === 5 && step === 4) {
    const steps = LAST_STEPS.slice(0, finaleStep + 1);
    return { ...LAST, bpm: steps.at(-1).bpm, parts: new Set(steps.flatMap(({ add }) => add)) };
  }
  const { add, ...rest } = CHAPTERS[chapter];
  return { ...rest, parts: new Set(add.slice(0, step).flat()) };
}
