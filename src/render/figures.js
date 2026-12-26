import { Container, Sprite, Texture } from '../../vendor/pixi.min.mjs';
import { PixelCanvas, mirrored, glowTexture } from './pixels.js';

const BASE = {
  K: '#2b1226', H: '#d8343c', e: '#9c1f38', i: '#f5695c',
  W: '#fdf6ea', w: '#c3c6de', S: '#f6bd95', p: '#ec8674', N: '#e06a5e',
  B: '#4a3340', Y: '#ffd35a', G: '#3f9150', A: '#f0c968', a: '#c4923e', f: '#ffe28a',
};
const COATS = {
  red: { R: '#d8343c', r: '#9c1f38' },
  grey: { R: '#8c90a8', r: '#5f6280' },
  green: { R: '#3f9150', r: '#28603f' },
  blue: { R: '#4a6fc4', r: '#2f4688' },
};

const cache = new Map();
/** Paints a texture once and reuses it. */
export function cached(key, paint) {
  if (!cache.has(key)) cache.set(key, paint());
  return cache.get(key);
}

const MINI = [
  '......KKK......',
  '.....KHHHKK....',
  '....KHiHHHWK...',
  '...KHiHHHeKK...',
  '...KHHHHHHeK...',
  '..KWWWWWWWWWK..',
  '..KwwwwwwwwwK..',
  '...KSKSSSKSK...',
  '...KpSSNSSpK...',
  '..KWWWWNWWWWK..',
  '..KWWWWKWWWWK..',
  '..KRWWWWWWWRK..',
  '.KRRrWWWWWrRRK.',
  '.KRRRrWWWrRRRK.',
  '.KRRRRrWrRRRRK.',
  '.KBBBBYYYBBBBK.',
  '.KrRRRRRRRRRrK.',
  '.KWWWWWWWWWWWK.',
];
const STAND = ['..KrrrKKKrrrK..', '..KBBBK.KBBBK..', '..KKKKK.KKKKK..'];
const KICK = ['..KrrrKKKrrrKK.', '..KBBBK..KKBBBK', '..KKKKK....KKK.'];
const ARM_DOWN = ['.KRK', 'KRRK', 'KRK.', 'KWK.', 'KGK.', '.K..'];
const ARM_UP = ['.K...', 'KGK..', 'KWK..', 'KRRK.', '.KRRK', '..KRR'];

/** Small Santa seen from the front. pose: 'down' | 'wave' | 'up' | 'kick' */
export function paintMiniSanta(pose = 'down', coat = 'red') {
  const palette = { ...BASE, ...COATS[coat] };
  const c = new PixelCanvas(23, 22);
  const leftUp = pose === 'up' || pose === 'kick';
  const rightUp = leftUp || pose === 'wave';
  if (leftUp) c.stamp(ARM_UP, palette, 1, 8);
  else c.stamp(ARM_DOWN, palette, 2, 13);
  if (rightUp) c.stamp(mirrored(ARM_UP), palette, 17, 8);
  else c.stamp(mirrored(ARM_DOWN), palette, 17, 13);
  c.stamp(MINI, palette, 4, 1);
  return c.stamp(pose === 'kick' ? KICK : STAND, palette, 4, 19);
}

export const miniSantaTexture = (pose = 'down', coat = 'red') =>
  cached(`mini:${pose}:${coat}`, () => paintMiniSanta(pose, coat).toTexture());

/** A small Santa that alternates between poses. Position is at his feet. */
export class MiniSanta extends Sprite {
  #time;

  constructor({ poses = ['down'], coat = 'red', every = 450, phase = 0, hop = 0 } = {}) {
    super(miniSantaTexture(poses[0], coat));
    this.anchor.set(0.5, 1);
    Object.assign(this, { poses, coat, every, hop });
    this.#time = phase * every;
    this.baseY = 0;
  }

  place(x, y) {
    this.baseY = y;
    this.position.set(Math.round(x), Math.round(y));
    return this;
  }

