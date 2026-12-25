import { Container, Sprite, Texture } from '../../../vendor/pixi.min.mjs';
import { LuciaFigure, MiniSanta, cached } from '../figures.js';
import { SNOW_GROUND, paintGround, paintSky, paintSpruce, paintSpruceRow } from '../nature.js';
import { Odin } from '../odin.js';
import { PixelCanvas, dither, glowTexture, paintLimbs, seededRandom } from '../pixels.js';
import { Sleigh } from '../reindeer.js';
import { Scene } from './scene.js';

const SKY = ['#080c2a', '#0d1540', '#14235a', '#1f3672', '#335089', '#55709f', '#8496b4'];
const groundY = (x) => 240 + Math.sin(x / 55 + 1) * 2;
const TOWER = { x: 408, base: 240, w: 34, h: 104 };
const BELFRY_Y = TOWER.base - TOWER.h + 8;

function paintChurch(c) {
  const wall = (x, y, w, h) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, dither(x + i, y + j, (i / w) * 0.8) ? '#b4b3cc' : '#dcd9e6');
  };
  const arch = (x, y, w, h, lit = true) => {
    for (let j = 0; j < h; j++) {
      const inset = j < w / 2 ? Math.round(w / 2 - Math.sqrt((w / 2) ** 2 - (w / 2 - j) ** 2)) : 0;
      for (let i = inset - 1; i < w - inset + 1; i++) c.set(x + i, y + j, '#8583a5');
      for (let i = inset; i < w - inset; i++) c.set(x + i, y + j, lit ? (dither(i, j, j / h) ? '#ffcf5e' : '#fff0a8') : '#1c1a3a');
    }
    if (lit) {
      c.rect(x + Math.floor(w / 2), y, 1, h, '#b07a3c');
      c.rect(x, y + Math.floor(h / 2), w, 1, '#b07a3c');
    }
  };
  const { x, base, w, h } = TOWER;
  const left = x - w / 2;
  // Nave
  wall(left + w - 2, base - 44, 58, 44);
  for (let j = 0; j < 30; j++) {
    const from = left + w - 4;
    const to = from + 64 - Math.floor(j * 0.6);
    for (let i = from; i < to; i++) c.set(i, base - 44 - j, dither(i, j, 0.5 - j / 40) ? '#bcd0ec' : '#eef5ff');
  }
  for (const wx of [434, 449, 464]) arch(wx, base - 36, 8, 22);
  // Tower
  wall(left, base - h, w, h);
  c.rect(left - 2, base - h, w + 4, 3, '#eef5ff');
  c.rect(left - 1, base - 62, w + 2, 2, '#eef5ff');
  arch(x - 9, BELFRY_Y, 18, 26, false);
  arch(x - 4, base - 54, 8, 16);
  arch(x - 8, base - 26, 16, 26);
  c.rect(x - 7, base - 18, 14, 18, '#5d3626');
  c.rect(x, base - 18, 1, 18, '#2b1226');
  // Spire and cross
  for (let j = 0; j < 58; j++) {
    const half = ((58 - j) / 58) ** 1.25 * (w / 2 + 3);
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const snowy = i < -half * 0.25 && dither(i + 40, j, 0.95 - j / 90);
      c.set(x + i, base - h - 1 - j, snowy ? '#eef5ff' : dither(i + 40, j, 0.4 + i / 30) ? '#26335e' : '#3a4a7c');
    }
  }
  const top = base - h - 58;
  c.rect(x, top - 14, 2, 15, '#ffd35a');
  c.rect(x - 4, top - 10, 10, 2, '#ffd35a');
}

const BELL = ['...KK...', '..KYYK..', '.KLYYyK.', '.KLYYyK.', '.KLYYyK.', '.KLYYyK.', 'KLYYYYyK', 'KyyyyyyK', '.KKKKKK.', '...yy...'];

