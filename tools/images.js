// Paints the web page icons and the link preview picture, and packs them as PNG files.
import { deflateSync } from 'node:zlib';
import { BLOCK, paintBlock } from '../src/render/blocks.js';
import { paintMiniSanta } from '../src/render/figures.js';
import { paintLogo } from '../src/render/logo.js';
import { SNOW_GROUND, paintGround, paintHills, paintSky, paintSpruce, paintSpruceRow } from '../src/render/nature.js';
import { PixelCanvas, seededRandom } from '../src/render/pixels.js';
import { paintDecorations } from '../src/render/scenes/tree.js';

const HAT_COLORS = { K: '#2b1226', R: '#d8343c', r: '#9c1f38', h: '#f5695c', W: '#fdf6ea', w: '#c3c6de' };
const HAT = [
  '......KKKKK.......',
  '....KKhhRRRKK.....',
  '...KhhRRRRRRRKK...',
  '..KhhRRRRRRRrKWWK.',
  '..KhRRRRRRRrrKWWwK',
  '.KhRRRRRRRRrKKWwwK',
  '.KRRRRRRRRRrrKKKK.',
  'KWWWWWWWWWWWWWK...',
  'KWWWWWWWWWWWWwK...',
  'KwwwwwwwwwwwwwK...',
  '.KKKKKKKKKKKKK....',
];
const SMALL_HAT = [
  '..RRRR...',
  '.RRRRRRWw',
  '.RRRRRrww',
  'WWWWWWw..',
  'wwwwwww..',
];

/** A green T piece in a Santa hat, on 32 x 32 pixels. */
function paintIcon() {
  const c = new PixelCanvas(32, 32);
  const block = paintBlock('S', 10);
  c.rect(0, 20, 32, 12, HAT_COLORS.K);
  c.rect(10, 9, 12, 12, HAT_COLORS.K);
  for (const [x, y] of [[11, 11], [1, 21], [11, 21], [21, 21]]) c.draw(block, x, y);
  return c.stamp(HAT, HAT_COLORS, 8, 1);
}

/** The same thing drawn again for the smallest size, where details would blur. */
function paintSmallIcon() {
  const c = new PixelCanvas(16, 16);
  const block = paintBlock('S', 5);
  for (const [x, y] of [[5, 6], [0, 11], [5, 11], [10, 11]]) c.draw(block, x, y);
  return c.stamp(SMALL_HAT, HAT_COLORS, 4, 1);
}

const enlarged = (c, scale) => new PixelCanvas(c.width * scale, c.height * scale).draw(c, 0, 0, scale);

/** For a phone's home screen, which needs a filled background and rounds the corners itself. */
function paintTouchIcon() {
  const c = new PixelCanvas(45, 45);
  paintSky(c, seededRandom(3), { horizon: 50, stars: 0 });
  for (const [x, y] of [[5, 7], [38, 6], [33, 15], [7, 18], [40, 24], [3, 28], [12, 12]]) c.set(x, y, '#dfe6ff');
  return enlarged(c.draw(paintIcon(), 6, 6), 4);
}

const PIECES = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
};

/** 1200 x 630 pixels, the size that link previews are made for. */
function paintShare() {
  const c = new PixelCanvas(300, 158);
  paintSky(c, seededRandom(14), { horizon: 125, stars: 110 });
  const hills = new PixelCanvas(300, 230);
  paintHills(hills, 4);
  c.draw(hills, 0, -66);
  paintSpruceRow(c, 300, { seed: 7, count: 17, baseY: 128, min: 22, max: 40, kind: 'mid', step: 4 });
  paintGround(c, (x) => 131 + Math.sin(x / 40) * 2, SNOW_GROUND);
  [{ x: 27, base: 142, h: 78 }, { x: 273, base: 142, h: 78 }].forEach((tree, i) => {
    paintSpruce(c, seededRandom(600 + i), tree.x, tree.base, tree.h, 'near', 3);
    paintDecorations(c, tree, 80 + i);
  });
  const piece = (type, x, y) => {
    for (const [i, j] of PIECES[type]) c.draw(paintBlock(type), x + i * BLOCK, y + j * BLOCK);
  };
  const floor = 145;
  piece('J', 96, floor - 24);
  piece('O', 132, floor - 24);
  piece('L', 156, floor - 24);
  piece('T', 132, floor - 60);
  const santa = (pose, x, feet) => c.draw(paintMiniSanta(pose), x, feet - 22);
  santa('wave', 66, floor + 2);
  santa('up', 108, floor - 12);
  santa('up', 154, floor - 12);
  santa('wave', 202, floor + 2);
  const logo = paintLogo('X-TRIS', 6);
  c.draw(logo, Math.round((300 - logo.width) / 2) + 3, 16);
  const random = seededRandom(21);
  for (let i = 0; i < 70; i++) {
    const size = i % 5 ? 1 : 2;
    c.rect(Math.floor(random() * 300), Math.floor(random() * 158), size, size, '#eef5ff');
  }
  return new PixelCanvas(1200, 630).draw(c, 0, 0, 4);
}

function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

export function toPng({ width, height, pixels }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8); // 8 bits each of red, green, blue and alpha
  const source = Buffer.from(pixels.buffer);
  const rows = Buffer.alloc((width * 4 + 1) * height); // each row starts with a 0: no filter
  for (let y = 0; y < height; y++) {
    source.copy(rows, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** File name to a function that paints the file. */
export const images = {
  'icon-16.png': () => toPng(paintSmallIcon()),
  'icon-32.png': () => toPng(paintIcon()),
  'icon-192.png': () => toPng(enlarged(paintIcon(), 6)),
  'apple-touch-icon.png': () => toPng(paintTouchIcon()),
  'share.png': () => toPng(paintShare()),
};
