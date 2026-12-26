import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { finaleOf, progress } from '../finale.js';
import { COLS, VISIBLE_ROWS, HIDDEN_ROWS } from '../core/game.js';
import { SHAPES } from '../core/pieces.js';
import { LEVEL_COUNT, SECRET_LEVEL, finaleLines, levelName } from '../levels.js';
import { BLOCK, createBlockTextures } from './blocks.js';
import { Particles } from './effects.js';
import { Finale } from './finale.js';
import { PixelText } from './font.js';
import { BOARD_H, BOARD_W, PANEL_W, SCENE_H, SCENE_W } from './layout.js';
import { logoTexture } from './logo.js';
import { seededRandom } from './pixels.js';
import { Scenery } from './scenery.js';

const DIM = 0x8c9ac4;
const GOLD = 0xf2c13d;
const LEVEL_UP_MS = 4000;
const TOAST_H = 42;
const PAN_MS = 52000; // there and back again

/** Draws a Game. Holds no rules: everything shown is read from the game each frame. */
export class View {
  #textures = createBlockTextures();
  #cells = [];
  #levelUpTimer = 0;
  #lightTime = 0;
  #panTime = 0;
  #level = 1;
  #sign = [];
  #finaleStep = 0;

  constructor(root) {
    this.sky = root.addChild(new Sprite(Texture.WHITE));
    this.world = root.addChild(new Container());
    this.scenery = this.world.addChild(new Scenery(SCENE_W, SCENE_H));
    this.fireworks = this.world.addChild(new Particles());
    this.fireworks.onFlash = (x, y, color) => this.scenery.flash(x, y, color);
    this.curtains = root.addChild(new Graphics());
    this.finale = new Finale(this.fireworks);
    root.addChild(this.finale.shade);
    this.hud = root.addChild(new Container());
    this.muted = root.addChild(new PixelText({ text: 'Muted', align: 'right', color: GOLD }));
    this.overlay = root.addChild(new Container());
    this.logo = root.addChild(new Sprite());
    root.addChild(this.finale.front);
  }