const ROBED = [
  '...KKKKK...', '..KCCCCCK..', '.KCCCCCCCK.', '.KCSSSSSCK.', '.KCSKSKSCK.', '.KCSSSSSCK.', '.KCDDDDDCK.', '..KCDDDCK..',
  '.KCCCDCCcK.', 'KCCTTTTCCcK', 'KCCTSSTCCcK', 'KCCTSSTCCcK', 'KCCTTTTCCcK', 'KCCTTTTCCcK', 'KCCTTTTCCcK', 'KCCTTTTCCcK',
  'KCCTTTTCCcK', 'KCCTTTTCCcK', 'KCCTTTTCCcK', 'KKKKKKKKKKK',
];
const SKIN = { K: '#2b1226', S: '#f0b48c' };
const KINGS = [
  { ...SKIN, C: '#8a4fc0', c: '#5c2f8a', T: '#e8c25a', D: '#fdf6ea' },
  { ...SKIN, S: '#8a5638', C: '#2f8a6b', c: '#1f5d4c', T: '#f2dcb0', D: '#2b1a20' },
  { ...SKIN, C: '#d07a30', c: '#96501c', T: '#7cc0e0', D: '#7a4f38' },
];

function paintStable(c) {
  const [x, base] = [54, 250];
  for (let j = 0; j < 46; j++) {
    for (let i = -40; i <= 40; i++) c.set(x + i, base - 46 + j, i % 7 === 0 ? '#4a2c32' : dither(i + 50, j, 0.35 + Math.abs(i) / 90) ? '#6b4230' : '#96613c');
  }
  for (const px of [-42, 39]) {
    c.rect(x + px, base - 48, 4, 48, '#5d3a30');
    c.rect(x + px, base - 48, 1, 48, '#a8764a');
  }
  for (let j = 0; j < 24; j++) {
    const half = 52 - j * 2.1;
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      c.set(x + i, base - 46 - j, j < 3 ? '#a8764a' : dither(x + i, j, 0.4 - j / 40) ? '#bcd0ec' : '#eef5ff');
    }
  }
  for (let i = -36; i < 36; i++) c.rect(x + i, base - 2 - ((i * i) % 3), 1, 3, (i * 7) % 3 ? '#dcb25a' : '#f7dc8a');

  // Ox and donkey look on from the back.
  const ox = ['#a86a48', '#7c4a38', '#55303a'];
  paintLimbs(c, [[24, 228, 7, 30, 236, 7, ox], [30, 222, 5, 37, 227, 3.4, ox], [28, 217, 1, 25, 213, 0.6, ['#f2dcb0', '#d9b988', '#a8845a']], [33, 217, 1, 36, 213, 0.6, ['#f2dcb0', '#d9b988', '#a8845a']]]);
  c.rect(32, 221, 2, 2, '#2b1226');
  const donkey = ['#a7a3b8', '#7f7b96', '#5a5672'];
  paintLimbs(c, [[86, 230, 6, 80, 238, 6, donkey], [81, 222, 4.4, 74, 227, 3, donkey], [83, 217, 1.4, 85, 209, 0.8, donkey], [80, 217, 1.4, 79, 209, 0.8, donkey]]);
  c.rect(78, 221, 2, 2, '#2b1226');

  c.stamp(ROBED.slice(0, 13).concat(ROBED.slice(-3)), { ...SKIN, C: '#4668d9', c: '#283a91', T: '#fdf6ea', D: '#f0b48c' }, 31, base - 15);
  c.stamp(ROBED, { ...SKIN, C: '#8c6a4a', c: '#5d4434', T: '#c9b088', D: '#5d3626' }, 67, base - 19);
  c.rect(80, base - 22, 1, 23, '#d9b988');
  // Manger with the child
  paintLimbs(c, [[48, base + 2, 0.8, 60, base - 8, 0.8, ['#c98f60', '#96613c', '#5d3a30']], [60, base + 2, 0.8, 48, base - 8, 0.8, ['#c98f60', '#96613c', '#5d3a30']]]);
  c.rect(45, base - 9, 19, 5, '#96613c');
  for (let i = 0; i < 21; i++) c.rect(44 + i, base - 11 - (i % 3), 1, 3, i % 2 ? '#f7dc8a' : '#dcb25a');
  c.rect(49, base - 13, 11, 3, '#fdf6ea');
  c.rect(47, base - 14, 4, 4, '#f6bd95');
  // Two sheep
  for (const [sx, sy] of [[14, 257], [92, 258]]) {
    paintLimbs(c, [[sx - 4, sy - 1, 0.8, sx - 4, sy + 3, 0.8, ox], [sx + 4, sy - 1, 0.8, sx + 4, sy + 3, 0.8, ox], [sx - 4, sy - 5, 4, sx + 3, sy - 5, 4, ['#ffffff', '#e6e6f0', '#b9bdd6']], [sx + 8, sy - 7, 2.4, sx + 10, sy - 6, 2, ['#5a5672', '#3d3a52', '#2b2440']]]);
  }
}

