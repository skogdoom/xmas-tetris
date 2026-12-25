import { Container, Sprite } from '../../vendor/pixi.min.mjs';
import { MiniSanta, cached } from './figures.js';
import { PixelCanvas, glowTexture, paintLimbs } from './pixels.js';

const FUR = ['#c08a5a', '#94603e', '#6b4230'];
const FAR = ['#7c5038', '#6b4230', '#523226'];
const HORN = ['#f2dcb0', '#d9b988', '#a8845a'];

/** A reindeer facing right. frame: 0 to 3 galloping, or 'stand' */
export function reindeerTexture(frame, redNose = false) {
  return cached(`deer:${frame}:${redNose}`, () => {
    const c = new PixelCanvas(56, 58);
    const standing = frame === 'stand';
    const phase = standing ? 0 : (frame / 4) * Math.PI * 2;
    const leg = (hip, offset, colors) => {
      const swing = standing ? 0 : Math.sin(phase + offset);
      const lift = standing ? 0 : Math.max(0, Math.cos(phase + offset)) * 5;
      return [
        [hip, 39, 2.6, hip + swing * 5, 47 - lift / 2, 1.7, colors],
        [hip + swing * 5, 47 - lift / 2, 1.6, hip + swing * 10, 55 - lift, 1.1, colors],
      ];
    };
    paintLimbs(c, [...leg(18, 0.9, FAR), ...leg(35, 3.9, FAR)]);
    paintLimbs(c, [
      ...leg(14, 0, FUR), ...leg(32, 3, FUR),
      [15, 34, 6.5, 33, 34, 6, FUR], [34, 32, 5, 40, 20, 3.4, FUR], [41, 18, 3.8, 48, 21, 2.4, FUR],
      [38, 15, 1.6, 34, 13, 0.7, FUR], [9, 30, 1.6, 7, 28, 1, ['#fdf6ea', '#fdf6ea', '#c3c6de']],
    ]);
    paintLimbs(c, [
      [40, 14, 0.8, 37, 7, 0.7, HORN], [37, 7, 0.7, 40, 2, 0.5, HORN], [37, 8, 0.7, 32, 5, 0.5, HORN],
      [43, 14, 0.8, 44, 7, 0.7, HORN], [44, 7, 0.7, 49, 3, 0.5, HORN], [44, 9, 0.7, 48, 9, 0.5, HORN],
    ]);
    c.rect(43, 17, 2, 2, '#2b1226');
    if (redNose) {
      c.rect(48, 19, 4, 4, '#ff4a4a');
      c.rect(48, 19, 2, 2, '#ffc0b0');
    } else c.rect(49, 20, 2, 2, '#2b1226');
    c.rect(33, 27, 8, 3, '#c92a38');
    c.rect(36, 30, 2, 2, '#ffd35a');
    c.rect(22, 28, 3, 13, '#c92a38');
    return c.toTexture();
  });
}

const sleighTexture = () => cached('sleigh', () => {
  const c = new PixelCanvas(58, 34);
  const gold = ['#ffeb9a', '#f2c13d', '#b07a1c'];
  paintLimbs(c, [
    [6, 31, 1, 46, 31, 1, gold], [46, 31, 1, 54, 25, 1, gold], [54, 25, 1, 52, 20, 0.8, gold],
    [14, 24, 0.8, 14, 30, 0.8, gold], [38, 24, 0.8, 38, 30, 0.8, gold],
  ]);
  const red = ['#f5695c', '#d8343c', '#9c1f38'];
  paintLimbs(c, [[10, 20, 5, 40, 20, 5, red], [8, 18, 4, 4, 7, 2.4, red], [40, 18, 5, 48, 12, 2, red]]);
  c.rect(8, 16, 36, 1, '#ffd35a');
  for (let i = 12; i < 42; i += 6) c.rect(i, 20, 2, 2, '#ffd35a');
  return c.toTexture();
});

/** Santa's sleigh with three reindeer, heading right. Position is under the sleigh. */
export class Sleigh extends Container {
  #time = 0;

  constructor() {
    super();
    const glow = this.addChild(new Sprite(cached('glow:44', () => glowTexture(44))));
    glow.anchor.set(0.5);
    glow.tint = 0xffc860;
    glow.alpha = 0.45;
    glow.y = -18;
    const reins = new PixelCanvas(120, 2);
    reins.rect(0, 0, 120, 1, '#c98a2c');
    this.addChild(new Sprite(cached('reins', () => reins.toTexture()))).position.set(20, -20);
    this.santa = this.addChild(new MiniSanta({ poses: ['wave', 'up', 'wave', 'down'], every: 400 })).place(4, -10);
    const sack = this.addChild(new Sprite(cached('sack', () => {
      const c = new PixelCanvas(20, 20);
      paintLimbs(c, [[10, 12, 6, 10, 13, 6, ['#c99a68', '#a8764a', '#7a4f38']], [10, 5, 2, 10, 4, 2, ['#c99a68', '#a8764a', '#7a4f38']]]);
      return c.toTexture();
    })));
    sack.position.set(-24, -33);
    this.addChild(new Sprite(sleighTexture())).position.set(-28, -34);
    this.deer = [0, 1, 2].map((i) => {
      const deer = this.addChild(new Sprite(reindeerTexture(0, i === 2)));
      deer.position.set(28 + i * 36, -50);
      return deer;
    });
  }

  update(ms) {
    this.#time += ms;
    this.santa.update(ms);
    this.deer.forEach((deer, i) => {
      deer.texture = reindeerTexture((Math.floor(this.#time / 110) + i) % 4, i === 2);
      deer.y = -50 + Math.round(Math.sin(this.#time / 300 - i) * 2);
    });
  }
}
