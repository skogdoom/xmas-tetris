import { Container, Sprite, Texture } from '../../../vendor/pixi.min.mjs';
import { Fire, MiniSanta, cached } from '../figures.js';
import { PixelCanvas, dither, glowTexture, seededRandom } from '../pixels.js';
import { reindeerTexture } from '../reindeer.js';
import { Scene } from './scene.js';

const WINDOWS = [{ x: 24, y: 34, w: 60, h: 66 }, { x: 396, y: 24, w: 62, h: 66 }];
const HEARTH = { x: 40, base: 236 };
const FLOOR = 228;
const BELT_Y = 246;
const WRAPS = [
  ['#d8343c', '#f5695c', '#9c1f38', '#ffd35a'], ['#3f9150', '#6cc074', '#28603f', '#fdf6ea'],
  ['#4668d9', '#8aa3f5', '#283a91', '#ffd35a'], ['#a765d6', '#d0a0f0', '#6b3896', '#fdf6ea'],
  ['#f2c13d', '#ffe48a', '#b07a1c', '#d8343c'],
];

function paintPresent(c, x, y, w, h, wrap) {
  const [mid, light, dark, ribbon] = WRAPS[wrap % WRAPS.length];
  c.rect(x - 1, y - h - 1, w + 2, h + 2, '#2b1226');
  c.rect(x, y - h, w, h, mid);
  c.rect(x, y - h, w, 1, light);
  c.rect(x, y - h, 1, h, light);
  c.rect(x + w - 2, y - h, 2, h, dark);
  const middle = x + Math.floor(w / 2) - 1;
  c.rect(middle, y - h, 2, h, ribbon);
  c.rect(x, y - Math.ceil(h / 2), w, 2, ribbon);
  for (const side of [-1, 1]) {
    c.rect(middle + (side < 0 ? -3 : 2), y - h - 3, 3, 2, ribbon);
    c.set(middle + (side < 0 ? -1 : 2), y - h - 1, ribbon);
  }
}

function paintRoom(c) {
  const random = seededRandom(90);
  for (let y = 0; y < FLOOR; y++) {
    const plank = Math.floor(y / 15);
    for (let x = 0; x < c.width; x++) {
      const joint = (x + plank * 67) % 122 === 0;
      const grain = Math.sin(x / 11 + plank * 9) + Math.sin(x / 31 + y * 1.3) > 1.35;
      let color = plank % 2 ? '#6b4238' : '#734a3c';
      if (grain) color = '#5f3932';
      if (y % 15 === 0) color = '#8a5a46';
      if (y % 15 === 14 || joint) color = '#432634';
      if (dither(x, y, 0.55 - y / 130)) color = '#432634';
      c.set(x, y, color);
    }
  }
  for (const y of [0, 7]) c.rect(0, y, c.width, 5, y ? '#4a2c32' : '#3a2230');
  for (let y = FLOOR; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const board = Math.floor((x - 240) / (18 + (y - FLOOR) * 0.5) + 100);
      c.set(x, y, y < FLOOR + 3 ? '#3a2230' : random() < 0.03 ? '#7a4a38' : board % 2 ? '#8f5c42' : '#9c674a');
    }
  }
}

function paintWindowView(c, { x, y, w, h }) {
  c.rect(x - 5, y - 5, w + 10, h + 10, '#2b1226');
  c.rect(x - 4, y - 4, w + 8, h + 8, '#b98556');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const hill = h * 0.72 + Math.sin((i + x) / 9) * 3;
      c.set(x + i, y + j, j > hill ? (dither(i, j, 0.4) ? '#bcd0ec' : '#eef5ff') : dither(i, j, j / h) ? '#2f4078' : '#152048');
    }
  }
  c.rect(x + w / 2 - 1, y, 3, h, '#b98556');
  c.rect(x, y + Math.floor(h / 2) - 1, w, 3, '#b98556');
  for (let i = -5; i < w + 5; i++) c.rect(x + i, y + h + 3, 1, 3, '#d9a870');
  for (let i = 0; i < w; i++) { // snow in the corners of the glass
    const d = Math.min(i, w - 1 - i);
    c.rect(x + i, y + h - Math.max(1, 7 - d), 1, Math.max(1, 7 - d), '#eef5ff');
  }
}