const angelTexture = (frame) => cached(`angel:${frame}`, () => {
  const c = new PixelCanvas(46, 40);
  const white = ['#ffffff', '#f0ecff', '#bcb8e0'];
  const wing = ['#fff6d8', '#f7dc9a', '#d0a860'];
  const lift = frame ? 5 : 0;
  paintLimbs(c, [[20, 20, 3, 10, 9 + lift, 4, wing], [10, 9 + lift, 4, 3, 8 + lift * 2, 1, wing], [18, 22, 2.5, 7, 17 + lift, 2, wing]]);
  paintLimbs(c, [[24, 18, 4, 14, 32, 6, white], [14, 32, 6, 6, 36, 3, white], [26, 18, 2, 33, 16, 1.6, white]]);
  paintLimbs(c, [[27, 11, 4, 27, 12, 4, ['#f6bd95', '#f6bd95', '#ec8674']]]);
  paintLimbs(c, [[25, 9, 3.6, 23, 13, 2, ['#ffe28a', '#f0c968', '#c4923e']]], null);
  c.set(29, 11, '#2b1226');
  c.rect(23, 3, 9, 1, '#ffd35a');
  c.rect(22, 4, 1, 1, '#ffd35a');
  c.rect(32, 4, 1, 1, '#ffd35a');
  c.rect(31, 14, 9, 2, '#ffd35a');
  c.rect(39, 12, 2, 6, '#ffd35a');
  c.rect(41, 11, 1, 8, '#fff0a8');
  return c.toTexture();
});

/** A Santa floating down under a striped parachute. */
class ParachuteSanta extends Container {
  constructor(index) {
    super();
    const colors = [['#d8343c', '#fdf6ea'], ['#3f9150', '#ffd35a'], ['#4668d9', '#fdf6ea']][index % 3];
    this.addChild(new Sprite(cached(`chute:${index % 3}`, () => {
      const c = new PixelCanvas(31, 32);
      for (let j = 0; j < 12; j++) {
        const half = Math.round(Math.sqrt(1 - ((12 - j) / 13) ** 2) * 15);
        for (let i = -half; i <= half; i++) c.set(15 + i, j, Math.abs(i) === half || j === 0 ? '#2b1226' : colors[Math.floor((i + 15) / 5) % 2]);
      }
      for (let j = 12; j < 26; j++) {
        c.set(1 + (j - 12) * 0.6, j, '#c3c6de');
        c.set(29 - (j - 12) * 0.6, j, '#c3c6de');
      }
      return c.toTexture();
    }))).position.set(-15, -48);
    this.santa = this.addChild(new MiniSanta({ poses: ['up'], coat: index % 4 === 3 ? 'grey' : 'red' }));
  }
}

const AURORA_COLORS = [0x4af0a0, 0x5ce0c8, 0x7aa8ff, 0xb07cff];

/** Chapter 6, levels 21 to 24: church bells, the nativity, angels, and everyone at once. */
export class HolyNightScene extends Scene {
  #flight = 0;

  constructor(width, height) {
    super(width, height);
    this.topColor = '#080c2a';
    this.addStars(34, 10);

    this.aurora = this.fromStep(3, new Container());
    const curtain = cached('aurora', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 48;
      const ctx = canvas.getContext('2d');
      for (let y = 0; y < 48; y++) {
        const t = y / 47;
        ctx.fillStyle = `rgba(255,255,255,${Math.round((t < 0.8 ? (t / 0.8) ** 2 : (1 - t) / 0.2) * 8) / 8})`;
        ctx.fillRect(0, y, 1, 1);
      }
      return Texture.from(canvas);
    });
    this.bands = Array.from({ length: 240 }, (_, i) => {
      const band = this.aurora.addChild(new Sprite(curtain));
      band.blendMode = 'add';
      band.tint = AURORA_COLORS[Math.floor(i / 9) % 4];
      band.x = (i % 120) * 4;
      band.width = 4;
      band.layer = i < 120 ? 0 : 1;
      return band;
    });

