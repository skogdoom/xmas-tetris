import { Container, Sprite, Texture } from '../../../vendor/pixi.min.mjs';
import { PixelCanvas, dither, seededRandom } from '../pixels.js';
import { STEP_MS, WalkingSanta } from '../santa.js';

const SKY = ['#090d26', '#0e1536', '#152048', '#1f2d5a', '#2f3d6e', '#4a4c80', '#6d5c8c'];
const HORIZON = 205;

// Three moods of the same tree: bare, frosted, snowy.
const TREES = {
  far: { light: '#34486e', base: '#283a60', dark: '#223254', frost: '#5a74a0', snow: '#8ea6cc' },
  mid: { light: '#2a4a5e', base: '#1c3549', dark: '#15283c', frost: '#7397b0', snow: '#b4cbe6' },
  near: { light: '#2c5a50', base: '#193c3c', dark: '#10282f', frost: '#9cc2c8', snow: '#e6f1fb' },
};
const SNOW_SHADE = { far: '#6f88b4', mid: '#86a2c8', near: '#a3bfe0' };

const SANTA_SPEED = 13; // pixels per second
const SANTA_REST_MS = 6000;
const SANTA_MARGIN = 45;
const SANTA_ENTRY = 15; // the first time he is already stepping into view
const SANTA_DEPTH = 18; // how far below the ground line he walks

function paintSky(c, random) {
  for (let y = 0; y < c.height; y++) {
    const t = Math.min(1, y / HORIZON) ** 1.25 * (SKY.length - 1);
    const i = Math.min(SKY.length - 2, Math.floor(t));
    for (let x = 0; x < c.width; x++) c.set(x, y, dither(x, y, t - i) ? SKY[i + 1] : SKY[i]);
  }
  for (let i = 0; i < 170; i++) {
    const y = random() ** 1.5 * 170;
    c.set(random() * c.width, y, random() < 0.25 ? '#dfe6ff' : random() < 0.5 ? '#8f9fd6' : '#55659c');
  }
}

function paintMoon(c, cx, cy, r) {
  for (let y = -r * 3; y <= r * 3; y++) {
    for (let x = -r * 3; x <= r * 3; x++) {
      const d = Math.hypot(x, y);
      if (d <= r) {
        const shade = (x + y * 0.6) / r;
        c.set(cx + x, cy + y, dither(x, y, (shade - 0.25) * 1.1) ? '#d9cfae' : '#fbf3d2');
      } else if (dither(cx + x, cy + y, 0.42 * (1 - (d - r) / (r * 2)))) {
        c.set(cx + x, cy + y, d < r * 1.6 ? '#4a578e' : '#2c3a70');
      }
    }
  }
  for (const [x, y, s] of [[-6, -4, 3], [3, 3, 4], [-3, 7, 2], [6, -6, 2]]) {
    for (let j = 0; j < s; j++) for (let i = 0; i < s + 1; i++) {
      if (!((i === 0 || i === s) && (j === 0 || j === s - 1))) c.set(cx + x + i, cy + y + j, '#d9cfae');
    }
  }
}

function paintHills(c, step) {
  for (let x = 0; x < c.width; x++) {
    const top = 158 + Math.sin(x / 43 + 1) * 12 + Math.sin(x / 17) * 4 + Math.sin(x / 7) * 1.5;
    for (let y = Math.round(top); y < c.height; y++) {
      const depth = y - top;
      const capped = step >= 3 && dither(x, y, 1 - depth / (step === 3 ? 10 : 26));
      c.set(x, y, capped ? '#6c7cae' : dither(x, y, depth / 50) ? '#33447a' : '#3c4a80');
    }
  }
}

function paintSpruce(c, random, cx, baseY, height, kind, step) {
  const colors = TREES[kind];
  const tier = Math.max(6, Math.round(height / 8));
  const maxHalf = height * 0.27;
  const top = baseY - height;
  const trunk = Math.max(1, Math.round(height / 28));
  c.rect(cx - trunk, baseY - 4, trunk * 2, 6, '#2a1f2e');

  for (let y = 0; y < height - 3; y++) {
    const phase = (y % tier) / tier;
    const envelope = 1 + maxHalf * (y / height);
    const half = envelope * (0.62 + 0.45 * phase) + (random() - 0.5) * 1.6;
    const lean = Math.round((random() - 0.5) * 0.8);
    for (let x = -Math.round(half); x <= Math.round(half); x++) {
      const side = x / (half + 0.01);
      let color = dither(x + 64, y, 0.55 + side * 0.9) ? colors.dark : colors.base;
      if (side < -0.45 && dither(x + 64, y, -side * 0.75)) color = colors.light;
      if (phase > 0.86 && Math.abs(side) < 0.75) color = colors.dark;

      if (step === 2) {
        const edge = Math.abs(side) > 0.72 && phase > 0.4;
        if (edge ? random() < 0.75 : random() < 0.07) color = colors.frost;
      }
      if (step >= 3) {
        // Snow lies on each shelf of branches, with a ragged lower edge.
        const from = 0.3 - Math.abs(side) * 0.1;
        const cover = step === 3 ? 0.36 : 0.52; // level 3 is only the first dusting
        const to = cover + Math.abs(side) * (step === 3 ? 0.2 : 0.36) + (random() - 0.5) * 0.22;
        if (phase > from && phase < to) {
          color = side > 0.2 || phase > to - 0.1 ? SNOW_SHADE[kind] : colors.snow;
        }
        if (y < 4) color = colors.snow;
      }
      c.set(cx + x + lean, top + y, color);
    }
  }
}

