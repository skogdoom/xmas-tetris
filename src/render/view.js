import { Container, Graphics, Sprite, Texture } from '../../vendor/pixi.min.mjs';
import { COLS, VISIBLE_ROWS, HIDDEN_ROWS } from '../core/game.js';
import { SHAPES } from '../core/pieces.js';
import { LEVEL_COUNT } from '../levels.js';
import { BLOCK, createBlockTextures } from './blocks.js';
import { PixelText } from './font.js';

export const WIDTH = 480;
export const HEIGHT = 270;

const BOARD_W = COLS * BLOCK;
const BOARD_H = VISIBLE_ROWS * BLOCK;
const BOARD_X = (WIDTH - BOARD_W) / 2;
const BOARD_Y = (HEIGHT - BOARD_H) / 2;
const LEFT_X = BOARD_X - 70;
const RIGHT_X = BOARD_X + BOARD_W + 12;
const PANEL_W = 58;

const DIM = 0x8c9ac4;
const GOLD = 0xf2c13d;
const LEVEL_UP_MS = 1500;

/** Draws a Game. Holds no rules: everything shown is read from the game each frame. */
export class View {
  #textures = createBlockTextures();
  #cells = [];
  #levelUpTimer = 0;

  constructor(stage) {
    this.#drawFrames(stage);

    const grid = stage.addChild(new Container());
    grid.position.set(BOARD_X, BOARD_Y);
    for (let i = 0; i < COLS * VISIBLE_ROWS; i++) {
      const sprite = grid.addChild(new Sprite(Texture.WHITE));
      sprite.position.set((i % COLS) * BLOCK, Math.floor(i / COLS) * BLOCK);
      sprite.setSize(BLOCK);
      this.#cells.push(sprite);
    }

    this.hold = stage.addChild(new Container());
    this.hold.position.set(LEFT_X, BOARD_Y + 14);
    this.next = [0, 1, 2].map((i) => {
      const slot = stage.addChild(new Container());
      slot.position.set(RIGHT_X, BOARD_Y + 14 + i * 34);
      return slot;
    });

    const label = (text, y) => stage.addChild(new PixelText({ text, x: LEFT_X, y, color: DIM }));
    const value = (y) => stage.addChild(new PixelText({ x: LEFT_X, y }));
    label('Level', 90);
    this.level = value(100);
    label('To go', 118);
    this.toGo = value(128);
    label('Score', 146);
    this.score = value(156);
    label('Best', 174);
    this.best = value(184);
    this.practice = stage.addChild(
      new PixelText({ text: 'Practice', x: LEFT_X, y: 206, color: GOLD }),
    );

    this.levelUp = stage.addChild(
      new PixelText({ x: RIGHT_X, y: 150, color: GOLD }),
    );
    this.overlay = stage.addChild(new Container());
  }

  showLevelUp(level) {
    this.levelUp.setText(`Level ${level}!`);
    this.#levelUpTimer = LEVEL_UP_MS;
  }

  clearLevelUp() {
    this.#levelUpTimer = 0;
  }

  /** lines: [{ text, color?, size?, gap? }], centred over the board. Empty hides it. */
  setOverlay(lines, backdropWidth = BOARD_W) {
    for (const child of this.overlay.removeChildren()) child.destroy({ children: true });
    if (lines.length === 0) return;
    this.overlay.addChild(
      new Graphics()
        .rect((WIDTH - backdropWidth) / 2, BOARD_Y, backdropWidth, BOARD_H)
        .fill({ color: 0x05070f, alpha: 0.88 }),
    );
    const height = ({ size = 1, gap = 8 }) => 7 * size + gap;
    let y = Math.floor((HEIGHT - lines.reduce((sum, line) => sum + height(line), 0)) / 2);
    for (const line of lines) {
      this.overlay.addChild(new PixelText({ ...line, x: WIDTH / 2, y, align: 'center' }));
      y += height(line);
    }
  }

  update(game, { ms, highScore, practice, hidePieces }) {
    this.#drawBoard(game, hidePieces);
    this.#drawPreview(this.hold, hidePieces ? null : game.held, game.canHold ? 1 : 0.35);
    game.nextPieces.forEach((type, i) => this.#drawPreview(this.next[i], hidePieces ? null : type));

    this.level.setText(`${game.level}/${LEVEL_COUNT}`);
    this.toGo.setText(game.linesLeftInLevel);
    this.score.setText(game.score);
    this.best.setText(highScore);
    this.practice.visible = practice;

    this.#levelUpTimer = Math.max(0, this.#levelUpTimer - ms);
    this.levelUp.visible = this.#levelUpTimer > 0;
  }

  #drawBoard(game, hidePieces) {
    for (const sprite of this.#cells) sprite.visible = false;
    if (hidePieces) return;

    const put = (x, y, texture, alpha = 1) => {
      const row = y - HIDDEN_ROWS;
      if (row < 0) return;
      const sprite = this.#cells[row * COLS + x];
      sprite.texture = texture;
      sprite.setSize(BLOCK);
      sprite.alpha = alpha;
      sprite.visible = true;
    };

    game.board.forEach((row, y) => {
      const clearing = game.clearingRows.includes(y);
      row.forEach((type, x) => {
        if (type) put(x, y, clearing ? Texture.WHITE : this.#textures.solid[type]);
      });
    });

    if (game.phase === 'falling') {
      const { type } = game.piece;
      const ghost = game.cells({ ...game.piece, y: game.ghostY });
      for (const [x, y] of ghost) put(x, y, this.#textures.ghost[type], 0.55);
      for (const [x, y] of game.cells()) put(x, y, this.#textures.solid[type]);
    }
  }

  #drawPreview(slot, type, alpha = 1) {
    slot.alpha = alpha;
    if (slot.pieceType === type) return;
    slot.pieceType = type;
    for (const child of slot.removeChildren()) child.destroy();
    if (!type) return;
    const cells = SHAPES[type][0];
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const width = (Math.max(...xs) - Math.min(...xs) + 1) * BLOCK;
    const height = (Math.max(...ys) - Math.min(...ys) + 1) * BLOCK;
    for (const [x, y] of cells) {
      const sprite = slot.addChild(new Sprite(this.#textures.solid[type]));
      sprite.position.set(
        (PANEL_W - width) / 2 + (x - Math.min(...xs)) * BLOCK,
        (32 - height) / 2 + (y - Math.min(...ys)) * BLOCK,
      );
    }
  }

  #drawFrames(stage) {
    const g = stage.addChild(new Graphics());
    const panel = (x, y, w, h) =>
      g.rect(x - 2, y - 2, w + 4, h + 4).fill(0x3d4b7a).rect(x, y, w, h).fill(0x0a0e1f);
    panel(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
    for (let x = 1; x < COLS; x++) g.rect(BOARD_X + x * BLOCK, BOARD_Y, 1, BOARD_H).fill(0x121831);
    for (let y = 1; y < VISIBLE_ROWS; y++) g.rect(BOARD_X, BOARD_Y + y * BLOCK, BOARD_W, 1).fill(0x121831);
    panel(LEFT_X, BOARD_Y + 14, PANEL_W, 32);
    panel(RIGHT_X, BOARD_Y + 14, PANEL_W, 100);
    stage.addChild(new PixelText({ text: 'Hold', x: LEFT_X, y: BOARD_Y, color: DIM }));
    stage.addChild(new PixelText({ text: 'Next', x: RIGHT_X, y: BOARD_Y, color: DIM }));
  }
}
