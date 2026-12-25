import { Container, Sprite } from '../../vendor/pixi.min.mjs';
import { cached } from './figures.js';
import { PixelCanvas, glowTexture, paintLimbs } from './pixels.js';

const HORSE = ['#e6e9f6', '#b4bbd6', '#7c84a8'];
const FAR_LEG = ['#9aa1c2', '#7c84a8', '#5c638a'];
const CLOAK = ['#5c7fd0', '#38549c', '#263a72'];

/** Odin on the eight-legged Sleipnir, heading right. frame 0 to 5 */
function odinTexture(frame) {
  return cached(`odin:${frame}`, () => {
    const c = new PixelCanvas(92, 66);
    const phase = (frame / 6) * Math.PI * 2;
    const leg = (hipX, offset, colors) => {
      const swing = Math.sin(phase + offset);
      const lift = Math.max(0, Math.cos(phase + offset));
      const kneeX = hipX + swing * 7 + 1;
      const footX = hipX + swing * 13 - lift * 5;
      return [
        [hipX, 41, 2.8, kneeX, 49 - lift * 2, 2, colors],
        [kneeX, 49 - lift * 2, 1.8, footX, 59 - lift * 5, 1.2, colors],
      ];
    };
    // Eight legs: four far ones first, then four near ones.
    paintLimbs(c, [...leg(26, 0.6, FAR_LEG), ...leg(33, 2.0, FAR_LEG), ...leg(52, 3.6, FAR_LEG), ...leg(59, 5.0, FAR_LEG)]);
    const wave = Math.sin(phase) * 2;
    paintLimbs(c, [
      [22, 34, 3, 12, 37 + wave, 3, FAR_LEG], [12, 37 + wave, 3, 4, 45 - wave, 1, FAR_LEG],
      ...leg(24, 0, HORSE), ...leg(31, 1.4, HORSE), ...leg(54, 3.0, HORSE), ...leg(61, 4.4, HORSE),
      [27, 37, 7, 58, 37, 7.5, HORSE], [60, 34, 6, 70, 20, 4, HORSE],
      [71, 18, 4, 81, 23, 2.4, HORSE], [71, 14, 1.2, 70, 10, 0.6, HORSE],
    ]);
    for (let i = 0; i < 12; i++) c.rect(58 + i, 28 - i * 1.3 + Math.sin(phase + i) * 0.8, 4, 3, i % 3 ? '#6b73a0' : '#8f97c0');
    c.rect(74, 17, 2, 2, '#2b1226');
    c.rect(66, 24, 14, 1, '#c98a2c');
    // Cloak streaming back, body, arm, spear.
    paintLimbs(c, [
      [42, 22, 5, 26, 26 + wave, 5, CLOAK], [26, 26 + wave, 5, 14, 24 - wave, 2, CLOAK],
      [45, 18, 6, 45, 32, 6, CLOAK], [46, 34, 3, 52, 42, 2.4, ['#765464', '#4a3340', '#33222f']],
      [48, 20, 3, 57, 25, 2, CLOAK],
    ]);
    for (let i = 0; i < 46; i++) c.set(38 + i, 36 - i * 0.62, '#d9b06a');
    paintLimbs(c, [[84, 8, 1.6, 89, 5, 0.3, ['#ffffff', '#dfe6ff', '#8f9fd6']]]);
    c.rect(56, 24, 3, 3, '#f6bd95');
    // Head: one eye, long grey beard, wide hat.
    paintLimbs(c, [[47, 11, 4, 47, 12, 4, ['#f6bd95', '#f6bd95', '#ec8674']]]);
    paintLimbs(c, [[48, 15, 4, 46, 24, 1.5, ['#ffffff', '#dfe3f0', '#aeb6d0']]], null);
    c.set(50, 11, '#2b1226');
    c.rect(38, 7, 19, 2, '#2b1226');
    c.rect(39, 6, 17, 2, '#38549c');
    c.rect(42, 2, 9, 4, '#38549c');
    c.rect(43, 1, 6, 1, '#5c7fd0');
    c.rect(42, 5, 9, 1, '#ffd35a');
    return c.toTexture();
  });
}

const RAVEN = [
  ['K......K', '.K....K.', '.KKKKK..', '...KKKYY', '........'],
  ['........', '........', '.KKKKK..', 'KK.KKKYY', 'K...K...'],
];
const ravenTexture = (frame) => cached(`raven:${frame}`, () =>
  new PixelCanvas(8, 5).stamp(RAVEN[frame], { K: '#1a1430', Y: '#c98a2c' }).toTexture());

/** Odin riding through the sky with his two ravens. Position is the middle of the horse. */
export class Odin extends Container {
  #time = 0;

  constructor() {
    super();
    this.trail = this.addChild(new Sprite(cached('glow:44', () => glowTexture(44))));
    this.trail.anchor.set(0.5);
    this.trail.position.set(-6, 4);
    this.trail.tint = 0x6fd3ef;
    this.trail.alpha = 0.4;
    this.rider = this.addChild(new Sprite(odinTexture(0)));
    this.rider.position.set(-46, -33);
    this.ravens = [0, 1].map(() => this.addChild(new Sprite(ravenTexture(0))));
  }

  update(ms) {
    this.#time += ms;
    this.rider.texture = odinTexture(Math.floor(this.#time / 90) % 6);
    this.ravens.forEach((raven, i) => {
      raven.position.set(
        26 - i * 74 + Math.round(Math.sin(this.#time / 800 + i) * 5),
        -36 + i * 12 + Math.round(Math.cos(this.#time / 600 + i * 2) * 4),
      );
      raven.texture = ravenTexture(Math.floor(this.#time / 160 + i) % 2);
    });
  }
}
