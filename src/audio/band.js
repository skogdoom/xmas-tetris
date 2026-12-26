import { chordNotes, frequency } from './songs.js';

/** The nearest note of the chord at least a third below, for a second voice. */
function below(note, chord) {
  let n = note - 3;
  while (!chord.some((c) => (n - c) % 12 === 0)) n--;
  return n;
}

/**
 * All instruments, built from oscillators and noise.
 * Works on any audio context, so it can also render to a buffer for checking.
 */
export class Band {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.connect(destination);
    this.noise = this.#makeNoise(2);
    const reverb = ctx.createConvolver();
    reverb.buffer = this.#makeImpulse(2.4);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.3;
    this.wet.connect(reverb).connect(this.out);
  }

  /** Schedules everything that starts on one beat position. time is when bar 1 began. */
  playBar({ song, arrangement, bar, time, beat }) {
    const { parts, lead } = arrangement;
    const from = bar * song.beatsPerBar;
    const at = (beats) => time + beats * beat;
    const compound = song.beatsPerBar === 6;

    for (const { beat: start, beats, note } of song.notes) {
      if (start < from || start >= from + song.beatsPerBar) continue;
      const t = at(start - from);
      const length = beats * beat;
      if (parts.has('lead')) this[lead](t, note + 12, length, 0.2);
      if (parts.has('harpa')) this.harpa(t, note, length, 0.13);
      if (parts.has('second')) this.harpa(t, below(note, chordNotes(song.chords[bar])), length, 0.06);
      if (parts.has('voices')) { // close harmony, with nothing else to lean on
        const second = below(note, chordNotes(song.chords[bar]));
        for (const n of [note, second, below(second, chordNotes(song.chords[bar]))]) this.choir(t, n, length, 0.075);
      }
      if (parts.has('stack')) { // the tune an octave up, and a voice under it
        this.choir(t, note + 12, length, 0.035);
        this.choir(t, below(note + 12, chordNotes(song.chords[bar])), length, 0.03);
      }
      if (parts.has('echo')) this.box(t, note + 24, length, 0.05);
      if (parts.has('flute')) this.flute(t, note, length, 0.09);
      if (parts.has('choir')) this.choir(t, note, length, 0.07);
    }

    const chord = chordNotes(song.chords[bar]);
    const barLength = song.beatsPerBar * beat;
    if (parts.has('pad')) for (const n of chord) this.pad(time, n + 12, barLength, 0.035);
    if (parts.has('bass')) {
      const half = song.beatsPerBar === 3 ? 3 : song.beatsPerBar / 2;
      this.bass(time, chord[0] - 12, half * beat * 0.9, 0.2);
      if (half < song.beatsPerBar) this.bass(at(half), chord[2] - 12, half * beat * 0.9, 0.15);
    }
    if (parts.has('tower') && (song.beatsPerBar > 2 || bar % 2 === 0)) this.tower(time, chord[0], 0.16);
    if (parts.has('pluck')) {
      for (let i = 0; i < song.beatsPerBar; i++) {
        this.pluck(at(i), chord[[0, 2, 1, 2][i % 4]] + 12, 0.07);
        this.pluck(at(i + 0.5), chord[[1, 1, 2, 1][i % 4]] + 12, 0.04);
      }
    }
    if (parts.has('drum')) {
      if (compound) {
        this.drum(time, 0.42);
        this.drum(at(3), 0.26);
        this.drum(at(5), 0.18);
      } else {
        for (let i = 0; i < song.beatsPerBar; i++) {
          if (i % 2) this.brush(at(i), 0.07);
          else this.drum(at(i), i ? 0.22 : 0.32);
        }
      }
    }
    if (parts.has('tick')) for (let i = 0; i < song.beatsPerBar; i++) this.tick(at(i), i % 2 ? 1500 : 2100, 0.05);
    if (parts.has('drone')) for (const n of [55, 62]) this.pad(time, n, barLength, 0.04); // open strings
    if (parts.has('dragspel')) { // the "pah" after each "oom" of the bass
      const late = { 2: [0.5, 1.5], 3: [1, 2], 4: [1, 3] }[song.beatsPerBar];
      for (const i of late) for (const n of chord) this.dragspel(at(i), n + 12, beat * 0.4, 0.035);
    }
    if (parts.has('stomp')) { // a polska is stamped on one and three
      for (let i = 0; i < song.beatsPerBar; i++) if (song.beatsPerBar !== 3 || i !== 1) this.drum(at(i), i ? 0.24 : 0.34);
    }
    if (parts.has('voices')) this.choir(time, chord[0], barLength, 0.07);
    if (parts.has('piano')) { // rolling chords over octaves in the left hand
      for (let i = 0; i < song.beatsPerBar * 2; i++) this.piano(at(i / 2), chord[[0, 1, 2, 1][i % 4]] + (i % 8 > 3 ? 24 : 12), 0.075);
      for (const n of [-12, 0]) this.piano(time, chord[0] + n, 0.09);
    }
    if (parts.has('claps')) for (let i = 1; i < song.beatsPerBar; i += 2) this.clap(at(i), 0.09);
    if (parts.has('roll')) { // drums hurrying into the next bar
      for (let i = 0; i < 6; i++) this.drum(at(song.beatsPerBar - 1.5 + i / 4), 0.06 + i * 0.025);
    }
    if (parts.has('sleigh')) {
      const every = compound ? 1.5 : 1;
      for (let i = 0; i < song.beatsPerBar; i += every) this.sleigh(at(i), 0.05);
      if (!compound) for (let i = 0.5; i < song.beatsPerBar; i += 1) this.sleigh(at(i), 0.022);
    }
  }

  box(t, note, _length, volume) {
    const f = frequency(note);
    this.#tone(t, 'sine', f, volume, 0.004, 1.1, 0.7);
    this.#tone(t, 'sine', f * 3.01, volume * 0.22, 0.002, 0.25, 0.5);
    this.#tone(t, 'sine', f * 5.4, volume * 0.08, 0.001, 0.08, 0.3);
  }

  bell(t, note, _length, volume) {
    const f = frequency(note);
    for (const [ratio, level, decay] of [[1, 0.7, 1.6], [0.5, 0.25, 1.9], [2, 0.3, 0.9], [2.76, 0.18, 0.5], [5.4, 0.08, 0.2]]) {
      this.#tone(t, 'sine', f * ratio, volume * level, 0.003, decay, 0.7);
    }
  }

  /** A great church bell, rich in tones that do not quite agree. */
  tower(t, note, volume) {
    const f = frequency(note);
    for (const [ratio, level, decay] of [[0.5, 0.5, 5], [1, 0.6, 3.6], [1.19, 0.3, 2.8], [1.5, 0.22, 2], [2, 0.35, 2.2], [2.74, 0.16, 1.1], [4.1, 0.08, 0.5]]) {
      this.#tone(t, 'sine', f * ratio, volume * level, 0.004, decay, 0.8);
    }
  }

  /** Nyckelharpa: a bowed string, and the strings under it that ring along by themselves. */
  harpa(t, note, length, volume) {
    const f = frequency(note);
    const gain = this.#envelope(t, volume, 0.025, length * 0.96, 0.06, 0.9);
    const body = this.ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 1100;
    body.Q.value = 0.9;
    body.gain.value = 5;
    const top = this.ctx.createBiquadFilter();
    top.frequency.value = Math.min(5200, 1400 + f * 3);
    body.connect(top).connect(gain);
    for (const [detune, level] of [[-5, 0.42], [4, 0.42]]) {
      const osc = this.#osc('sawtooth', f, t, t + length + 0.2);
      osc.detune.value = detune;
      osc.connect(this.#gain(level)).connect(body);
    }
    this.#noise(t, 0.03, volume * 0.14, 'bandpass', 2600, 1);
    this.#tone(t, 'sine', f, volume * 0.22, 0.02, 1.5, 0.9);
    this.#tone(t, 'sine', f * 2, volume * 0.1, 0.02, 1.1, 0.9);
  }

  piano(t, note, volume) {
    const f = frequency(note);
    for (const [ratio, level, decay] of [[1, 0.6, 1.5], [1.003, 0.4, 1.3], [2.002, 0.3, 0.8], [3.006, 0.14, 0.45], [4.01, 0.07, 0.3]]) {
      this.#tone(t, 'triangle', f * ratio, volume * level, 0.003, decay, 0.45);
    }
  }

  /** Accordion: two reeds that do not quite agree. */
  dragspel(t, note, length, volume) {
    const gain = this.#envelope(t, volume, 0.02, length, 0.05, 0.35);
    const filter = this.ctx.createBiquadFilter();
    filter.frequency.value = 2100;
    filter.connect(gain);
    for (const detune of [-9, 9]) {
      const osc = this.#osc('square', frequency(note), t, t + length + 0.2);
      osc.detune.value = detune;
      osc.connect(this.#gain(0.6)).connect(filter);
    }
  }

  tick(t, f, volume) {
    this.#noise(t, 0.012, volume, 'bandpass', f, 6);
    this.#tone(t, 'sine', f, volume * 0.5, 0.001, 0.04, 0.3);
  }

  clap(t, volume) {
    for (const late of [0, 0.011, 0.024]) this.#noise(t + late, 0.05, volume, 'bandpass', 1500, 1.2);
  }

  /** A ship in the harbour. */
  horn(t, note, length, volume) {
    const gain = this.#envelope(t, volume, 0.12, length, 0.15, 1);
    const filter = this.ctx.createBiquadFilter();
    filter.frequency.value = 520;
    filter.connect(gain);
    for (const interval of [0, 0.08, 7]) this.#osc('sawtooth', frequency(note + interval), t, t + length + 0.3).connect(filter);
  }

  /** A cork leaving a bottle, and the fizz after it. */
  cork(t, volume) {
    const osc = this.#osc('sine', 300, t, t + 0.2);
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(1100, t + 0.05);
    osc.connect(this.#decay(t, volume, 0.002, 0.08, 0.5));
    this.#noise(t + 0.04, 1.2, volume * 0.2, 'highpass', 5000, 0.6);
  }

  /** A distant firework: a soft thud, then crackling. */
  bang(t, volume) {
    this.#noise(t, 0.35, volume, 'lowpass', 320, 0.6);
    for (let i = 0; i < 7; i++) this.#noise(t + 0.18 + Math.random() * 0.6, 0.012, volume * 0.35, 'highpass', 4200, 0.8);
  }

  flute(t, note, length, volume) {
    const f = frequency(note);
    const gain = this.#envelope(t, volume * 0.75, 0.05, length * 0.95, 0.09, 0.6);
    for (const [type, ratio, level] of [['sine', 1, 0.8], ['triangle', 1, 0.25], ['sine', 2, 0.12]]) {
      const osc = this.#osc(type, f * ratio, t, t + length + 0.2);
      const vibrato = this.#osc('sine', 5.2, t, t + length + 0.2);
      const depth = this.#gain(f * ratio * 0.005);
      vibrato.connect(depth).connect(osc.frequency);
      osc.connect(this.#gain(level)).connect(gain);
    }
    this.#noise(t, length * 0.7, volume * 0.03, 'bandpass', f * 2, 2);
  }

  /** Voices singing "aah": detuned saws through two vowel filters. */
  choir(t, note, length, volume) {
    const gain = this.#envelope(t, volume, 0.12, length, 0.25, 1);
    for (const [frequencyHz, q, level] of [[800, 5, 1], [1150, 6, 0.6], [350, 1, 0.5]]) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequencyHz;
      filter.Q.value = q;
      filter.connect(this.#gain(level)).connect(gain);
      for (const detune of [-9, 2, 8]) {
        const osc = this.#osc('sawtooth', frequency(note), t, t + length + 0.4);
        osc.detune.value = detune;
        osc.connect(filter);
      }
    }
  }

  pad(t, note, length, volume) {
    const gain = this.#envelope(t, volume, 0.35, length, 0.5, 0.8);
    const filter = this.ctx.createBiquadFilter();
    filter.frequency.value = 900;
    filter.connect(gain);
    for (const detune of [-6, 6]) {
      const osc = this.#osc('sawtooth', frequency(note), t, t + length + 0.6);
      osc.detune.value = detune;
      osc.connect(filter);
    }
  }

  bass(t, note, length, volume) {
    const gain = this.#envelope(t, volume, 0.015, length, 0.08, 0.05);
    this.#osc('triangle', frequency(note), t, t + length + 0.2).connect(gain);
    this.#osc('sine', frequency(note) * 2, t, t + length + 0.2).connect(this.#gain(0.3)).connect(gain);
  }

  pluck(t, note, volume) {
    this.#tone(t, 'triangle', frequency(note), volume, 0.003, 0.32, 0.3);
    this.#tone(t, 'sine', frequency(note) * 2, volume * 0.4, 0.002, 0.15, 0.3);
  }

  drum(t, volume) {
    const osc = this.#osc('sine', 130, t, t + 0.4);
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    osc.connect(this.#decay(t, volume, 0.002, 0.3, 0.2));
    this.#noise(t, 0.03, volume * 0.15, 'lowpass', 900, 0.7);
  }

  brush(t, volume) {
    this.#noise(t, 0.1, volume, 'bandpass', 3200, 0.8);
  }

  sleigh(t, volume) {
    this.#noise(t, 0.09, volume, 'highpass', 7500, 1);
    for (const f of [5210, 6370, 7450]) this.#tone(t, 'sine', f, volume * 0.13, 0.002, 0.12, 0.3);
  }

  /** Endless wind. Returns its volume control. */
  wind() {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.6;
    const gusts = this.ctx.createOscillator();
    gusts.frequency.value = 0.11;
    const depth = this.#gain(220);
    gusts.connect(depth).connect(filter.frequency);
    const level = this.#gain(0);
    source.connect(filter).connect(level).connect(this.out);
    source.start();
    gusts.start();
    return level.gain;
  }

  #gain(value) {
    const gain = this.ctx.createGain();
    gain.gain.value = value;
    return gain;
  }

  #osc(type, f, start, stop) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    osc.start(start);
    osc.stop(stop);
    return osc;
  }

  #connect(gain, reverb) {
    gain.connect(this.out);
    if (reverb > 0) gain.connect(this.#gain(reverb)).connect(this.wet);
    return gain;
  }

  /** Struck sounds: quick start, then dying away. */
  #decay(t, volume, attack, decay, reverb) {
    const gain = this.#gain(0);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.setTargetAtTime(0, t + attack, decay / 4);
    return this.#connect(gain, reverb);
  }

  /** Held sounds: swell, hold for the length of the note, let go. */
  #envelope(t, volume, attack, length, release, reverb) {
    const gain = this.#gain(0);
    const hold = Math.max(length, attack);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.setValueAtTime(volume, t + hold);
    gain.gain.linearRampToValueAtTime(0, t + hold + Math.min(release, 0.15));
    return this.#connect(gain, reverb);
  }

  #tone(t, type, f, volume, attack, decay, reverb) {
    this.#osc(type, f, t, t + attack + decay * 1.6).connect(this.#decay(t, volume, attack, decay, reverb));
  }

  #noise(t, length, volume, type, f, q) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    source.connect(filter).connect(this.#decay(t, volume, 0.004, length * 1.5, 0.2));
    source.start(t, Math.random());
    source.stop(t + length * 3);
  }

  #makeNoise(seconds) {
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  #makeImpulse(seconds) {
    const { sampleRate } = this.ctx;
    const buffer = this.ctx.createBuffer(2, sampleRate * seconds, sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    }
    return buffer;
  }
}