  /** Builds the panels for a layout. Can be called again when the screen changes. */
  setLayout(layout) {
    this.layout = layout;
    const { width, height, board, hold, next, stats, toast, world, title } = layout;
    this.sky.setSize(width, height);
    this.world.position.set(world.x, world.y);
    this.curtains.clear();
    if (world.x > 0) {
      this.curtains.rect(0, 0, world.x, height).rect(world.x + SCENE_W, 0, width - world.x - SCENE_W, height).fill(0x05070f);
    }
    this.muted.position.set(width - 6, height - 12);
    if (this.logo.texture !== Texture.EMPTY) this.logo.texture.destroy(true);
    this.logo.texture = logoTexture('X-TRIS', title.logoScale);
    this.logo.position.set(Math.round((width - this.logo.texture.width) / 2) + title.logoScale / 2, title.logoY);

    for (const child of this.hud.removeChildren()) child.destroy({ children: true });
    const stage = this.hud;
    this.#drawFrames(stage);

    const grid = stage.addChild(new Container());
    grid.position.set(board.x, board.y);
    this.#cells = Array.from({ length: COLS * VISIBLE_ROWS }, (_, i) => {
      const sprite = grid.addChild(new Sprite(Texture.WHITE));
      sprite.position.set((i % COLS) * BLOCK, Math.floor(i / COLS) * BLOCK);
      sprite.setSize(BLOCK);
      return sprite;
    });

    this.hold = stage.addChild(new Container());
    this.hold.position.set(hold.x, hold.y + 14);
    this.next = [0, 1, 2].map((i) => {
      const slot = stage.addChild(new Container());
      slot.position.set(next.x, next.y + next.pitch / 2 - 3 + i * next.pitch);
      return slot;
    });

    const row = (text, i) => {
      const y = stats.y + 4 + i * stats.pitch;
      stage.addChild(new PixelText({ text, x: stats.x + 5, y, color: DIM }));
      return stage.addChild(new PixelText({ x: stats.x + 5, y: y + stats.valueY }));
    };
    this.level = row('Level', 0);
    this.toGo = row('To go', 1);
    this.score = row('Score', 2);
    this.best = stats.best ? row('Best', 3) : null;
    this.practice = stats.best
      ? stage.addChild(new PixelText({ text: 'Practice', x: stats.x + 5, y: stats.y + 113, color: GOLD }))
      : null;

    this.toast = stage.addChild(new Container());
    this.toast.position.set(toast.x, toast.y);
    this.toast.addChild(panel(new Graphics(), 0, 0, PANEL_W, TOAST_H));
    this.toastLines = [6, 18, 28].map((y, i) =>
      this.toast.addChild(new PixelText({ x: PANEL_W / 2, y, align: 'center', color: i ? 0xffffff : GOLD })));
    this.puffs = stage.addChild(new Particles());
    this.finale.setLayout(layout);
    this.#dressForLevel();
  }

  /** Signs and frame decorations for the current level. */
  #dressForLevel() {
    const level = this.#level;
    this.#sign.forEach((text, i) => this.toastLines[i].setText(text));
    // The frame gathers ice on level 2 and snow from level 3.
    const indoors = level >= 17 && level <= 20; // the workshop
    this.icicles.visible = level >= 2 && !indoors;
    this.snowCaps.visible = level >= 3 && !indoors;
    this.fairyLights.visible = level >= 14;
  }

  /** Announces a level and moves the scenery on to it. */
  showLevel(level, instant = false) {
    this.scenery.setLevel(level, instant);
    this.#levelUpTimer = LEVEL_UP_MS;
    this.#level = level;
    this.finale.setShow(finaleOf(level));
    this.#sign = [`Level ${level}`, ...levelName(level)];
    this.#dressForLevel();
  }

  /** The title shows the scene of the given level behind the logo. */
  showTitle(level) {
    this.scenery.setLevel(level, true);
    this.hud.visible = false;
    this.logo.visible = true;
  }

  /** Snow flies from cleared rows. */
  showClear(rows) {
    const { x, y } = this.layout.board;
    for (const row of rows) {
      if (row >= HIDDEN_ROWS) this.puffs.snowBurst(x, y + (row - HIDDEN_ROWS) * BLOCK, BOARD_W, BLOCK);
    }
  }

  showGame() {
    this.logo.visible = false;
    this.fireworks.clear();
    this.puffs.clear();
    this.hud.visible = true;
    this.hud.alpha = 1;
    this.finale.stop();
    if (this.#finaleStep > 0) this.scenery.renew();
    this.#finaleStep = 0;
  }

  /** The game is won. Runs until the next showGame. */
  showFinale(game) {
    this.finale.start(game.board);
  }

  /** True when the finale has come far enough to show the score and let the player go on. */
  get finaleDone() {
    return this.finale.time >= this.finale.show.times.prompt;
  }

  /** lines: [{ text, color?, size?, gap? }], centred over the board or the title panel. Empty hides it. */
  setOverlay(lines, { title = false } = {}) {
    for (const child of this.overlay.removeChildren()) child.destroy({ children: true });
    if (lines.length === 0) return;
    const { width, board, title: t } = this.layout;
    const box = title
      ? { x: (width - t.panelW) / 2, y: t.panelY, w: t.panelW, h: t.panelH, alpha: 0.75 }
      : { x: board.x, y: board.y, w: BOARD_W, h: BOARD_H, alpha: 0.88 };
    this.overlay.addChild(
      new Graphics().rect(Math.floor(box.x), box.y, box.w, box.h).fill({ color: 0x05070f, alpha: box.alpha }),
    );
    const lineHeight = ({ size = 1, gap = 8 }) => 7 * size + gap;
    let y = Math.floor(box.y + (box.h - lines.reduce((sum, line) => sum + lineHeight(line), 0)) / 2);
    for (const line of lines) {
      this.overlay.addChild(new PixelText({ ...line, x: Math.floor(box.x + box.w / 2), y, align: 'center' }));
      y += lineHeight(line);
    }
  }

  update(game, { ms, highScore, practice, hidePieces, muted }) {
    if (game.finaleStep !== this.#finaleStep) this.#stepFinale(game.finaleStep);
    this.#drawBoard(game, hidePieces);
    this.#drawPreview(this.hold, hidePieces ? null : game.held, game.canHold ? 1 : 0.35);
    game.nextPieces.forEach((type, i) => this.#drawPreview(this.next[i], hidePieces ? null : type));

    this.level.setText(game.level === SECRET_LEVEL ? '31 Dec' : `${game.level}/${LEVEL_COUNT}`);
    this.toGo.setText(game.linesLeftInLevel);
    this.score.setText(game.score);
    this.best?.setText(highScore);
    if (this.practice) this.practice.visible = practice;
    this.muted.visible = muted && this.layout.kind === 'desktop'; // touch has a button for it

    this.#levelUpTimer = Math.max(0, this.#levelUpTimer - ms);
    this.toast.visible = this.#levelUpTimer > 0;
    this.scenery.update(ms);
    this.sky.tint = this.scenery.topColor;
    this.#pan(ms);
    this.puffs.update(ms);
    this.fireworks.update(ms);
    this.#updateFinale(ms);
    this.#lightTime += ms;
    for (const bulb of this.fairyLights.children) {
      bulb.alpha = (bulb.group + Math.floor(this.#lightTime / (500 - this.#share * 380))) % 4 === 0 ? 0.3 : 1;
    }
  }

  /** How far a level with a finale has come, from 0 to 1. */
  get #share() {
    return this.#finaleStep / (finaleLines(this.#level) || 1);
  }

  /** One more line has gone on a level with a finale. */
  #stepFinale(step) {
    this.#finaleStep = step;
    this.scenery.setFinaleStep(step);
    if (step === 0) return;
    const { board } = this.layout;
    const y = board.y + BOARD_H * (1 - this.#share);
    this.puffs.sparkle(board.x, y, 1, 14);
    this.puffs.sparkle(board.x + BOARD_W, y, 1, 14);
    // Lines left over from the level before should not hide the new level's own sign.
    if (this.#share < 1 && this.#levelUpTimer < LEVEL_UP_MS - 100) {
      this.#sign = this.finale.show.signs[step - 1];
      this.#levelUpTimer = LEVEL_UP_MS;
      this.#dressForLevel();
    }
  }

  #updateFinale(ms) {
    // Golden light climbs the frame of the board, a little for each line.
    const { board, width } = this.layout;
    this.goldFrame.clear();
    if (this.#finaleStep > 0) {
      const h = Math.round((BOARD_H + 4) * this.#share);
      const y = board.y + BOARD_H + 2 - h;
      this.goldFrame.rect(board.x - 2, y, 2, h).rect(board.x + BOARD_W, y, 2, h)
        .rect(board.x - 2, board.y + BOARD_H, BOARD_W + 4, 2).fill(0xffd35a);
      this.goldFrame.alpha = 0.75 + 0.25 * Math.sin(this.#lightTime / (260 - this.#share * 170));
    }
    // The first rockets go up when two lines are left, and more for the very last one.
    // On New Year's Eve somebody is always too early, and it only gets worse.
    const left = finaleLines(this.#level) - this.#finaleStep;
    const wait = this.#level === SECRET_LEVEL ? 2800 * (1 - this.#share) ** 1.3 + 260 : left <= 2 ? left * 800 : Infinity;
    if (!this.finale.running && left > 0 && this.hud.visible && Math.random() < ms / wait) {
      const x = Math.random() < 0.4 ? 15 + Math.random() * 85 : 320 + Math.random() * 145;
      this.fireworks.rocket(x, 222, 25 + Math.random() * 80, this.#level === SECRET_LEVEL && this.#share > 0.6);
    }
    if (!this.finale.running) return;
    this.hud.alpha = 1 - progress(this.finale.time, 900, this.finale.show.times.hudGone);
    this.hud.visible = this.hud.alpha > 0;
    this.finale.update(ms, {
      star: { x: this.world.x + this.finale.show.star.x, y: this.world.y + this.finale.show.star.y },
      view: {
        left: Math.max(0, -this.world.x),
        right: Math.min(SCENE_W, width - this.world.x),
        top: -this.world.y,
      },
    });
  }

  /** On a narrow screen the view drifts over the scene, resting at each side. */
  #pan(ms) {
    const { x, pan } = this.layout.world;
    if (pan === 0) return;
    if (this.finale.running) { // look at the middle, where the tree is
      const target = this.layout.width / 2 - this.finale.show.star.x;
      const t = progress(this.finale.time, 200, 2000);
      this.world.x = Math.round(this.world.x + (target - this.world.x) * t);
      return;
    }
    this.#panTime += ms;
    const swing = Math.cos((this.#panTime / PAN_MS) * Math.PI * 2) * 1.25;
    const t = (1 - Math.max(-1, Math.min(1, swing))) / 2;
    this.world.x = x - Math.round(t * pan);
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
        if (type && !(this.finale.running && this.finale.hasLeft(x, y - HIDDEN_ROWS))) put(x, y, clearing ? Texture.WHITE : this.#textures.solid[type]);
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
    const { board, hold, next, stats } = this.layout;
    const g = stage.addChild(new Graphics());
    panel(g, board.x, board.y, BOARD_W, BOARD_H);
    this.goldFrame = stage.addChild(new Graphics());
    for (let x = 1; x < COLS; x++) g.rect(board.x + x * BLOCK, board.y, 1, BOARD_H).fill(0x121831);
    for (let y = 1; y < VISIBLE_ROWS; y++) g.rect(board.x, board.y + y * BLOCK, BOARD_W, 1).fill(0x121831);
    for (const { x, y, h } of [hold, stats, next]) panel(g, x, y, PANEL_W, h);
    stage.addChild(new PixelText({ text: 'Hold', x: hold.x + 5, y: hold.y + 4, color: DIM }));
    stage.addChild(new PixelText({ text: 'Next', x: next.x + 5, y: next.y + 4, color: DIM }));

    // Snow needs open air above a panel, and ice needs it below.
    const boxes = [hold, stats, next];
    const spaceBelow = (box) => Math.min(...boxes
      .filter((other) => other.x === box.x && other.y > box.y)
      .map((other) => other.y - box.y - box.h), 99);
    const tops = [[board.x, board.y, BOARD_W], ...boxes.map(({ x, y }) => [x, y, PANEL_W])];
    const bottoms = [hold, next].filter((box) => spaceBelow(box) > 20).map(({ x, y, h }) => [x, y + h + 2, PANEL_W]);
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
