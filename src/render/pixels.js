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
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.image = new ImageData(width, height);
    this.pixels = new Uint32Array(this.image.data.buffer);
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