  update(ms) {
    this.#time += ms;
    const beat = Math.floor(this.#time / this.every);
    this.texture = miniSantaTexture(this.poses[beat % this.poses.length], this.coat);
    const jump = Math.abs(Math.sin((this.#time / this.every) * Math.PI));
    this.y = this.baseY - Math.round(jump * this.hop);
  }
}

const GOWN = [
  '....KKKK....',
  '...KAAAAK...',
  '..KAAAAAaK..',
  '..KASSSSaK..',
  '..KASKSKaK..',
  '..KApSSpaK..',
  '..KAKSSKaK..',
  '..KAWWWWaK..',
  '...KWWWWK...',
  '..KWWWWWWK..',
  '..KWWSSWwK..',
  '..KZZZZZZK..',
  '..KWWZWWwK..',
  '..KWWZWWwK..',
  '..KWWZWWwK..',
  '.KWWWZWWwwK.',
  '.KWWWWWWwwK.',
  '.KWWWWWWwwK.',
  '.KWWWWWWwwK.',
  'KWWWWWWWwwwK',
  'KWWWWWWWwwwK',
  '.KKKKKKKKKK.',
];
const CROWN = ['..f..f..f...', '..Y..Y..Y...', '..W..W..W...', '..GGGGGGG...'];
const CANDLE = ['f', 'Y', 'W', 'W', 'W'];
const CONE = ['.....KK.....', '....KWWK....', '....KWWK....', '...KWYYWK...', '...KWYYWK...', '..KWWWWWWK..'];

/** Someone in a Lucia procession. role: 'lucia' | 'maid' | 'starboy' */
export class LuciaFigure extends Container {
  constructor(role, hair = 0) {
    super();
    const hairs = [['#f0c968', '#c4923e'], ['#8a5638', '#5d3626'], ['#3d2a33', '#2a1a26']][hair];
    const palette = { ...BASE, A: hairs[0], a: hairs[1], Z: role === 'lucia' ? '#d8343c' : '#b9c4dc' };
    const glow = this.addChild(new Sprite(cached('glow:20', () => glowTexture(20))));
    glow.anchor.set(0.5);
    glow.tint = 0xffc04a;
    glow.position.set(0, role === 'lucia' ? -26 : -15);
    this.glow = glow;
    this.body = this.addChild(new Sprite(cached(`gown:${role}:${hair}`, () => {
      const c = new PixelCanvas(12, 28).stamp(GOWN, palette, 0, 6);
      if (role === 'lucia') c.stamp(CROWN, palette, 0, 3);
      if (role === 'maid') c.stamp(CANDLE, palette, 6, 12);
      if (role === 'starboy') c.stamp(CONE, palette, 0, 2);
      return c.toTexture();
    })));
    this.body.position.set(-6, -28);
  }

  step(time, phase) {
    this.body.y = -28 - (Math.floor(time / 260 + phase) % 2);
    this.glow.alpha = 0.45 + 0.08 * Math.sin(time / 80 + phase * 5);
  }
}

const HEAT = ['#5c1a2e', '#8c2330', '#b8352f', '#d9502c', '#ee7429', '#f89a30', '#fdc04a', '#ffe07a', '#fff6cf'];

/** A living pixel fire. Position is at the middle of its base. */
export class Fire extends Container {
  #heat;
  #timer = 0;

  constructor(width, height, { glow = 60, tint = 0xff8a35 } = {}) {
    super();
    this.fireWidth = width;
    this.fireHeight = height;
    this.#heat = new Float32Array(width * (height + 1));
    this.pixels = new PixelCanvas(width, height);
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.light = this.addChild(new Sprite(cached(`glow:${glow}`, () => glowTexture(glow))));
    this.light.anchor.set(0.5);
    this.light.tint = tint;
    this.light.y = -height * 0.35;
    this.flames = this.addChild(new Sprite(Texture.from(this.canvas)));
    this.flames.position.set(-Math.floor(width / 2), -height);
    for (let i = 0; i < 40; i++) this.#burn();
    this.#paint();
  }

  update(ms) {
    this.#timer += ms;
    if (this.#timer < 70) return;
    this.#timer %= 70;
    this.#burn();
    this.#paint();
    this.light.alpha = 0.5 + Math.random() * 0.1;
  }

  destroy(options) {
    this.flames.texture.destroy(true);
    super.destroy(options);
  }

  #burn() {
    const { fireWidth: w, fireHeight: h } = this;
    const heat = this.#heat;
    for (let x = 0; x < w; x++) {
      const side = Math.abs((x + 0.5) / w - 0.5) * 2;
      heat[h * w + x] = side > 0.9 ? 0 : 1 - side * 0.35 * Math.random();
      for (let y = 1; y <= h; y++) {
        const from = y * w + x;
        const to = Math.max(0, Math.min(w - 1, x + Math.floor(Math.random() * 3) - 1));
        const cooling = Math.random() * (1.5 + side * 2.2) / h;
        heat[(y - 1) * w + to] = Math.max(0, heat[from] - cooling);
      }
    }
  }

  #paint() {
    this.pixels.pixels.fill(0);
    for (let y = 0; y < this.fireHeight; y++) {
      for (let x = 0; x < this.fireWidth; x++) {
        const heat = this.#heat[y * this.fireWidth + x];
        if (heat > 0.12) {
          this.pixels.set(x, y, HEAT[Math.min(HEAT.length - 1, Math.floor(heat * HEAT.length))]);
        }
      }
    }
    this.canvas.getContext('2d').putImageData(this.pixels.image, 0, 0);
    this.flames.texture.source.update();
  }
}

/** Specks that rise and vanish: sparks or smoke. */
export class Rising extends Container {
  #specks = [];

  constructor({ count, height, spread, colors, size = 1, speed = 20, fade = 1 }) {
    super();
    for (let i = 0; i < count; i++) {
      const sprite = this.addChild(new Sprite(Texture.WHITE));
      sprite.setSize(size + (size > 1 ? i % 3 : 0));
      sprite.tint = colors[i % colors.length];
      this.#specks.push({ sprite, age: i / count, sway: i * 2.4, speed: 0.8 + (i % 4) * 0.13 });
    }
    Object.assign(this, { riseHeight: height, spread, riseSpeed: speed, fade });
  }

  update(ms) {
    for (const s of this.#specks) {
      s.age = (s.age + (ms / 1000) * (this.riseSpeed / this.riseHeight) * s.speed) % 1;
      s.sprite.position.set(
        Math.round(Math.sin(s.sway + s.age * 5) * this.spread * (0.3 + s.age)),
        Math.round(-s.age * this.riseHeight),
      );
      s.sprite.alpha = this.fade * Math.min(1, s.age * 6) * (1 - s.age);
    }
  }
}
