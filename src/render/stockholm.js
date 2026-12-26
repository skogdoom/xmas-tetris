import { PixelCanvas, dither, seededRandom } from './pixels.js';

export const WATER_Y = 206;
export const QUAY_Y = 238;
export const CLOCK = { x: 84, y: 139, r: 10 };
export const CITY_HALL = { x: 440, top: 74 };
export const GLOBE = { x: 43, y: 167, r: 29 };
export const GLOBE_FRAMES = 24;
export const RIDE = { x: 393, top: 84, h: 112 };
export const TRACK_Y = 197; // where the metro runs

const LIT = ['#fff0a8', '#ffcf5e'];
const GOLD = '#ffd35a';
const PLASTER = [['#c98a3c', '#94602a'], ['#b5573c', '#7e3a30'], ['#d2a85a', '#9c7838'], ['#a8443c', '#74303a'], ['#c77a4a', '#8f5236'], ['#8c9a86', '#5f6c66']];

function wall(c, x, y, w, h, [light, dark]) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, dither(x + i, y + j, 0.15 + (i / w) * 0.6) ? dark : light);
}

function windows(c, random, x, y, w, h, { dx = 6, dy = 8, size = [2, 4], dark = '#3a2c4a' } = {}) {
  for (let j = y; j + size[1] <= y + h; j += dy) {
    for (let i = x; i + size[0] <= x + w; i += dx) {
      const lit = random() < 0.72;
      c.rect(i, j, ...size, lit ? LIT[random() < 0.5 ? 0 : 1] : dark);
    }
  }
}

/** The narrow old houses of Gamla Stan, with stepped or plain gables. */
function paintOldTown(c, random, from, to, base) {
  let x = from;
  let i = 0;
  while (x < to) {
    const w = 13 + Math.floor(random() * 8);
    const h = 22 + Math.floor(random() * 15);
    const colors = PLASTER[(i * 5 + 1) % PLASTER.length];
    const gable = 6 + Math.floor(random() * 4);
    for (let j = 0; j < gable; j++) {
      const half = i % 3 === 0 ? Math.ceil(((gable - j) / gable) * 3) * (w / 6) : (w / 2) * ((gable - j) / gable) + 0.5;
      const middle = x + w / 2;
      for (let k = Math.ceil(middle - half); k < middle + half; k++) c.set(k, base - h - j, i % 3 === 0 ? colors[0] : '#5a3a44');
      c.set(middle - half, base - h - j, '#eef5ff');
      c.set(middle + half - 1, base - h - j, '#bcd0ec');
    }
    wall(c, x, base - h, w, h, colors);
    windows(c, random, x + 3, base - h + 3, w - 4, h - 7, { dx: 5 });
    c.rect(x, base - h, 1, h, colors[1]);
    x += w;
    i++;
  }
}

function paintSpire(c, x, base, w, h, colors, { open = false } = {}) {
  for (let j = 0; j < h; j++) {
    const half = (w / 2) * ((h - j) / h) ** 1.15;
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const edge = Math.abs(i) >= Math.round(half) - 0.5;
      if (open && !edge && (i + j) % 4 && (i - j) % 4) continue; // iron lace, as on Riddarholmen
      c.set(x + i, base - j, i < 0 ? colors[0] : colors[1]);
    }
  }
}

