import { chapterOf } from '../levels.js';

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

/** What to play on a level. finaleStep: lines removed on the last level. */
export function arrangementFor(level, finaleStep = 0) {
  const { chapter, step } = chapterOf(level);
  if (chapter === 5 && step === 4) {
    const steps = LAST_STEPS.slice(0, finaleStep + 1);
    return { ...LAST, bpm: steps.at(-1).bpm, parts: new Set(steps.flatMap(({ add }) => add)) };
  }
  const { add, ...rest } = CHAPTERS[chapter];
  return { ...rest, parts: new Set(add.slice(0, step).flat()) };
}
