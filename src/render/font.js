import { Container, Sprite, Texture } from '../../vendor/pixi.min.mjs';

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;
const ADVANCE = GLYPH_WIDTH + 1;

// Seven rows per glyph, each a 5-bit number, leftmost pixel first.
const GLYPHS = {
  A: '0E 11 11 1F 11 11 11', B: '1E 11 11 1E 11 11 1E', C: '0E 11 10 10 10 11 0E',
  D: '1E 11 11 11 11 11 1E', E: '1F 10 10 1E 10 10 1F', F: '1F 10 10 1E 10 10 10',
  G: '0E 11 10 17 11 11 0E', H: '11 11 11 1F 11 11 11', I: '0E 04 04 04 04 04 0E',
  J: '07 02 02 02 02 12 0C', K: '11 12 14 18 14 12 11', L: '10 10 10 10 10 10 1F',
  M: '11 1B 15 15 11 11 11', N: '11 11 19 15 13 11 11', O: '0E 11 11 11 11 11 0E',
  P: '1E 11 11 1E 10 10 10', Q: '0E 11 11 11 15 12 0D', R: '1E 11 11 1E 14 12 11',
  S: '0F 10 10 0E 01 01 1E', T: '1F 04 04 04 04 04 04', U: '11 11 11 11 11 11 0E',
  V: '11 11 11 11 11 0A 04', W: '11 11 11 15 15 1B 11', X: '11 11 0A 04 0A 11 11',
  Y: '11 11 0A 04 04 04 04', Z: '1F 01 02 04 08 10 1F',
  0: '0E 11 13 15 19 11 0E', 1: '04 0C 04 04 04 04 0E', 2: '0E 11 01 02 04 08 1F',
  3: '1F 02 04 02 01 11 0E', 4: '02 06 0A 12 1F 02 02', 5: '1F 10 1E 01 01 11 0E',
  6: '06 08 10 1E 11 11 0E', 7: '1F 01 02 04 08 08 08', 8: '0E 11 11 0E 11 11 0E',
  9: '0E 11 11 0F 01 02 0C',
  '.': '00 00 00 00 00 0C 0C', ',': '00 00 00 00 0C 04 08', ':': '00 0C 0C 00 0C 0C 00',
  '-': '00 00 00 1F 00 00 00', '!': '04 04 04 04 04 00 04', '?': '0E 11 01 02 04 00 04',
  '/': '00 01 02 04 08 10 00', '+': '00 04 04 1F 04 04 00', "'": '0C 04 08 00 00 00 00',
};

/** A glyph as rows of true and false. */
export function glyphBits(char) {
  return (GLYPHS[char] ?? GLYPHS['?']).split(' ').map((hex) => {
    const bits = parseInt(hex, 16);
    return Array.from({ length: GLYPH_WIDTH }, (_, x) => Boolean(bits & (1 << (GLYPH_WIDTH - 1 - x))));
  });
}

const textures = new Map();

function glyphTexture(char) {
  if (!textures.has(char)) {
    const canvas = document.createElement('canvas');
    canvas.width = GLYPH_WIDTH;
    canvas.height = GLYPH_HEIGHT;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    glyphBits(char).forEach((row, y) => {
      row.forEach((on, x) => {
        if (on) ctx.fillRect(x, y, 1, 1);
      });
    });
    textures.set(char, Texture.from(canvas));
  }
  return textures.get(char);
}

/** One line of pixel text. align: 'left' | 'center' | 'right', relative to x. */
export class PixelText extends Container {
  #text = null;
  #color;
  #align;

  constructor({ text = '', x = 0, y = 0, color = 0xffffff, align = 'left', size = 1 }) {
    super();
    this.position.set(x, y);
    this.scale.set(size);
    this.#color = color;
    this.#align = align;
    this.setText(text);
  }

  setText(value) {
    const text = String(value).toUpperCase();
    if (text === this.#text) return;
    this.#text = text;
    for (const child of this.removeChildren()) child.destroy();
    const width = text.length * ADVANCE - 1;
    const left = { left: 0, center: -Math.floor(width / 2), right: -width }[this.#align];
    [...text].forEach((char, i) => {
      if (char === ' ') return;
      const sprite = new Sprite(glyphTexture(char));
      sprite.position.set(left + i * ADVANCE, 0);
      sprite.tint = this.#color;
      this.addChild(sprite);
    });
  }
}
