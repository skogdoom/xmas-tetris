import { Container, Sprite } from '../../../vendor/pixi.min.mjs';
import { paintCottage, paintLamp } from '../buildings.js';
import { LuciaFigure, MiniSanta, Rising, cached } from '../figures.js';
import {
  SNOW_GROUND, paintGround, paintHills, paintSky, paintSpruce, paintSpruceRow,
} from '../nature.js';
import { PixelCanvas, glowTexture, seededRandom } from '../pixels.js';
import { Scene } from './scene.js';

const SKY = ['#0c1236', '#141d4a', '#20305f', '#334878', '#4f628f', '#7d7d9e', '#b0919f'];
const groundY = (x) => 238 + Math.sin(x / 70) * 2;

const COTTAGES = [
  { x: 40, base: 234, w: 66, h: 34, roof: 28, windows: [[-20, 27], [20, 27]], door: 0, chimney: 18 },
  { x: 142, base: 230, w: 52, h: 26, roof: 20, wall: '#d9a441', shade: '#b07c30', windows: [[-14, 20], [14, 20]], chimney: -10 },
  { x: 334, base: 230, w: 58, h: 32, roof: 24, wall: '#5a86a8', shade: '#41658a', windows: [[-17, 25], [17, 25]], door: 0, chimney: -14 },
  { x: 430, base: 236, w: 82, h: 42, roof: 32, windows: [[-28, 34], [28, 34], [-13, 34], [13, 34]], door: 0, chimney: 22 },
];
const LAMPS = [90, 384];
const WREATH = { x: 330, y: 257 };

/** The Swedish window candlestick: a little stair of seven lights. */
function paintCandlestick(c, x, y) {
  c.rect(x - 4, y, 9, 1, '#8a3038');
  for (let i = -3; i <= 3; i++) {
    const top = y - 3 + Math.abs(i);
    if (i !== 0) c.rect(x + i, top, 1, y - top, '#8a3038');
    c.set(x + i, top - 1, '#ffffff');
  }
  c.set(x, y - 4, '#ffffff');
}

/** Four big candles in a wreath of spruce, set out in the snow. */
function paintAdventWreath(c, { x, y }) {
  const random = seededRandom(17);
  for (let i = 0; i < 4; i++) {
    const cx = x - 18 + i * 12;
    c.rect(cx - 3, y - 17, 6, 15, '#b8283a');
    c.rect(cx - 3, y - 17, 2, 15, '#e25560');
    c.rect(cx + 2, y - 17, 1, 15, '#7c1a30');
    c.rect(cx, y - 19, 1, 2, '#2b1226');
  }
  for (let i = 0; i < 620; i++) {
    const a = random() * 6.28;
    const d = 0.55 + random() * 0.45;
    c.set(x + Math.cos(a) * 30 * d, y + Math.sin(a) * 7 * d, ['#1f4d3a', '#2f6b46', '#4c9455', '#d6e8ef'][Math.floor(random() ** 1.6 * 4)]);
  }
  for (let i = 0; i < 9; i++) c.rect(Math.round(x + Math.cos(i * 0.7) * 25), Math.round(y + Math.sin(i * 0.7) * 5), 2, 2, '#e23a48');
}

const FLAME = ['.o.', 'oYo', 'oWo', '.W.'];
const flameTexture = () => cached('flame', () =>
  new PixelCanvas(3, 4).stamp(FLAME, { o: '#f89a30', Y: '#fdc04a', W: '#fff6cf' }).toTexture());

/** Chapter 3, levels 9 to 12: village lights, Advent, Lucia, Santas on the roofs. */
export class VillageScene extends Scene {
  #processionX = -20;

