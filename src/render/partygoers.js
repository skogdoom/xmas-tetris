import { Container, Sprite, Texture } from 'pixi.js';
import { cached } from './figures.js';
import { PixelCanvas, dither, mirrored, paintLimbs } from './pixels.js';

const K = '#2b1226';
const BASE = {
  K, S: '#f6bd95', p: '#ec8674', W: '#fdf6ea', w: '#c3c6de', B: '#4a3340', Y: '#ffd35a', y: '#c98a2c', f: '#fff6c4',
  O: '#ff9a3c', G: '#5ac06a', g: '#2f8050', L: '#8fc7ff', b: '#2f6fd0', R: '#e23a42', r: '#9c1f38',
};

const PERSON = [
  '...KKKKK...', '..KHHHHHK..', '..KHSSSHK..', '..KSKSKSK..', '..KpSSSpK..', '..HKSSSKH..',
  '.KTTTTTTTK.', 'KCCCTTCCCcK', 'KCCCCTCCCcK', 'KCCCCCCCCcK', 'KCCCCCCCCcK', 'KZZZZZZZZZK',
  'KCCCCCCCCcK', '.KCCCCCCcK.', '.KPPPKPPPK.', '.KPPPKPPPK.', '.KBBBKBBBK.', '.KKKKKKKKK.',
];
const FLARED = ['.KPPPKPPPK.', 'KPPPPKPPPPK', 'KPPPPKPPPPK', 'KKKKKKKKKKK'];
const PARTY_HAT = ['.....f.....', '.....K.....', '....KYK....', '....KbK....', '...KYYYK...', '...KbbbK...'];
const BEANIE = ['....www....', '...KKKKK...', '..KTTTTTK..', '..KTTTTTK..', '..WWWWWWW..'];
const HANDS_UP = ['.KK..', 'KSSK.', 'KCCK.', '.KCCK', '.KCCK', '..KCC'];
const HANDS_DOWN = ['.KC', 'KCC', 'KCK', 'KSK', '.K.'];
const LIT_STERN = ['#ffcf5e', '#ffe9a0'];
const FLUTE_GLASS = ['f.f', 'WYW', 'WYW', '.W.', '.W.'];

const COATS = [['#3f6fc4', '#2c4a90'], ['#c0445a', '#862c48'], ['#e0a03c', '#a86c28'], ['#5a8f6a', '#3a6450'], ['#8a5cc0', '#5c3a8c'], ['#4a4a68', '#32324c']];
const HAIR = ['#f0c968', '#7a4f38', '#d98a3c', '#3a2a34', '#f7e0a0'];
const SKIN = [['#f6bd95', '#ec8674'], ['#8a5638', '#75422e'], ['#d99c70', '#c07850'], ['#f6bd95', '#ec8674']];

/** look: { coat, hair, skin, scarf, hat, trousers, beard, belt }; pose: 'down' | 'glass' | 'up' | 'left' | 'right' */
function paintPerson({ coat = 0, hair = 0, skin = 0, scarf = '#fdf6ea', hat = 'party', suit = false, beard = false }, pose) {
  const [C, c] = suit ? ['#fdf6ea', '#c3c6de'] : COATS[coat % COATS.length];
  const [S, p] = SKIN[skin % SKIN.length];
  const colors = { ...BASE, S, p, H: HAIR[hair % HAIR.length], C, c, T: scarf, Z: suit ? '#ffd35a' : c, P: suit ? '#fdf6ea' : '#3a3a58' };
  if (suit) colors.B = '#ffd35a';
  const picture = new PixelCanvas(25, 32);
  const [x, y] = [7, 14];
  const left = pose === 'up' || pose === 'left';
  const right = pose !== 'down' && pose !== 'left';
  if (left) picture.stamp(HANDS_UP, colors, x - 4, y + 3);
  else picture.stamp(HANDS_DOWN, colors, x - 2, y + 7);
  if (right) picture.stamp(mirrored(HANDS_UP), colors, x + 10, y + 3);
  else picture.stamp(mirrored(HANDS_DOWN), colors, x + 10, y + 7);
  picture.stamp(suit ? [...PERSON.slice(0, 14), ...FLARED] : PERSON, colors, x, y);
  if (beard) picture.stamp(['HHHHH', 'HHKHH', '.HHH.'], colors, x + 3, y + 4);
  if (hat === 'party') picture.stamp(PARTY_HAT, colors, x, y - 5);
  if (hat === 'beanie') picture.stamp(BEANIE, colors, x, y - 3);
  if (pose === 'glass') picture.stamp(FLUTE_GLASS, colors, x + 12, y - 2);
  return picture;
}

