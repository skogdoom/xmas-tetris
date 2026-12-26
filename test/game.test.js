import test from 'node:test';
import assert from 'node:assert/strict';
import { Bag } from '../src/core/bag.js';
import { PIECE_TYPES, SHAPES, kicks } from '../src/core/pieces.js';
import {
  Game, COLS, ROWS, HIDDEN_ROWS, LOCK_DELAY_MS, MAX_LOCK_RESETS, CLEAR_MS,
} from '../src/core/game.js';
import { firstLevel } from '../src/levels.js';
import { FINALE_SIGNS, NEW_YEAR_SIGNS, newYear } from '../src/finale.js';
import { LAST_LEVEL_LINES, LEVEL_COUNT, SECRET_LEVEL, SECRET_LEVEL_LINES, gravityMs } from '../src/levels.js';

/** Fills the bottom rows except one column, and places a vertical I above the gap. */
function readyToClear(game, rows, gap = 0) {
  for (let y = ROWS - rows; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) game.board[y][x] = x === gap ? null : 'O';
  }
  game.piece = { type: 'I', rotation: 1, x: gap - 2, y: HIDDEN_ROWS };
}

function clearLines(game, rows, gap) {
  readyToClear(game, rows, gap);
  game.hardDrop();
  assert.equal(game.phase, 'clearing');
  game.update(CLEAR_MS);
}

test('each bag of seven holds every piece once', () => {
  const bag = new Bag();
  for (let i = 0; i < 50; i++) {
    const seven = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(seven.sort(), [...PIECE_TYPES].sort());
  }
});

test('peek shows what next returns', () => {
  const bag = new Bag();
  for (let i = 0; i < 20; i++) {
    const [first] = bag.peek(3);
    assert.equal(bag.next(), first);
  }
});

test('all shapes have four cells and kicks for every quarter turn', () => {
  for (const type of PIECE_TYPES) {
    for (let r = 0; r < 4; r++) {
      assert.equal(new Set(SHAPES[type][r].map(String)).size, 4);
      for (const dir of [1, 3]) assert.ok(kicks(type, r, (r + dir) % 4).length >= 1);
    }
  }
});

test('turning back reverses the kicks', () => {
  for (const type of PIECE_TYPES) {
    for (let r = 0; r < 4; r++) {
      const to = (r + 1) % 4;
      const back = kicks(type, r, to).map(([x, y]) => [0 - x, 0 - y]);
      assert.deepEqual(kicks(type, to, r).map(([x, y]) => [x + 0, y + 0]), back);
    }
  }
});

test('pieces spawn centred, leaning left', () => {
  const left = { I: 3, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3 };
  for (const type of PIECE_TYPES) {
    const game = new Game();
    game.held = type;
    game.hold();
    assert.equal(Math.min(...game.cells().map(([x]) => x)), left[type], type);
    assert.ok(game.cells().some(([, y]) => y >= HIDDEN_ROWS), `${type} is visible at once`);
  }
});

test('walls stop movement', () => {
  const game = new Game();
  while (game.move(-1));
  assert.equal(Math.min(...game.cells().map(([x]) => x)), 0);
  while (game.move(1));
  assert.equal(Math.max(...game.cells().map(([x]) => x)), COLS - 1);
});

test('a vertical I against the wall kicks when turned', () => {
  const game = new Game();
  game.piece = { type: 'I', rotation: 1, x: -2, y: 10 };
  assert.ok(game.rotate(1));
  assert.ok(game.cells().every(([x]) => x >= 0));
});

test('a piece falls one row per gravity interval', () => {
  const game = new Game();
  const y = game.piece.y;
  game.update(gravityMs(1) - 1);
  assert.equal(game.piece.y, y);
  game.update(1);
  assert.equal(game.piece.y, y + 1);
});

