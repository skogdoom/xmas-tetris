import test from 'node:test';
import assert from 'node:assert/strict';
import { Parade } from '../src/render/parade.js';

const WIDTH = 480;
// Out of sight on either side of these: the first reindeer reaches 156 ahead of the sleigh.
const LEFT = -156;
const RIGHT = WIDTH + 50;

/** Flies for a while and checks every step. Returns how often both were in the sky. */
function fly(parade, seconds) {
  let both = 0;
  let before = parade.positions;
  for (let i = 0; i < seconds * 20; i++) {
    parade.update(50);
    const now = parade.positions;
    now.forEach((p, who) => {
      const was = before[who];
      const name = ['sleigh', 'Odin'][who];
      if (p && was && p.x >= was.x) assert.ok(p.x - was.x <= 3 && Math.abs(p.y - was.y) <= 3, `${name} jumped`);
      else if (p) assert.ok(p.x <= LEFT, `${name} appeared in the middle, at ${p.x}`);
      if (was && (!p || p.x < was.x)) assert.ok(was.x >= RIGHT, `${name} vanished in the middle, at ${was.x}`);
    });
    if (now[0] && now[1]) {
      both++;
      assert.ok(Math.abs(now[0].x - now[1].x) > 200, 'too close');
    }
    before = now;
  }
  return both;
}

test('Santa and Odin take turns without jumping', () => {
  assert.equal(fly(new Parade(WIDTH), 90), 0);
});

test('they can start to fly together at any moment, without swapping places', () => {
  for (let start = 0; start < 38; start += 1.7) {
    const parade = new Parade(WIDTH);
    fly(parade, start);
    parade.together = true;
    assert.ok(fly(parade, 60) > 45 * 20, `both are up most of the time, starting at ${start}`);
  }
});
