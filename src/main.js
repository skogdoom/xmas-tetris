import { Application, TextureSource } from 'pixi.js';
import { Audio } from './audio/audio.js';
import { Game } from './core/game.js';
import { SECRET_LEVEL, firstLevel, isLevel } from './levels.js';
import { FullScreen } from './fullscreen.js';
import { Input } from './input.js';
import { loadRecords, saveRecords } from './storage.js';
import { TouchControls } from './touch.js';
import { buttonAt, isOnHold, layoutFor } from './render/layout.js';
import { TouchPad } from './render/touchpad.js';
import { View } from './render/view.js';

const GOLD = 0xf2c13d;
const RED = 0xff6a5c;
const DIM = 0x8c9ac4;
const TITLE_LEVEL = 4;
// After losing, a finger still busy with the last piece should not start a new game.
const RESTART_GUARD_MS = 800;
// Some browsers also pass on the Esc that left full screen. It should not undo the pause.
const ESC_GUARD_MS = 300;

/** ?level=14 starts there, for testing. Returns null when absent or invalid. */
function practiceLevel() {
  const level = Number(new URLSearchParams(location.search).get('level'));
  return isLevel(level) ? level : null;
}

/** True when the main way to point is a finger. */
const usesTouch = () => matchMedia('(pointer: coarse)').matches;

