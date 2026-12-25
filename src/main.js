import { Application, TextureSource } from '../vendor/pixi.min.mjs';
import { Audio } from './audio/audio.js';
import { Game } from './core/game.js';
import { LEVEL_COUNT } from './levels.js';
import { Input } from './input.js';
import { loadRecords, saveRecords } from './storage.js';
import { View, WIDTH, HEIGHT } from './render/view.js';

const GOLD = 0xf2c13d;
const RED = 0xff6a5c;
const DIM = 0x8c9ac4;
const TITLE_LEVEL = 4;
const TITLE_PANEL = { width: 236, height: 116, alpha: 0.75, y: 92 };

/** ?level=14 starts there, for testing. Returns null when absent or invalid. */
function practiceLevel() {
  const level = Number(new URLSearchParams(location.search).get('level'));
  return Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT ? level : null;
}

/** Scale in whole device pixels, so every art pixel has exactly the same size. */
function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.floor(Math.min(innerWidth * dpr / WIDTH, innerHeight * dpr / HEIGHT)));
  canvas.style.width = `${(WIDTH * scale) / dpr}px`;
  canvas.style.height = `${(HEIGHT * scale) / dpr}px`;
}

async function main() {
  TextureSource.defaultOptions.scaleMode = 'nearest';
  const app = new Application();
  await app.init({
    width: WIDTH, height: HEIGHT, background: 0x0d1330, antialias: false, roundPixels: true,
    preference: 'webgl',
  });
  document.body.append(app.canvas);
  fitCanvas(app.canvas);
  addEventListener('resize', () => fitCanvas(app.canvas));

  const practice = practiceLevel();
  const records = loadRecords();
  const view = new View(app.stage);
  const audio = new Audio(records.muted);
  let game;
  let screen; // 'title' | 'playing' | 'paused' | 'ended'

  const newGame = () => {
    game = new Game({ startLevel: practice ?? 1 });
    if (practice) globalThis.xtris = { game };
  };

  const show = (next) => {
    screen = next;
    view.setOverlay(overlayFor(next), next === 'title' ? TITLE_PANEL : undefined);
  };

  const overlayFor = (name) => {
    if (name === 'title') {
      return [
        { text: 'Arrows  move and soft drop' },
        { text: 'Up/X  turn right    Z  turn left' },
        { text: 'Space  drop    C  hold    P  pause' },
        { text: 'M  sound on/off', gap: 16 },
        { text: 'Press Enter to start', color: GOLD, gap: 16 },
        practice
          ? { text: `Practice from level ${practice}   N  next level`, color: DIM }
          : { text: `Best ${records.highScore}   Level ${records.highestLevel}`, color: DIM },
      ];
    }
    if (name === 'paused') {
      return [{ text: 'Paused', size: 2, gap: 16 }, { text: 'P to continue', color: GOLD }];
    }
    if (name === 'ended') {
      const won = game.phase === 'won';
      return [
        ...(won
          ? [{ text: 'Merry', size: 2, color: GOLD }, { text: 'X-mas!', size: 2, color: GOLD, gap: 16 }]
          : [{ text: 'Game', size: 2, color: RED }, { text: 'over', size: 2, color: RED, gap: 16 }]),
        { text: `Level ${game.level}` },
        { text: `Score ${game.score}`, gap: 16 },
        { text: 'Enter to restart', color: GOLD },
      ];
    }
    return [];
  };

  const endGame = () => {
    if (!practice) {
      records.highScore = Math.max(records.highScore, game.score);
      records.highestLevel = Math.max(records.highestLevel, game.level);
      saveRecords(records);
    }
    if (game.phase === 'over') audio.stopMusic();
    show('ended');
  };

  const setPaused = (paused) => {
    if (paused) audio.pause();
    else audio.resume();
    show(paused ? 'paused' : 'playing');
  };

  const input = new Input(window, (action) => {
    if (action === 'mute') {
      records.muted = audio.toggleMute();
      saveRecords(records);
    } else if (action === 'confirm' && (screen === 'title' || screen === 'ended')) {
      newGame();
      audio.start();
      audio.playLevel(game.level);
      view.showGame();
      view.showLevel(game.level, true);
      show('playing');
    } else if (action === 'pause' && (screen === 'playing' || screen === 'paused')) {
      setPaused(screen === 'playing');
    } else if (screen === 'playing') {
      if (action === 'left') game.move(-1);
      if (action === 'right') game.move(1);
      if (action === 'rotateRight') game.rotate(1);
      if (action === 'rotateLeft') game.rotate(-1);
      if (action === 'hardDrop') game.hardDrop();
      if (action === 'hold') game.hold();
      if (action === 'nextLevel' && practice) game.skipLevel();
    }
  });

  addEventListener('blur', () => {
    input.reset();
    if (screen === 'playing') setPaused(true);
  });

  newGame();
  view.showTitle(practice ?? TITLE_LEVEL);
  show('title');

  app.ticker.add(({ deltaMS }) => {
    if (screen === 'playing') {
      input.update(deltaMS, (dir) => game.move(dir));
      game.softDrop = input.isHeld('down');
      game.update(deltaMS);
      for (const event of game.drainEvents()) {
        audio.effect(event);
        if (event.type === 'clear') view.showClear(event.rows);
        if (event.type === 'levelUp') {
          view.showLevel(event.level);
          audio.playLevel(event.level);
        }
        if (event.type === 'over' || event.type === 'won') endGame();
      }
    }
    view.update(game, {
      ms: screen === 'paused' ? 0 : deltaMS,
      highScore: records.highScore,
      practice: practice !== null,
      muted: audio.muted,
      hidePieces: screen === 'title' || screen === 'paused',
    });
  });
}

main().catch((error) => {
  console.error(error);
  const message = document.createElement('p');
  message.id = 'error';
  message.textContent = 'X-tris could not start. It needs a browser with WebGL.';
  document.body.replaceChildren(message);
});
