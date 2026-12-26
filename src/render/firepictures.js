import { glyphBits } from './font.js';

// Pictures drawn with fireworks: rows of characters and the colour of each.
const CROWN = ['Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YYYYYYYYY', '.........', 'YYYYYYYYY'];
const crowns = [
  ...CROWN.map((row) => `......${row}......`),
  '.....................',
  ...CROWN.map((row) => `${row}...${row}`),
];

const HORSE = [
  '...........K.K..',
  '..........RRRRR.',
  '.........RRRRRRR',
  '.........RRRRRR.',
  '.........YRR....',
  'RRRRRRRRRYRR....',
  'RRRRYWYRRYRR....',
  'RRRRWBWRRRRR....',
  'RRRRYWYRRRRR....',
  '.RRRRRRRRRRR....',
  '.RRR....RRR.....',
  '.RRR....RRR.....',
  '.RRR....RRR.....',
];

const flag = Array.from({ length: 9 }, (_, y) =>
  Array.from({ length: 15 }, (_, x) => (y === 4 || x === 5 ? 'Y' : 'B')).join(''));

const heart = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];

const palette = { R: 0xff5a4c, Y: 0xffd62e, B: 0x4a90ff, W: 0xffffff, K: 0xffd62e };

const picture = (rows, options) => ({ rows, options, palette });
export const PICTURES = {
  crowns: picture(crowns, { pitch: 4 }),
  horse: picture(HORSE, { pitch: 5 }),
  flag: picture(flag, { pitch: 5 }),
  heart: picture(heart, { pitch: 7 }),
};

/** A number written with sparks, such as the new year. */
export function numberPicture(number) {
  const glyphs = [...String(number)].map(glyphBits);
  const rows = Array.from({ length: 7 }, (_, y) =>
    glyphs.map((glyph) => glyph[y].map((on) => (on ? 'Y' : '.')).join('')).join('.'));
  return { rows, options: { pitch: 4, size: 3, life: 4200 }, palette };
}
