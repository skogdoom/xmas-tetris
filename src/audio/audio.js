import { arrangementFor } from './arrangements.js';
import { Band } from './band.js';
import { SONGS } from './songs.js';

const LOOK_AHEAD_S = 0.25;
const TICK_MS = 60;
const MASTER = 0.8;

/** Music and sound effects. Silent until start() is called from a key press. */
export class Audio {
  #ctx = null;
  #level = null;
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
  playLevel(level) {
    if (!this.#ctx || level === this.#level) return;
    const arrangement = arrangementFor(level);
    if (this.#arrangement?.song !== arrangement.song) {
      // A bar already scheduled is allowed to finish before the new song.
      this.#bar = 0;
      this.#nextBarAt = Math.max(this.#nextBarAt, this.#ctx.currentTime + 0.15);
    }
    this.#level = level;
    this.#arrangement = arrangement;
    this.wind.setTargetAtTime(arrangement.wind * 0.45, this.#ctx.currentTime, 0.8);
    this.musicGain.gain.cancelScheduledValues(this.#ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(0.7, this.#ctx.currentTime, 0.05);
  }

  stopMusic() {
    if (!this.#ctx) return;
    this.#level = null;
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
      case 'won':
        run([72, 76, 79, 84, 88, 91, 96, 91, 96], 0.13, 0.26);
        for (const note of [60, 64, 67, 72]) fx.choir(t + 0.5, note, 2.2, 0.08);
        break;
      default:
    }
  }
}
