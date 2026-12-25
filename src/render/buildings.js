import { dither } from './pixels.js';

const LIT = ['#fff0a8', '#ffcf5e', '#f0983c'];

/** A lit window with a white frame. (x, y) is its top left corner. */
export function paintWindow(c, x, y, w = 9, h = 11) {
  c.rect(x - 1, y - 1, w + 2, h + 2, '#e8e4ee');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) c.set(x + i, y + j, dither(x + i, y + j, j / h) ? LIT[1] : LIT[0]);
  }
  c.rect(x + Math.floor(w / 2), y, 1, h, '#b9a7b4');
  c.rect(x, y + Math.floor(h / 2), w, 1, '#b9a7b4');
  c.rect(x - 2, y + h + 1, w + 4, 1, '#ffffff');
}

/**
 * A wooden cottage with a snowy roof. x is the middle, base the ground.
 * windows: [offsetX, up] pairs; door: offsetX or null; chimney: offsetX or null.
 */
export function paintCottage(c, { x, base, w, h, roof, wall = '#a8323a', shade = '#7c2434', windows = [], door = null, chimney = null, trim = '#e8e4ee' }) {
  const left = x - Math.floor(w / 2);
  if (chimney !== null) {
    c.rect(x + chimney - 4, base - h - roof - 7, 8, roof + 4, '#7a4a48');
    c.rect(x + chimney + 2, base - h - roof - 7, 2, roof + 4, '#55333a');
    c.rect(x + chimney - 5, base - h - roof - 10, 10, 3, '#eef5ff');
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) c.set(left + i, base - h + j, (left + i) % 4 === 0 || dither(i, j, 0.5 - (j / h) * 0.9) ? shade : wall);
  }
  c.rect(left, base - h, 2, h, trim);
  c.rect(left + w - 2, base - h, 2, h, trim);
  c.rect(left, base - 3, w, 3, '#5a5470');

  for (let j = 0; j < roof; j++) {
    const half = w / 2 + 4 - (j / roof) * (roof * 0.55);
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const color = j < 1 ? '#8aa3cf' : dither(x + i, j, 0.35 - j / roof + i / w * 0.7) ? '#bcd0ec' : '#eef5ff';
      c.set(x + i, base - h - j, color);
    }
  }
  for (let i = -Math.floor(w / 2) - 4; i < w / 2 + 4; i += 3) c.rect(x + i, base - h + 1, 1, 1 + ((i * i) % 4), '#d3e4f8');

  if (door !== null) {
    c.rect(x + door - 5, base - 18, 11, 18, trim);
    c.rect(x + door - 4, base - 17, 9, 17, '#2f5d50');
    c.rect(x + door - 4, base - 17, 2, 17, '#458070');
    c.set(x + door + 3, base - 8, '#ffd35a');
    c.rect(x + door - 1, base - 14, 3, 3, '#4c9455');
    c.set(x + door, base - 13, '#c92a38');
  }
  for (const [ox, up] of windows) paintWindow(c, x + ox - 4, base - up);
}

/** A street lamp. The light itself is added by the scene. */
export function paintLamp(c, x, base) {
  c.rect(x - 1, base - 42, 2, 42, '#2b2440');
  c.rect(x - 3, base - 2, 6, 2, '#2b2440');
  c.rect(x - 4, base - 50, 8, 9, '#2b2440');
  c.rect(x - 3, base - 49, 6, 7, '#ffe07a');
  c.rect(x - 1, base - 48, 2, 5, '#fff6cf');
  c.rect(x - 5, base - 52, 10, 2, '#eef5ff');
}
