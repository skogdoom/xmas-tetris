import { glyphBits, GLYPH_HEIGHT, GLYPH_WIDTH } from './font.js';
import { PixelCanvas } from './pixels.js';

const MARGIN = 6;

/** The title in candy-cane letters with snow on top. */
export function paintLogo(text, scale = 6) {
  const c = new PixelCanvas(
    text.length * (GLYPH_WIDTH + 1) * scale + MARGIN * 2,
    GLYPH_HEIGHT * scale + MARGIN * 2,
  );
  const inside = (px, py) => {
    const x = Math.floor((px - MARGIN) / scale);
    const y = Math.floor((py - MARGIN) / scale);
    const letter = text[Math.floor(x / (GLYPH_WIDTH + 1))];
    const column = x % (GLYPH_WIDTH + 1);
    if (x < 0 || y < 0 || y >= GLYPH_HEIGHT || column >= GLYPH_WIDTH || !letter) return false;
    return glyphBits(letter)[y][column];
  };
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (inside(x, y)) {
        const stripe = (x + y) % 14 < 6;
        const edge = !inside(x, y + 1) || !inside(x + 1, y);
        c.set(x, y, stripe ? (edge ? '#c3c6de' : '#fdf6ea') : edge ? '#9c1f38' : '#e23a42');
      } else if ([[-1, 0], [1, 0], [0, -1], [0, 1], [-2, -2], [-1, -1], [-2, -1], [-1, -2]].some(([dx, dy]) => inside(x + dx, y + dy))) {
        c.set(x, y, '#2b1226');
      }
    }
  }
  for (let x = 0; x < c.width; x++) { // snow on every upward edge
    for (let y = 1; y < c.height; y++) {
      if (inside(x, y) && !inside(x, y - 1)) {
        const depth = 2 + Math.round(Math.sin(x / 2.3) + Math.sin(x / 5.1));
        c.rect(x, y - 2, 1, 2 + Math.max(1, depth), '#eef5ff');
        c.set(x, y + Math.max(1, depth), '#a9c0e4');
      }
    }
  }
  return c;
}

export const logoTexture = (text, scale) => paintLogo(text, scale).toTexture();