/** Someone out on the quay. poses are changed between on every beat. Position is at the feet. */
export class Partygoer extends Container {
  #time;

  constructor(look, { poses = ['down'], every = 460, phase = 0, hop = 0 } = {}) {
    super();
    this.key = JSON.stringify(look);
    Object.assign(this, { look, poses, every, hop });
    this.figure = this.addChild(new Sprite());
    this.figure.anchor.set(0.5, 1);
    this.#time = phase * every;
    this.update(0);
  }

  update(ms) {
    this.#time += ms;
    const pose = this.poses[Math.floor(this.#time / this.every) % this.poses.length];
    this.figure.texture = cached(`person:${this.key}:${pose}`, () => paintPerson(this.look, pose).toTexture());
    this.figure.y = -Math.round(Math.abs(Math.sin((this.#time / this.every) * Math.PI)) * this.hop);
  }
}

const picture = (key, width, height, paint) => () => cached(key, () => {
  const c = new PixelCanvas(width, height);
  paint(c);
  return c.toTexture();
});

export const mooseTexture = picture('moose', 62, 57, (c) => {
  const fur = ['#a87650', '#7a5040', '#543440'];
  const back = ['#7a5040', '#5a3a3c', '#402a34'];
  const horn = ['#f2dcb0', '#d9b988', '#a8845a'];
  const leg = ['#c9b088', '#a08a70', '#7a6858'];
  paintLimbs(c, [[13, 38, 4, 14, 54, 1.6, back], [36, 38, 4, 37, 54, 1.6, back]]);
  paintLimbs(c, [[9, 36, 5, 8, 47, 2.4, fur], [8, 47, 1.8, 9, 54, 1.8, leg], [32, 38, 5, 32, 47, 2.4, fur], [32, 47, 1.8, 32, 54, 1.8, leg],
    [12, 31, 8, 32, 29, 9.5, fur], [36, 25, 6, 43, 19, 4.6, fur], [43, 18, 4.6, 54, 24, 3.8, fur], [45, 26, 1.5, 46, 32, 1, back]]);
  // Antlers like open hands
  for (const [dx, dy] of [[0, 0], [9, -1]]) {
    paintLimbs(c, [[42 + dx * 0.4, 13 + dy, 1, 34 + dx * 1.9, 8 + dy, 2.6, horn], [33 + dx * 2.1, 8 + dy, 1, 30 + dx * 2.7, 2 + dy, 0.7, horn], [36 + dx * 1.5, 7 + dy, 1, 35 + dx * 1.7, 1 + dy, 0.7, horn]]);
  }
  c.rect(47, 17, 2, 2, K);
  c.rect(56, 23, 1, 2, K);
  c.stamp(PARTY_HAT, { ...BASE, b: '#e23a42' }, 38, 7);
});

export const swanTexture = picture('swan', 22, 22, (c) => {
  const white = ['#ffffff', '#eef0fa', '#b9c4e0'];
  paintLimbs(c, [[3, 16, 1.4, 8, 17, 3.6, white], [8, 17, 3.6, 12, 17, 3.2, white], [14, 16, 1.6, 15, 9, 1.4, white], [15, 9, 1.8, 16, 8, 1.8, white]]);
  c.rect(18, 9, 3, 1, '#ff9a3c');
  c.set(17, 8, K);
  c.stamp(['..f..', '..R..', '.RRR.', '.YYY.'], BASE, 13, 2);
});

export const frogTexture = (jumping) => cached(`frog:${jumping}`, () => new PixelCanvas(15, 13).stamp(jumping
  ? ['...KK...KK.....', '..KWKKKKWKK....', '..KGGGGGGGK....', '.KGGGGGGGGGK...', '.KGWWWWWWWGK...', '..KGGGGGGGK....', '.KGgKKKKKgGK...', 'KGgK.....KgGK..', 'KKK.......KKK..']
  : ['...............', '...............', '...............', '...KK...KK.....', '..KWKKKKWKK....', '..KGGGGGGGK....', '.KGGGGGGGGGK...', '.KGRRRRRRRGK...', 'KGGWWWWWWWGGK..', 'KGgGWWWWWGgGK..', 'KKKKKKKKKKKKK..'], BASE).toTexture());

/** A butler with a tray, and the tiger he never sees. */
export const butlerTexture = picture('butler', 27, 28, (c) => {
  const colors = { ...BASE, H: '#c3c6de', C: '#3a3a58', c: '#2b2440', T: '#fdf6ea', Z: '#3a3a58', P: '#2b2440' };
  c.stamp(PERSON, colors, 3, 10);
  c.rect(8, 17, 2, 3, K);
  c.rect(12, 19, 8, 2, '#3a3a58');
  c.rect(19, 18, 2, 2, '#f6bd95');
  c.rect(16, 16, 10, 1, '#dfe6ff');
  c.rect(17, 17, 8, 1, '#8c9ac4');
});
export const glassesTexture = picture('butler-glasses', 8, 6, (c) => {
  c.stamp(['W.W..W.W', 'WYW..WYW', 'WYW..WYW', '.W....W.', '.W....W.', 'WWW..WWW'], BASE);
});
export const tigerTexture = picture('tiger', 36, 13, (c) => {
  const fur = ['#ffb04a', '#f08a2c', '#b8601c'];
  paintLimbs(c, [[4, 10, 1, 24, 9, 2.2, fur], [25, 7, 4.4, 28, 7, 4.4, fur], [23, 3, 1.4, 23, 3, 1.4, fur], [30, 3, 1.4, 30, 3, 1.4, fur]]);
  for (let i = 5; i < 22; i += 4) c.rect(i, 8, 1, 4, K);
  c.rect(25, 6, 1, 2, K);
  c.rect(29, 6, 1, 2, K);
  c.rect(25, 9, 5, 2, '#fdf6ea');
  c.rect(27, 9, 1, 1, K);
  c.rect(24, 2, 6, 1, K);
});

export const tinTexture = (bulge) => cached(`tin:${bulge}`, () => {
  const c = new PixelCanvas(28, 22);
  const top = 8 - bulge * 2;
  for (let y = top; y < 20; y++) {
    const half = 11 + Math.round(Math.sin(((y - top) / (20 - top)) * Math.PI) * bulge * 1.3);
    for (let x = -half; x <= half; x++) {
      const edge = Math.abs(x) === half || y === 19;
      const band = y > 11 && y < 17;
      c.set(13 + x, y, edge ? K : band ? (x > half * 0.4 ? '#c98a2c' : '#ffd35a') : x > half * 0.4 ? '#9c1f38' : '#e23a42');
    }
  }
  for (let x = -10; x <= 10; x++) {
    const lift = Math.round(Math.cos((x / 10) * 1.5) * bulge);
    c.rect(13 + x, top - lift - 1, 1, 3, Math.abs(x) === 10 ? K : '#dfe6ff');
    c.set(13 + x, top - lift - 2, K);
  }
  c.stamp(['.bbbb.b', 'bWbbbbb', '.bbbb.b'], BASE, 10, 13);
  return c.toTexture();
});

/** A cinnamon bun as a Catherine wheel, in eight positions. */
export const bunTexture = (frame) => cached(`bun:${frame}`, () => {
  const r = 14;
  const c = new PixelCanvas(r * 2 + 1, r * 2 + 1);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r) continue;
      const angle = Math.atan2(y, x) / (Math.PI * 2) + frame / 8;
      const turn = (((d / 4.6 - angle) % 1) + 1) % 1;
      let color = turn < 0.34 ? '#7a4028' : turn < 0.48 ? '#a8623c' : dither(x + r, y + r, 0.5 + (x + y) / 40) ? '#d99a50' : '#f2c27c';
      if (d > r - 1.2) color = K;
      c.set(x + r, y + r, color);
    }
  }
  for (let i = 0; i < 16; i++) { // pearl sugar
    const angle = i * 2.4 + (frame / 8) * Math.PI * 2;
    const d = 2 + (i % 5) * 2.2;
    c.rect(r + Math.cos(angle) * d, r + Math.sin(angle) * d, 1 + (i % 2), 1, '#ffffff');
  }
  return c.toTexture();
});

const SMALL_HORSE = [
  '...............KK.K...', '..............KRRKRK..', '.............KRRRRRRK.', '............KKRRKRRRRK', '............KbRRRRRRRK',
  '............KbRRRRKKK.', '.KK........KKbRYRRK...', 'KbbKKKKKKKKKRRRYRRK...', 'KbRRRYWWWYRRRRYRRRK...', 'KbKRRWRbRWRRRRYRRK....',
  '.KKRRWbYbWRRRYRRRK....', '..KRRWRbRWRRYRRRRK....', '..KRRRYWYRRRRRRRRK....', '..KRRRKKKKKKKRRRRK....', '..KRRRK.....KRRRK.....',
  '..KRRRK.....KRRRK.....', '..KYYYK.....KYYYK.....', '..KKKKK.....KKKKK.....',
];
export const smallHorseTexture = (color = 'red') => cached(`dala:${color}`, () =>
  new PixelCanvas(22, 18).stamp(SMALL_HORSE, { ...BASE, ...(color === 'blue' ? { R: '#2f6fd0', b: '#fdf6ea' } : {}) }).toTexture());

/** The great Dala horse of the finale, dressed for the party. */
export const greatHorseTexture = picture('great-dala', 136, 132, (c) => {
  const red = ['#ff6a5c', '#d8343c', '#9c1f38'];
  const dark = ['#b02a38', '#8a1c34', '#641430'];
  paintLimbs(c, [[44, 92, 9, 44, 124, 7.5, dark], [90, 92, 9, 90, 124, 7.5, dark]]);
  paintLimbs(c, [
    [24, 66, 6, 16, 82, 4, ['#4a90ff', '#2f6fd0', '#1b4590']],
    [34, 88, 11, 32, 124, 8.5, red], [80, 88, 11, 80, 124, 8.5, red], [36, 74, 18, 76, 74, 18, red],
    [80, 66, 16, 96, 38, 11, red], [96, 36, 11, 118, 46, 7.5, red], [90, 26, 2.4, 88, 17, 1, red], [100, 25, 2.4, 101, 16, 1, red],
  ]);
  const dot = (x, y, r, color) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.5) c.set(x + i, y + j, color);
  };
  // The mane, in strokes of the brush.
  for (let i = 0; i < 9; i++) paintLimbs(c, [[86 - i * 2.6, 26 + i * 4.6, 2.2, 79 - i * 2.4, 32 + i * 4.6, 1.2, ['#4a90ff', '#2f6fd0', '#1b4590']]], null);
  // Saddle: rows of petals.
  for (let y = 57; y < 86; y++) {
    const half = Math.round(17 - Math.max(0, y - 78) * 1.6);
    for (let x = -half; x <= half; x++) c.set(56 + x, y, Math.abs(x) > half - 2 || y > 83 ? '#ffd62e' : Math.abs(x) > half - 4 ? '#3f9150' : '#fdf6ea');
  }
  const flower = (x, y, r, petal, middle) => {
    for (let i = 0; i < 8; i++) dot(Math.round(x + Math.cos((i / 8) * Math.PI * 2) * r), Math.round(y + Math.sin((i / 8) * Math.PI * 2) * r), Math.max(1, Math.floor(r / 3)), petal);
    dot(x, y, Math.max(1, Math.floor(r / 2.4)), middle);
  };
  flower(56, 70, 7, '#2f6fd0', '#ffd62e');
  flower(32, 74, 5, '#ffd62e', '#fdf6ea');
  flower(84, 68, 5, '#fdf6ea', '#ffd62e');
  for (const [x, y] of [[34, 97], [80, 97]]) flower(x, y, 4, '#ffd62e', '#3f9150');
  // Straps
  for (let i = 0; i < 26; i++) c.rect(75 + i, 48 + Math.round(Math.sin((i / 26) * Math.PI) * 7) + Math.round(i * 0.35), 1, 3, i % 5 < 3 ? '#ffd62e' : '#3f9150');
  for (let i = 0; i < 17; i++) c.rect(107 + Math.round(i * 0.1), 33 + i, 2, 1, i % 4 < 2 ? '#fdf6ea' : '#ffd62e');
  for (const x of [32, 80]) for (let i = -8; i <= 8; i++) c.rect(x + i, 117, 1, 7, (i + 8) % 6 < 3 ? '#ffd62e' : '#2f6fd0');
  for (const x of [32, 80]) for (let i = -9; i <= 9; i++) c.rect(x + i, 126, 1, 5, K);
  c.rect(121, 44, 2, 2, K);
  // Star glasses
  const star = ['....Y....', '...YYY...', 'YYYLLLYYY', '.YLLLLLY.', '..YLLLY..', '.YYLLLYY.', '.YY...YY.'];
  c.stamp(star, { Y: '#ffd62e', L: '#3a2a6a' }, 95, 28);
  c.stamp(star, { Y: '#ffd62e', L: '#3a2a6a' }, 105, 31);
  // Party hat
  for (let j = 0; j < 22; j++) {
    const half = Math.round((22 - j) * 0.42);
    for (let i = -half - 1; i <= half + 1; i++) {
      const edge = Math.abs(i) > half;
      c.set(95 + i, 25 - j, edge ? K : (i + j * 2 + 40) % 10 < 5 ? '#ffd62e' : '#2f6fd0');
    }
  }
  dot(95, 3, 3, '#fdf6ea');
});

export const bottleTexture = (open) => cached(`bottle:${open}`, () => {
  const c = new PixelCanvas(22, 58);
  const green = ['#6ac07a', '#2f8050', '#1c5240'];
  paintLimbs(c, [[11, 34, 8, 11, 49, 8, green], [11, 28, 5, 11, 12, 3.2, green]]);
  c.rect(4, 36, 15, 12, '#fdf6ea');
  c.rect(4, 36, 15, 2, '#ffd35a');
  c.stamp(['Y.Y.Y', 'YYYYY', 'yYYYy'], BASE, 9, 41);
  for (let j = 0; j < 9; j++) c.rect(8, 9 + j, 7, 1, j % 3 ? '#ffd35a' : '#c98a2c');
  if (!open) {
    c.rect(8, 4, 7, 5, '#d9b988');
    c.rect(7, 2, 9, 3, '#d9b988');
    c.rect(7, 2, 9, 1, '#f2dcb0');
  }
  return c.toTexture();
});

export const vasaTexture = picture('vasa', 92, 88, (c) => {
  const wood = ['#b9703c', '#7a4a30', '#4e2e2c'];
  for (const [x, top, base] of [[24, 14, 62], [45, 4, 66], [66, 14, 62]]) c.rect(x, top, 2, base - top, '#7a4f38');
  const sail = (x, y, w, h) => {
    for (let j = 0; j < h; j++) {
      const bow = Math.round(Math.sin((j / (h - 1)) * Math.PI) * 3);
      for (let i = 0; i < w; i++) c.set(x + i + bow, y + j, i === 0 || i === w - 1 || j === 0 || j === h - 1 ? '#8a7a80' : dither(i, j, i / w) ? '#d8ccc0' : '#fdf6ea');
    }
  };
  for (const [x, y, w, h] of [[14, 20, 20, 12], [12, 35, 22, 16], [34, 10, 21, 13], [32, 26, 25, 24], [57, 20, 18, 12], [55, 35, 21, 16]]) sail(x, y, w, h);
  for (const [x, y] of [[26, 10], [47, 0], [68, 10]]) { // the wind is from behind
    c.rect(x, y, 10, 6, '#2f6fd0');
    c.rect(x, y + 2, 10, 2, '#ffd62e');
    c.rect(x + 3, y, 2, 6, '#ffd62e');
  }
  // Hull with a proud stern, built in steps like a castle
  for (let x = 0; x < 84; x++) {
    const top = Math.round(x < 14 ? 44 + x * 0.15 : x < 27 ? 51 + (x - 14) * 0.15 : 60 - Math.max(0, x - 60) * 0.18);
    const bottom = Math.round(80 - Math.max(0, x - 66) ** 1.35 * 0.32 - Math.max(0, 6 - x) * 1.2);
    for (let y = top; y < bottom; y++) {
      const line = (y - top) % 5 === 4;
      c.set(x, y, y === top || y === bottom - 1 || x === 0 ? K : line ? wood[2] : dither(x, y, (y - top) / 30) ? wood[1] : wood[0]);
    }
    c.set(x, top + 1, '#ffd35a');
    if (x % 8 === 4 && x > 26 && x < 74) {
      c.rect(x, 67, 4, 4, '#d8343c');
      c.rect(x + 1, 68, 2, 2, K);
    }
  }
  for (const [x, top, bottom] of [[13, 46, 52], [26, 53, 61]]) c.rect(x, top, 1, bottom - top, K);
  for (const [y, columns] of [[49, 2], [56, 4], [63, 4]]) {
    for (let i = 0; i < columns; i++) {
      c.rect(2 + i * 6, y, 5, 5, '#4e2e2c');
      c.rect(3 + i * 6, y + 1, 3, 3, LIT_STERN[(i + y) % 2]);
    }
  }
  c.rect(2, 42, 1, 2, K); // the stern lantern
  c.rect(1, 37, 3, 5, '#ffd35a');
  c.rect(2, 38, 1, 3, '#fff6cf');
  c.rect(1, 36, 3, 1, K);
  for (let i = 0; i < 12; i++) c.rect(80 + i, 58 - Math.round(i * 0.7), 1, 2, '#7a4a30');
  paintLimbs(c, [[82, 63, 1.6, 86, 62, 1.6, ['#ffe07a', '#ffd35a', '#c98a2c']]]);
});

/** Nobody knows whose it is, but it came dressed for the party. */
export const submarineTexture = picture('submarine', 34, 34, (c) => {
  const hull = ['#6c7a94', '#48546e', '#2c344c'];
  paintLimbs(c, [[4, 30, 3, 30, 30, 3, hull]]);
  for (let y = 17; y < 29; y++) c.rect(11, y, 13, 1, y === 17 ? hull[0] : hull[1]);
  c.rect(11, 17, 2, 12, hull[0]);
  c.rect(22, 18, 2, 11, hull[2]);
  c.rect(14, 21, 3, 3, '#ffcf5e');
  c.rect(19, 21, 2, 3, '#ffcf5e');
  c.rect(17, 7, 2, 10, '#8c9ac4'); // periscope, looking at the party
  c.rect(17, 6, 6, 3, '#8c9ac4');
  c.rect(22, 6, 1, 3, '#c8f4ff');
  c.stamp(PARTY_HAT, { ...BASE, b: '#e23a42' }, 15, 0);
});

export const ferryTexture = picture('ferry', 60, 26, (c) => {
  c.rect(8, 9, 40, 7, '#fdf6ea');
  c.rect(16, 3, 18, 6, '#fdf6ea');
  c.rect(22, 0, 5, 4, '#ffd35a');
  c.rect(22, 1, 5, 1, '#2f6fd0');
  for (let x = 11; x < 46; x += 5) c.rect(x, 11, 3, 3, '#ffcf5e');
  for (let x = 18; x < 33; x += 4) c.rect(x, 5, 2, 2, '#ffe9a0');
  for (let y = 16; y < 23; y++) c.rect(2 + (y - 16), y, 55 - (y - 16) * 2, 1, y < 18 ? '#fdf6ea' : y < 20 ? '#2f6fd0' : '#1b2a5a');
  c.rect(0, 24, 60, 1, '#8fa8e0');
});

/** Three cars of the metro. */
export const metroTexture = picture('metro', 132, 13, (c) => {
  for (let car = 0; car < 3; car++) {
    const x = car * 44;
    c.rect(x, 0, 42, 12, K);
    c.rect(x + 1, 1, 40, 10, '#2f6fd0');
    c.rect(x + 1, 1, 40, 2, '#dfe6ff');
    for (let i = 0; i < 6; i++) c.rect(x + 4 + i * 6, 4, 4, 4, '#ffe9a0');
    for (const i of [1, 4]) c.rect(x + 5 + i * 6, 5, 2, 3, '#4a3340');
    c.rect(x + 1, 9, 40, 1, '#1b4590');
  }
  c.rect(129, 6, 2, 2, '#ffffff');
});

const FLAT = ['K.........K', 'KKKKKKKKKKK', 'KYYYbYYYYYK', 'KYYYbYYYYYK', 'KbbbbbbbbbK', 'KYYYbYYYYYK', 'KYYYbYYYYYK', 'KKKKKKKKKKK'];
/** A flat box of rockets with a drawing on the side. Some assembly required. */
export const flatPackTexture = picture('flat-pack', 24, 22, (c) => {
  for (const [x, color] of [[4, '#e23a42'], [10, '#2f6fd0'], [16, '#5ac06a']]) {
    c.rect(x + 1, 0, 1, 1, '#fff6c4');
    c.rect(x, 2, 4, 9, color);
    c.rect(x + 1, 1, 2, 1, color);
    c.rect(x, 5, 4, 2, '#fdf6ea');
  }
  c.rect(0, 9, 24, 13, K);
  c.rect(1, 10, 22, 11, '#d9b988');
  c.rect(1, 10, 22, 1, '#f2dcb0');
  c.stamp(FLAT.slice(1), BASE, 2, 13);
  c.rect(16, 13, 4, 6, '#7a5040');
  c.rect(17, 14, 2, 1, '#f2dcb0');
});

/** The four on the barge, in white and gold. */
export const QUARTET = [
  { suit: true, hair: 1, beard: true, hat: 'none', scarf: '#ffd35a' },
  { suit: true, hair: 0, hat: 'none', scarf: '#8fc7ff' },
  { suit: true, hair: 2, hat: 'none', scarf: '#ff9ad0' },
  { suit: true, hair: 4, beard: true, hat: 'none', scarf: '#ffd35a' },
];

/** A raft with a dance floor that changes colour. */
export class DiscoRaft extends Container {
  #time = 0;

  constructor() {
    super();
    const base = this.addChild(new Sprite(Texture.WHITE));
    base.tint = 0x2b1226;
    base.setSize(74, 8);
    base.position.set(-37, -5);
    this.tiles = Array.from({ length: 24 }, (_, i) => {
      const tile = this.addChild(new Sprite(Texture.WHITE));
      tile.setSize(5, 2);
      tile.position.set(-36 + (i % 12) * 6, -4 + Math.floor(i / 12) * 3);
      return tile;
    });
    this.dancers = QUARTET.map((look, i) => {
      const dancer = this.addChild(new Partygoer(look, { poses: i % 2 ? ['right', 'left'] : ['left', 'right'], every: 480 }));
      dancer.position.set(-27 + i * 18, -4);
      return dancer;
    });
  }

  update(ms) {
    this.#time += ms;
    const beat = Math.floor(this.#time / 480);
    this.tiles.forEach((tile, i) => { tile.tint = [0xff7ab8, 0x7ad0ff, 0xffe07a, 0xb48cff][(i * 3 + Math.floor(i / 12) + beat) % 4]; });
    for (const dancer of this.dancers) dancer.update(ms);
  }
}
