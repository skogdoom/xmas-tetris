import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { NEW_YEAR, minutesToMidnight, progress } from '../../finale.js';
import { SECRET_LEVEL_LINES } from '../../levels.js';
import { paintLamp } from '../buildings.js';
import { Particles } from '../effects.js';
import { MiniSanta, cached } from '../figures.js';
import { SNOW_GROUND, paintGround, paintSky } from '../nature.js';
import {
  DiscoRaft, Partygoer, bottleTexture, bunTexture, butlerTexture, ferryTexture, flatPackTexture, frogTexture, glassesTexture,
  greatHorseTexture, metroTexture, mooseTexture, smallHorseTexture, swanTexture, tigerTexture, tinTexture, vasaTexture,
} from '../partygoers.js';
import { PixelCanvas, glowTexture, seededRandom } from '../pixels.js';
import {
  CITY_HALL, CLOCK, GLOBE, GLOBE_FRAMES, QUAY_Y, RIDE, TRACK_Y, WATER_Y, paintCityHall, paintCrowns, paintGlobe, paintSkyline, paintWater,
} from '../stockholm.js';
import { rayTexture } from './tree.js';
import { Scene } from './scene.js';

const SKY = ['#050a26', '#0a1238', '#13204f', '#223468', '#3a4a80', '#6a5a80'];
const FRONT_WATER_Y = 230; // what floats or sinks does it behind this
const SPARK_GOLD = [0xffd35a, 0xfff0a8, 0xffffff];
const HORSE = { x: 240, y: 122 };
const VASA = { x: 48, y: 224 };
const SINK_MS = 15000;
const RAISE_MS = 6500;
const BOX = { x: 319, y: 266 };
const TIN = { x: 352, y: 267 };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const smooth = (t) => t * t * (3 - 2 * t);

/** The secret level: New Year's Eve in Stockholm. Every line removed is one minute closer to midnight. */
export class NewYearScene extends Scene {
  #finaleStep = 0;
  #finaleTime = 0;
  #comers = []; // things that turn up on a certain line
  #minutes = -SECRET_LEVEL_LINES;
  #flashes = [];
  #crowd = [];
  #sunk = 0;
  #loop = null; // time since the rocket with a missing screw took off
  #waits = {};

