import { glyphBits, GLYPH_HEIGHT, GLYPH_WIDTH } from './font.js';
import { PixelCanvas } from './pixels.js';

const MARGIN = 6;

// Stripes: light, its edge, dark, its edge, and how many of 14 pixels are light.
const LOOKS = {
  candy: ['#fdf6ea', '#c3c6de', '#e23a42', '#9c1f38', 6],
  sweden: ['#ffd62e', '#d99a1c', '#2f6fd0', '#1b4590', 10],
};

/** The title in striped letters with snow on top. look: 'candy' | 'sweden' */
export function paintLogo(text, scale = 6, look = 'candy') {
  const [light, lightEdge, dark, darkEdge, share] = LOOKS[look];
  const c = new PixelCanvas(
    text.length * (GLYPH_WIDTH + 1) * scale + MARGIN * 2,
    GLYPH_HEIGHT * scale + MARGIN * 2,
  );
  const glyphs = [...text].map(glyphBits);
  const inside = (px, py) => {
    const x = Math.floor((px - MARGIN) / scale);
    const y = Math.floor((py - MARGIN) / scale);
    const letter = glyphs[Math.floor(x / (GLYPH_WIDTH + 1))];
    const column = x % (GLYPH_WIDTH + 1);
    if (x < 0 || y < 0 || y >= GLYPH_HEIGHT || column >= GLYPH_WIDTH || !letter) return false;
    return letter[y][column];
  };
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (inside(x, y)) {
        const stripe = (x + y) % 14 < share;
        const edge = !inside(x, y + 1) || !inside(x + 1, y);
        c.set(x, y, stripe ? (edge ? lightEdge : light) : edge ? darkEdge : dark);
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

export const HALO = 9; // how far the light reaches outside the letters

/** Light around a painted picture: a bright rim, then fading in steps. Drawn behind it, HALO pixels up and left. */
export function paintHalo(picture) {
  const c = new PixelCanvas(picture.width + HALO * 2, picture.height + HALO * 2);
  const solid = (x, y) =>
    x >= 0 && y >= 0 && x < picture.width && y < picture.height && picture.pixels[y * picture.width + x] !== 0;
  // Every pixel on the edge of the picture spreads its light, and the nearest one counts.
  const distances = new Float32Array(c.width * c.height).fill(Infinity);
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (!solid(x, y)) continue;
      const inner = solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1);
      const reach = inner ? 0 : HALO;
      for (let j = -reach; j <= reach; j++) {
        for (let i = -reach; i <= reach; i++) {
          const at = (y + HALO + j) * c.width + x + HALO + i;
          distances[at] = Math.min(distances[at], Math.sqrt(i * i + j * j));
        }
      }
    }
  }
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const distance = distances[y * c.width + x];
      if (distance > HALO) continue;
      const alpha = distance <= 1.5 ? 255 : Math.round(Math.ceil((1 - distance / (HALO + 1)) * 5) * 38);
      const [red, green, blue] = distance <= 1.5 ? [255, 236, 160] : [255, 176, 48];
      c.pixels[y * c.width + x] = ((alpha << 24) | (blue << 16) | (green << 8) | red) >>> 0;
    }
  }
  return c;
}
