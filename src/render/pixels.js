import { Texture } from '../../vendor/pixi.min.mjs';

/** Repeatable random numbers, so a scene looks the same every time it is painted. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Ordered dithering: true for a share of pixels equal to amount (0 to 1). */
export function dither(x, y, amount) {
  return amount > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

const packed = new Map();
function pack(hex) {
  if (!packed.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    packed.set(hex, (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0);
  }
  return packed.get(hex);
}

/** A picture painted one pixel at a time. Colours are '#rrggbb'. */
export class PixelCanvas {
  #image;

  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint32Array(width * height);
  }

  /** The same pixels for a browser canvas. Made on demand, so painting also works in Node. */
  get image() {
    this.#image ??= new ImageData(new Uint8ClampedArray(this.pixels.buffer), this.width, this.height);
    return this.#image;
  }

  set(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = pack(color);
  }

  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
  }

  /** Rows of characters, each looked up in palette. '.' is see-through. */
  stamp(rows, palette, x = 0, y = 0) {
    rows.forEach((row, j) => {
      [...row].forEach((char, i) => {
        if (char === '.') return;
        if (!palette[char]) throw new Error(`No colour for "${char}"`);
        this.set(x + i, y + j, palette[char]);
      });
    });
    return this;
  }

  /** Copies another picture on top, enlarged in whole steps. */
  draw(other, x, y, scale = 1) {
    for (let j = 0; j < other.height * scale; j++) {
      for (let i = 0; i < other.width * scale; i++) {
        const pixel = other.pixels[Math.floor(j / scale) * other.width + Math.floor(i / scale)];
        const inside = x + i >= 0 && y + j >= 0 && x + i < this.width && y + j < this.height;
        if (pixel && inside) this.pixels[(y + j) * this.width + x + i] = pixel;
      }
    }
    return this;
  }

  toTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    canvas.getContext('2d').putImageData(this.image, 0, 0);
    return Texture.from(canvas);
  }
}

/** Round light in visible steps, white so that it can be tinted. */
export function glowTexture(radius, rings = 5) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = radius * 2;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < radius * 2; y++) {
    for (let x = 0; x < radius * 2; x++) {
      const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      if (d >= 1) continue;
      const level = (1 - d) * rings;
      const step = Math.floor(level) + (dither(x, y, level % 1) ? 1 : 0);
      ctx.fillStyle = `rgba(255,255,255,${(step / rings) ** 1.6})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return Texture.from(canvas);
}

const OUTLINE = '#2b1226';

/**
 * Draws rounded limbs that melt into one outlined body, for animals and the like.
 * limbs: [x1, y1, r1, x2, y2, r2, [light, base, dark]]
 */
export function paintLimbs(c, limbs, outline = OUTLINE) {
  const each = (grow, plot) => {
    for (const [x1, y1, r1, x2, y2, r2, colors] of limbs) {
      const big = Math.max(r1, r2) + grow + 1;
      const length2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
      for (let y = Math.floor(Math.min(y1, y2) - big); y <= Math.max(y1, y2) + big; y++) {
        for (let x = Math.floor(Math.min(x1, x2) - big); x <= Math.max(x1, x2) + big; x++) {
          const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length2));
          const dx = x - (x1 + (x2 - x1) * t);
          const dy = y - (y1 + (y2 - y1) * t);
          const r = r1 + (r2 - r1) * t;
          if (Math.hypot(dx, dy) <= r + grow) plot(x, y, (dx * 0.5 + dy) / (r + 0.5), colors);
        }
      }
    }
  };
  if (outline) each(1, (x, y) => c.set(x, y, outline));
  each(0.2, (x, y, shade, [light, base, dark]) => {
    c.set(x, y, shade < -0.45 ? light : shade > 0.45 ? dark : base);
  });
}

export const mirrored = (rows) => rows.map((row) => [...row].reverse().join(''));
