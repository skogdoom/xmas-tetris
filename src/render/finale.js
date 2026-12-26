import { Container, Sprite, Texture } from 'pixi.js';
import { finaleOf, newYear, progress } from '../finale.js';
import { LEVEL_COUNT } from '../levels.js';
import { HIDDEN_ROWS } from '../core/game.js';
import { BLOCK } from './blocks.js';
import { cached } from './figures.js';
import { PICTURES, numberPicture } from './firepictures.js';
import { GLYPH_WIDTH, PixelText } from './font.js';
import { HALO, paintHalo, paintLogo } from './logo.js';
import { glowTexture } from './pixels.js';

const FLIGHT_MS = 1000;
const LETTER_GAP_MS = 110;
const DROP_MS = 650;
const GOLD = 0xffd35a;
const VOLLEY_MS = 9000;
const PICTURE_MS = 3600;

/** Falls, then bounces twice. 0 is the start and 1 the resting place. */
function bounce(t) {
  if (t < 0.6) return (t / 0.6) ** 2;
  if (t < 0.85) return 1 - 0.14 * (1 - ((t - 0.725) / 0.125) ** 2);
  return 1 - 0.04 * (1 - ((t - 0.925) / 0.075) ** 2);
}

/**
 * What happens in front of the scenery when the game is won: the last blocks fly up and
 * become the star, the greeting drops in, and fireworks go on until the next game.
 * The tree and the dancers belong to the scene. show: what finaleOf says about this finale.
 */
export class Finale {
  time = 0;
  running = false;
  show = finaleOf(LEVEL_COUNT);
  shade = new Container(); // goes behind the board
  front = new Container(); // goes in front of everything
  #sparks = [];
  #letters = [];
  #queue = []; // times at which rockets go up
  #nextRocket = 0;
  #nextVolley = 0;
  #lines = [];
  #nextPicture = 0;
  #pictures = [];

  constructor(fireworks) {
    this.fireworks = fireworks;
    this.dark = this.shade.addChild(new Sprite(Texture.WHITE));
    this.dark.tint = 0x05070f;
    this.sparkLayer = this.front.addChild(new Container());
    this.gathered = this.sparkLayer.addChild(new Sprite(cached('glow:44', () => glowTexture(44))));
    this.gathered.anchor.set(0.5);
    this.gathered.tint = GOLD;
    this.halos = this.front.addChild(new Container()); // behind every letter, not only their own
    this.greeting = this.front.addChild(new Container());
    this.count = this.front.addChild(new Sprite()); // the last ten seconds of the year
    this.count.anchor.set(0.5);
    this.prompt = this.front.addChild(new Container());
    this.flash = this.front.addChild(new Sprite(Texture.WHITE));
    this.flash.tint = 0xfff0c0;
    this.stop();
  }

  /** Chooses the finale. Its greeting is made ready at once, so that nothing is painted when it starts. */
  setShow(show) {
    if (show.look === this.show.look) return;
    this.show = show;
    if (this.layout) this.setLayout(this.layout);
  }

  start(board) {
    this.stop();
    this.running = true;
    this.shade.visible = this.front.visible = true;
    const cells = board.flatMap((row, y) => row.flatMap((type, x) => (type && y >= HIDDEN_ROWS ? [[x, y - HIDDEN_ROWS]] : [])));
    // A board that was cleared completely still gives a few sparks.
    for (let i = cells.length; i < 24; i++) cells.push([Math.random() * 10, 14 + Math.random() * 6]);
    for (const [x, y] of cells) {
      const sprite = this.sparkLayer.addChild(new Sprite(Texture.WHITE));
      sprite.anchor.set(0.5);
      sprite.tint = Math.random() < 0.3 ? 0xffffff : GOLD;
      sprite.visible = false;
      const from = 150 + (y / 20) * 750 + Math.random() * 150;
      this.#sparks.push({ sprite, column: x, row: y, from, curve: (Math.random() - 0.5) * 120 });
    }
    for (let i = 0; i < 7 * this.show.rockets; i++) this.#queue.push(this.show.times.burst - this.show.early + i * 140 / this.show.rockets);
    this.#nextRocket = this.show.times.burst + 1500 / this.show.rockets;
    this.#nextVolley = this.show.times.letters + 1600;
    this.#nextPicture = this.show.times.year ?? Infinity;
    this.#pictures = this.show.times.year ? [numberPicture(newYear()), ...Object.values(PICTURES)] : [];
  }

