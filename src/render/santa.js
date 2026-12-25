import { Container, Sprite } from '../../vendor/pixi.min.mjs';
import { PixelCanvas, glowTexture } from './pixels.js';

const PALETTE = {
  K: '#2b1226', // outline
  R: '#d8343c', r: '#9c1f38', h: '#f5695c', // suit
  W: '#fdf6ea', w: '#c3c6de', // fur and beard
  S: '#f6bd95', p: '#ec8674', N: '#e06a5e', // skin, cheek, nose
  B: '#4a3340', b: '#765464', // leather
  Y: '#ffd35a', y: '#c98a2c', L: '#fff6c4', // brass and light
  G: '#3f9150', g: '#28603f', // mittens
  C: '#a8764a', c: '#7a4f38', // sack
};

const WIDTH = 40;
const HEIGHT = 38;
const BODY_X = 7;

const BODY = [
  '........KKKKK...........',
  '.....KKKRRRRRKK.........',
  '...KKRRRRhhRRRRK........',
  '..KWKRRRRRRhhRRRK.......',
  '.KWWWKrrRRRRRhRRRK......',
  '.KWWwKKKrrRRRRRRRRK.....',
  '..KwwK.KWWWWWWWWWWWK....',
  '...KK..KWWWWWWWWWWWWK...',
  '.......KwwwwwwwwwwwwK...',
  '........KWWSSSSKSSSK....',
  '.......KWWWSSSSKSSNNK...',
  '.......KWWWWSppSSSNNK...',
  '......KKWWWWWWWWWWWK....',
  '.....KRrwWWWWWWWWWWWK...',
  '....KRRRrWWWWWWKKWWWK...',
  '...KRRRRRwWWWWWWWWWwK...',
  '...KRRRRRrWWWWWWWWWwK...',
  '..KRRRRRRRwWWWWWWWwRK...',
  '..KRRRRRRRrwWWWWWwRRRK..',
  '..KrRRRRRRRrwwWwwrRRRK..',
  '..KrRRRRRRRRrrwrrRRRRK..',
  '..KrRRRRRRRRRRrRRRRRRK..',
  '..KBBBBBBBBBBBBYYYYBBK..',
  '..KBBBBBBBBBBBBYBBYBBK..',
  '..KKBBBBBBBBBBBYYYYBKK..',
  '..KrRRRRRRRRRRRRRRRRRK..',
  '..KrrRRRRRRRRRRRRRRRRK..',
  '..KWWWWWWWWWWWWWWWWWWK..',
  '..KwwwwwwwwwwwwwwwwwwK..',
  '...KKKKKKKKKKKKKKKKKK...',
];

const LEGS_WIDE = [
  '....KrrrK.....KRRRK.....',
  '...KrrrK.......KRRRK....',
  '...KBBBK.......KWWWWK...',
  '..KBBBK.........KBBBK...',
  '..KBBBBK........KBBBBBK.',
  '...KKKKK........KKKKKKK.',
];
const LEGS_WIDE_SWAPPED = [
  '....KRRRK.....KrrrK.....',
  '...KRRRK.......KrrrK....',
  '...KWWWK.......KwwwwK...',
  '..KBBBK.........KBBBK...',
  '..KBBBBK........KBBBBBK.',
  '...KKKKK........KKKKKKK.',
];
const LEGS_TOGETHER = [
  '.......KrrKRRRK.........',
  '.......KrrKRRRK.........',
  '.......KwwKWWWWK........',
  '.......KBBKBBBK.........',
  '.......KBBKBBBBBK.......',
  '.......KKKKKKKKKK.......',
];

const ARM = [
  '.KKKK.......',
  'KRRRRKK.....',
  'KrRRRRRKK...',
  '.KrrRRRRWWKK',
  '..KKrrRRWWGK',
  '....KKKrwwGK',
  '.......KKKK.',
];

const LANTERN = [
  '..KK..',
  '.K..K.',
  '.KYYK.',
  'KYYYYK',
  'KYLLyK',
  'KYLLyK',
  'KYLLyK',
  'KyyyyK',
  '.KKKK.',
];

const SACK = [
  '......KKK.....',
  '.....KCCcK....',
  '....KKyyKK....',
  '...KCCCCccK...',
  '..KCCCCCCcCK..',
  '.KCCCCCCCCccK.',
  '.KCCCCCCCCccK.',
  'KCCCCCCCCCcccK',
  'KCCCKCCCCCcccK',
  'KCCKCCCCCCcccK',
  'KCCCCCCCCCcccK',
  'KcCCCCCCCccccK',
  '.KcCCCCCccccK.',
  '..KccccccccK..',
  '...KKKKKKKK...',
];

function frame(legs, lift) {
  return new PixelCanvas(WIDTH, HEIGHT)
    .stamp(legs, PALETTE, BODY_X, HEIGHT - legs.length)
    .stamp(SACK, PALETTE, 0, 14 - lift)
    .stamp(BODY, PALETTE, BODY_X, 3 - lift)
    .stamp(ARM, PALETTE, BODY_X + 15, 20 - lift)
    .toTexture();
}

const FRAME_MS = 190;
export const STEP_MS = FRAME_MS * 2;
const LIFTS = [0, 1, 0, 1];

let shared;
function textures() {
  shared ??= {
    walk: [frame(LEGS_WIDE, 0), frame(LEGS_TOGETHER, 1), frame(LEGS_WIDE_SWAPPED, 0), frame(LEGS_TOGETHER, 1)],
    lantern: new PixelCanvas(6, 9).stamp(LANTERN, PALETTE).toTexture(),
    glow: glowTexture(34),
  };
  return shared;
}

/** A Santa walking with a sack and a swinging lantern. Position is at his feet. */
export class WalkingSanta extends Container {
  #time = 0;

  constructor() {
    super();
    const { walk, lantern, glow } = textures();
    this.glow = this.addChild(new Sprite(glow));
    this.glow.anchor.set(0.5);
    this.glow.tint = 0xffb648;
    this.figure = this.addChild(new Sprite(walk[0]));
    this.figure.position.set(-WIDTH / 2, -HEIGHT);
    this.lantern = this.addChild(new Sprite(lantern));
    this.update(0);
  }

  /** 1 walks right, -1 walks left */
  set facing(direction) {
    this.scale.x = direction;
  }

  update(ms) {
    this.#time += ms;
    const index = Math.floor(this.#time / FRAME_MS) % 4;
    this.figure.texture = textures().walk[index];
    const swing = [0, 1, 0, -1][index];
    this.lantern.position.set(10 + swing, -13 - LIFTS[index]);
    this.glow.position.set(this.lantern.x + 3, this.lantern.y + 5);
    this.glow.alpha = 0.62 + 0.06 * Math.sin(this.#time / 90) + 0.05 * Math.sin(this.#time / 37);
  }
}
