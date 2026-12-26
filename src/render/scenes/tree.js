import { Container, Sprite, Texture } from 'pixi.js';
import { paintLamp } from '../buildings.js';
import { MiniSanta, cached } from '../figures.js';
import { SNOW_GROUND, paintGround, paintSky, paintSpruce } from '../nature.js';
import { PixelCanvas, dither, glowTexture, seededRandom } from '../pixels.js';
import { Scene } from './scene.js';

const SKY = ['#0b1033', '#131b48', '#1e2b60', '#2f4078', '#48558c', '#6a6b98', '#94829f'];
const TREES = [{ x: 424, base: 250, h: 208 }, { x: 52, base: 250, h: 150 }];
export const LIGHT_COLORS = [0xffd35a, 0xff6a5c, 0x7fe08a, 0x8fc7ff];
const BAUBLES = [['#d8343c', '#ff9284', '#8c1f2e'], ['#f2c13d', '#ffeb9a', '#b07a1c'], ['#4668d9', '#9db6ff', '#283a91'], ['#c9d0e6', '#ffffff', '#8a93b8']];
const groundY = (x) => 240 + Math.sin(x / 60) * 1.5;

/** Half the width of a tree at a height counted from its top, a little inside the edge. */
export const reach = (h, y) => 1 + h * 0.27 * (y / h) * 0.78;

function paintTown(c) {
  const random = seededRandom(55);
  const row = (base, minH, maxH, wall, roof, lit, snow) => {
    for (let x = -6; x < c.width;) {
      const w = 18 + Math.floor(random() * 14);
      const h = minH + Math.floor(random() * (maxH - minH));
      c.rect(x, base - h, w, h + 40, wall);
      for (let j = 0; j <= w / 2; j++) {
        c.rect(x + Math.floor(w / 2) - j, base - h - Math.floor(w / 2) + j, j * 2, 1, roof);
        c.set(x + Math.floor(w / 2) - j, base - h - Math.floor(w / 2) + j, snow);
        c.set(x + Math.floor(w / 2) - j, base - h - Math.floor(w / 2) + j + 1, snow);
        c.set(x + Math.floor(w / 2) + j, base - h - Math.floor(w / 2) + j, snow);
      }
      for (let wy = base - h + 4; wy < base - 4; wy += 9) {
        for (let wx = x + 4; wx < x + w - 4; wx += 7) {
          c.rect(wx, wy, 3, 5, random() < 0.62 ? lit : roof);
        }
      }
      x += w + 1;
    }
  };
  row(222, 46, 78, '#2c3a6c', '#24305c', '#e0a85c', '#7c8cb8');
  row(234, 26, 50, '#3a3560', '#2d2950', '#ffcf6e', '#b4c4e4');
}

export function paintDecorations(c, { x, base, h }, seed) {
  const random = seededRandom(seed);
  const top = base - h;
  // Garlands hang in loops, each lower and wider than the last.
  for (let g = 1; g <= Math.round(h / 26); g++) {
    const y0 = (g / (h / 26 + 0.4)) * h;
    const half = reach(h, y0);
    for (let i = -half; i <= half; i += 0.5) {
      const y = top + y0 + (1 - (i / half) ** 2) * 7 + (i / half) * 5;
      c.set(x + i, y, '#f2c13d');
      if (Math.floor(i) % 3 === 0) c.set(x + i, y + 1, '#b07a1c');
    }
  }
  for (let i = 0; i < h / 5; i++) {
    const y = 16 + random() ** 0.7 * (h - 32);
    const bx = Math.round(x + (random() * 2 - 1) * reach(h, y));
    const by = Math.round(top + y);
    const [mid, light, dark] = BAUBLES[i % BAUBLES.length];
    c.rect(bx - 1, by - 2, 4, 6, mid);
    c.rect(bx - 2, by - 1, 6, 4, mid);
    c.rect(bx, by + 3, 3, 1, dark);
    c.rect(bx + 3, by, 1, 3, dark);
    c.rect(bx - 1, by - 1, 2, 2, light);
    c.set(bx, by - 3, '#ffeb9a');
  }
}

const STAR = [
  '......K......', '.....KYK.....', '.....KYK.....', '....KYLYK....', 'KKKKKYLYKKKKK', 'KYYYYLLLYYYyK',
  '.KYYLLLLLYyK.', '..KYLLLLYyK..', '..KYLLLLYyK..', '.KYYLYyLYYyK.', '.KYYyK.KyYyK.', 'KYyKK...KKyyK', 'KKK.......KKK',
];
export const starTexture = () => cached('star', () => new PixelCanvas(13, 13)
  .stamp(STAR, { K: '#8a4a1c', Y: '#ffd35a', L: '#fff6cf', y: '#e09a34' }).toTexture());

