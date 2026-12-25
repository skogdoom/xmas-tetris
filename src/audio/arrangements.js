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

const FINALE = {
  song: 'joy', bpm: 132, lead: 'bell', wind: 0,
  parts: new Set(['lead', 'echo', 'bass', 'pad', 'pluck', 'choir', 'sleigh', 'drum']),
};

/** What to play on a level. */
export function arrangementFor(level) {
  const { chapter, step } = chapterOf(level);
  if (chapter === 5 && step === 4) return FINALE;
  const { add, ...rest } = CHAPTERS[chapter];
  return { ...rest, parts: new Set(add.slice(0, step).flat()) };
}