/** Everything on the far shore, on a see-through sky. */
export function paintSkyline(width, height) {
  const c = new PixelCanvas(width, height);
  const random = seededRandom(1252); // the year Stockholm is first mentioned
  const base = WATER_Y;

  // Far away: a band of dark roofs.
  for (let x = 0; x < width; x++) {
    const top = 180 + Math.round(Math.sin(x / 23) * 4 + Math.sin(x / 7) * 2) + (Math.floor(x / 9) % 3) * 3;
    for (let y = top; y < base; y++) c.set(x, y, '#263058');
    if (random() < 0.4) c.set(x, top + 3 + random() * 14, '#c99a4a');
  }

  // The free fall at the amusement park.
  for (let y = RIDE.top; y < base; y++) {
    c.set(RIDE.x - 3, y, '#5a6aa8');
    c.set(RIDE.x + 3, y, '#44508a');
    if (y % 6 < 3) c.set(RIDE.x - 3 + (y % 6) * 2, y, '#5a6aa8');
    else c.set(RIDE.x + 9 - (y % 6) * 2, y, '#5a6aa8');
  }
  c.rect(RIDE.x - 5, RIDE.top - 2, 11, 3, '#8c9ac4');

  // Riddarholmen church with its spire of cast iron.
  wall(c, 1, base - 62, 15, 62, ['#a8483c', '#74303a']);
  windows(c, random, 4, base - 54, 10, 30, { dx: 6, dy: 13, size: [3, 8] });
  paintSpire(c, 8, base - 62, 14, 52, ['#7c88ae', '#55608c'], { open: true });
  c.rect(8, base - 120, 1, 7, GOLD);
  c.rect(6, base - 118, 5, 1, GOLD);

  // The cathedral, whose clock everybody is watching.
  wall(c, CLOCK.x - 14, base - 82, 28, 82, ['#d2a04a', '#9a6c34']);
  c.rect(CLOCK.x - 16, base - 83, 32, 3, '#eef5ff');
  c.rect(CLOCK.x - 15, base - 52, 30, 2, '#f0d08a');
  windows(c, random, CLOCK.x - 6, base - 46, 14, 20, { dx: 9, dy: 20, size: [4, 14] });
  for (let j = 0; j < 12; j++) { // a rounded copper top
    const half = Math.round(15 * Math.cos((j / 12) * 1.25));
    for (let i = -half; i <= half; i++) c.set(CLOCK.x + i, base - 84 - j, i < -half * 0.3 ? '#8fd0b0' : dither(i + 20, j, 0.4) ? '#3f8a74' : '#5cab90');
  }
  c.rect(CLOCK.x - 4, base - 105, 9, 10, '#5cab90');
  c.rect(CLOCK.x - 2, base - 103, 5, 7, '#ffcf5e');
  paintSpire(c, CLOCK.x, base - 105, 9, 14, ['#8fd0b0', '#3f8a74']);

  // The German church, in the middle where only the finale shows it.
  wall(c, 203, base - 66, 14, 66, ['#a8483c', '#74303a']);
  paintSpire(c, 210, base - 66, 16, 48, ['#8fd0b0', '#3f8a74']);
  c.rect(210, base - 119, 1, 6, GOLD);
  // Katarina church has a dome.
  wall(c, 282, base - 52, 30, 52, ['#e0b45a', '#a87c38']);
  for (let j = 0; j < 14; j++) {
    const half = Math.round(Math.sqrt(1 - (j / 14) ** 2) * 14);
    for (let i = -half; i <= half; i++) c.set(297 + i, base - 53 - j, i < -3 ? '#eef5ff' : dither(i + 20, j, 0.5) ? '#4a557c' : '#66739c');
  }
  c.rect(295, base - 76, 5, 9, '#e0b45a');
  c.rect(297, base - 83, 1, 7, GOLD);

  paintOldTown(c, random, 100, 372, base);
  paintOldTown(c, random, 16, 66, base);
  paintBridge(c, base);
  return c;
}

/** The bridge the metro crosses, low over the water. */
function paintBridge(c, base) {
  for (let x = 0; x < 412; x++) {
    c.rect(x, TRACK_Y, 1, 3, '#7c88ae');
    c.set(x, TRACK_Y, '#eef5ff');
    if (x % 6 === 0) c.rect(x, TRACK_Y - 3, 1, 3, '#55608c');
    c.set(x, TRACK_Y - 3, '#55608c');
    const arch = Math.abs((x % 44) - 22) / 22;
    const open = Math.sqrt(Math.max(0, 1 - arch * arch * 1.1)) * 7;
    c.rect(x, TRACK_Y + 3, 1, Math.max(0, Math.round(base + 2 - TRACK_Y - 3 - open)), '#55608c');
  }
}

/** The City Hall. It stands nearer, so the metro goes in behind it. */
export function paintCityHall(width, height) {
  const c = new PixelCanvas(width, height);
  const random = seededRandom(1923);
  const base = WATER_Y + 3;
  const { x, top } = CITY_HALL;
  const brick = ['#a24a3a', '#6e2f36'];
  // The long side, with an arcade by the water.
  wall(c, x - 26, base - 38, 80, 38, brick);
  c.rect(x - 28, base - 41, 82, 3, '#5cab90');
  c.rect(x - 28, base - 42, 82, 1, '#eef5ff');
  windows(c, random, x - 22, base - 34, 72, 12, { dx: 6, dy: 14, size: [3, 8] });
  for (let i = x - 24; i < 480; i += 9) {
    c.rect(i, base - 14, 6, 14, '#2b1226');
    c.rect(i + 1, base - 15, 4, 1, '#2b1226');
    c.rect(i + 1, base - 11, 4, 9, '#e89a3c');
  }
  // The tower, a little narrower at the top.
  for (let y = top + 22; y < base; y++) {
    const half = 12 + Math.floor((y - top) / 60);
    for (let i = -half; i <= half; i++) c.set(x + i, y, dither(x + i, y, 0.2 + (i + half) / half / 3.2) ? brick[1] : brick[0]);
  }
  for (const wy of [106, 128, 150]) for (const wx of [-6, 0, 6]) c.rect(x + wx - 1, wy, 2, 9, random() < 0.8 ? LIT[1] : '#3a2c4a');
  c.rect(x - 14, top + 20, 29, 3, '#eef5ff');
  // Open belfry of copper.
  for (const px of [-10, -4, 3, 9]) c.rect(x + px, top + 4, 2, 17, '#5cab90');
  c.rect(x - 8, top + 7, 17, 14, '#2b2a50');
  for (const px of [-10, -4, 3, 9]) c.rect(x + px, top + 4, 2, 17, '#5cab90');
  c.rect(x - 12, top + 1, 25, 4, '#8fd0b0');
  for (let j = 0; j < 8; j++) c.rect(x - 7 + j, top - j, 15 - j * 2, 1, j < 3 ? '#8fd0b0' : '#5cab90');
  c.rect(x, top - 20, 1, 13, GOLD);
  return c;
}

