import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, chordNotes, frequency, midi } from '../src/audio/songs.js';
import { QUIET_STEPS, arrangementFor } from '../src/audio/arrangements.js';
import { Band } from '../src/audio/band.js';
import { SECRET_LEVEL, finaleLines, LEVEL_COUNT } from '../src/levels.js';

// Importing songs.js already checks that every bar adds up and has a chord.
test('note names become the right pitches', () => {
  assert.equal(midi('A4'), 69);
  assert.equal(midi('C4'), 60);
  assert.equal(midi('F#4'), 66);
  assert.equal(frequency(69), 440);
  assert.deepEqual(chordNotes('Em'), [52, 55, 59]);
});

test('melodies stay within a singable range', () => {
  for (const [name, { notes }] of Object.entries(SONGS)) {
    const pitches = notes.map((n) => n.note);
    assert.ok(Math.max(...pitches) - Math.min(...pitches) <= 17, name);
  }
});

test('every level has a playable arrangement, and chapters only add parts', () => {
  let previous;
  for (let level = 1; level <= LEVEL_COUNT; level++) {
    const now = arrangementFor(level);
    assert.ok(SONGS[now.song]);
    assert.equal(typeof Band.prototype[now.lead], 'function');
    if (previous?.song === now.song) {
      for (const part of previous.parts) assert.ok(now.parts.has(part));
    }
    previous = now;
  }
});

test('a level with a finale only adds parts on the way there, apart from a quiet moment', () => {
  for (const level of [LEVEL_COUNT, SECRET_LEVEL]) for (let step = 1; step <= finaleLines(level); step++) {
    if (level === SECRET_LEVEL && QUIET_STEPS.includes(step)) continue;
    const last = level === SECRET_LEVEL && QUIET_STEPS.includes(step - 1) ? QUIET_STEPS[0] - 1 : step - 1;
    const [before, now] = [last, step].map((n) => arrangementFor(level, n));
    assert.ok(SONGS[now.song]);
    assert.ok(now.parts.size > before.parts.size || now.bpm > before.bpm);
    for (const part of before.parts) assert.ok(now.parts.has(part));
  }
});
