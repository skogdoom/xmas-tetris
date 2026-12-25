import { Container, Sprite, Texture } from '../../../vendor/pixi.min.mjs';
import {
  paintGround, paintHills, paintMoon, paintSky, paintSpruce, paintSpruceRow,
} from '../nature.js';
import { dither, seededRandom } from '../pixels.js';
import { STEP_MS, WalkingSanta } from '../santa.js';
import { Scene } from './scene.js';

const SANTA_SPEED = 13; // pixels per second
const SANTA_REST_MS = 6000;
const SANTA_MARGIN = 45;
const SANTA_ENTRY = 15; // the first time he is already stepping into view
const SANTA_DEPTH = 18; // how far below the ground line he walks

function groundY(x, step) {
  const deep = step >= 4 ? 5 : step >= 3 ? 1 : 0;
  return Math.round(244 + Math.sin(x / 60 + 2) * 4 + Math.sin(x / 23) * 1.5) - deep;
}

function paintForestGround(c, random, step) {
  const palettes = {
    1: ['#2c4048', '#1f2f3a', '#16222e'],
    2: ['#7e9cae', '#3e5868', '#22333f'],
    3: ['#c9d9ea', '#7f98b4', '#4a6480'],
    4: ['#eef5ff', '#bcd0ec', '#8aa3cf'],
  };
  paintGround(c, (x) => groundY(x, step), palettes[step]);
  // Grass, standing in the cold and slowly buried.
  const blades = step >= 4 ? 45 : 170;
  const grass = step === 1 ? ['#3f5a52', '#304842'] : ['#c6dbe4', '#7c98a8'];
  for (let i = 0; i < blades; i++) {
    const x = Math.floor(random() * c.width);
    const y = groundY(x, step) + Math.floor(random() ** 2 * 18);
    const h = 2 + Math.floor(random() * 4);
    for (let j = 0; j < h; j++) c.set(x + (j > 2 ? 1 : 0), y - j, j < h / 2 ? grass[1] : grass[0]);
  }
}

function paintStump(c, x, step) {
  const y = groundY(x, step) + 6;
  c.rect(x - 9, y - 10, 18, 11, '#4a3340');
  c.rect(x - 9, y - 10, 4, 11, '#6b4a4a');
  c.rect(x + 6, y - 10, 3, 11, '#33222f');
  c.rect(x - 11, y - 1, 4, 2, '#4a3340');
  c.rect(x + 8, y - 1, 4, 2, '#33222f');
  c.rect(x - 8, y - 12, 16, 3, '#b98a64');
  c.rect(x - 5, y - 11, 10, 1, '#8b6249');
  if (step === 2) for (let i = -8; i < 8; i += 2) c.set(x + i, y - 12, '#d6e8ef');
  if (step >= 3) {
    c.rect(x - 9, y - 14, 18, 4, '#eef5ff');
    c.rect(x - 7, y - 16, 14, 2, '#eef5ff');
    c.rect(x + 3, y - 14, 6, 4, '#bcd0ec');
    c.rect(x - 6, y - 10, 3, 2, '#eef5ff');
  }
}

function paintForestFloor(c, step) {
  const [light, dark] = [['#2a3d5c', '#22344a'], ['#4c6688', '#34496a'], ['#7890b6', '#566f98'], ['#a9bfe2', '#7f98c6']][step - 1];
  for (let x = 0; x < c.width; x++) {
    const top = Math.round(210 + Math.sin(x / 37) * 3);
    for (let y = top; y < c.height; y++) c.set(x, y, dither(x, y, (y - top) / 34) ? dark : light);
  }
}

/** Chapter 1, levels 1 to 4: starry forest, frost, snowfall, a lone Santa. */
export class ForestScene extends Scene {
  #prints = [];
  #santaX = -SANTA_MARGIN;
  #santaDirection = 1;
  #santaRest = 0;
  #sincePrint = 0;

  constructor(width, height) {
    super(width, height);
    this.addStars();
    const random = seededRandom(5);
    this.glints = this.addChild(new Container());
    for (let i = 0; i < 40; i++) {
      const x = random() * width;
      this.addTwinkle(x, groundY(x, 2) + random() * 20, random(), this.glints);
    }
    this.printLayer = this.addChild(new Container());
    this.santa = this.fromStep(4, new WalkingSanta());
    this.fromStep(3, this.addSnow(130));
  }

  /** step 1 bare, 2 frost, 3 snow, 4 deep snow */
  paint(c, step) {
    // One generator per layer, so a layer keeps its place when another one changes.
    paintSky(c, seededRandom(11));
    paintMoon(c, 58, 52, 14);
    paintHills(c, step);
    paintSpruceRow(c, c.width, { seed: 21, count: 46, baseY: 212, min: 22, max: 42, kind: 'far', step });
    paintForestFloor(c, step);
    paintSpruceRow(c, c.width, { seed: 22, count: 22, baseY: 232, min: 44, max: 72, kind: 'mid', step });
    [[12, 128], [92, 78], [388, 84], [466, 140], [430, 58]].forEach(([x, h], i) =>
      paintSpruce(c, seededRandom(3000 + i), x, 250, h, 'near', step));
    paintForestGround(c, seededRandom(41), step);
    paintStump(c, 412, step);
  }

  onStep(step, previous) {
    if (step >= 4 && previous < 4) {
      this.#santaX = -SANTA_ENTRY;
      this.#santaDirection = 1;
      this.#santaRest = 0;
    }
    if (step < 4) this.#clearPrints();
    this.glints.visible = step === 2;
  }

  animate(ms, step) {
    if (step >= 4) this.#updateSanta(ms);
  }

  #updateSanta(ms) {
    if (this.#santaRest > 0) {
      this.#santaRest -= ms;
      return;
    }
    this.santa.facing = this.#santaDirection;
    this.#santaX += (this.#santaDirection * SANTA_SPEED * ms) / 1000;
    const x = Math.round(this.#santaX);
    this.santa.position.set(x, groundY(x, 4) + SANTA_DEPTH);
    this.santa.update(ms);

    this.#sincePrint += ms;
    if (this.#sincePrint >= STEP_MS) {
      this.#sincePrint = 0;
      this.#addPrint(x - this.#santaDirection * 8);
    }
    const gone = this.#santaDirection > 0 ? x > this.sceneWidth + SANTA_MARGIN : x < -SANTA_MARGIN;
    if (gone) {
      this.#santaDirection *= -1;
      this.#santaRest = SANTA_REST_MS;
      this.#clearPrints();
    }
  }

  #addPrint(x) {
    const print = this.printLayer.addChild(new Sprite(Texture.WHITE));
    print.tint = 0x7f98c6;
    print.setSize(3, 1);
    print.position.set(x, groundY(x, 4) + SANTA_DEPTH - 1 + (this.#prints.length % 2));
    this.#prints.push(print);
  }

  #clearPrints() {
    for (const print of this.#prints.splice(0)) print.destroy();
  }
}