/** Three small crowns. They belong on top of the City Hall. */
export function paintCrowns() {
  const crown = ['Y.Y.Y', 'YYYYY', 'yYYYy'];
  const c = new PixelCanvas(13, 9);
  for (const [x, y] of [[4, 0], [0, 5], [8, 5]]) c.stamp(crown, { Y: '#ffe07a', y: '#c98a2c' }, x, y);
  return c;
}

/** Dark water with streaks of light from the shore. */
export function paintWater(c, from, to, lights = []) {
  const random = seededRandom(33);
  for (let y = from; y < to; y++) {
    for (let x = 0; x < c.width; x++) {
      const wave = Math.sin(x / 11 + y * 1.7) * 0.2;
      c.set(x, y, dither(x, y, (y - WATER_Y) / 40 + wave) ? '#101a48' : '#1b2a66');
    }
  }
  for (let i = 0; i < 260; i++) {
    const y = from + Math.floor(random() * (to - from));
    const x = Math.floor(random() * c.width);
    c.rect(x, y, 2 + Math.floor(random() * 4), 1, random() < 0.5 ? '#31458c' : '#8a7440');
  }
  for (const [x, color, w = 3] of lights) {
    for (let y = from; y < to; y++) {
      if (random() < 0.3) continue;
      const wobble = Math.round(Math.sin(y * 1.9 + x) * 1.6);
      c.rect(x + wobble - Math.floor(w / 2), y, w, 1, color);
    }
  }
}

/**
 * The Globe, the great white arena that rises over the roofs. Rows of panels run around it,
 * with a ring of small windows below a flat cap. frame: null, or how far the party lights have swept, of GLOBE_FRAMES.
 */
export function paintGlobe(r, frame) {
  const c = new PixelCanvas(r * 2 + 1, r * 2 + 9);
  const middle = r + 8;
  const lights = [['#ff9acb', '#d85c9c'], ['#8fdcff', '#4a9ad8'], ['#ffe58a', '#dca840'], ['#c9a6ff', '#8a66d0']];
  for (let y = -r + 2; y <= r; y++) {
    const around = Math.sqrt(r * r - y * y);
    const latitude = Math.asin(-y / r);
    for (let x = -Math.round(around); x <= Math.round(around); x++) {
      const longitude = Math.asin(Math.max(-1, Math.min(1, x / (around + 0.01))));
      const shade = (x * 0.75 + y * 0.55) / r;
      const dark = dither(x + r, y + r, 0.12 + shade * 0.75);
      const column = Math.floor(longitude / 0.3 + 100);
      const row = Math.floor(latitude / 0.2 + 100);
      const seam = Math.floor((longitude + 1 / r / Math.max(0.3, Math.cos(longitude))) / 0.3 + 100) !== column
        || Math.floor((latitude + 1 / around) / 0.2 + 100) !== row;
      let [light, shadow] = ['#fbf8f4', '#c9cbe2'];
      if (frame !== null) { // wide bands of colour that melt into each other as they sweep round
        const at = longitude * 0.8 + latitude * 0.4 + 8 + frame / 6;
        const melted = Math.max(0, (at % 1) - 0.55) / 0.45;
        [light, shadow] = lights[(Math.floor(at) + (dither(x + r + 1, y + r + 2, melted) ? 1 : 0)) % 4];
      }
      let color = dark ? shadow : light;
      if (seam && Math.abs(x) < around - 1) color = frame !== null ? shadow : dark ? '#aeb2d0' : '#dcdcea';
      if (Math.abs(latitude - 1.08) < 0.035 && (x + 100) % 3 < 2) color = '#4a4f78'; // windows
      if (Math.abs(x) >= around - 0.6) color = '#8f95bc';
      c.set(r + x, middle + y, color);
    }
  }
  const cap = Math.round(Math.sqrt(r * r - (r - 2) ** 2));
  c.rect(r - cap, middle - r + 1, cap * 2 + 1, 1, '#8f95bc');
  c.rect(r - cap + 2, middle - r, cap * 2 - 3, 1, '#eef5ff');
  c.rect(r, middle - r - 7, 1, 7, '#8c9ac4');
  return c;
}
