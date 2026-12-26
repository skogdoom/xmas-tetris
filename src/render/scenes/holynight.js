import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { FINALE, progress } from '../../finale.js';
import { LAST_LEVEL_LINES } from '../../levels.js';
import { Particles } from '../effects.js';
import { LuciaFigure, MiniSanta, cached } from '../figures.js';
import { SNOW_GROUND, paintGround, paintSky, paintSpruce, paintSpruceRow } from '../nature.js';
import { Odin } from '../odin.js';
import { PixelCanvas, dither, glowTexture, paintLimbs, seededRandom } from '../pixels.js';
import { Sleigh } from '../reindeer.js';
import { Scene } from './scene.js';
import { LIGHT_COLORS, paintDecorations, rayTexture, reach, starTexture } from './tree.js';

const SKY = ['#080c2a', '#0d1540', '#14235a', '#1f3672', '#335089', '#55709f', '#8496b4'];
const groundY = (x) => 240 + Math.sin(x / 55 + 1) * 2;
const TOWER = { x: 408, base: 240, w: 34, h: 104 };
// Grows in the finale, where the board has been.
const TREE = { x: 240, base: 246, h: 170 };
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
  #finaleStep = 0;
  #finaleTime = 0;
  #nextMeteor = 0;
  #dancers = [];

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

    // A golden dawn that rises with every line on the last level.
    this.dawn = this.addChild(new Sprite(cached('dawn', () => {
      const c = new PixelCanvas(width, 130);
      for (let y = 0; y < 130; y++) for (let x = 0; x < width; x++) if (dither(x, y, (y / 129) ** 1.6 * 0.9)) c.set(x, y, '#ff7a2a');
      return c.toTexture();
    })));
    this.dawn.blendMode = 'add';
    this.dawn.y = 92;
    this.dawn.alpha = 0;
    this.meteors = this.addChild(new Particles());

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
    this.starRays = this.star.addChild(new Sprite(rayTexture()));
    this.starRays.anchor.set(0.5);
    this.starRays.alpha = 0;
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

    // More of Lucia's procession, who walk in behind the crowd.
    const choir = this.fromStep(4, new Container());
    this.singers = [10, 30, 82, 100, 360, 376, 428, 446].map((x, i) => {
      const singer = choir.addChild(new LuciaFigure(i % 4 === 3 ? 'starboy' : 'maid', i % 3));
      singer.position.set(x, 253);
      singer.visible = false;
      return Object.assign(singer, { homeX: x, side: x < 240 ? -1 : 1, run: 0 });
    });
    this.crowd = this.fromStep(4, new Container());
    this.santas = [120, 142, 164, 362, 384, 428, 450, 470].map((x, i) =>
      this.crowd.addChild(new MiniSanta({
        poses: [['up', 'down'], ['wave', 'down'], ['kick', 'up']][i % 3], phase: i % 2, hop: 4, every: 420,
        coat: ['red', 'red', 'grey', 'red', 'green'][i % 5],
      }).place(x, 262)));
    this.lucia = this.crowd.addChild(new LuciaFigure('lucia'));
    this.lucia.position.set(406, 264);
    // They come running when the last lines go.
    this.latecomers = [8, 32, 58, 82, 104, 318, 340, 372, 396, 416, 440, 464].map((x, i) =>
      Object.assign(this.crowd.addChild(new MiniSanta({
        poses: [['kick', 'up'], ['up', 'down'], ['up', 'kick']][i % 3], phase: i % 2, hop: 6, every: 330,
        coat: ['red', 'green', 'red', 'blue', 'red', 'grey'][i % 6],
      })), { homeX: x, homeY: 268 - (i % 2) * 3, side: x < 240 ? -1 : 1, run: 0 }));
    for (const santa of this.latecomers) santa.visible = false;
    this.glory = this.addChild(new Container());
    // Nearest of all, so they come down in front of everyone on the ground.
    this.chutes = this.fromStep(4, new Container());
    this.fallers = [20, 62, 100, 318, 356, 386, 432, 468].map((x, i) => {
      const faller = this.chutes.addChild(new ParachuteSanta(i));
      return Object.assign(faller, { homeX: x, fallen: (i * 97) % 300, speed: 9 + (i % 3) * 3 });
    });
    this.addSnow(60);
  }

  /** Lines removed on the last level. Each adds something, and the last one starts the finale. */
  setFinaleStep(step) {
    this.#finaleStep = step;
    if (step === LAST_LEVEL_LINES && !this.tree) this.#plantTree();
  }

  #plantTree() {
    this.#finaleTime = 0;
    const { x, base, h } = TREE;
    const top = base - h;
    const add = (child, parent = this.glory) => parent.addChild(child);
    const centred = (texture, parent) => {
      const sprite = add(new Sprite(texture), parent);
      sprite.anchor.set(0.5);
      return sprite;
    };
    this.treeShine = centred(cached('glow:80', () => glowTexture(80)));
    this.treeShine.tint = 0xffc860;
    this.treeShine.scale.set(1.5);
    this.treeShine.position.set(x, base - h * 0.42);
    const behind = add(new Container());

    this.tree = add(new Sprite(cached('finale-tree', () => {
      const c = new PixelCanvas(120, h + 4);
      const place = { x: 60, base: h, h };
      paintSpruce(c, seededRandom(610), place.x, place.base, h, 'near', 3);
      paintDecorations(c, place, 91);
      return c.toTexture();
    })));
    this.tree.position.set(x - 60, top);
    // Uncovered from the ground up, as if it grew.
    this.treeCover = add(new Graphics().rect(0, 0, 120, h + 4).fill(0xffffff));
    this.tree.mask = this.treeCover;

    const random = seededRandom(72);
    this.lights = Array.from({ length: 64 }, (_, i) => {
      const y = 10 + random() ** 0.7 * (h - 20);
      const light = add(new Sprite(Texture.WHITE));
      light.setSize(2);
      light.tint = LIGHT_COLORS[i % 4];
      light.position.set(Math.round(x + (random() * 2 - 1) * reach(h, y)), Math.round(top + y));
      return { light, group: i % 4, height: 1 - y / h };
    });

    this.topStar = add(new Container());
    this.topStar.position.set(x, top - 3);
    this.topGlow = centred(cached('glow:44', () => glowTexture(44)), this.topStar);
    this.topGlow.tint = 0xffd35a;
    this.topRays = centred(rayTexture(), this.topStar);
    centred(starTexture(), this.topStar);

    const before = add(new Container());
    const count = 14;
    this.#dancers = Array.from({ length: count }, (_, i) => ({
      santa: behind.addChild(new MiniSanta({
        poses: ['up', 'kick'], every: 360, phase: i % 2, hop: 4, coat: ['red', 'red', 'green', 'red', 'grey', 'red', 'blue'][i % 7],
      })),
      behind, before, angle: (i / count) * Math.PI * 2,
    }));
    this.confetti = add(new Particles());
    this.#animateFinale(0);
  }

  #animateFinale(ms) {
    this.#finaleTime += ms;
    const t = this.#finaleTime;
    const { x, base, h } = TREE;
    this.glory.visible = t >= FINALE.burst;
    if (!this.glory.visible) return;

    const grown = progress(t, FINALE.burst, FINALE.treeGrown) ** 0.7;
    const cover = Math.round((h + 4) * grown);
    this.treeCover.position.set(x - 60, base + 4 - cover);
    this.treeCover.height = Math.max(1, cover);

    const lit = progress(t, FINALE.treeGrown, FINALE.lightsLit);
    const beat = Math.floor(t / 380) % 4;
    for (const { light, group, height } of this.lights) {
      light.visible = height < lit * 1.01;
      light.alpha = lit === 1 && (group + beat) % 4 === 0 ? 0.25 : 1;
    }
    this.treeShine.alpha = 0.32 * lit + 0.04 * Math.sin(t / 300) * lit;

    const swell = 1.5 + 1.2 * (1 - progress(t, FINALE.burst, FINALE.burst + 900));
    this.topGlow.scale.set(swell);
    this.topGlow.alpha = 0.75 + 0.15 * Math.sin(t / 260);
    this.topRays.rotation = Math.floor(t / 500) % 2 ? Math.PI / 8 : 0;
    this.topRays.scale.set(t < FINALE.burst + 900 ? 2 : 1);

    // The dancers come in from both sides and join hands around the tree.
    const here = progress(t, FINALE.burst + 500, FINALE.lightsLit);
    const radius = 64 + 260 * (1 - here) ** 1.5;
    for (const d of this.#dancers) {
      d.angle += (ms / 1000) * 0.55;
      const parent = Math.sin(d.angle) > 0 ? d.before : d.behind;
      if (d.santa.parent !== parent) parent.addChild(d.santa);
      d.santa.place(x + Math.cos(d.angle) * radius, base + 2 + Math.sin(d.angle) * 8);
      d.santa.update(ms);
    }
    if (Math.random() < ms / 32) {
      this.confetti.spawn({
        x: Math.random() * this.sceneWidth, y: -4, vx: (Math.random() - 0.5) * 16, vy: 34 + Math.random() * 26, life: 5600,
        color: [0xffd35a, 0xfff0a8, 0xff6a5c, 0x7fe08a][Math.floor(Math.random() * 4)], size: 1 + Math.floor(Math.random() * 2), gravity: 0,
      });
    }
    this.confetti.update(ms);
  }

  /** What each line on the last level adds. */
  #buildUp(ms) {
    const step = this.#finaleStep;
    const share = step / LAST_LEVEL_LINES;
    const ease = (now, goal) => now + (goal - now) * Math.min(1, ms / 900);
    this.dawn.alpha = ease(this.dawn.alpha, step === LAST_LEVEL_LINES ? 0.5 : step >= 7 ? 0.2 + (step - 5) * 0.09 : share * 0.25);
    const size = ease(this.starRays.scale.x, 0.6 + share * 1.4);
    this.starRays.scale.set(size);
    this.starRays.alpha = ease(this.starRays.alpha, step > 0 ? 0.9 : 0);
    this.starRays.rotation = Math.floor(this.time / 700) % 2 ? Math.PI / 8 : 0;
    this.starGlow.scale.set(ease(this.starGlow.scale.x, 1 + share * 1.1));

    this.#nextMeteor -= ms;
    if (step >= 2 && this.#nextMeteor <= 0) {
      this.#nextMeteor = (3600 / (1 + share * 4)) * (0.5 + Math.random());
      this.meteors.meteor(60 + Math.random() * 440, Math.random() * 90);
    }
    this.meteors.update(ms);

    this.singers.forEach((singer, i) => {
      singer.visible = step >= 3;
      if (!singer.visible) return;
      singer.run = Math.min(1, singer.run + ms / 3000);
      singer.x = Math.round(singer.homeX + singer.side * 130 * (1 - singer.run));
      singer.step(this.time, i * 0.5);
    });
    this.latecomers.forEach((santa, i) => {
      santa.visible = step >= (i % 2 ? 6 : 4);
      if (!santa.visible) return;
      santa.run = Math.min(1, santa.run + ms / 1800);
      santa.place(santa.homeX + santa.side * 130 * (1 - santa.run), santa.homeY);
      santa.update(ms);
    });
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
    this.bell.rotation = Math.sin(this.time / (420 - this.#finaleStep * 12)) * (0.55 + this.#finaleStep * 0.05);
    if (step >= 2) {
      this.starGlow.alpha = 0.65 + 0.15 * Math.sin(this.time / 500);
      this.halo.alpha = 0.5 + 0.08 * Math.sin(this.time / 350);
    }
    if (step >= 3) this.#updateHeavens();
    if (step >= 4) {
      this.#updateEveryone(ms);
      this.#buildUp(ms);
      if (this.tree) this.#animateFinale(ms);
    }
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

  #updateEveryone(ms) {
    // Santa and Odin take turns crossing the sky.
    this.#flight += (ms * 40) / 1000;
    const lap = this.sceneWidth + 260;
    const x = Math.round(this.#flight % lap) - 60;
    const santasTurn = Math.floor(this.#flight / lap) % 2 === 0;
    const y = Math.round(112 - Math.sin(((x + 60) / lap) * Math.PI) * 50);
    const together = this.#finaleStep >= 5;
    this.sleigh.visible = santasTurn || together;
    this.odin.visible = !santasTurn || together;
    const rider = santasTurn ? this.sleigh : this.odin;
    const other = santasTurn ? this.odin : this.sleigh;
    rider.position.set(x, y);
    rider.update(ms);
    if (together) { // half a sky apart
      other.position.set(((x + 60 + lap / 2) % lap) - 60, 128);
      other.update(ms);
    }

    for (const faller of this.fallers) {
      faller.fallen += (faller.speed * ms) / 1000;
      if (faller.fallen > 330) faller.fallen = 0;
      faller.position.set(faller.homeX + Math.round(Math.sin(this.time / 1200 + faller.homeX) * 5), Math.round(faller.fallen) - 20);
    }
    for (const santa of this.santas) santa.update(ms);
    this.lucia.step(this.time, 0);
  }
}
