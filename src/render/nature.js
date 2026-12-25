import { dither, seededRandom } from './pixels.js';

const NIGHT_SKY = ['#090d26', '#0e1536', '#152048', '#1f2d5a', '#2f3d6e', '#4a4c80', '#6d5c8c'];

// Three moods of the same tree: bare, frosted, snowy.
const TREES = {
  far: { light: '#34486e', base: '#283a60', dark: '#223254', frost: '#5a74a0', snow: '#8ea6cc' },
  mid: { light: '#2a4a5e', base: '#1c3549', dark: '#15283c', frost: '#7397b0', snow: '#b4cbe6' },
  near: { light: '#2c5a50', base: '#193c3c', dark: '#10282f', frost: '#9cc2c8', snow: '#e6f1fb' },
};
const SNOW_SHADE = { far: '#6f88b4', mid: '#86a2c8', near: '#a3bfe0' };


export function paintSky(c, random, { colors = NIGHT_SKY, horizon = 205, stars = 170 } = {}) {
  for (let y = 0; y < c.height; y++) {
    const t = Math.min(1, y / horizon) ** 1.25 * (colors.length - 1);
    const i = Math.min(colors.length - 2, Math.floor(t));
    for (let x = 0; x < c.width; x++) c.set(x, y, dither(x, y, t - i) ? colors[i + 1] : colors[i]);
  }
  for (let i = 0; i < stars; i++) {
    const y = random() ** 1.5 * 170;
    c.set(random() * c.width, y, random() < 0.25 ? '#dfe6ff' : random() < 0.5 ? '#8f9fd6' : '#55659c');
  }
}

export function paintMoon(c, cx, cy, r) {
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

export function paintHills(c, step) {
  for (let x = 0; x < c.width; x++) {
    const top = 158 + Math.sin(x / 43 + 1) * 12 + Math.sin(x / 17) * 4 + Math.sin(x / 7) * 1.5;
    for (let y = Math.round(top); y < c.height; y++) {
      const depth = y - top;
      const capped = step >= 3 && dither(x, y, 1 - depth / (step === 3 ? 10 : 26));
      c.set(x, y, capped ? '#6c7cae' : dither(x, y, depth / 50) ? '#33447a' : '#3c4a80');
    }
  }
}

export function paintSpruce(c, random, cx, baseY, height, kind, step) {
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

/** Fills from a ground line down, with dithered bands and soft drifts. colors: [top, middle, bottom] */
export function paintGround(c, groundY, [top, middle, bottom]) {
  for (let x = 0; x < c.width; x++) {
    const start = Math.round(groundY(x));
    for (let y = start; y < c.height; y++) {
      const depth = y - start;
      const wave = Math.sin((x + y * 2.5) / 19) * 0.18;
      let color = dither(x, y, depth / 14 + wave) ? middle : top;
      if (depth > 10 && dither(x, y, (depth - 10) / 20 + wave)) color = bottom;
      c.set(x, y, color);
    }
  }
}

export const SNOW_GROUND = ['#eef5ff', '#bcd0ec', '#8aa3cf'];

/** A row of trees in fixed random places. */
export function paintSpruceRow(c, width, { seed, count, baseY, min, max, kind, step }) {
  const place = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.round(((i + place() * 0.8) / count) * width);
    const h = Math.round(min + place() * (max - min));
    paintSpruce(c, seededRandom(seed * 100 + i), x, baseY + Math.round(place() * 6), h, kind, step);
  }
}