export function groundY(x, step) {
  const deep = step >= 4 ? 5 : step >= 3 ? 1 : 0;
  return Math.round(244 + Math.sin(x / 60 + 2) * 4 + Math.sin(x / 23) * 1.5) - deep;
}

function paintGround(c, random, step) {
  const palettes = {
    1: ['#2c4048', '#1f2f3a', '#16222e'],
    2: ['#7e9cae', '#3e5868', '#22333f'],
    3: ['#c9d9ea', '#7f98b4', '#4a6480'],
    4: ['#eef5ff', '#bcd0ec', '#8aa3cf'],
  };
  const [top, middle, bottom] = palettes[step];
  for (let x = 0; x < c.width; x++) {
    const start = groundY(x, step);
    for (let y = start; y < c.height; y++) {
      const depth = y - start;
      const wave = Math.sin((x + y * 2.5) / 19) * 0.18;
      let color = dither(x, y, depth / 14 + wave) ? middle : top;
      if (depth > 10 && dither(x, y, (depth - 10) / 20 + wave)) color = bottom;
      c.set(x, y, color);
    }
  }
  // Grass, standing in the cold and slowly buried.
  const blades = step >= 4 ? 45 : 170;
  const grass = step === 1 ? ['#3f5a52', '#304842'] : ['#c6dbe4', '#7c98a8'];
  for (let i = 0; i < blades; i++) {
    const x = Math.floor(random() * c.width);
    const y = groundY(x, step) + Math.floor(random() ** 2 * 18);
    const h = 2 + Math.floor(random() * 4);
    for (let j = 0; j < h; j++) c.set(x + (j > 2 ? 1 : 0), y - j, j < h / 2 ? grass[1] : grass[0]);
  }
}

function paintStump(c, x, step) {
  const y = groundY(x, step) + 6;
  c.rect(x - 9, y - 10, 18, 11, '#4a3340');
  c.rect(x - 9, y - 10, 4, 11, '#6b4a4a');
  c.rect(x + 6, y - 10, 3, 11, '#33222f');
  c.rect(x - 11, y - 1, 4, 2, '#4a3340');
  c.rect(x + 8, y - 1, 4, 2, '#33222f');
  c.rect(x - 8, y - 12, 16, 3, '#b98a64');
  c.rect(x - 5, y - 11, 10, 1, '#8b6249');
  if (step === 2) for (let i = -8; i < 8; i += 2) c.set(x + i, y - 12, '#d6e8ef');
  if (step >= 3) {
    c.rect(x - 9, y - 14, 18, 4, '#eef5ff');
    c.rect(x - 7, y - 16, 14, 2, '#eef5ff');
    c.rect(x + 3, y - 14, 6, 4, '#bcd0ec');
    c.rect(x - 6, y - 10, 3, 2, '#eef5ff');
  }
}

/** The forest floor between the far trees and the foreground. */
function paintForestFloor(c, step) {
  const [light, dark] = [['#2a3d5c', '#22344a'], ['#4c6688', '#34496a'], ['#7890b6', '#566f98'], ['#a9bfe2', '#7f98c6']][step - 1];
  for (let x = 0; x < c.width; x++) {
    const top = Math.round(210 + Math.sin(x / 37) * 3);
    for (let y = top; y < c.height; y++) c.set(x, y, dither(x, y, (y - top) / 34) ? dark : light);
  }
}

/** Paints the still parts. step 1 bare, 2 frost, 3 snow, 4 deep snow. */
function paintBackdrop(width, height, step) {
  const c = new PixelCanvas(width, height);
  // One generator per layer, so a layer keeps its place when another one changes.
  paintSky(c, seededRandom(11));
  paintMoon(c, 58, 52, 14);
  paintHills(c, step);

  const row = (seed, count, baseY, minH, maxH, kind) => {
    const place = seededRandom(seed);
    for (let i = 0; i < count; i++) {
      const x = Math.round(((i + place() * 0.8) / count) * width);
      const h = Math.round(minH + place() * (maxH - minH));
      paintSpruce(c, seededRandom(seed * 100 + i), x, baseY + Math.round(place() * 6), h, kind, step);
    }
  };
  row(21, 46, 212, 22, 42, 'far');
  paintForestFloor(c, step);
  row(22, 22, 232, 44, 72, 'mid');
  [[12, 128], [92, 78], [388, 84], [466, 140], [430, 58]].forEach(([x, h], i) =>
    paintSpruce(c, seededRandom(3000 + i), x, 250, h, 'near', step));
  paintGround(c, seededRandom(41), step);
  paintStump(c, 412, step);
  return c.toTexture();
}