async function main() {
  TextureSource.defaultOptions.scaleMode = 'nearest';
  const app = new Application();
  await app.init({
    width: 480, height: 270, background: 0x05070f, antialias: false, roundPixels: true,
    preference: 'webgl',
  });
  const { canvas } = app;
  const frame = document.getElementById('game');
  frame.append(canvas);

  const practice = practiceLevel();
  const records = loadRecords();
  const view = new View(app.stage);
  const pad = app.stage.addChild(new TouchPad());
  const audio = new Audio(records.muted);
  view.fireworks.onBang = () => audio.effect({ type: 'firework' });
  let layout;
  let endedAt = 0;
  let newBest = false;
  let leftFullScreenAt = -Infinity;
  let game;
  let screen; // 'title' | 'playing' | 'paused' | 'ended'

  const newGame = () => {
    game = new Game({ startLevel: practice ?? firstLevel() });
    if (practice) globalThis.xtris = { game };
  };

  const isNewYearsEve = () => game.level === SECRET_LEVEL;
  // Points on New Year's Eve are worth far more, so they would spoil the record of the ordinary game.
  const counts = () => !practice && !isNewYearsEve();

  const show = (next) => {
    screen = next;
    view.setOverlay(overlayFor(next), { title: next === 'title' });
    view.finale.setPrompt(next !== 'ended' || game.phase !== 'won' ? [] : [
      { text: `Score ${game.score}` },
      ...(newBest ? [{ text: 'New best!', color: GOLD }] : []),
      { text: layout.kind === 'desktop' ? 'Enter to play again' : 'Tap to play again', color: GOLD },
    ]);
  };

  const overlayFor = (name) => {
    const touch = layout.kind !== 'desktop';
    const start = practice === SECRET_LEVEL ? 'Secret: 31 December' : `Practice from level ${practice}`;
    const best = isNewYearsEve() ? "Tonight: New Year's Eve" : `Best ${records.highScore}   Level ${records.highestLevel}`;
    if (name === 'title' && touch) {
      return [
        { text: 'Drag  move' },
        { text: 'Tap  turn' },
        { text: 'Flick down  drop' },
        { text: 'Flick up  hold' },
        { text: 'Or use the buttons', gap: 14 },
        { text: 'Tap to start', color: GOLD, gap: 14 },
        practice
          ? { text: start, color: DIM }
          : { text: best, color: DIM },
      ];
    }
    if (name === 'title') {
      return [
        { text: 'Arrows  move and soft drop' },
        { text: 'Up/X  turn right    Z  turn left' },
        { text: 'Space  drop    C  hold    P  pause' },
        { text: fullScreen.available ? 'M  sound on/off    F  full screen' : 'M  sound on/off', gap: 16 },
        { text: 'Press Enter to start', color: GOLD, gap: 16 },
        practice
          ? { text: `${start}   N  next ${practice === SECRET_LEVEL ? 'minute' : 'level'}`, color: DIM }
          : { text: best, color: DIM },
      ];
    }
    if (name === 'paused') {
      return [{ text: 'Paused', size: 2, gap: 16 }, { text: touch ? 'Tap to continue' : 'P to continue', color: GOLD }];
    }
    if (name === 'ended') {
      if (game.phase === 'won') return []; // the finale has its own text
      return [
        { text: 'Game', size: 2, color: RED },
        { text: 'over', size: 2, color: RED, gap: 16 },
        { text: `Level ${game.level}` },
        { text: `Score ${game.score}`, gap: 16 },
        { text: touch ? 'Tap to restart' : 'Enter to restart', color: GOLD },
      ];
    }
    return [];
  };

  const endGame = () => {
    endedAt = performance.now();
    newBest = counts() && game.score > records.highScore;
    if (counts()) {
      records.highScore = Math.max(records.highScore, game.score);
      records.highestLevel = Math.max(records.highestLevel, game.level);
      saveRecords(records);
    }
    if (game.phase === 'over') {
      audio.stopMusic();
    } else {
      audio.celebrate(game.level);
      view.showFinale(game);
    }
    show('ended');
  };

  const setPaused = (paused) => {
    if (paused) audio.pause();
    else audio.resume();
    show(paused ? 'paused' : 'playing');
  };

  // The finale plays up to its last picture before a new game can start.
  const mayRestart = () => game.phase !== 'won' || view.finaleDone;

  const act = (action) => {
    if (action === 'mute') {
      records.muted = audio.toggleMute();
      saveRecords(records);
    } else if (action === 'fullscreen') {
      fullScreen.toggle();
    } else if (action === 'confirm' && (screen === 'title' || (screen === 'ended' && mayRestart()))) {
      newGame();
      audio.start();
      audio.playLevel(game.level);
      view.showGame();
      view.showLevel(game.level, true);
      show('playing');
    } else if (action === 'pause' && (screen === 'playing' || screen === 'paused')) {
      if (screen === 'paused' && performance.now() - leftFullScreenAt < ESC_GUARD_MS) return;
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
  };
  const input = new Input(window, act);

  const touch = new TouchControls(canvas, {
    input,
    act,
    isEnabled: () => layout.kind !== 'desktop', // a mouse click does nothing there
    toArt: (e) => {
      const box = canvas.getBoundingClientRect();
      return { x: (e.clientX - box.left) / layout.scale, y: (e.clientY - box.top) / layout.scale };
    },
    buttonAt: (x, y) => buttonAt(layout, x, y),
    isOnHold: (x, y) => isOnHold(layout, x, y),
    isPlaying: () => screen === 'playing',
    confirm: () => {
      if (screen === 'ended' && performance.now() - endedAt < RESTART_GUARD_MS) return;
      act(screen === 'paused' ? 'pause' : 'confirm');
    },
    onPressed: (names) => { pad.pressed = names; },
  });

  const interrupt = () => {
    input.reset();
    touch.reset();
    if (screen === 'playing') setPaused(true);
  };
  const fullScreen = new FullScreen(document, () => {
    leftFullScreenAt = performance.now();
    interrupt();
  });
  addEventListener('blur', interrupt);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt();
  });
  // iPhones can stop the sound after a call or a lock. A touch brings it back.
  addEventListener('touchend', () => {
    if (screen === 'playing') audio.resume();
  });

  const applyLayout = () => {
    const style = getComputedStyle(frame);
    const next = layoutFor({
      cssWidth: parseFloat(style.width),
      cssHeight: parseFloat(style.height),
      dpr: devicePixelRatio || 1,
      touch: usesTouch(),
      fullscreen: fullScreen.available,
    });
    const turned = layout && layout.kind !== next.kind;
    layout = next;
    app.renderer.resize(layout.width, layout.height);
    canvas.style.width = `${layout.width * layout.scale}px`;
    canvas.style.height = `${layout.height * layout.scale}px`;
    view.setLayout(layout);
    pad.setLayout(layout);
    touch.reset();
    if (turned) interrupt();
    if (screen) show(screen);
  };

  applyLayout();
  new ResizeObserver(() => applyLayout()).observe(frame);
  newGame();
  view.showTitle(practice ?? (isNewYearsEve() ? SECRET_LEVEL : TITLE_LEVEL));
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
        }
        if (event.type === 'over' || event.type === 'won') endGame();
      }
      if (screen === 'playing') audio.playLevel(game.level, game.finaleStep);
    }
    view.update(game, {
      ms: screen === 'paused' ? 0 : deltaMS,
      highScore: records.highScore,
      practice: practice !== null,
      muted: audio.muted,
      hidePieces: screen === 'title' || screen === 'paused',
    });
    pad.update({ screen, muted: audio.muted, fullscreen: fullScreen.active });
  });
}

main().catch((error) => {
  console.error(error);
  const message = document.createElement('p');
  message.id = 'error';
  message.textContent = 'X-tris could not start. It needs a browser with WebGL.';
  document.body.replaceChildren(message);
});
