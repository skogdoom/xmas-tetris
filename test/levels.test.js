import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_COUNT, LEVEL_NAMES, chapterOf } from '../src/levels.js';

test('every level has a name that fits its panel', () => {
  assert.equal(LEVEL_NAMES.length, LEVEL_COUNT);
  for (const lines of LEVEL_NAMES) {
    assert.equal(lines.length, 2);
    for (const line of lines) assert.ok(line.length <= 9, line);
  }
});

test('levels are split into six chapters of four', () => {
  assert.deepEqual(chapterOf(1), { chapter: 0, step: 1 });
  assert.deepEqual(chapterOf(4), { chapter: 0, step: 4 });
  assert.deepEqual(chapterOf(5), { chapter: 1, step: 1 });
  assert.deepEqual(chapterOf(24), { chapter: 5, step: 4 });
});