  constructor(width, height) {
    super(width, height);
    this.topColor = '#0c1236';
    this.addStars(20, 7);
    const glow = (x, y, radius, alpha, tint = 0xffb84a) => {
      const sprite = new Sprite(cached(`glow:${radius}`, () => glowTexture(radius)));
      sprite.anchor.set(0.5);
      sprite.position.set(x, y);
      sprite.tint = tint;
      sprite.alpha = alpha;
      return sprite;
    };

    this.smoke = COTTAGES.map(({ x, base, h, roof, chimney }) => {
      const puff = this.addChild(new Rising({
        count: 12, height: 62, spread: 7, colors: [0xc3c6de, 0x9aa3bf], size: 2, speed: 9, fade: 0.6,
      }));
      puff.position.set(x + chimney, base - h - roof - 11);
      return puff;
    });
    this.lights = LAMPS.map((x) => this.addChild(glow(x, 194, 34, 0.5)));

    const flames = this.fromStep(2, new Container());
    flames.addChild(glow(WREATH.x, WREATH.y - 20, 44, 0.55));
    this.flames = [0, 1, 2, 3].map((i) => {
      const flame = flames.addChild(new Sprite(flameTexture()));
      flame.position.set(WREATH.x - 19 + i * 12, WREATH.y - 23);
      return flame;
    });

    // Each Santa stands on a roof ridge. The last one is stuck in a chimney.
    const roofY = (i) => COTTAGES[i].base - COTTAGES[i].h - COTTAGES[i].roof + 2;
    const santa = (x, y, options) => this.fromStep(4, new MiniSanta(options).place(x, y));
    this.santas = [
      santa(20, roofY(0), { poses: ['wave', 'down'], every: 500 }),
      santa(40, roofY(0), { poses: ['up', 'down'], phase: 1, hop: 4 }),
      santa(150, roofY(1) + 1, { poses: ['down', 'wave'], phase: 1 }),
      santa(338, roofY(2), { poses: ['up', 'kick'], hop: 5, every: 380 }),
      santa(404, roofY(3), { poses: ['wave', 'down', 'up'], phase: 1 }),
      santa(426, roofY(3), { poses: ['down', 'kick'], hop: 3, every: 420 }),
    ];
    this.legs = this.fromStep(4, new Sprite(cached('stuck', () => new PixelCanvas(13, 14).stamp([
      'KKKK....KKKK.', 'KBBBK..KBBBBK', 'KBBBK..KBBBK.', '.KWK....KWK..', '.KrRK..KRrK..', '..KRK..KRK...',
      '..KRRKKRRK...', '..KRRRRRRK...', '.KWWWWWWWWK..', '.KWWWWWWWWK..', '..KRRRRRRK...', '..KRRRRRRK...',
      '..KRRRRRRK...', '..KRRRRRRK...',
    ], { K: '#2b1226', B: '#4a3340', W: '#fdf6ea', R: '#d8343c', r: '#9c1f38' }).toTexture())));
    this.legs.anchor.set(0.5, 1);
    this.legs.position.set(452, roofY(3) - 11);

    this.procession = this.fromStep(3, new Container());
    this.walkers = ['maid', 'starboy', 'maid', 'maid', 'starboy', 'maid', 'lucia'].map((role, i) => {
      const walker = this.procession.addChild(new LuciaFigure(role, [1, 0, 2, 0, 1, 2, 0][i]));
      walker.offset = (6 - i) * -19 - (i < 6 ? 5 : 0);
      return walker;
    });
    this.addSnow(80);
  }

  paint(c, step) {
    paintSky(c, seededRandom(13), { colors: SKY, horizon: 200, stars: 120 });
    paintHills(c, 3);
    paintSpruceRow(c, c.width, { seed: 41, count: 38, baseY: 214, min: 26, max: 50, kind: 'far', step: 4 });
    paintGround(c, () => 214, ['#c3d4ee', '#a9bfe2', '#8ea6d2']);
    paintSpruce(c, seededRandom(4), 92, 232, 66, 'mid', 4);
    paintSpruce(c, seededRandom(5), 378, 232, 74, 'mid', 4);
    for (const cottage of COTTAGES) paintCottage(c, cottage);
    paintGround(c, groundY, SNOW_GROUND);
    for (const x of LAMPS) paintLamp(c, x, 244);
    if (step >= 2) {
      for (const { x, base, windows } of COTTAGES) {
        for (const [ox, up] of windows) paintCandlestick(c, x + ox, base - up + 9);
      }
      paintAdventWreath(c, WREATH);
    }
  }

  onStep(step, previous) {
    if (step >= 3 && previous < 3) this.#processionX = 70;
  }

  animate(ms, step) {
    for (const puff of this.smoke) puff.update(ms);
    this.lights.forEach((light, i) => { light.alpha = 0.5 + 0.04 * Math.sin(this.time / 300 + i * 2); });
    this.flames.forEach((flame, i) => { flame.scale.x = Math.sin(this.time / 110 + i * 1.9) > 0 ? 1 : -1; flame.x = WREATH.x - 19 + i * 12 + (flame.scale.x < 0 ? 3 : 0); });
    if (step >= 3) {
      this.#processionX += (ms * 11) / 1000;
      if (this.#processionX > this.sceneWidth + 150) this.#processionX = -30;
      this.walkers.forEach((walker, i) => {
        const x = Math.round(this.#processionX + walker.offset);
        walker.position.set(x, Math.round(groundY(x) + 24));
        walker.step(this.time, i * 0.5);
      });
    }
    if (step >= 4) {
      for (const santa of this.santas) santa.update(ms);
      this.legs.rotation = Math.sin(this.time / 160) * 0.12;
    }
  }
}