    this.sky = this.fromStep(4, new Container());
    this.sleigh = this.sky.addChild(new Sleigh());
    this.odin = this.sky.addChild(new Odin());

    // The church is its own picture, so the northern lights stay behind it.
    this.addChild(new Sprite(cached('church', () => {
      const c = new PixelCanvas(width, height);
      paintChurch(c);
      paintSpruce(c, seededRandom(6), 372, 244, 70, 'near', 4);
      paintGround(c, (x) => (x > 300 ? groundY(x) : height), SNOW_GROUND);
      return c.toTexture();
    })));
    this.bell = this.addChild(new Sprite(cached('bell', () =>
      new PixelCanvas(8, 10).stamp(BELL, { K: '#4a2c1c', L: '#fff0a8', Y: '#f2c13d', y: '#b07a1c' }).toTexture())));
    this.bell.anchor.set(0.5, 0);
    this.bell.scale.set(1.5);
    this.bell.position.set(TOWER.x, BELFRY_Y + 4);

    this.star = this.fromStep(2, new Container());
    this.star.position.set(54, 142);
    const shine = (radius, tint, alpha, x, y, parent) => {
      const glow = parent.addChild(new Sprite(cached(`glow:${radius}`, () => glowTexture(radius))));
      glow.anchor.set(0.5);
      glow.tint = tint;
      glow.alpha = alpha;
      glow.position.set(x, y);
      return glow;
    };
    this.starGlow = shine(34, 0xfff0a8, 0.7, 0, 0, this.star);
    this.star.addChild(new Sprite(cached('bethlehem', () => {
      const c = new PixelCanvas(41, 70);
      for (let i = -20; i <= 20; i++) c.set(20 + i, 20, Math.abs(i) < 12 ? '#ffffff' : '#ffe9a0');
      for (let i = -20; i <= 48; i++) if (i < 26 || i % 2) c.set(20, 20 + i, Math.abs(i) < 14 ? '#ffffff' : '#ffe9a0');
      for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) if (Math.abs(i * j) < 9 && Math.abs(i) + Math.abs(j) < 11) c.set(20 + i, 20 + j, '#fff6cf');
      return c.toTexture();
    }))).position.set(-20, -20);
    this.stable = this.fromStep(2, new Container());
    this.halo = shine(34, 0xffd98a, 0.55, 53, 238, this.stable);

    this.kings = this.fromStep(2, new Container());
    KINGS.forEach((palette, i) => {
      const king = this.kings.addChild(new Sprite(cached(`king:${i}`, () => {
        const c = new PixelCanvas(13, 25).stamp(ROBED, palette, 1, 5);
        c.rect(4, 3, 5, 3, '#ffd35a');
        for (const cx of [4, 6, 8]) c.set(cx, 2, '#fff0a8');
        c.rect(5, 14, 4, 4, ['#ffd35a', '#c98a2c', '#d8343c'][i]);
        return c.toTexture();
      })));
      king.position.set(306 + i * 17, 229);
    });

    this.angels = [[34, 60, 1], [84, 104, 1], [342, 160, -1], [456, 66, -1]].map(([x, y, facing], i) => {
      const angel = this.fromStep(3, new Container());
      shine(34, 0xfff0c0, 0.4, 0, 0, angel);
      angel.figure = angel.addChild(new Sprite(angelTexture(0)));
      angel.figure.anchor.set(0.5);
      angel.figure.scale.x = facing;
      return Object.assign(angel, { homeX: x, homeY: y, index: i });
    });

    this.chutes = this.fromStep(4, new Container());
    this.fallers = [20, 62, 100, 318, 356, 386, 432, 468].map((x, i) => {
      const faller = this.chutes.addChild(new ParachuteSanta(i));
      return Object.assign(faller, { homeX: x, fallen: (i * 97) % 300, speed: 9 + (i % 3) * 3 });
    });
    this.crowd = this.fromStep(4, new Container());
    this.santas = [120, 142, 164, 362, 384, 428, 450, 470].map((x, i) =>
      this.crowd.addChild(new MiniSanta({
        poses: [['up', 'down'], ['wave', 'down'], ['kick', 'up']][i % 3], phase: i % 2, hop: 4, every: 420,
        coat: ['red', 'red', 'grey', 'red', 'green'][i % 5],
      }).place(x, 262)));
    this.lucia = this.crowd.addChild(new LuciaFigure('lucia'));
    this.lucia.position.set(406, 264);
    this.addSnow(60);
  }

  paint(c, step) {
    paintSky(c, seededRandom(15), { colors: SKY, horizon: 210, stars: 230 });
    paintSpruceRow(c, c.width, { seed: 61, count: 42, baseY: 222, min: 22, max: 44, kind: 'far', step: 4 });
    paintGround(c, () => 220, ['#a9bfe2', '#8ea6d2', '#7f98c6']);
    paintSpruceRow(c, 300, { seed: 63, count: 11, baseY: 236, min: 40, max: 66, kind: 'mid', step: 4 });
    paintGround(c, groundY, SNOW_GROUND);
    if (step >= 2) paintStable(c);
    else {
      paintSpruce(c, seededRandom(7), 26, 248, 96, 'near', 4);
      paintSpruce(c, seededRandom(8), 84, 250, 70, 'near', 4);
    }
  }

  onStep(step, previous) {
    if (step >= 4 && previous < 4) this.#flight = 0;
  }

  animate(ms, step) {
    this.bell.rotation = Math.sin(this.time / 420) * 0.55;
    if (step >= 2) {
      this.starGlow.alpha = 0.65 + 0.15 * Math.sin(this.time / 500);
      this.halo.alpha = 0.5 + 0.08 * Math.sin(this.time / 350);
    }
    if (step >= 3) this.#updateHeavens();
    if (step >= 4) this.#updateFinale(ms);
  }

  #updateHeavens() {
    const t = this.time / 1000;
    for (const band of this.bands) {
      const x = band.x / 480 + band.layer * 1.7;
      band.y = Math.round(28 + band.layer * 34 + Math.sin(x * 7 + t * 0.35) * 14 + Math.sin(x * 17 - t * 0.6) * 5);
      band.height = Math.round(58 + Math.sin(x * 11 + t * 0.8) * 18);
      band.alpha = 0.3 + 0.18 * Math.sin(x * 23 + t * 1.3);
    }
    for (const angel of this.angels) {
      angel.position.set(
        angel.homeX + Math.round(Math.sin(t * 0.6 + angel.index * 2) * 5),
        angel.homeY + Math.round(Math.sin(t * 1.1 + angel.index) * 5),
      );
      angel.figure.texture = angelTexture(Math.floor(t * 2.4 + angel.index * 0.5) % 2);
    }
  }

  #updateFinale(ms) {
    // Santa and Odin take turns crossing the sky.
    this.#flight += (ms * 40) / 1000;
    const lap = this.sceneWidth + 260;
    const x = Math.round(this.#flight % lap) - 60;
    const santasTurn = Math.floor(this.#flight / lap) % 2 === 0;
    const y = Math.round(112 - Math.sin(((x + 60) / lap) * Math.PI) * 50);
    this.sleigh.visible = santasTurn;
    this.odin.visible = !santasTurn;
    const rider = santasTurn ? this.sleigh : this.odin;
    rider.position.set(x, y);
    rider.update(ms);

    for (const faller of this.fallers) {
      faller.fallen += (faller.speed * ms) / 1000;
      if (faller.fallen > 330) faller.fallen = 0;
      faller.position.set(faller.homeX + Math.round(Math.sin(this.time / 1200 + faller.homeX) * 5), Math.round(faller.fallen) - 20);
    }
    for (const santa of this.santas) santa.update(ms);
    this.lucia.step(this.time, 0);
  }
}