/** Long thin rays around the star, drawn once and turned between two angles. */
export const rayTexture = () => cached('rays', () => {
  const c = new PixelCanvas(81, 81);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const length = i % 2 ? 24 : 40;
    for (let d = 8; d < length; d++) {
      const x = Math.round(40 + Math.cos(a) * d);
      const y = Math.round(40 + Math.sin(a) * d);
      if (dither(x, y + d, 1.25 - d / length)) c.set(x, y, '#ffe9a0');
    }
  }
  return c.toTexture();
});

/** Chapter 4, levels 13 to 16: the bare tree, baubles and light, the star, a ring dance. */
export class TreeScene extends Scene {
  #dancers = [];
  #lights = [];
  #stars = [];

  constructor(width, height) {
    super(width, height);
    this.topColor = '#0b1033';
    this.addStars(24, 8);
    TREES.forEach((tree, t) => {
      const ring = this.fromStep(4, new Container());
      const top = tree.base - tree.h;

      // The backdrop holds the tree, so dancers behind it are hidden by a cut-out copy.
      this.fromStep(4, new Sprite(cached(`tree:${t}`, () => {
        const c = new PixelCanvas(width, height);
        this.#paintTree(c, tree, t, 4);
        return c.toTexture();
      })));

      const lights = this.fromStep(2, new Container());
      const random = seededRandom(70 + t);
      for (let i = 0; i < tree.h / 3.4; i++) {
        const y = 10 + random() ** 0.7 * (tree.h - 22);
        const light = lights.addChild(new Sprite(Texture.WHITE));
        light.setSize(2);
        light.tint = LIGHT_COLORS[i % 4];
        light.position.set(Math.round(tree.x + (random() * 2 - 1) * reach(tree.h, y)), Math.round(top + y));
        this.#lights.push({ light, group: i % 4 });
      }
      const shine = lights.addChildAt(new Sprite(cached('glow:80', () => glowTexture(80))), 0);
      shine.anchor.set(0.5);
      shine.tint = 0xffc860;
      shine.alpha = 0.22;
      shine.position.set(tree.x, tree.base - tree.h * 0.4);

      const star = this.fromStep(3, new Container());
      star.position.set(tree.x, top - 3);
      const glow = star.addChild(new Sprite(cached('glow:44', () => glowTexture(44))));
      glow.anchor.set(0.5);
      glow.tint = 0xffd35a;
      const rays = star.addChild(new Sprite(rayTexture()));
      rays.anchor.set(0.5);
      star.addChild(new Sprite(starTexture())).position.set(-6, -7);
      Object.assign(star, { glow, rays });
      this.#stars.push(star);

      const near = this.fromStep(4, new Container());
      const count = t === 0 ? 9 : 7;
      for (let i = 0; i < count; i++) {
        const santa = new MiniSanta({
          poses: ['up', 'kick'], every: 380, phase: i % 2, hop: 3, coat: i % 3 === 2 ? 'grey' : 'red',
        });
        ring.addChild(santa);
        this.#dancers.push({ santa, tree, ring, near, angle: (i / count) * Math.PI * 2, radius: t === 0 ? 48 : 40, turn: t === 0 ? 1 : -1 });
      }
    });
    this.addSnow(70);
  }

  #paintTree(c, tree, index, step) {
    paintSpruce(c, seededRandom(600 + index), tree.x, tree.base, tree.h, 'near', step === 1 ? 1 : 3);
    if (step >= 2) paintDecorations(c, tree, 80 + index);
  }

  paint(c, step) {
    paintSky(c, seededRandom(14), { colors: SKY, horizon: 200, stars: 130 });
    paintTown(c);
    paintGround(c, groundY, SNOW_GROUND);
    paintLamp(c, 338, 246);
    paintLamp(c, 118, 246);
    TREES.forEach((tree, i) => this.#paintTree(c, tree, i, step));
  }

  animate(ms, step) {
    const beat = Math.floor(this.time / 600) % 4;
    for (const { light, group } of this.#lights) light.alpha = (group + beat) % 4 === 0 ? 0.25 : 1;
    this.#stars.forEach((star, i) => {
      star.glow.alpha = 0.6 + 0.12 * Math.sin(this.time / 400 + i);
      star.rays.rotation = Math.floor(this.time / 900 + i) % 2 ? Math.PI / 8 : 0;
      star.rays.alpha = 0.85;
    });
    if (step < 4) return;
    for (const d of this.#dancers) {
      d.angle += (ms / 1000) * 0.45 * d.turn;
      const front = Math.sin(d.angle) > 0;
      const parent = front ? d.near : d.ring;
      if (d.santa.parent !== parent) parent.addChild(d.santa);
      d.santa.place(d.tree.x + Math.cos(d.angle) * d.radius, d.tree.base + 6 + Math.sin(d.angle) * 10);
      d.santa.update(ms);
    }
  }
}