  constructor(width, height) {
    super(width, height);
    this.topColor = SKY[0];
    this.addStars(30, 31);
    const picture = (key, paint, parent = this) => parent.addChild(new Sprite(cached(`newyear:${key}`, () => {
      const c = paint(width, height) ?? new PixelCanvas(width, height);
      return c.toTexture();
    })));

    // The Globe is far away on the south side, so the old town stands in front of it.
    this.beams = this.addChild(new Container());
    this.globeGlow = this.#glow(44, 0xc0b0ff, 0.35, GLOBE.x, GLOBE.y);
    this.globeGlow.scale.set(1.25);
    this.globe = this.addChild(new Sprite());
    this.globe.position.set(GLOBE.x - GLOBE.r, GLOBE.y - GLOBE.r - 8);
    this.gondola = this.addChild(new Sprite(cached('gondola', () => new PixelCanvas(6, 6).stamp(
      ['.KKKK.', 'KLLWWK', 'KLYYWK', 'KLYYLK', 'KLLLLK', '.KKKK.'], { K: '#55608c', L: '#8fc7ff', W: '#ffffff', Y: '#ffe07a' }).toTexture())));
    this.gondola.anchor.set(0.5);
    picture('skyline', paintSkyline);
    this.rideCar = this.addChild(new Sprite(Texture.WHITE));
    this.rideCar.tint = 0xff7ab8;
    this.rideCar.setSize(13, 4);
    this.rideCar.x = RIDE.x - 6;
    this.#addClock();
    this.metro = this.addChild(new Sprite(metroTexture()));
    this.metro.position.set(-140, TRACK_Y - 12);
    picture('city-hall', paintCityHall);
    this.crownGlow = this.#glow(34, 0xffd35a, 0, CITY_HALL.x, CITY_HALL.top - 22);
    this.crownRays = this.addChild(new Sprite(rayTexture()));
    this.crownRays.anchor.set(0.5);
    this.crownRays.position.set(CITY_HALL.x, CITY_HALL.top - 22);
    this.crowns = this.addChild(new Sprite(cached('crowns', () => paintCrowns().toTexture())));
    this.crowns.position.set(CITY_HALL.x - 6, CITY_HALL.top - 27);

    const lights = [[8, '#a8743c'], [CLOCK.x, '#d9b45a', 5], [128, '#8a5a40'], [170, '#a8743c'], [210, '#7a4a48', 4], [256, '#a8743c'], [297, '#b0884a', 6], [340, '#8a5a40'], [GLOBE.x, '#a9b4dc', 9], [416, '#c07a38', 5], [CITY_HALL.x, '#a24a3a', 9], [466, '#c07a38', 5]];
    picture('water', (w, h) => {
      const c = new PixelCanvas(w, h);
      paintWater(c, WATER_Y + 3, QUAY_Y + 4, lights);
      return c;
    });
    this.ferry = this.addChild(new Sprite(ferryTexture()));
    this.ferry.y = 192;
    this.shimmer = Array.from({ length: 46 }, (_, i) => {
      const sprite = this.addChild(new Sprite(Texture.WHITE));
      sprite.setSize(3 + (i % 4), 1);
      sprite.tint = i % 3 ? 0x8fa8e0 : 0xffd98a;
      sprite.position.set((i * 83) % width, 211 + ((i * 29) % 25));
      return sprite;
    });

    this.vasa = this.addChild(new Container());
    this.vasa.addChild(new Sprite(vasaTexture())).position.set(-42, -70);
    this.vasaLights = Array.from({ length: 22 }, (_, i) => {
      const lamp = this.vasa.addChild(new Sprite(Texture.WHITE));
      lamp.setSize(2);
      const t = i / 21; // strung over the tops of the masts
      const height = t < 0.27 ? 60 * (t / 0.27) : t < 0.5 ? 60 + 10 * ((t - 0.27) / 0.23) : t < 0.74 ? 70 - 10 * ((t - 0.5) / 0.24) : 60 * ((1 - t) / 0.26);
      const sag = Math.sin(((t * 4) % 1) * Math.PI) * 5;
      lamp.position.set(Math.round(-42 + t * 84), Math.round(-10 - Math.max(0, height - sag) + 5));
      return lamp;
    });
    this.#comes(10, this.vasa, { x: VASA.x, y: VASA.y, from: -120, ms: 5000 });

    this.#addHorse();
    this.raft = this.addChild(new DiscoRaft());
    this.#comes(7, this.raft, { x: 342, y: 229, from: 190, ms: 3200 });
    this.swans = [[318, 231, 1], [390, 231, 1], [448, 231, -1], [112, 231, 1]].map(([x, y, facing], i) => {
      const swan = this.addChild(new Sprite(swanTexture()));
      swan.anchor.set(0.5, 1);
      swan.scale.x = facing;
      return this.#comes(6, swan, { x, y, from: i === 3 ? -80 : 180, ms: 4200 + i * 500 });
    });

    picture('front-water', (w, h) => {
      const c = new PixelCanvas(w, h);
      paintWater(c, FRONT_WATER_Y, QUAY_Y + 4, lights);
      return c;
    });
    this.reflections = this.addChild(new Container());
    for (let i = 0; i < 7; i++) {
      const glow = this.#glow(34, 0xffffff, 0, 0, 224, this.reflections);
      glow.blendMode = 'add';
      glow.scale.set(1.5, 0.42);
      this.#flashes.push(glow);
    }
    this.lasers = this.addChild(new Container());
    this.lasers.position.set(CITY_HALL.x, CITY_HALL.top + 12);
    for (let i = 0; i < 4; i++) {
      const beam = this.lasers.addChild(new Graphics().poly([0, 0, -5, -420, 5, -420]).fill([0x7cffb0, 0xff8ad8, 0x7ad0ff, 0xffe07a][i]));
      beam.blendMode = 'add';
    }
    this.beams.position.set(GLOBE.x, GLOBE.y);
    for (let i = 0; i < 8; i++) {
      const beam = this.beams.addChild(new Graphics().poly([0, 0, -9, -150, 9, -150]).fill([0xff7ab8, 0x7ad0ff, 0xffe07a, 0xb48cff][i % 4]));
      beam.blendMode = 'add';
      beam.rotation = (i / 8) * Math.PI * 2;
    }

    this.flyers = [0, 1, 2].map((i) => this.#comes(18, this.addChild(new Sprite(smallHorseTexture(i === 1 ? 'blue' : 'red'))), { x: 0, y: 0, ms: 1 }));
    this.behindQuay = this.addChild(new Particles());

    picture('quay', (w, h) => {
      const c = new PixelCanvas(w, h);
      paintGround(c, () => QUAY_Y, SNOW_GROUND);
      for (let x = 0; x < w; x++) {
        c.rect(x, QUAY_Y, 1, 3, x % 13 === 0 ? '#3a4470' : '#7c88ae');
        c.set(x, QUAY_Y - 1, '#eef5ff');
      }
      for (const x of [150, 304]) paintLamp(c, x, 262);
      return c;
    });
    for (const x of [150, 304]) this.#glow(34, 0xffb648, 0.5, x, 217);
    this.#addGuests();
    this.sparks = this.addChild(new Particles());
    this.sparks.onFlash = (x, y, color) => this.flash(x, y, color);
    this.addSnow(46);
    this.#keepTime(0);
  }

  #glow(radius, tint, alpha, x, y, parent = this) {
    const glow = parent.addChild(new Sprite(cached(`glow:${radius}`, () => glowTexture(radius))));
    glow.anchor.set(0.5);
    glow.tint = tint;
    glow.alpha = alpha;
    glow.position.set(x, y);
    return glow;
  }