function paintHearth(c, { x, base }) {
  const stones = (left, top, w, h) => {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const row = Math.floor(j / 7);
        const seam = j % 7 === 0 || (i + row * 6) % 13 === 0;
        c.set(left + i, top + j, seam ? '#3d3a52' : (Math.floor((i + row * 6) / 13) + row) % 3 ? '#767088' : '#8a849c');
      }
    }
  };
  stones(x - 36, base - 72, 72, 72);
  c.rect(x - 22, base - 46, 44, 46, '#2b1226');
  c.rect(x - 20, base - 44, 40, 44, '#1a0d18');
  c.rect(x - 40, base - 78, 80, 7, '#8f5c42');
  c.rect(x - 40, base - 78, 80, 2, '#c98f60');
  c.rect(x - 14, base - 5, 28, 5, '#6b4230');
  [[-30, '#d8343c'], [-8, '#3f9150'], [20, '#d8343c']].forEach(([ox, color]) => {
    c.rect(x + ox, base - 71, 8, 4, '#fdf6ea');
    c.rect(x + ox, base - 67, 8, 9, color);
    c.rect(x + ox, base - 58, 11, 5, color);
    c.rect(x + ox, base - 54, 11, 1, '#2b1226');
  });
}

function paintShelf(c) {
  c.rect(308, 164, 58, 3, '#c98f60');
  c.rect(308, 167, 58, 2, '#4a2c32');
  // Toys: drum, ball and a small wooden house.
  c.rect(312, 152, 13, 12, '#d8343c');
  c.rect(312, 152, 13, 2, '#fdf6ea');
  c.rect(312, 161, 13, 3, '#ffd35a');
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (i * i + j * j < 28) c.set(336 + i, 158 + j, i + j < -3 ? '#8aa3f5' : j > -2 && j < 1 ? '#fdf6ea' : '#4668d9');
  c.rect(348, 154, 12, 10, '#7ec8b0');
  for (let j = 0; j < 7; j++) c.rect(354 - j, 147 + j, j * 2 + 1, 1, '#d8343c');
  c.rect(352, 158, 4, 6, '#2b1226');
}

const GINGERBREAD = [
  '...KKKKKK...', '..KDDDDDDK..', '..KDWDDWDK..', '..KDDDDDDK..', '..KDWWWWDK..', '.KKKDDDDKKK.',
  'KDDDDRDDDDDK', 'KWDDDDDDDDWK', '.KKKDRDDKKK.', '...KDDDDK...', '..KDDDDDDK..', '..KDDKKDDK..', '..KWWK.KWWK.', '..KKKK.KKKK.',
];

function paintGingerbread(c) {
  // Table
  c.rect(304, 216, 66, 4, '#c98f60');
  c.rect(304, 220, 66, 2, '#6b4230');
  c.rect(308, 222, 4, 22, '#8f5c42');
  c.rect(362, 222, 4, 22, '#8f5c42');
  // House with icing and sweets
  c.rect(318, 192, 38, 24, '#a8683a');
  for (let j = 0; j < 17; j++) {
    c.rect(337 - j * 1.4, 176 + j, j * 2.8 + 1, 1, j % 5 === 4 ? '#fdf6ea' : '#8c5230');
  }
  for (let i = 0; i < 48; i += 4) c.rect(313 + i, 192, 3, 2 + (i % 8 ? 2 : 0), '#fdf6ea');
  c.rect(332, 202, 10, 14, '#fdf6ea');
  c.rect(333, 203, 8, 13, '#6b3a28');
  for (const x of [322, 346]) {
    c.rect(x, 200, 7, 7, '#fdf6ea');
    c.rect(x + 1, 201, 5, 5, '#ffcf5e');
  }
  ['#d8343c', '#3f9150', '#ffd35a', '#4668d9', '#d8343c'].forEach((color, i) => c.rect(319 + i * 8, 211, 3, 3, color));
  // A string of gingerbread people across the wall
  const palette = { K: '#4a2430', D: '#b8743e', W: '#fdf6ea', R: '#d8343c' };
  for (let i = 0; i < 108; i++) {
    c.set(i, 110 + Math.sin((i / 108) * Math.PI) * 8, '#fdf6ea');
    c.set(374 + i, 100 + Math.sin((i / 108) * Math.PI) * 8, '#fdf6ea');
  }
  for (const [x, y] of [[8, 114], [34, 118], [62, 118], [88, 113], [380, 104], [406, 108], [434, 108], [462, 103]]) c.stamp(GINGERBREAD, palette, x, y);
}

/** Chapter 5, levels 17 to 20: presents, gingerbread, the reindeer, Santas at work. */
export class WorkshopScene extends Scene {
  #parcels = [];

