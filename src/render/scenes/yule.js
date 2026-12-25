import { Sprite } from '../../../vendor/pixi.min.mjs';
import { Fire, MiniSanta, Rising, cached } from '../figures.js';
import {
  SNOW_GROUND, paintGround, paintHills, paintMoon, paintSky, paintSpruceRow,
} from '../nature.js';
import { Odin } from '../odin.js';
import { PixelCanvas, dither, paintLimbs, seededRandom } from '../pixels.js';
import { Scene } from './scene.js';

const SKY = ['#0a0a22', '#130f33', '#201645', '#331d54', '#4e2858', '#74385a', '#9c4e58'];
const FIRE_X = 424;
const GOAT_X = 52;
const groundY = (x) => 240 + Math.sin(x / 50) * 3;

const STRAW = ['#f7dc8a', '#dcb25a', '#a87a38'];

/** The big straw goat, tied with red ribbon. */
function paintGoat(c, x, y) {
  const s = (limb) => limb.map((v, i) => (i === 0 || i === 3 ? v + x : i === 1 || i === 4 ? v + y : v));
  paintLimbs(c, [
    [-19, -24, 4, -20, -3, 3, STRAW], [-11, -24, 4, -10, -3, 3, STRAW],
    [13, -24, 4, 12, -3, 3, STRAW], [21, -24, 4, 23, -3, 3, STRAW],
    [-20, -34, 9, 18, -34, 9, STRAW],
    [-27, -40, 3, -33, -47, 2, STRAW],
    [18, -36, 8, 27, -56, 5, STRAW],
    [27, -58, 5, 37, -53, 3, STRAW],
    [35, -50, 1.5, 33, -42, 0.7, STRAW],
  ].map(s));
  // Horns: a long curl from the head back over the body.
  const horn = [];
  for (let i = 0; i < 12; i++) {
    const a = (t) => [25 - Math.sin(t * 2.7) * 17 - t * 3, -62 - Math.sin(t * 3.0) * 17 + t * 8];
    const [x1, y1] = a(i / 12);
    const [x2, y2] = a((i + 1) / 12);
    horn.push(s([x1, y1, 2.6 - i * 0.13, x2, y2, 2.5 - i * 0.13, STRAW]));
  }
  paintLimbs(c, horn);
  // Bundled straw: thin dark lines along the body.
  for (let i = -26; i < 26; i += 1) {
    for (const row of [-39, -35, -31, -28]) if ((i * 7 + row) % 5) c.set(x + i, y + row, row === -39 ? '#fbe9ac' : '#b98a40');
  }
  const band = (bx, by, w, h) => {
    c.rect(x + bx, y + by, w, h, '#c92a38');
    c.rect(x + bx, y + by, 1, h, '#f0606a');
  };
  band(-13, -43, 4, 19);
  band(7, -43, 4, 19);
  for (const leg of [-24, -14, 9, 19]) band(leg, -12, 8, 3);
  band(17, -48, 14, 3);
  c.rect(x + 23, y - 45, 3, 9, '#c92a38');
  c.rect(x + 28, y - 45, 2, 7, '#8f1c30');
  c.rect(x + 29, y - 59, 2, 2, '#2b1226');
}

const RUNES = [
  ['#.#', '##.', '#.#', '##.', '#..', '#..'], // fehu-like
  ['#..', '##.', '#.#', '##.', '#..', '#..'], // thurisaz
  ['.#.', '###', '#.#', '.#.', '.#.', '.#.'], // tiwaz-like
  ['#.#', '#.#', '###', '#.#', '#.#', '#.#'], // hagalaz
  ['.#.', '##.', '.##', '.#.', '.#.', '.#.'],
];

function stoneShape(w, h, y) {
  const t = y / h;
  return (w / 2) * (t < 0.3 ? Math.sqrt(1 - ((0.3 - t) / 0.3) ** 2) * 0.86 + 0.02 : 0.88 + (t - 0.3) * 0.17);
}

function paintStone(c, x, base, w, h, seed) {
  const random = seededRandom(seed);
  for (let y = 0; y < h; y++) {
    const half = Math.round(stoneShape(w, h, y) + random() * 0.8);
    for (let i = -half; i <= half; i++) {
      const side = i / (half + 0.5);
      let color = dither(x + i, y, 0.45 + side * 0.7) ? '#545a78' : '#767e9c';
      if (side < -0.7) color = '#9aa3bf';
      if (random() < 0.04) color = '#454a66';
      if (Math.abs(i) === half || y === 0) color = '#2f3350';
      if (y < 5 && y < 5 - Math.abs(side) * 2) color = '#eef5ff';
      c.set(x + i, base - h + y, color);
    }
  }
}

function runeTexture(count, seed) {
  return cached(`runes:${count}:${seed}`, () => {
    const c = new PixelCanvas(3, count * 8);
    for (let i = 0; i < count; i++) c.stamp(RUNES[(i + seed) % RUNES.length], { '#': '#ffffff' }, 0, i * 8);
    return c.toTexture();
  });
}