  stop() {
    this.running = false;
    this.time = 0;
    this.shade.visible = this.front.visible = false;
    this.#queue = [];
    for (const { sprite } of this.#sparks.splice(0)) sprite.destroy();
  }

  /** True once the block in a cell has left as a spark. */
  hasLeft(column, row) {
    return this.#sparks.some((s) => s.column === column && s.row === row && this.time >= s.from);
  }

  setLayout(layout) {
    this.layout = layout;
    const { width, height } = layout;
    const finale = layout[this.show.greeting];
    this.dark.setSize(width, height);
    this.flash.setSize(width, height);
    for (const { sprite, halo } of this.#letters) {
      sprite.destroy();
      halo.destroy();
    }
    this.#letters = [];
    const advance = (GLYPH_WIDTH + 1) * finale.scale;
    finale.lines.forEach((line, row) => {
      const left = Math.round((width - line.length * advance + finale.scale) / 2) - 6;
      [...line].forEach((char, i) => {
        if (char === ' ') return;
        const key = `${this.show.look}:${char}:${finale.scale}`;
        const picture = () => paintLogo(char, finale.scale, this.show.look);
        const halo = this.halos.addChild(new Sprite(cached(`halo:${key}`, () => paintHalo(picture()).toTexture())));
        const sprite = this.greeting.addChild(new Sprite(cached(`letter:${key}`, () => picture().toTexture())));
        sprite.position.set(left + i * advance, -80);
        halo.x = sprite.x - HALO;
        this.#letters.push({ sprite, halo, y: finale.y + row * finale.scale * 10, landed: this.time > this.show.times.prompt });
      });
    });
    this.setPrompt(this.#lines);
  }

  /** Lines of { text, color }: side by side at the foot of the screen, or stacked if it is narrow. */
  setPrompt(lines) {
    this.#lines = lines;
    for (const child of this.prompt.removeChildren()) child.destroy({ children: true });
    if (lines.length === 0) return;
    const { width } = this.layout;
    const finale = this.layout[this.show.greeting];
    const widths = lines.map(({ text }) => text.length * 6 - 1);
    const gap = 18;
    const total = finale.stacked ? Math.max(...widths) : widths.reduce((a, b) => a + b + gap);
    const back = this.prompt.addChild(new Sprite(Texture.WHITE));
    back.tint = 0x05070f;
    back.alpha = 0.75;
    back.setSize(total + 12, finale.stacked ? lines.length * 13 + 3 : 13);
    back.position.set(Math.floor((width - total) / 2) - 6, finale.promptY - 3);
    let x = Math.floor((width - total) / 2);
    lines.forEach((line, i) => {
      this.prompt.addChild(new PixelText(finale.stacked
        ? { ...line, x: Math.floor(width / 2), y: finale.promptY + 1 + i * 13, align: 'center' }
        : { ...line, x, y: finale.promptY }));
      x += widths[i] + gap;
    });
  }

  /** star: where the sparks gather. view: the part of the scene on screen, for the fireworks. */
  update(ms, { star, view }) {
    if (!this.running) return;
    this.time += ms;
    const t = this.time;
    this.dark.alpha = t < this.show.times.burst ? 0.55 * progress(t, 0, 1200) : 0;
    this.flash.alpha = t < this.show.times.burst ? 0 : 0.7 * (1 - progress(t, this.show.times.burst, this.show.times.burst + 700)) ** 2;
    this.prompt.visible = t >= this.show.times.prompt;
    this.#updateSparks(star);
    this.#updateLetters();
    this.#updateCountdown(star);
    this.#updateFireworks(view);
  }

  #updateSparks(star) {
    const { board } = this.layout;
    this.sparkLayer.visible = this.time < this.show.times.burst;
    if (!this.sparkLayer.visible) return;
    const arrived = this.#sparks.filter((s) => this.time >= s.from + FLIGHT_MS).length / this.#sparks.length;
    this.gathered.position.set(star.x, star.y);
    this.gathered.scale.set(0.2 + arrived * 0.9 + 0.08 * Math.sin(this.time / 40));
    this.gathered.alpha = arrived;
    for (const s of this.#sparks) {
      const t = progress(this.time, s.from, s.from + FLIGHT_MS);
      s.sprite.visible = t > 0;
      const eased = t * t * (3 - 2 * t);
      const x = board.x + (s.column + 0.5) * BLOCK;
      const y = board.y + (s.row + 0.5) * BLOCK;
      // Gathered sparks tremble until the star bursts.
      const shake = t === 1 ? 5 : 0;
      s.sprite.position.set(
        Math.round(x + (star.x - x) * eased + Math.sin(t * Math.PI) * s.curve + (Math.random() - 0.5) * shake),
        Math.round(y + (star.y - y) * eased + (Math.random() - 0.5) * shake),
      );
      s.sprite.setSize(Math.max(2, Math.round(BLOCK * (1 - t * 1.6))));
    }
  }

  #updateCountdown(star) {
    const { countdown, count } = this.show.times;
    const passed = countdown ? (this.time - countdown) / count : -1;
    this.count.visible = passed >= 0 && passed < 10;
    if (!this.count.visible) return;
    const number = 10 - Math.floor(passed);
    this.count.texture = cached(`count:${number}`, () => paintLogo(String(number), 9, this.show.look).toTexture());
    this.count.position.set(star.x + 4, star.y);
    this.count.scale.set(1 + 0.5 * (1 - Math.min(1, (passed % 1) * 4)) ** 2);
  }