/** Chapter 1, levels 1 to 4: starry forest, frost, snowfall, a lone Santa. */
export class ForestScene extends Container {
  #backdrops = new Map();
  #time = 0;
  #step = 0;
  #stars = [];
  #flakes = [];
  #prints = [];
  #santaX = -SANTA_MARGIN;
  #santaDirection = 1;
  #santaRest = 0;
  #sincePrint = 0;

  constructor(width, height) {
    super();
    this.sceneWidth = width;
    this.sceneHeight = height;
    const random = seededRandom(5);
    this.back = this.addChild(new Container());
    this.actors = this.addChild(new Container());

    for (let i = 0; i < 26; i++) {
      this.#stars.push(this.#dot(this.actors, random() * width, random() ** 1.4 * 140, 1, random()));
    }
    this.glints = this.actors.addChild(new Container());
    for (let i = 0; i < 40; i++) {
      const x = random() * width;
      this.#stars.push(this.#dot(this.glints, x, groundY(x, 2) + random() * 20, 1, random()));
    }

    this.printLayer = this.actors.addChild(new Container());
    this.santa = this.actors.addChild(new WalkingSanta());
    this.santa.x = -SANTA_MARGIN;

    this.snow = this.actors.addChild(new Container());
    for (let i = 0; i < 130; i++) {
      const near = i % 5 === 0;
      const flake = this.#dot(this.snow, 0, 0, near ? 2 : 1, 0);
      flake.alpha = near ? 0.95 : 0.4 + random() * 0.4;
      this.#flakes.push({
        sprite: flake, x: random() * width, y: random() * height,
        speed: near ? 24 + random() * 8 : 10 + random() * 9, sway: random() * 6.28,
      });
    }
  }

  #dot(parent, x, y, size, phase) {
    const sprite = parent.addChild(new Sprite(Texture.WHITE));
    sprite.setSize(size);
    sprite.position.set(Math.floor(x), Math.floor(y));
    sprite.phase = phase * 6.28;
    return sprite;
  }

  /** Changes to the look of a step, fading over unless instant. */
  setStep(step, instant = false) {
    if (step === this.#step) return;
    if (!this.#backdrops.has(step)) {
      this.#backdrops.set(step, paintBackdrop(this.sceneWidth, this.sceneHeight, step));
    }
    const sprite = this.back.addChild(new Sprite(this.#backdrops.get(step)));
    sprite.alpha = instant ? 1 : 0;
    if (step >= 4 && this.#step < 4) {
      this.#santaX = -SANTA_ENTRY;
      this.#santaDirection = 1;
      this.#santaRest = 0;
    }
    if (step < 4) this.#clearPrints();
    this.#step = step;
    this.glints.visible = step === 2;
    this.santa.visible = step >= 4;
    this.snow.visible = step >= 3;
  }

  update(ms) {
    this.#time += ms;
    const newest = this.back.children.at(-1);
    if (newest && newest.alpha < 1) newest.alpha = Math.min(1, newest.alpha + ms / 1500);
    while (this.back.children.length > 1 && newest.alpha >= 1) this.back.children[0].destroy();

    for (const star of this.#stars) {
      star.alpha = Math.max(0, Math.sin(this.#time / 900 + star.phase * 3)) ** 3;
    }
    if (this.snow.visible) this.#updateSnow(ms);
    if (this.santa.visible) this.#updateSanta(ms);
  }

  #updateSnow(ms) {
    for (const flake of this.#flakes) {
      flake.y += (flake.speed * ms) / 1000;
      if (flake.y > this.sceneHeight) flake.y -= this.sceneHeight + 4;
      const x = flake.x + Math.sin(this.#time / 1400 + flake.sway) * 5 + flake.y * 0.12;
      flake.sprite.position.set(Math.floor(x) % this.sceneWidth, Math.floor(flake.y));
    }
  }

  #updateSanta(ms) {
    if (this.#santaRest > 0) {
      this.#santaRest -= ms;
      return;
    }
    this.santa.facing = this.#santaDirection;
    this.#santaX += (this.#santaDirection * SANTA_SPEED * ms) / 1000;
    const x = Math.round(this.#santaX);
    this.santa.position.set(x, groundY(x, 4) + SANTA_DEPTH);
    this.santa.update(ms);

    this.#sincePrint += ms;
    if (this.#sincePrint >= STEP_MS) {
      this.#sincePrint = 0;
      this.#addPrint(x - this.#santaDirection * 8);
    }
    const gone = this.#santaDirection > 0 ? x > this.sceneWidth + SANTA_MARGIN : x < -SANTA_MARGIN;
    if (gone) {
      this.#santaDirection *= -1;
      this.#santaRest = SANTA_REST_MS;
      this.#clearPrints();
    }
  }

  #addPrint(x) {
    const print = this.printLayer.addChild(new Sprite(Texture.WHITE));
    print.tint = 0x7f98c6;
    print.setSize(3, 1);
    print.position.set(x, groundY(x, 4) + SANTA_DEPTH - 1 + (this.#prints.length % 2));
    this.#prints.push(print);
  }

  #clearPrints() {
    for (const print of this.#prints.splice(0)) print.destroy();
  }
}