/** An oak branch reaching in from the corner, with balls of mistletoe. */
function paintMistletoe(c) {
  const bark = ['#6a4d50', '#4a3340', '#33222f'];
  paintLimbs(c, [
    [-4, 10, 6, 34, 20, 4, bark], [34, 20, 4, 74, 14, 2, bark], [30, 19, 3, 50, 36, 1.5, bark],
    [70, 14, 2, 98, 22, 1, bark], [54, 17, 2, 66, 4, 1, bark], [12, 14, 3, 16, 34, 1.2, bark],
  ]);
  for (let x = 0; x < 72; x++) if (Math.sin(x / 5) > -0.6) c.set(x, 6 + x * 0.1 + Math.sin(x / 9) + (x > 34 ? 5 : 0), '#eef5ff');
  const random = seededRandom(8);
  for (const [x, y, r] of [[50, 44, 9], [16, 42, 8], [84, 30, 8]]) {
    for (let i = 0; i < r * r * 3; i++) {
      const a = random() * 6.28;
      const d = Math.sqrt(random()) * r;
      c.set(x + Math.cos(a) * d, y + Math.sin(a) * d, ['#2f6b46', '#4c9455', '#83bd63'][Math.floor(random() * 3)]);
    }
    for (let i = 0; i < r + 4; i++) {
      const a = random() * 6.28;
      const d = Math.sqrt(random()) * r * 0.85;
      c.rect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 2, '#fffbe6');
    }
  }
}

/** Chapter 2, levels 5 to 8: bonfire, Yule goat, runes and mistletoe, Odin. */
export class YuleScene extends Scene {
  #odinX = -60;

  constructor(width, height) {
    super(width, height);
    this.topColor = '#0a0a22';
    this.addStars(22, 6);

    this.odin = this.fromStep(4, new Odin());

    this.runes = [[322, 204, 4, 0], [357, 216, 3, 2]].map(([x, y, count, seed]) => {
      const rune = this.fromStep(3, new Sprite(runeTexture(count, seed)));
      rune.position.set(x - 1, y);
      return rune;
    });

    this.fire = this.addChild(new Fire(34, 52, { glow: 90 }));
    this.fire.position.set(FIRE_X, 246);
    this.sparks = this.addChild(new Rising({
      count: 16, height: 120, spread: 14, colors: [0xffc04a, 0xff8a35, 0xffe07a], speed: 34,
    }));
    this.sparks.position.set(FIRE_X, 214);

    const warm = (x, y, coat, poses, phase) => new MiniSanta({ coat, poses, phase, every: 700 }).place(x, y);
    this.santas = [
      this.fromStep(1, warm(388, 255, 'grey', ['down', 'down', 'wave'], 0)),
      this.fromStep(2, warm(462, 254, 'red', ['wave', 'down', 'down', 'down'], 1)),
      this.fromStep(3, warm(98, 256, 'grey', ['down', 'up', 'down', 'down'], 2)),
      this.fromStep(4, warm(444, 262, 'red', ['up', 'down', 'up', 'wave'], 1)),
    ];
    this.addSnow(60);
  }

  paint(c, step) {
    paintSky(c, seededRandom(12), { colors: SKY, horizon: 200, stars: 130 });
    paintMoon(c, 418, 40, 11);
    paintHills(c, 3);
    paintSpruceRow(c, c.width, { seed: 31, count: 40, baseY: 214, min: 24, max: 48, kind: 'far', step: 4 });
    paintGround(c, (x) => 212 + Math.sin(x / 30) * 2, ['#a9bfe2', '#8ea6d2', '#7f98c6']);
    paintSpruceRow(c, c.width, { seed: 33, count: 13, baseY: 232, min: 46, max: 74, kind: 'mid', step: 4 });
    paintGround(c, groundY, SNOW_GROUND);
    for (let y = 240; y < 262; y++) { // melted, trampled ring round the fire
      for (let x = FIRE_X - 40; x < FIRE_X + 40; x++) {
        const d = Math.hypot((x - FIRE_X) / 38, (y - 250) / 9);
        if (d < 1 && dither(x, y, 1.5 - d * 1.4)) c.set(x, y, d < 0.6 ? '#4a3340' : '#8a7a88');
      }
    }
    const wood = ['#a8764a', '#7a4f38', '#4a3340'];
    paintLimbs(c, [
      [FIRE_X - 22, 252, 3, FIRE_X + 14, 243, 3, wood], [FIRE_X + 22, 252, 3, FIRE_X - 14, 243, 3, wood],
      [FIRE_X - 18, 254, 3, FIRE_X + 18, 254, 3, wood],
    ]);
    if (step >= 2) paintGoat(c, GOAT_X, 250);
    if (step >= 3) {
      paintStone(c, 323, 250, 26, 56, 1);
      paintStone(c, 358, 248, 21, 40, 2);
      paintMistletoe(c);
    }
  }

  onStep(step, previous) {
    if (step >= 4 && previous < 4) this.#odinX = 0;
  }

  animate(ms, step) {
    this.fire.update(ms);
    this.sparks.update(ms);
    for (const santa of this.santas) if (santa.visible) santa.update(ms);
    for (const [i, rune] of this.runes.entries()) {
      rune.tint = Math.sin(this.time / 700 + i * 2) > 0 ? 0xffd98a : 0xf29a4a;
    }
    if (step >= 4) this.#updateOdin(ms);
  }

  #updateOdin(ms) {
    this.#odinX += (ms * 26) / 1000;
    if (this.#odinX > this.sceneWidth + 160) this.#odinX = -90;
    const arc = Math.sin((this.#odinX / this.sceneWidth) * Math.PI) * 24;
    this.odin.position.set(Math.round(this.#odinX), Math.round(150 - arc));
    this.odin.update(ms);
  }
}
