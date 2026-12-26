import { Bag } from './bag.js';
import { SHAPES, kicks } from './pieces.js';
import { LEVEL_COUNT, LINES_PER_LEVEL, finaleLines, gravityMs, linesToFinish } from '../levels.js';

export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 4;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const CLEAR_MS = 300;
export const SOFT_DROP_MS = 40;
const SPAWN_X = 3;
const LINE_SCORES = [0, 100, 300, 500, 800];

/**
 * The rules of the game. Knows nothing about drawing, sound or keys.
 * phase: 'falling' | 'clearing' | 'over' | 'won'
 */
export class Game {
  constructor({ random = Math.random, startLevel = 1 } = {}) {
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.bag = new Bag(random);
    this.lines = (startLevel - 1) * LINES_PER_LEVEL;
    this.level = startLevel;
    this.score = 0;
    this.held = null;
    this.canHold = true;
    this.softDrop = false;
    this.clearingRows = [];
    this.clearTimer = 0;
    this.events = [];
    this.phase = 'falling';
    this.#spawn(this.bag.next());
  }

  /** Returns and empties the list of things that happened, for sound and effects. */
  drainEvents() {
    return this.events.splice(0);
  }

  get linesLeftInLevel() {
    return Math.max(0, linesToFinish(this.level) - this.lines);
  }

  /** Lines removed so far on a level that ends with a finale. Always 0 on the others. */
  get finaleStep() {
    const lines = finaleLines(this.level);
    return lines ? lines - this.linesLeftInLevel : 0;
  }

  get nextPieces() {
    return this.bag.peek(3);
  }

  cells(piece = this.piece) {
    return SHAPES[piece.type][piece.rotation].map(([x, y]) => [x + piece.x, y + piece.y]);
  }

  /** The row the piece would land on. */
  get ghostY() {
    let y = this.piece.y;
    while (this.#fits({ ...this.piece, y: y + 1 })) y++;
    return y;
  }

  update(ms) {
    if (this.phase === 'clearing') {
      this.clearTimer -= ms;
      if (this.clearTimer <= 0) this.#finishClear();
      return;
    }
    if (this.phase !== 'falling') return;

    if (this.#grounded()) {
      this.fallTimer = 0;
      this.lockTimer += ms;
      if (this.lockTimer >= LOCK_DELAY_MS) this.#lock();
      return;
    }

    const gravity = gravityMs(this.level, this.finaleStep);
    const interval = this.softDrop ? Math.min(SOFT_DROP_MS, gravity) : gravity;
    this.fallTimer += ms;
    while (this.fallTimer >= interval && !this.#grounded()) {
      this.fallTimer -= interval;
      this.#fallOne();
      if (this.softDrop) this.score += 1;
    }
  }

  move(dx) {
    if (this.phase !== 'falling') return false;
    const moved = { ...this.piece, x: this.piece.x + dx };
    if (!this.#fits(moved)) return false;
    this.#shift(moved);
    this.events.push({ type: 'move' });
    return true;
  }

  /** dir: 1 clockwise, -1 counter-clockwise */
  rotate(dir) {
    if (this.phase !== 'falling') return false;
    const from = this.piece.rotation;
    const rotation = (from + dir + 4) % 4;
    for (const [dx, dy] of kicks(this.piece.type, from, rotation)) {
      const turned = { ...this.piece, rotation, x: this.piece.x + dx, y: this.piece.y - dy };
      if (this.#fits(turned)) {
        this.#shift(turned);
        this.events.push({ type: 'rotate' });
        return true;
      }
    }
    return false;
  }

  hardDrop() {
    if (this.phase !== 'falling') return;
    const y = this.ghostY;
    this.score += (y - this.piece.y) * 2;
    this.piece.y = y;
    this.events.push({ type: 'hardDrop' });
    this.#lock();
  }

  hold() {
    if (this.phase !== 'falling' || !this.canHold) return false;
    const incoming = this.held ?? this.bag.next();
    this.held = this.piece.type;
    this.events.push({ type: 'hold' });
    this.#spawn(incoming);
    this.canHold = false;
    return true;
  }

  /** Testing aid: jumps to the next level, keeping the board. On a level with a finale it counts one line. */
  skipLevel() {
    if (this.phase !== 'falling') return;
    if (finaleLines(this.level)) {
      this.lines++;
      if (this.linesLeftInLevel === 0) this.#win();
      return;
    }
    this.lines = this.level * LINES_PER_LEVEL;
    this.level++;
    this.events.push({ type: 'levelUp', level: this.level });
  }

  #fits(piece) {
    return this.cells(piece).every(
      ([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !this.board[y][x],
    );
  }

  #grounded() {
    return !this.#fits({ ...this.piece, y: this.piece.y + 1 });
  }

  #shift(piece) {
    this.piece = piece;
    // Moving a landed piece buys time, but only a limited number of times.
    if (this.lockTimer > 0 && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
    this.#trackLowest();
  }

  #trackLowest() {
    if (this.piece.y > this.lowestY) {
      this.lowestY = this.piece.y;
      this.lockTimer = 0;
      this.lockResets = 0;
    }
  }

  #fallOne() {
    this.piece.y++;
    this.#trackLowest();
  }

  #spawn(type) {
    this.piece = { type, rotation: 0, x: SPAWN_X, y: HIDDEN_ROWS - 2 };
    this.canHold = true;
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = this.piece.y;
    if (!this.#fits(this.piece)) {
      this.#gameOver();
      return;
    }
    this.phase = 'falling';
    // Step into view straight away, so the player can see the new piece.
    if (!this.#grounded()) this.#fallOne();
  }

  #lock() {
    const cells = this.cells();
    for (const [x, y] of cells) this.board[y][x] = this.piece.type;
    this.events.push({ type: 'lock' });

    // Clear lines before checking the top, so a last-second clear can save you.
    const full = this.board.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
    if (full.length > 0) {
      this.clearingRows = full;
      this.clearTimer = CLEAR_MS;
      this.phase = 'clearing';
      this.events.push({ type: 'clear', rows: full });
    } else if (cells.every(([, y]) => y < HIDDEN_ROWS)) {
      this.#gameOver();
    } else {
      this.#spawn(this.bag.next());
    }
  }

  #finishClear() {
    const count = this.clearingRows.length;
    const kept = this.board.filter((_, y) => !this.clearingRows.includes(y));
    const empty = Array.from({ length: count }, () => Array(COLS).fill(null));
    this.board = [...empty, ...kept];
    this.clearingRows = [];
    this.score += LINE_SCORES[count] * this.level;
    this.lines += count;

    const level = Math.min(LEVEL_COUNT, Math.floor(this.lines / LINES_PER_LEVEL) + 1);
    if (finaleLines(this.level)) {
      if (this.linesLeftInLevel === 0) {
        this.#win();
        return;
      }
    } else if (level > this.level) {
      this.level = level;
      this.events.push({ type: 'levelUp', level });
    }
    this.#spawn(this.bag.next());
  }

  #win() {
    this.phase = 'won';
    this.events.push({ type: 'won' });
  }

  #gameOver() {
    this.phase = 'over';
    this.events.push({ type: 'over' });
  }
}
