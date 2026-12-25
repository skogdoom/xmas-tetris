import { Container, Sprite, Texture } from '../../vendor/pixi.min.mjs';

/** Short-lived specks with gravity: snow from cleared lines, and fireworks. */
export class Particles extends Container {
  #specks = [];

  spawn({ x, y, vx, vy, life, color, size = 1, gravity = 60 }) {
    const sprite = this.addChild(new Sprite(Texture.WHITE));
    sprite.setSize(size);
    sprite.tint = color;
    this.#specks.push({ sprite, x, y, vx, vy, life, age: 0, gravity });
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

  firework(x, y) {
    const color = [0xffd35a, 0xff6a5c, 0x7fe08a, 0x8fc7ff, 0xe0a0ff][Math.floor(Math.random() * 5)];
    for (let i = 0; i < 46; i++) {
      const angle = (i / 23) * Math.PI * 2;
      const speed = (i < 23 ? 52 : 28) + Math.random() * 6;
      this.spawn({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 900 + Math.random() * 500,
        color: i % 5 ? color : 0xffffff, size: i % 3 ? 1 : 2, gravity: 26,
      });
    }
  }

  clear() {
    for (const { sprite } of this.#specks.splice(0)) sprite.destroy();
  }

  update(ms) {
    const s = ms / 1000;
    this.#specks = this.#specks.filter((p) => {
      p.age += ms;
      if (p.age >= p.life) {
        p.sprite.destroy();
        return false;
      }
      p.vy += p.gravity * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.sprite.position.set(Math.round(p.x), Math.round(p.y));
      p.sprite.alpha = Math.min(1, (2 * (p.life - p.age)) / p.life);
      return true;
    });
  }
}
