import { Container, Sprite } from '../../vendor/pixi.min.mjs';
import { cached } from './figures.js';
import { PixelCanvas, mirrored } from './pixels.js';

const ARROW = ['....#.', '...##.', '..###.', '.####.', '..###.', '...##.', '....#.'];
const TURN = ['..####..#', '.#....###', '#.....###', '#....####', '#........', '#.......#', '.#.....#.', '..#####..'];
const ICONS = {
  left: ARROW,
  right: mirrored(ARROW),
  down: ['#######', '.#####.', '..###..', '...#...'],
  hardDrop: ['..###..', '..###..', '#######', '.#####.', '..###..', '...#...', '.......', '#######'],
  rotateRight: TURN,
  rotateLeft: mirrored(TURN),
  pause: ['##.##', '##.##', '##.##', '##.##', '##.##', '##.##'],
  play: ['#....', '###..', '#####', '#####', '###..', '#....'],
  fullscreen: ['###.###', '#.....#', '#.....#', '.......', '#.....#', '#.....#', '###.###'],
  window: ['..#.#..', '..#.#..', '###.###', '.......', '###.###', '..#.#..', '..#.#..'],
  mute: ['...#....', '..##..#.', '####...#', '####.#.#', '####...#', '..##..#.', '...#....'],
  silent: ['...#....', '..##....', '####.#.#', '####..#.', '####.#.#', '..##....', '...#....'],
};

// What a button shows while its setting is on.
const OTHER = { pause: 'play', mute: 'silent', fullscreen: 'window' };

function plateTexture(w, h, pressed) {
  const c = new PixelCanvas(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const corner = Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y);
      if (corner < 3) continue;
      const edge = corner === 3 || x === 0 || y === 0 || x === w - 1 || y === h - 1;
      c.set(x, y, pressed ? (edge ? '#ffffff' : '#f2c13d') : edge ? '#b9c7ee' : '#1b2550');
    }
  }
  return c.toTexture();
}

/** A symbol at double size, with a dark rim so it shows on snow as well. */
function iconTexture(name) {
  return cached(`icon:${name}`, () => {
    const rows = ICONS[name];
    const c = new PixelCanvas(rows[0].length * 2 + 2, rows.length * 2 + 2);
    const dots = rows.flatMap((row, y) => [...row].flatMap((char, x) => (char === '#' ? [[x * 2, y * 2]] : [])));
    for (const [x, y] of dots) c.rect(x, y, 4, 4, '#2b1226');
    for (const [x, y] of dots) c.rect(x + 1, y + 1, 2, 2, '#ffffff');
    return c.toTexture();
  });
}

/** Touch buttons with see-through plates, so the scenery still shows. */
export class TouchPad extends Container {
  #buttons = [];
  pressed = [];

  setLayout({ buttons }) {
    for (const { plate, icon, up, down } of this.#buttons) {
      plate.destroy();
      icon.destroy();
      up.destroy(true);
      down.destroy(true);
    }
    this.pressed = [];
    this.#buttons = buttons.map(({ name, x, y, w, h }) => {
      const up = plateTexture(w, h, false);
      const plate = this.addChild(new Sprite(up));
      plate.position.set(x, y);
      const icon = this.addChild(new Sprite(iconTexture(name)));
      return { name, x, y, w, h, plate, icon, up, down: plateTexture(w, h, true) };
    });
  }

  update({ screen, muted, fullscreen }) {
    for (const { name, x, y, w, h, plate, icon, up, down } of this.#buttons) {
      const always = name === 'mute' || name === 'fullscreen';
      const system = always || name === 'pause';
      const pressed = this.pressed.includes(name);
      plate.visible = icon.visible = always || screen === 'playing' || screen === 'paused';
      plate.texture = pressed ? down : up;
      plate.alpha = pressed ? 0.9 : system ? 0.8 : 0.5;
      const swapped = (name === 'mute' && muted) || (name === 'pause' && screen === 'paused')
        || (name === 'fullscreen' && fullscreen);
      const symbol = swapped ? OTHER[name] : name;
      icon.texture = iconTexture(symbol);
      icon.position.set(x + Math.floor((w - icon.texture.width) / 2), y + Math.floor((h - icon.texture.height) / 2));
      icon.alpha = screen === 'paused' && !system ? 0.35 : 1;
    }
  }
}