test('a landed piece locks after the delay, and moving postpones it', () => {
  const game = new Game();
  game.piece.y = game.ghostY;
  game.update(LOCK_DELAY_MS - 1);
  game.move(1);
  game.update(LOCK_DELAY_MS - 1);
  assert.ok(game.board.flat().every((c) => c === null));
  game.update(1);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('a landed piece cannot be kept alive forever', () => {
  const game = new Game();
  game.piece.y = game.ghostY;
  for (let i = 0; i < MAX_LOCK_RESETS + 2; i++) {
    game.move(i % 2 ? 1 : -1);
    game.update(LOCK_DELAY_MS - 1);
  }
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('scores follow line count and level', () => {
  for (const [rows, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
    const game = new Game({ startLevel: 3 });
    readyToClear(game, rows);
    game.hardDrop();
    const before = game.score;
    game.update(CLEAR_MS);
    assert.equal(game.score - before, points * 3);
  }
});

test('rows above a cleared line move down', () => {
  const game = new Game();
  readyToClear(game, 1);
  game.board[ROWS - 2][5] = 'T';
  game.hardDrop();
  game.update(CLEAR_MS);
  assert.equal(game.board[ROWS - 1][5], 'T');
  assert.equal(game.board.length, ROWS);
});

test('levels rise every five lines and extra lines carry over', () => {
  const game = new Game();
  clearLines(game, 4);
  assert.equal(game.level, 1);
  assert.equal(game.linesLeftInLevel, 1);
  clearLines(game, 4);
  assert.equal(game.level, 2);
  assert.equal(game.linesLeftInLevel, 2);
});

test('ten lines on the last level win the game', () => {
  const game = new Game({ startLevel: LEVEL_COUNT });
  for (const [rows, left] of [[4, 6], [4, 2], [1, 1]]) {
    clearLines(game, rows);
    assert.equal(game.phase, 'falling');
    assert.equal(game.level, LEVEL_COUNT);
    assert.equal(game.linesLeftInLevel, left);
  }
  clearLines(game, 1, 1); // another column, as the last piece still stands in the first
  assert.equal(game.phase, 'won');
  assert.equal(game.level, LEVEL_COUNT);
});

test('skipping a level lands at the start of the next one', () => {
  const game = new Game({ startLevel: LEVEL_COUNT - 1 });
  game.skipLevel();
  assert.equal(game.level, LEVEL_COUNT);
  assert.equal(game.linesLeftInLevel, LAST_LEVEL_LINES);
});

test('the last level counts up to the finale, one step a line', () => {
  const game = new Game({ startLevel: LEVEL_COUNT });
  const steps = [game.finaleStep];
  for (let i = 0; i < LAST_LEVEL_LINES; i++) {
    assert.equal(game.phase, 'falling');
    game.skipLevel();
    steps.push(game.finaleStep);
  }
  assert.deepEqual(steps, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(game.phase, 'won');
  assert.equal(game.level, LEVEL_COUNT);
  assert.equal(new Game({ startLevel: LEVEL_COUNT - 1 }).finaleStep, 0);
});

test('hold swaps once per piece', () => {
  const game = new Game();
  const first = game.piece.type;
  assert.ok(game.hold());
  assert.equal(game.held, first);
  assert.equal(game.hold(), false);
  game.hardDrop();
  assert.ok(game.hold());
  assert.equal(game.piece.type, first);
});

test('stacking to the top ends the game', () => {
  const game = new Game();
  for (let i = 0; i < 30 && game.phase !== 'over'; i++) game.hardDrop();
  assert.equal(game.phase, 'over');
  assert.equal(game.move(1), false);
});

test('speed goes from 1000 to 150 ms and always rises', () => {
  assert.equal(gravityMs(1), 1000);
  assert.ok(Math.abs(gravityMs(LEVEL_COUNT) - 150) < 1e-9);
  for (let l = 2; l <= LEVEL_COUNT; l++) assert.ok(gravityMs(l) < gravityMs(l - 1));
});

test('random play never breaks the board', () => {
  for (let run = 0; run < 40; run++) {
    const game = new Game({ startLevel: 1 + (run % LEVEL_COUNT) });
    for (let i = 0; i < 4000 && !['over', 'won'].includes(game.phase); i++) {
      const pick = Math.floor(Math.random() * 7);
      if (pick === 0) game.move(-1);
      if (pick === 1) game.move(1);
      if (pick === 2) game.rotate(1);
      if (pick === 3) game.rotate(-1);
      if (pick === 4 && Math.random() < 0.2) game.hardDrop();
      if (pick === 5) game.hold();
      game.softDrop = pick === 6;
      game.update(Math.random() * 100);
      assert.equal(game.board.length, ROWS);
      if (game.phase === 'falling') {
        for (const [x, y] of game.cells()) assert.equal(game.board[y][x], null);
      }
    }
  }
});

test('every line before the finale has a sign that fits', () => {
  assert.equal(FINALE_SIGNS.length, LAST_LEVEL_LINES - 1);
  for (const line of FINALE_SIGNS.flat()) assert.ok(line.length <= 9, line);
});

test('the secret level needs 25 lines, speeds up, and is won at midnight', () => {
  const game = new Game({ startLevel: SECRET_LEVEL });
  assert.equal(game.linesLeftInLevel, 25);
  assert.ok(gravityMs(SECRET_LEVEL, 24) < gravityMs(SECRET_LEVEL) && gravityMs(SECRET_LEVEL) <= gravityMs(LEVEL_COUNT) + 1e-9);
  for (const left of [21, 17, 13, 9, 5, 1]) {
    clearLines(game, 4);
    assert.deepEqual([game.linesLeftInLevel, game.level, game.phase], [left, SECRET_LEVEL, 'falling']);
    assert.equal(game.finaleStep, SECRET_LEVEL_LINES - left);
  }
  clearLines(game, 1);
  assert.equal(game.phase, 'won');
});

test('the ordinary game still ends at level 24, never at the secret one', () => {
  const game = new Game({ startLevel: 1 });
  for (let i = 0; i < 200 && game.phase === 'falling'; i++) game.skipLevel();
  assert.deepEqual([game.phase, game.level], ['won', LEVEL_COUNT]);
});

test('each minute before midnight has a sign that fits', () => {
  assert.equal(NEW_YEAR_SIGNS.length, SECRET_LEVEL_LINES - 1);
  assert.equal(NEW_YEAR_SIGNS[0][0], '23:36');
  assert.equal(NEW_YEAR_SIGNS.at(-1)[0], '23:59');
  for (const line of NEW_YEAR_SIGNS.flat()) assert.ok(line.length <= 9, line);
});

test('the greeting is for the right year on both sides of midnight', () => {
  assert.equal(newYear(new Date(2026, 11, 31, 23, 59)), 2027);
  assert.equal(newYear(new Date(2027, 0, 1, 0, 1)), 2027);
});

test('a game starts with the New Year level on 31 December only', () => {
  for (let day = 1; day <= 366; day++) {
    const date = new Date(2028, 0, day, day % 24, 59);
    const isEve = date.getMonth() === 11 && date.getDate() === 31;
    assert.equal(firstLevel(date), isEve ? SECRET_LEVEL : 1, String(date));
  }
  assert.equal(firstLevel(new Date(2026, 11, 31, 0, 0, 0)), SECRET_LEVEL);
  assert.equal(firstLevel(new Date(2026, 11, 31, 23, 59, 59)), SECRET_LEVEL);
  assert.equal(firstLevel(new Date(2027, 0, 1, 0, 0, 0)), 1);
  assert.equal(firstLevel(new Date(2027, 0, 31, 12)), 1);
});