  constructor(width, height) {
    super(width, height);
    this.topColor = '#3a2230';
    const random = seededRandom(33);
    // Snow outside the windows only.
    this.flakes = WINDOWS.flatMap((pane) => Array.from({ length: 16 }, () => {
      const sprite = this.addChild(new Sprite(Texture.WHITE));
      sprite.setSize(1);
      return { sprite, pane, x: random() * pane.w, y: random() * pane.h, speed: 8 + random() * 8 };
    }));

    this.outside = this.fromStep(3, new Container());
    const peeking = this.outside.addChild(new Sprite(reindeerTexture('stand')));
    peeking.position.set(WINDOWS[0].x + 2, WINDOWS[0].y + 16);
    const mask = this.outside.addChild(new Sprite(Texture.WHITE));
    mask.position.set(WINDOWS[0].x, WINDOWS[0].y);
    mask.setSize(WINDOWS[0].w, WINDOWS[0].h);
    this.outside.mask = mask;
    this.peeking = peeking;

    this.fire = this.addChild(new Fire(26, 30, { glow: 80 }));
    this.fire.position.set(HEARTH.x, HEARTH.base - 4);

    this.rudolph = this.fromStep(3, new Container());
    this.rudolph.position.set(424, 244);
    const body = this.rudolph.addChild(new Sprite(reindeerTexture('stand', true)));
    body.scale.x = -1;
    body.position.set(28, -57);
    this.nose = this.rudolph.addChild(new Sprite(cached('glow:20', () => glowTexture(20))));
    this.nose.anchor.set(0.5);
    this.nose.tint = 0xff4a4a;
    this.nose.position.set(-22, -36);

    const line = this.fromStep(4, new Container());
    this.workers = [14, 42, 70, 98, 130, 160, 318, 346, 374, 402, 430, 458].map((x, i) =>
      line.addChild(new MiniSanta({
        poses: ['down', i % 2 ? 'wave' : 'up'], every: 320, phase: i % 2, hop: 2,
        coat: i % 4 === 3 ? 'green' : 'red',
      }).place(x, BELT_Y + 3)));
    const belt = line.addChild(new Sprite(cached('belt', () => {
      const c = new PixelCanvas(width + 8, 24);
      c.rect(0, 0, width + 8, 24, '#3a2230');
      c.rect(0, 0, width + 8, 7, '#4a4660');
      for (let x = 0; x < width + 8; x += 8) c.rect(x, 0, 4, 7, '#5f5a78');
      c.rect(0, 0, width + 8, 1, '#8a84a8');
      c.rect(0, 7, width + 8, 3, '#c98a2c');
      for (let x = 4; x < width + 8; x += 16) c.rect(x, 13, 5, 5, '#8a84a8');
      return c.toTexture();
    })));
    belt.y = BELT_Y;
    this.belt = belt;
    for (let i = 0; i < 14; i++) {
      const size = [12, 15, 10][i % 3];
      const parcel = line.addChild(new Sprite(cached(`parcel:${i % 15}`, () => {
        const c = new PixelCanvas(size + 2, 18);
        paintPresent(c, 1, 17, size, 9 + (i % 4), i);
        return c.toTexture();
      })));
      parcel.y = BELT_Y - 12;
      this.#parcels.push(parcel);
    }
  }

  paint(c, step) {
    paintRoom(c);
    for (const pane of WINDOWS) paintWindowView(c, pane);
    paintHearth(c, HEARTH);
    paintShelf(c);
    paintPresent(c, 392, 240, 20, 16, 0);
    paintPresent(c, 440, 242, 26, 20, 1);
    paintPresent(c, 444, 221, 17, 13, 4);
    paintPresent(c, 414, 243, 24, 14, 2);
    paintPresent(c, 462, 246, 16, 30, 3);
    paintPresent(c, 80, 244, 24, 18, 2);
    paintPresent(c, 84, 225, 15, 12, 0);
    paintPresent(c, 108, 246, 18, 13, 4);
    paintPresent(c, 132, 243, 14, 20, 1);
    paintPresent(c, 150, 247, 22, 12, 3);
    if (step >= 2) paintGingerbread(c);
  }

  animate(ms, step) {
    this.fire.update(ms);
    for (const f of this.flakes) {
      f.y = (f.y + (f.speed * ms) / 1000) % (f.pane.h - 4);
      const x = (f.x + Math.sin(this.time / 900 + f.speed) * 3 + f.pane.w) % f.pane.w;
      f.sprite.position.set(Math.floor(f.pane.x + x), Math.floor(f.pane.y + f.y));
    }
    if (step >= 3) {
      this.nose.alpha = 0.55 + 0.25 * Math.sin(this.time / 500);
      this.peeking.y = WINDOWS[0].y + 16 + Math.round(Math.sin(this.time / 1100) * 2);
    }
    if (step >= 4) {
      for (const worker of this.workers) worker.update(ms);
      const travel = (this.time / 1000) * 16;
      this.belt.x = -8 + (Math.floor(travel) % 8);
      const lap = this.sceneWidth + 40;
      this.#parcels.forEach((parcel, i) => {
        parcel.x = Math.floor((travel + (i * lap) / this.#parcels.length) % lap) - 20;
      });
    }
  }
}