  /** The object is out of sight until this many lines are gone. from: how far to the side it starts. */
  #comes(step, object, { x, y, from = 0, ms = 1800 }) {
    object.visible = false;
    object.position.set(x, y);
    this.#comers.push({ step, object, x, from, ms, run: 0 });
    return object;
  }

  #addClock() {
    const { x, y, r } = CLOCK;
    this.clockGlow = this.#glow(34, 0xffe9a0, 0.5, x, y);
    this.addChild(new Sprite(cached('clock', () => {
      const c = new PixelCanvas(r * 2 + 5, r * 2 + 5);
      const middle = r + 2;
      for (let j = -r - 2; j <= r + 2; j++) {
        for (let i = -r - 2; i <= r + 2; i++) {
          const d = Math.hypot(i, j);
          if (d <= r + 1.6) c.set(middle + i, middle + j, d > r ? '#2b1226' : d > r - 1.4 ? '#ffd35a' : '#fff6d8');
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.set(middle + Math.sin(a) * (r - 2.6), middle - Math.cos(a) * (r - 2.6), i % 3 ? '#b9a7b4' : '#2b1226');
      }
      return c.toTexture();
    }))).position.set(x - r - 2, y - r - 2);
    this.hands = this.addChild(new Graphics());
    this.hands.position.set(x + 0.5, y + 0.5);
  }

  #addHorse() {
    this.glory = this.addChild(new Container());
    this.glory.visible = false;
    this.horseShine = this.#glow(80, 0xffd35a, 0, HORSE.x, HORSE.y + 60, this.glory);
    this.horseShine.scale.set(1.5);
    this.horse = this.glory.addChild(new Sprite(greatHorseTexture()));
    this.horse.anchor.set(0.5, 0);
    this.horse.position.set(HORSE.x + 4, 300);
    this.splash = this.addChild(new Particles());
  }

  #addGuests() {
    const guest = (step, x, y, look, options, from = x < 240 ? -110 : 110) => {
      const person = new Partygoer(look, options);
      this.addChild(person);
      this.#comes(step, person, { x, y, from: step ? from : 0, ms: 1500 + (x % 7) * 180 });
      this.#crowd.push(person);
      return person;
    };
    // The bun wheels turn on poles behind everyone.
    this.buns = [[5, 100, 214], [12, 464, 214]].map(([step, x, y]) => {
      const wheel = this.addChild(new Container());
      const pole = wheel.addChild(new Sprite(Texture.WHITE));
      pole.tint = 0x7a4f38;
      pole.setSize(3, 262 - y);
      pole.x = -1;
      wheel.bun = wheel.addChild(new Sprite(bunTexture(0)));
      wheel.bun.anchor.set(0.5);
      return this.#comes(step, wheel, { x, y, from: 0, ms: 1 });
    });
    this.bottles = [[180, -0.2], [312, 0.2]].map(([x, lean]) => {
      const bottle = this.addChild(new Sprite(bottleTexture(false)));
      bottle.anchor.set(0.5, 1);
      bottle.rotation = lean;
      return this.#comes(23, bottle, { x, y: 262, ms: 1 });
    });
    this.moose = this.addChild(new Sprite(mooseTexture()));
    this.moose.anchor.set(0.5, 1);
    this.#comes(4, this.moose, { x: 146, y: 271, from: -200, ms: 5200 });

    // Everybody outside, in the back row.
    [8, 58, 76, 118, 136, 326, 362, 378, 418, 434, 450, 474].forEach((x, i) =>
      guest(22, x, 255, { coat: i, hair: i * 2, skin: i, scarf: ['#ffd35a', '#e23a42', '#fdf6ea'][i % 3], hat: i % 3 === 1 ? 'beanie' : 'party' }, { poses: i % 2 ? ['up', 'down'] : ['glass', 'down'], phase: i % 2, hop: 3 }));
    guest(0, 66, 260, { coat: 0, hair: 0, hat: 'beanie', scarf: '#ffd35a' }, { poses: ['down', 'down', 'right'], every: 900 });
    guest(0, 402, 260, { coat: 1, hair: 3, skin: 1, hat: 'beanie', scarf: '#8fc7ff' }, { poses: ['down', 'left', 'down'], every: 1100 });
    for (const [x, look] of [[84, { coat: 2, hair: 4 }], [386, { coat: 4, hair: 1 }], [424, { coat: 3, hair: 2, skin: 2 }]]) guest(1, x, 262, look, { poses: ['glass', 'glass', 'down'], every: 700, phase: x % 3 });
    this.sparklers = [[48, { coat: 5, hair: 2 }], [444, { coat: 0, hair: 1, skin: 2, scarf: '#ffd35a' }]].map(([x, look]) => guest(2, x, 264, look, { poses: ['right'], every: 500 }));
    this.santas = [[14, 'red'], [372, 'red'], [470, 'grey'], [124, 'green']].map(([x, coat], i) =>
      this.addChild(new MiniSanta({ poses: ['down', 'wave'], every: 620, phase: i % 2, coat }).place(x, 266)));

    this.flatPack = this.addChild(new Sprite(flatPackTexture()));
    this.flatPack.anchor.set(0.5, 1);
    this.#comes(13, this.flatPack, { ...BOX, from: 170 });
    this.tin = this.addChild(new Sprite(tinTexture(0)));
    this.tin.anchor.set(0.5, 1);
    this.#comes(16, this.tin, { ...TIN, from: 140 });

    // Dinner is served, as every year.
    this.dinner = this.addChild(new Container());
    this.dinner.addChild(new Sprite(tigerTexture())).position.set(-18, -12);
    this.butler = this.dinner.addChild(new Container());
    this.butler.figure = this.butler.addChild(new Sprite(butlerTexture()));
    this.butler.figure.anchor.set(0.35, 1);
    this.drinks = this.dinner.addChild(new Sprite(glassesTexture()));
    this.drinks.anchor.set(0.5, 1);
    this.#comes(8, this.dinner, { x: 46, y: 269, ms: 1 });

    this.frogs = Array.from({ length: 6 }, (_, i) => {
      const frog = this.addChild(new Sprite(frogTexture(false)));
      frog.anchor.set(0.5, 1);
      return Object.assign(this.#comes(15, frog, { x: 0, y: 269, ms: 1 }), { index: i });
    });
  }

  /** Lines removed. Each adds something, and the last one starts the finale. */
  setFinaleStep(step) {
    const before = this.#finaleStep;
    this.#finaleStep = step;
    if (step === SECRET_LEVEL_LINES) this.#finaleTime = 0;
    if (step >= 23 && before < 23) {
      this.#crowd.forEach((person, i) => Object.assign(person, { poses: i % 3 ? ['glass', 'up'] : ['up', 'down'], every: 420, hop: 4 }));
      for (const santa of this.santas) Object.assign(santa, { poses: ['up', 'kick'], every: 400, hop: 5 });
    }
  }

  /** Fireworks shine in the water. */
  flash(x, _y, color) {
    const glow = this.#flashes.shift();
    this.#flashes.push(glow);
    glow.x = x;
    glow.tint = color;
    glow.alpha = 0.75;
  }

  /** True about once every so many ms. */
  #now(name, ms, every) {
    this.#waits[name] = (this.#waits[name] ?? Math.random() * every) - ms;
    if (this.#waits[name] > 0) return false;
    this.#waits[name] = every * (0.6 + Math.random() * 0.8);
    return true;
  }

  paint(c) {
    paintSky(c, seededRandom(31), { colors: SKY, horizon: 215, stars: 210 });
  }

  animate(ms) {
    const step = this.#finaleStep;
    for (const comer of this.#comers) {
      comer.object.visible = step >= comer.step;
      if (!comer.object.visible) continue;
      comer.run = Math.min(1, comer.run + ms / comer.ms);
      if (comer.from) comer.object.x = Math.round(comer.x + comer.from * (1 - smooth(comer.run)));
    }
    this.#keepTime(ms);
    this.#updateCity(ms, step);
    this.#updateWater(ms, step);
    this.#updateGuests(ms, step);
    this.#updateMischief(ms, step);
    if (step === SECRET_LEVEL_LINES) this.#celebrate(ms);
    for (const particles of [this.sparks, this.splash, this.behindQuay]) particles.update(ms);
  }

  #keepTime(ms) {
    const step = this.#finaleStep;
    const goal = step < SECRET_LEVEL_LINES ? minutesToMidnight(step) : progress(this.#finaleTime, 0, NEW_YEAR.burst) - 1;
    this.#minutes += (goal - this.#minutes) * Math.min(1, ms / 350);
    const hand = (turn, length, width, color) => this.hands
      .moveTo(0, 0).lineTo(Math.sin(turn * Math.PI * 2) * length, -Math.cos(turn * Math.PI * 2) * length).stroke({ width, color });
    this.hands.clear();
    hand(this.#minutes / 720, 5, 2, 0x2b1226);
    hand(this.#minutes / 60, 8, 1.4, 0xc0283c);
    this.clockGlow.alpha = 0.4 + (step / SECRET_LEVEL_LINES) * 0.4 + 0.08 * Math.sin(this.time / 400);
  }

  #updateCity(ms, step) {
    const t = this.time / 1000;
    // Up slowly, a moment to regret it, and down.
    const ride = t % 9;
    const up = ride < 5 ? ride / 5 : ride < 6.4 ? 1 : Math.max(0, 1 - ((ride - 6.4) / 0.8) ** 2);
    this.rideCar.y = Math.round(RIDE.top + 2 + (1 - up) * (RIDE.h - 24));

    this.globe.texture = step >= 9
      ? cached(`globe:${Math.floor(t * 4) % GLOBE_FRAMES}`, () => paintGlobe(GLOBE.r, Math.floor(t * 4) % GLOBE_FRAMES).toTexture())
      : cached('globe:off', () => paintGlobe(GLOBE.r, null).toTexture());
    this.globeGlow.alpha = step >= 9 ? 0.6 + 0.1 * Math.sin(t * 2) : 0.3;
    // The glass ball that takes visitors up along the outside.
    const lift = 0.35 + 0.42 * (1 + Math.sin(t / 5));
    this.gondola.position.set(Math.round(GLOBE.x + Math.cos(lift) * (GLOBE.r + 2)), Math.round(GLOBE.y - Math.sin(lift) * (GLOBE.r + 2)));
    this.beams.visible = step >= 9;
    this.beams.rotation = t * 0.35;
    this.beams.alpha = 0.16;

    if (step >= 3 && !(this.trainAt > 0 && this.trainAt < 620)) {
      if (this.trainAt === undefined || this.#now('train', ms, 6000)) this.trainAt = 0.001;
    }
    if (this.trainAt > 0) this.trainAt += (ms * 85) / 1000;
    this.metro.x = Math.round(-140 + Math.min(620, this.trainAt ?? 0));

    const crowned = step >= 17;
    this.crownGlow.alpha = crowned ? 0.7 + 0.15 * Math.sin(t * 3) : 0;
    this.crownRays.visible = crowned;
    this.crownRays.rotation = Math.floor(t * 1.4) % 2 ? Math.PI / 8 : 0;

    this.lasers.visible = step >= 20;
    this.lasers.children.forEach((beam, i) => {
      beam.rotation = -0.55 + (i - 1.5) * 0.42 + Math.sin(t * (0.5 + i * 0.13) + i * 1.7) * 0.42;
      beam.alpha = 0.2;
    });

    this.flyers.forEach((horse, i) => {
      if (!horse.visible) return;
      const x = ((t * 62 + i * 46) % 640) - 60;
      horse.position.set(Math.round(x), Math.round(64 + i * 15 + Math.sin(t * 2.2 + i) * 6));
      if (Math.random() < ms / 45) this.sparks.spawn({ x: horse.x + 1, y: horse.y + 11, vx: -40 - Math.random() * 30, vy: 6, life: 380, color: pick([0xffb648, 0xff6a5c, 0xfff0a8]), size: 2, gravity: 10 });
    });
  }

  #updateWater(ms, step) {
    const t = this.time / 1000;
    const lap = (t * 11) % 1240; // there and back
    this.ferry.scale.x = lap < 620 ? 1 : -1;
    this.ferry.x = Math.round(lap < 620 ? lap - 70 : 1240 - lap - 10);
    this.ferry.y = 193 + Math.round(Math.sin(t * 1.3));
    this.shimmer.forEach((sprite, i) => { sprite.alpha = Math.max(0, Math.sin(t * 1.4 + i * 2.1)) * 0.7; });
    for (const glow of this.#flashes) glow.alpha = Math.max(0, glow.alpha - ms / 900);
    this.swans.forEach((swan, i) => { swan.y = 231 + Math.round(Math.sin(t * 1.5 + i * 2) * 1.2); });
    this.raft.y = 229 + Math.round(Math.sin(t * 1.1));
    if (this.raft.visible) this.raft.update(ms);

    // 1628 all over again. It took 333 years to get her up. Here it takes eight lines.
    if (step >= 10) {
      const down = step >= 11 && step < 19 && this.vasa.x > VASA.x - 30;
      this.#sunk = Math.max(0, Math.min(1, this.#sunk + (down ? ms / SINK_MS : step >= 19 ? -ms / RAISE_MS : 0)));
      // First a gust makes her lean, then she hangs there, and then she goes. The mast tops stay above water.
      const lean = smooth(Math.min(1, this.#sunk / 0.25)) * 0.3 + smooth(progress(this.#sunk, 0.4, 0.75)) * 0.14 - smooth(progress(this.#sunk, 0.8, 1)) * 0.3;
      this.vasa.rotation = lean + Math.sin(t * 1.2) * 0.02;
      this.vasa.y = VASA.y + Math.round(smooth(Math.min(1, this.#sunk / 0.25)) * 5 + smooth(progress(this.#sunk, 0.4, 1)) * 48);
      if (this.#sunk > 0.05 && this.#sunk < 1 && Math.random() < ms / (this.#sunk < 0.4 ? 70 : 22)) {
        this.splash.spawn({ x: this.vasa.x - 34 + Math.random() * 74, y: 231, vx: (Math.random() - 0.5) * 24, vy: -20 - Math.random() * 40, life: 750, color: pick([0xffffff, 0xdff3ff, 0x8fc7ff]), size: 2 + Math.floor(Math.random() * 2), gravity: 70 });
      }
      this.vasaLights.forEach((lamp, i) => {
        lamp.visible = step >= 19;
        lamp.tint = [0xffd35a, 0xff6a5c, 0x7fe08a, 0x8fc7ff][(i + Math.floor(t * 2)) % 4];
      });
    }
  }

  #updateGuests(ms, step) {
    const t = this.time / 1000;
    for (const person of this.#crowd) if (person.visible) person.update(ms);
    for (const santa of this.santas) santa.update(ms);
    if (this.moose.visible) this.moose.y = 271 - (step >= 23 ? Math.round(Math.abs(Math.sin(t * 5)) * 4) : Math.round(Math.max(0, Math.sin(t * 1.7))));
    for (const holder of this.sparklers) {
      if (!holder.visible || Math.random() > ms / 24) continue;
      const angle = Math.random() * Math.PI * 2;
      this.sparks.spawn({ x: holder.x + 13, y: holder.y - 23, vx: Math.cos(angle) * 34, vy: Math.sin(angle) * 34, life: 240 + Math.random() * 160, color: pick(SPARK_GOLD), gravity: 50 });
    }
    this.frogs.forEach((frog) => {
      if (!frog.visible) return;
      const beat = t * 1.9 + frog.index * 0.35;
      const hop = beat % 1;
      frog.x = Math.round(312 + (((Math.floor(beat) + smooth(hop)) * 9 + frog.index * 27) % 176));
      frog.y = 270 - Math.round(Math.sin(hop * Math.PI) * 10);
      frog.texture = frogTexture(hop > 0.12 && hop < 0.88);
    });
    if (this.dinner.visible) this.#serve(t % 7.2);
  }

  /** The butler crosses the floor, meets the tiger's head and somehow never spills. */
  #serve(t) {
    const forth = t < 3.6;
    const run = (forth ? t : t - 3.6) / 3.6;
    const x = forth ? -34 + run * 72 : 38 - run * 72;
    const trip = Math.max(0, 1 - Math.abs(run - 0.58) / 0.16);
    const facing = forth ? 1 : -1;
    this.butler.position.set(Math.round(x), -Math.round(Math.sin(trip * Math.PI) * 4) - (Math.floor(t * 5) % 2));
    this.butler.scale.x = facing;
    this.butler.rotation = facing * trip * 0.85;
    this.drinks.position.set(Math.round(x + facing * (15 + trip * 12)), Math.round(-12 - Math.sin(trip * Math.PI * 0.5) * 24) - (Math.floor(t * 5) % 2));
    this.drinks.rotation = facing * trip * 0.6;
  }

  #updateMischief(ms, step) {
    const t = this.time;
    this.buns.forEach((wheel, i) => {
      if (!wheel.visible) return;
      const turn = t / 90 + i * 3;
      wheel.bun.texture = bunTexture(Math.floor(turn) % 8);
      for (let k = 0; k < 2; k++) {
        if (Math.random() > ms / 30) continue;
        const angle = (turn / 8 + k / 2) * Math.PI * 2;
        this.sparks.spawn({ x: wheel.x + Math.cos(angle) * 15, y: wheel.y + Math.sin(angle) * 15, vx: -Math.sin(angle) * 74, vy: Math.cos(angle) * 74, life: 420 + Math.random() * 260, color: pick([0xffd35a, 0xffb648, 0xfff0a8]), size: 1 + (k & 1), gravity: 40 });
      }
    });

    if (step >= 13 && this.#now('box', ms, 2600)) this.sparks.rocket(BOX.x + pick([-7, 0, 6]), BOX.y - 20, 60 + Math.random() * 90);
    // This one was put together without reading the instructions.
    if (step >= 14 && this.#loop === null && this.#now('loop', ms, 4200)) this.#loop = 0;
    if (this.#loop !== null) {
      this.#loop += ms / 1000;
      const at = this.#loop;
      const x = BOX.x + 28 * at + Math.sin(at * 6) * 24;
      const y = BOX.y - 24 - at * 46 + (1 - Math.cos(at * 6)) * 16;
      for (let i = 0; i < 2; i++) this.sparks.spawn({ x, y, vx: (Math.random() - 0.5) * 20, vy: 10, life: 420, color: pick([0xffb648, 0xfff0a8, 0xff6a5c]), size: 2, gravity: 14 });
      if (at > 3.4) {
        this.#loop = null;
        this.sparks.firework(x, y);
      }
    }

    if (this.tin.visible) {
      const swelling = (t % 6400) / 6400;
      const burst = swelling > 0.72;
      this.tin.texture = tinTexture(burst ? 0 : Math.min(3, Math.floor(swelling * 5.6)));
      this.tin.x = TIN.x + (swelling > 0.5 && !burst ? Math.round(Math.sin(t / 22)) : 0);
      if (burst && swelling < 0.86 && Math.random() < ms / 14) {
        this.sparks.spawn({ x: TIN.x - 6 + Math.random() * 12, y: TIN.y - 15, vx: (Math.random() - 0.5) * 46, vy: -30 - Math.random() * 46, life: 1300 + Math.random() * 900, color: pick([0x9ad84a, 0x6fae3a, 0xc8f07a]), size: 2 + Math.floor(Math.random() * 3), gravity: -4 });
      }
    }

    if (step >= 21) {
      for (const x of [8, 106, 306, 472]) {
        if (Math.random() < ms / 34) this.behindQuay.spawn({ x, y: QUAY_Y, vx: (Math.random() - 0.5) * 30, vy: -96 - Math.random() * 44, life: 1350, color: pick(SPARK_GOLD), size: 1 + Math.floor(Math.random() * 2), gravity: 105 });
      }
    }
  }

  /** After the last line: the countdown, and then a great wooden horse. */
  #celebrate(ms) {
    this.#finaleTime += ms;
    const t = this.#finaleTime;
    if (t < NEW_YEAR.burst) return;
    this.glory.visible = true;
    const up = progress(t, NEW_YEAR.burst + 200, NEW_YEAR.horseUp);
    const rise = 1 - (1 - up) ** 2.4;
    this.horse.y = Math.round(HORSE.y + 122 * (1 - rise) + (up === 1 ? Math.sin(t / 700) * 1.5 : 0));
    this.horseShine.alpha = 0.34 * rise;
    if (up > 0 && up < 1) {
      for (let i = 0; i < 2; i++) if (Math.random() < ms / 26) this.splash.spawn({ x: HORSE.x - 62 + Math.random() * 124, y: 234, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, life: 900, color: pick([0xdff3ff, 0x8fc7ff, 0xffffff]), size: 2, gravity: 120 });
    }

    this.bottles.forEach((bottle, i) => {
      const since = t - NEW_YEAR.burst - i * 220;
      if (since < 0) return;
      const lean = bottle.rotation;
      const top = { x: bottle.x + Math.sin(lean) * 52, y: bottle.y - Math.cos(lean) * 50 };
      const open = bottleTexture(true);
      if (bottle.texture !== open) {
        bottle.texture = open;
        this.sparks.spawn({ ...top, vx: Math.sin(lean) * 200, vy: -190, life: 2400, color: 0xf2dcb0, size: 5, gravity: 150 });
      }
      if (Math.random() < ms / (since < 5000 ? 16 : 60)) {
        const power = since < 5000 ? 100 : 46;
        this.sparks.spawn({ ...top, vx: Math.sin(lean) * power + (Math.random() - 0.5) * 34, vy: -power * (0.7 + Math.random() * 0.5), life: 1200, color: pick([0xfff6cf, 0xffffff, 0xffe9a0]), size: 1 + Math.floor(Math.random() * 3), gravity: 130 });
      }
    });
    if (Math.random() < ms / 36) {
      this.sparks.spawn({ x: Math.random() * this.sceneWidth, y: -4, vx: (Math.random() - 0.5) * 16, vy: 34 + Math.random() * 26, life: 5600, color: pick([0xffd62e, 0x4a90ff, 0xffffff]), size: 1 + Math.floor(Math.random() * 2), gravity: 0 });
    }
  }
}
