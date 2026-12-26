import { arrangementFor } from './arrangements.js';
import { Band } from './band.js';
import { finaleOf } from '../finale.js';
import { finaleLines } from '../levels.js';
import { SONGS } from './songs.js';

const LOOK_AHEAD_S = 0.25;
const TICK_MS = 60;
const MASTER = 0.8;

/** Music and sound effects. Silent until start() is called from a key press. */
export class Audio {
  #ctx = null;
  #playing = null; // which level and step the music is for
  #lastBang = 0;
  #arrangement = null;
  #bar = 0;
  #nextBarAt = 0;
  #muted;

  constructor(muted) {
    this.#muted = muted;
  }

  /** Browsers only allow sound after the player has done something. */
  start() {
    if (this.#ctx || !globalThis.AudioContext) return;
    const ctx = new AudioContext();
    this.#ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.#muted ? 0 : MASTER;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    this.master.connect(limiter).connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.connect(this.master);
    this.band = new Band(ctx, this.musicGain);
    this.effects = new Band(ctx, this.master);
    this.wind = this.band.wind();
    setInterval(() => this.#schedule(), TICK_MS);
  }

  get muted() {
    return this.#muted;
  }

  toggleMute() {
    this.#muted = !this.#muted;
    if (this.#ctx) this.master.gain.setTargetAtTime(this.#muted ? 0 : MASTER, this.#ctx.currentTime, 0.02);
    return this.#muted;
  }

  /** The same song carries on when only its parts change. */
  playLevel(level, finaleStep = 0) {
    const wanted = `${level}:${finaleStep}`;
    if (!this.#ctx || wanted === this.#playing) return;
    const arrangement = arrangementFor(level, finaleStep);
    if (this.#arrangement?.song !== arrangement.song) {
      // A bar already scheduled is allowed to finish before the new song.
      this.#bar = 0;
      this.#nextBarAt = Math.max(this.#nextBarAt, this.#ctx.currentTime + 0.15);
    }
    this.#playing = wanted;
    this.#arrangement = arrangement;
    this.wind.setTargetAtTime(arrangement.wind * 0.45, this.#ctx.currentTime, 0.8);
    this.musicGain.gain.cancelScheduledValues(this.#ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(0.7, this.#ctx.currentTime, 0.05);
  }

  /** The game is won: a hush and a rising roll or a countdown, then everything at once. */
  celebrate(level) {
    if (!this.#ctx) return;
    const now = this.#ctx.currentTime;
    const { times } = finaleOf(level);
    const hush = times.burst / 1000;
    this.stopMusic();
    this.musicGain.gain.setValueAtTime(0.75, now + hush);
    this.#playing = `${level}:${finaleLines(level)}`;
    this.#arrangement = arrangementFor(level, finaleLines(level));
    this.#bar = 0;
    this.#nextBarAt = now + hush;

    const fx = this.effects;
    if (times.countdown) {
      this.#countDown(now, times);
      return;
    }
    const notes = [55, 60, 64, 67, 72, 76, 79, 84, 88, 91, 96];
    // Ever closer together and louder, up to the burst.
    for (let i = 0; i < 34; i++) {
      const t = (i / 34) ** 0.65;
      fx.sleigh(now + 0.15 + t * (hush - 0.2), 0.03 + t * 0.1);
      if (i % 3 === 0) fx.box(now + 0.15 + t * (hush - 0.2), notes[Math.min(10, i / 3)], 0.3, 0.06 + t * 0.12);
    }
    fx.drum(now + hush, 0.7);
    fx.bang(now + hush, 0.4);
    for (const note of [60, 64, 67, 72]) fx.choir(now + hush, note, 2.4, 0.06);
  }

  /** Church bells count the last ten seconds. At midnight corks fly and the ships in the harbour join in. */
  #countDown(now, { countdown, count, burst }) {
    const fx = this.effects;
    const midnight = now + burst / 1000;
    for (let i = 0; i < 10; i++) {
      const t = now + (countdown + i * count) / 1000;
      fx.tower(t, 55, 0.12 + i * 0.012);
      fx.drum(t, 0.25 + i * 0.03);
      fx.tick(t + count / 2000, 1800, 0.08);
    }
    for (let i = 0; i < 24; i++) fx.sleigh(midnight - 1.8 + (i / 24) ** 0.7 * 1.75, 0.03 + i * 0.004);
    fx.drum(midnight, 0.7);
    fx.bang(midnight, 0.4);
    fx.cork(midnight + 0.12, 0.3);
    fx.cork(midnight + 0.34, 0.26);
    for (const note of [55, 59, 62, 67]) fx.choir(midnight, note, 2.4, 0.06);
    for (const [late, note, length] of [[0.5, 43, 1.8], [2.6, 38, 1.4], [4.4, 43, 2.4], [9, 41, 1.6]]) fx.horn(midnight + late, note, length, 0.09);
  }

  stopMusic() {
    if (!this.#ctx) return;
    this.#playing = null;
    this.#arrangement = null;
    this.#nextBarAt = 0;
    this.musicGain.gain.setTargetAtTime(0, this.#ctx.currentTime, 0.15);
  }

  pause() {
    this.#ctx?.suspend();
  }

  resume() {
    this.#ctx?.resume();
  }

  #schedule() {
    if (!this.#arrangement || this.#ctx.state !== 'running') return;
    const song = SONGS[this.#arrangement.song];
    const beat = 60 / this.#arrangement.bpm;
    while (this.#nextBarAt < this.#ctx.currentTime + LOOK_AHEAD_S) {
      const time = Math.max(this.#nextBarAt, this.#ctx.currentTime + 0.02);
      this.band.playBar({ song, arrangement: this.#arrangement, bar: this.#bar, time, beat });
      this.#nextBarAt = time + song.beatsPerBar * beat;
      this.#bar = (this.#bar + 1) % song.chords.length;
    }
  }

  /** Plays the sound for something that happened in the game. */
  effect(event) {
    if (!this.#ctx) return;
    const t = this.#ctx.currentTime + 0.005;
    const fx = this.effects;
    const run = (notes, gap, volume, voice = 'bell') =>
      notes.forEach((note, i) => fx[voice](t + i * gap, note, 0.3, volume));
    switch (event.type) {
      case 'move': fx.pluck(t, 72, 0.05); break;
      case 'rotate': fx.pluck(t, 79, 0.08); break;
      case 'hold': run([67, 74], 0.05, 0.1, 'pluck'); break;
      case 'hardDrop': fx.drum(t, 0.5); break;
      case 'lock': fx.drum(t, 0.2); fx.pluck(t, 55, 0.08); break;
      case 'clear':
        run([[76, 79], [76, 79, 84], [76, 79, 84, 88], [72, 76, 79, 84, 88, 91, 96]][event.rows.length - 1], 0.06, 0.22);
        for (let i = 0; i < event.rows.length * 2; i++) fx.sleigh(t + i * 0.07, 0.12);
        break;
      case 'levelUp':
        run([72, 76, 79, 84, 79, 84, 88], 0.09, 0.2);
        for (let i = 0; i < 8; i++) fx.sleigh(t + i * 0.09, 0.14);
        break;
      case 'over': run([64, 62, 60, 57, 52], 0.24, 0.24); break;
      case 'firework': // several may burst together, but need not all be heard
        if (t - this.#lastBang < 0.14) break;
        this.#lastBang = t;
        fx.bang(t, 0.16 + Math.random() * 0.12);
        break;
      default:
    }
  }
}
