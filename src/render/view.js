import { Container, Graphics, Sprite, Texture } from '../../vendor/pixi.min.mjs';
import { COLS, VISIBLE_ROWS, HIDDEN_ROWS } from '../core/game.js';
import { SHAPES } from '../core/pieces.js';
import { LEVEL_COUNT, LEVEL_NAMES } from '../levels.js';
import { BLOCK, createBlockTextures } from './blocks.js';
import { Particles } from './effects.js';
import { PixelText } from './font.js';
import { logoTexture } from './logo.js';
import { seededRandom } from './pixels.js';
import { Scenery } from './scenery.js';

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
const LEVEL_UP_MS = 4000;
const STATS_Y = 86;
const TOAST_Y = 146;

/** Draws a Game. Holds no rules: everything shown is read from the game each frame. */
export class View {
  #textures = createBlockTextures();
  #cells = [];
  #levelUpTimer = 0;
  #lightTime = 0;

  constructor(root) {
    this.scenery = root.addChild(new Scenery(WIDTH, HEIGHT));
    this.fireworks = root.addChild(new Particles());
    this.hud = root.addChild(new Container());
    const stage = this.hud;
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
      slot.position.set(RIGHT_X, BOARD_Y + 13 + i * 33);
      return slot;
    });

    const label = (text, y) => stage.addChild(new PixelText({ text, x: LEFT_X + 5, y, color: DIM }));
    const value = (y) => stage.addChild(new PixelText({ x: LEFT_X + 5, y }));
    label('Level', 90);
    this.level = value(100);
    label('To go', 118);
    this.toGo = value(128);
    label('Score', 146);
    this.score = value(156);
    label('Best', 174);
    this.best = value(184);
    this.practice = stage.addChild(
      new PixelText({ text: 'Practice', x: LEFT_X + 5, y: 199, color: GOLD }),
    );

    this.toast = stage.addChild(new Container());
    this.toast.position.set(RIGHT_X, TOAST_Y);
    this.toast.addChild(panel(new Graphics(), 0, 0, PANEL_W, 42));
    this.toastLines = [6, 18, 28].map((y, i) =>
      this.toast.addChild(new PixelText({ x: PANEL_W / 2, y, align: 'center', color: i ? 0xffffff : GOLD })));
    this.muted = root.addChild(new PixelText({ text: 'Muted', x: WIDTH - 6, y: HEIGHT - 12, align: 'right', color: GOLD }));
    this.puffs = stage.addChild(new Particles());
    this.overlay = root.addChild(new Container());
    this.logo = root.addChild(new Sprite(logoTexture('X-TRIS')));
    this.logo.position.set(Math.round((WIDTH - this.logo.width) / 2) + 3, 28);
  }

  /** Announces a level and moves the scenery on to it. */
  showLevel(level, instant = false) {
    this.scenery.setLevel(level, instant);
    [`Level ${level}`, ...LEVEL_NAMES[level - 1]].forEach((text, i) => this.toastLines[i].setText(text));
    this.#levelUpTimer = LEVEL_UP_MS;
    // The frame gathers ice on level 2 and snow from level 3.
    const indoors = level >= 17 && level <= 20; // the workshop
    this.icicles.visible = level >= 2 && !indoors;
    this.snowCaps.visible = level >= 3 && !indoors;
    this.fairyLights.visible = level >= 14;
  }

  /** The title shows the scene of the given level behind the logo. */
  showTitle(level) {
    this.scenery.setLevel(level, true);
    this.hud.visible = false;
    this.logo.visible = true;
  }

  /** Snow flies from cleared rows. */
  showClear(rows) {
    for (const row of rows) {
      if (row >= HIDDEN_ROWS) this.puffs.snowBurst(BOARD_X, BOARD_Y + (row - HIDDEN_ROWS) * BLOCK, BOARD_W, BLOCK);
    }
  }

  showGame() {
    this.logo.visible = false;
    this.fireworks.clear();
    this.puffs.clear();
    this.hud.visible = true;
  }

  /** lines: [{ text, color?, size?, gap? }], centred over the board. Empty hides it. */
  setOverlay(lines, { width = BOARD_W, height = BOARD_H, alpha = 0.88, y: top = (HEIGHT - height) / 2 } = {}) {
    for (const child of this.overlay.removeChildren()) child.destroy({ children: true });
    if (lines.length === 0) return;
    this.overlay.addChild(
      new Graphics()
        .rect((WIDTH - width) / 2, top, width, height)
        .fill({ color: 0x05070f, alpha }),
    );
    const lineHeight = ({ size = 1, gap = 8 }) => 7 * size + gap;
    let y = Math.floor(top + (height - lines.reduce((sum, line) => sum + lineHeight(line), 0)) / 2);
    for (const line of lines) {
      this.overlay.addChild(new PixelText({ ...line, x: WIDTH / 2, y, align: 'center' }));
      y += lineHeight(line);
    }
  }

  update(game, { ms, highScore, practice, hidePieces, muted }) {
    this.#drawBoard(game, hidePieces);
    this.#drawPreview(this.hold, hidePieces ? null : game.held, game.canHold ? 1 : 0.35);
    game.nextPieces.forEach((type, i) => this.#drawPreview(this.next[i], hidePieces ? null : type));

    this.level.setText(`${game.level}/${LEVEL_COUNT}`);
    this.toGo.setText(game.linesLeftInLevel);
    this.score.setText(game.score);
    this.best.setText(highScore);
    this.practice.visible = practice;
    this.muted.visible = muted;

    this.#levelUpTimer = Math.max(0, this.#levelUpTimer - ms);
    this.toast.visible = this.#levelUpTimer > 0;
    this.scenery.update(ms);
    this.puffs.update(ms);
    this.fireworks.update(ms);
    if (game.phase === 'won' && Math.random() < ms / 450) {
      const left = Math.random() < 0.4;
      this.fireworks.firework(left ? 15 + Math.random() * 90 : 315 + Math.random() * 150, 20 + Math.random() * 110);
    }
    this.#lightTime += ms;
    for (const bulb of this.fairyLights.children) {
      bulb.alpha = (bulb.group + Math.floor(this.#lightTime / 500)) % 4 === 0 ? 0.3 : 1;
    }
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
    panel(g, BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
    for (let x = 1; x < COLS; x++) g.rect(BOARD_X + x * BLOCK, BOARD_Y, 1, BOARD_H).fill(0x121831);
    for (let y = 1; y < VISIBLE_ROWS; y++) g.rect(BOARD_X, BOARD_Y + y * BLOCK, BOARD_W, 1).fill(0x121831);
    panel(g, LEFT_X, BOARD_Y, PANEL_W, 46);
    panel(g, LEFT_X, STATS_Y, PANEL_W, 125);
    panel(g, RIGHT_X, BOARD_Y, PANEL_W, 114);
    stage.addChild(new PixelText({ text: 'Hold', x: LEFT_X + 5, y: BOARD_Y + 4, color: DIM }));
    stage.addChild(new PixelText({ text: 'Next', x: RIGHT_X + 5, y: BOARD_Y + 4, color: DIM }));

    const tops = [
      [BOARD_X, BOARD_Y, BOARD_W], [LEFT_X, BOARD_Y, PANEL_W],
      [LEFT_X, STATS_Y, PANEL_W], [RIGHT_X, BOARD_Y, PANEL_W],
    ];
    const bottoms = [[LEFT_X, BOARD_Y + 48, PANEL_W], [RIGHT_X, BOARD_Y + 116, PANEL_W]];
    this.snowCaps = stage.addChild(drawSnowCaps(tops));
    this.icicles = stage.addChild(drawIcicles(bottoms));
    this.fairyLights = stage.addChild(createFairyLights(tops));
  }
}

function panel(g, x, y, w, h) {
  return g.rect(x - 2, y - 2, w + 4, h + 4).fill(0x3d4b7a).rect(x, y, w, h).fill(0x0a0e1f);
}

/** Uneven snow lying on the top edge of each frame. */
function drawSnowCaps(edges) {
  const g = new Graphics();
  const random = seededRandom(77);
  for (const [x, y, w] of edges) {
    for (let i = -3; i < w + 3; i++) {
      const fromEnd = Math.min(i + 3, w + 2 - i);
      const h = Math.round(Math.min(fromEnd * 0.8 + 1, 4 + Math.sin((i + x) / 9) * 1.2));
      const drip = random() < 0.2 ? 2 : random() < 0.4 ? 1 : 0;
      g.rect(x + i, y - 2 - h, 1, h + 1 + drip).fill(0xeef5ff);
      g.rect(x + i, y - 2 + drip, 1, 1).fill(0xa9c0e4);
    }
  }
  return g;
}

function drawIcicles(edges) {
  const g = new Graphics();
  const random = seededRandom(78);
  for (const [x, y, w] of edges) {
    for (let i = 0; i < w; i += 2 + Math.floor(random() * 4)) {
      const h = 2 + Math.floor(random() * 6);
      g.rect(x + i, y, 2, Math.ceil(h / 2)).fill(0xa9d4ee);
      g.rect(x + i, y, 1, h).fill(0xdff3ff);
    }
  }
  return g;
}

/** Coloured bulbs set along the top edge of each frame. */
function createFairyLights(edges) {
  const lights = new Container();
  for (const [x, y, w] of edges) {
    for (let i = 0; i * 8 + 4 < w; i++) {
      const bulb = lights.addChild(new Sprite(Texture.WHITE));
      bulb.setSize(3, 2);
      bulb.tint = [0xff6a5c, 0xffd35a, 0x7fe08a, 0x8fc7ff][i % 4];
      bulb.group = i % 4;
      bulb.position.set(x + 3 + i * 8, y - 2);
    }
  }
  return lights;
}