  #updateLetters() {
    this.#letters.forEach((letter, i) => {
      const from = this.show.times.letters + i * LETTER_GAP_MS;
      const t = progress(this.time, from, from + DROP_MS);
      letter.sprite.visible = t > 0;
      const wave = t === 1 ? Math.round(Math.sin(this.time / 420 - i * 0.6) * 1.5) : 0;
      letter.sprite.y = Math.round(-70 + (letter.y + 70) * bounce(t)) + wave;
      letter.halo.visible = letter.sprite.visible;
      letter.halo.y = letter.sprite.y - HALO;
      letter.halo.alpha = 0.88 + 0.12 * Math.sin(this.time / 500 - i * 0.4);
      if (t >= 0.6 && !letter.landed) {
        letter.landed = true;
        const { x, y } = this.layout.world;
        // The scene may have moved sideways, but only on narrow screens, where this is close enough.
        this.fireworks.snowBurst(letter.sprite.x - x, letter.y + 36 - y, 24, 6);
      }
    });
  }

  #updateFireworks({ left, right, top }) {
    if (this.time >= this.#nextVolley) {
      for (let i = 0; i < 9 * this.show.rockets; i++) this.#queue.push(this.#nextVolley + i * 110);
      this.#nextVolley += VOLLEY_MS;
    }
    if (this.time >= this.#nextRocket) {
      this.#queue.push(this.time);
      this.#nextRocket = this.time + (260 + Math.random() * 380) / this.show.rockets;
    }
    if (this.time >= this.#nextPicture) {
      this.#nextPicture = this.time + PICTURE_MS;
      const { rows, palette, options } = this.#pictures[0];
      this.#pictures.push(this.#pictures.shift());
      // Below the greeting and above whatever stands in the middle.
      this.fireworks.picture((left + right) / 2, 100, rows, palette, options);
    }
    this.#queue = this.#queue.filter((due) => {
      if (this.time < due) return true;
      const x = left + 12 + Math.random() * (right - left - 24);
      this.fireworks.rocket(x, 222, top + 25 + Math.random() * (110 - top), true);
      return false;
    });
  }
}
