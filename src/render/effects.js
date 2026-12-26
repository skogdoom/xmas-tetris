import { Container, Sprite, Texture } from 'pixi.js';
import { cached } from './figures.js';
import { glowTexture } from './pixels.js';

const COLORS = [0xffd35a, 0xff6a5c, 0x7fe08a, 0x8fc7ff, 0xe0a0ff];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Short-lived specks with gravity: snow from cleared lines, sparks and fireworks. */
export class Particles extends Container {
  #specks = [];
  onBang = () => {};
  onFlash = () => {};

  /**
   * trail: colour of the sparks it leaves behind. onEnd: called when its life is over.
   * glow: a round light instead of a speck.
   * to: [dx, dy] to fly to and stay at, before falling, instead of vx and vy.
   */
  spawn({ x, y, vx, vy, life, color, size = 1, gravity = 60, trail = null, onEnd = null, glow = false, to = null }) {
    const sprite = this.addChild(new Sprite(glow ? cached('glow:34', () => glowTexture(34)) : Texture.WHITE));
    if (glow) sprite.anchor.set(0.5);
    sprite.setSize(size);
    sprite.tint = color;
    sprite.position.set(Math.round(x), Math.round(y));
    this.#specks.push({ sprite, x, y, vx, vy, life, age: 0, gravity, trail, onEnd, to, from: [x, y] });
  }

  /** Snow puffing out of a rectangle. */
  snowBurst(x, y, width, height) {
    for (let i = 0; i < width / 2.5; i++) {
      this.spawn({
        x: x + Math.random() * width, y: y + Math.random() * height,
        vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60, life: 500 + Math.random() * 500,
        color: Math.random() < 0.5 ? 0xffffff : 0xbcd0ec, size: Math.random() < 0.3 ? 2 : 1, gravity: 130,
      });
    }
  }

  /** Golden sparks jumping off a line. */
  sparkle(x, y, width, count) {
    for (let i = 0; i < count; i++) {
      this.spawn({
        x: x + Math.random() * width, y, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 60,
        life: 500 + Math.random() * 500, color: pick([0xffd35a, 0xfff0a8, 0xffffff]), size: 1 + (i % 2), gravity: 90,
      });
    }
  }

  /** A rocket that climbs to a height and bursts there. */
  rocket(x, from, to, big = false) {
    const seconds = 0.55 + Math.random() * 0.25;
    this.spawn({
      x, y: from, vx: (Math.random() - 0.5) * 24, vy: (to - from) / seconds, life: seconds * 1000,
      color: 0xfff0a8, size: 2, gravity: 0, trail: 0xffb648, onEnd: (p) => this.firework(p.x, p.y, { big }),
    });
  }

  /** A shooting star. */
  meteor(x, y) {
    this.spawn({ x, y, vx: -150, vy: 48, life: 900, color: 0xffffff, size: 2, gravity: 0, trail: 0xbfd6ff });
  }

  firework(x, y, { big = false, kind = pick(['rings', 'rings', 'willow', 'star']) } = {}) {
    this.onBang();
    const color = pick(COLORS);
    this.onFlash(x, y, color);
    const power = big ? 1.6 : 1;
    const extra = big ? 1 : 0; // added to the size of each speck
    this.spawn({ x, y, vx: 0, vy: 0, life: 420, color: kind === 'willow' ? 0xffc84a : color, size: big ? 110 : 60, gravity: 0, glow: true });
    const fly = (angle, speed, more) => this.spawn({
      x, y, vx: Math.cos(angle) * speed * power, vy: Math.sin(angle) * speed * power, life: 900 + Math.random() * 500, color, gravity: 26, ...more,
    });
    if (kind === 'willow') {
      for (let i = 0; i < 44; i++) {
        fly(Math.random() * Math.PI * 2, 14 + Math.random() * 46, {
          color: i % 4 ? 0xffc84a : 0xfff6cf, life: 1500 + Math.random() * 900, gravity: 34, size: (i % 4 ? 1 : 2) + extra,
        });
      }
    } else if (kind === 'star') {
      // Ten corners, near and far by turns, with sparks along the lines between them.
      for (let i = 0; i < 50; i++) {
        const [a, b] = [Math.floor(i / 5), Math.floor(i / 5) + 1].map((corner) => {
          const angle = (corner / 10) * Math.PI * 2 - Math.PI / 2;
          const speed = (corner % 2 ? 26 : 62) * power;
          return [Math.cos(angle) * speed, Math.sin(angle) * speed];
        });
        const t = (i % 5) / 5;
        this.spawn({
          x, y, vx: a[0] + (b[0] - a[0]) * t, vy: a[1] + (b[1] - a[1]) * t, life: 1100 + Math.random() * 300,
          color: i % 5 ? color : 0xffffff, size: (i % 5 ? 1 : 2) + extra, gravity: 18,
        });
      }
    } else {
      const inner = pick(COLORS);
      for (let i = 0; i < 46; i++) {
        fly((i / 23) * Math.PI * 2, (i < 23 ? 52 : 28) + Math.random() * 6, {
          color: i % 5 ? (i < 23 ? color : inner) : 0xffffff, size: (i % 3 ? 1 : 2) + extra,
        });
      }
    }
  }

  /** A firework that draws a picture. rows: characters looked up in palette, '.' is empty. */
  picture(x, y, rows, palette, { pitch = 4, life = 2600, size = 2 } = {}) {
    this.onBang();
    const colors = Object.values(palette);
    this.onFlash(x, y, colors[0]);
    this.spawn({ x, y, vx: 0, vy: 0, life: 500, color: colors[0], size: 130, gravity: 0, glow: true });
    rows.forEach((row, j) => [...row].forEach((char, i) => {
      if (char === '.') return;
      const to = [(i - (row.length - 1) / 2) * pitch, (j - (rows.length - 1) / 2) * pitch];
      this.spawn({ x, y, vx: 0, vy: 0, life: life + Math.random() * 500, color: palette[char], size, gravity: 5, to });
    }));
  }

  clear() {
    for (const { sprite } of this.#specks.splice(0)) sprite.destroy();
  }

  update(ms) {
    const s = ms / 1000;
    const after = []; // new specks wait until the old ones have been gone through
    this.#specks = this.#specks.filter((p) => {
      p.age += ms;
      if (p.age >= p.life) {
        p.sprite.destroy();
        if (p.onEnd) after.push(() => p.onEnd(p));
        return false;
      }
      p.vy += p.gravity * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      if (p.to) {
        const flown = 1 - (1 - Math.min(1, p.age / 650)) ** 3;
        const fall = Math.max(0, p.age - 1500) / 1000;
        p.x = p.from[0] + p.to[0] * flown;
        p.y = p.from[1] + p.to[1] * flown + p.gravity * fall * fall;
      }
      p.sprite.position.set(Math.round(p.x), Math.round(p.y));
      p.sprite.alpha = Math.min(1, (2 * (p.life - p.age)) / p.life);
      if (p.trail !== null) {
        after.push(() => this.spawn({
          x: p.x, y: p.y, vx: (Math.random() - 0.5) * 10, vy: 6, life: 260 + Math.random() * 200, color: p.trail, gravity: 10,
        }));
      }
      return true;
    });
    for (const act of after) act();
  }
}
