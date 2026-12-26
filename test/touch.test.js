import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../src/input.js';
import { TouchControls } from '../src/touch.js';
import { BOARD_H, BOARD_W, PANEL_W, buttonAt, isOnHold, layoutFor } from '../src/render/layout.js';

const PHONES = {
  'iPhone SE': [375, 553], 'iPhone 14': [390, 664], 'iPhone 14 home screen': [390, 763],
  'iPhone Pro Max': [430, 740], 'small Android': [360, 560], 'tall Android': [412, 839],
  'iPhone 14 sideways': [750, 340], 'iPhone SE sideways': [667, 325],
  'small Android sideways': [640, 280], 'tall Android sideways': [863, 360],
  'iPad': [820, 1106], 'iPad sideways': [1180, 746],
};
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('on every phone all parts are on screen, apart, and big enough to touch', () => {
  for (const [name, [cssWidth, cssHeight]] of Object.entries(PHONES)) {
    for (const fullscreen of [false, true]) {
      const l = layoutFor({ cssWidth, cssHeight, dpr: 3, touch: true, fullscreen });
      assert.equal(l.buttons.some((b) => b.name === 'fullscreen'), fullscreen);
      assert.equal(l.kind, cssWidth > cssHeight ? 'landscape' : 'portrait', name);
      const panels = [
        { ...l.board, w: BOARD_W, h: BOARD_H, name: 'board' },
        ...['hold', 'stats', 'next'].map((key) => ({ ...l[key], w: PANEL_W, name: key })),
      ];
      const parts = [...panels, ...l.buttons];
      for (const p of parts) {
        assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= l.width && p.y + p.h <= l.height, `${name}: ${p.name} on screen`);
      }
      parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b), `${name}: ${a.name} and ${b.name}`)));
      for (const b of l.buttons) {
        const min = ['pause', 'mute', 'fullscreen'].includes(b.name) ? 27 : 40;
        assert.ok(Math.min(b.w, b.h) * l.scale >= min, `${name}: ${b.name} is ${Math.round(Math.min(b.w, b.h) * l.scale)}px`);
        assert.equal(buttonAt(l, b.x + b.w / 2, b.y + b.h / 2), b.name);
      }
      for (const { lines, scale } of [l.finale, l.newYear]) {
        const widest = Math.max(...lines.map((line) => line.length)) * 6 * scale;
        assert.ok(widest <= l.width, `${name}: greeting fits`);
      }
      assert.ok(isOnHold(l, l.hold.x + 5, l.hold.y + 5));
    }
  }
});

test('a computer keeps whole-pixel scaling and has no buttons', () => {
  const l = layoutFor({ cssWidth: 1440, cssHeight: 810, dpr: 1 });
  assert.deepEqual([l.kind, l.scale, l.width, l.height, l.buttons.length], ['desktop', 3, 480, 270, 0]);
  assert.deepEqual(l.board, { x: 180, y: 15 });
});

function setup() {
  const log = [];
  const target = new EventTarget();
  const state = { playing: true, enabled: true };
  const act = (action) => log.push(action);
  const input = new Input(new EventTarget(), act);
  const layout = layoutFor({ cssWidth: 390, cssHeight: 664, dpr: 3, touch: true });
  const touch = new TouchControls(target, {
    input, act,
    isEnabled: () => state.enabled,
    toArt: (e) => ({ x: e.x, y: e.y }),
    buttonAt: (x, y) => buttonAt(layout, x, y),
    isOnHold: (x, y) => isOnHold(layout, x, y),
    isPlaying: () => state.playing,
    confirm: () => log.push('confirm'),
    onPressed: () => {},
  });
  const send = (type, x, y, time, pointerId = 1) => {
    const e = new Event(type);
    Object.defineProperty(e, 'timeStamp', { value: time });
    target.dispatchEvent(Object.assign(e, { x, y, pointerId }));
  };
  const at = (name) => {
    const b = layout.buttons.find((button) => button.name === name);
    return [b.x + b.w / 2, b.y + b.h / 2];
  };
  return { log, input, send, at, layout, state, touch };
}

test('nothing happens when touch controls are off', () => {
  const { log, send, state } = setup();
  state.enabled = false;
  send('pointerdown', 60, 100, 0);
  send('pointerup', 60, 100, 80);
  assert.deepEqual(log, []);
});

test('dragging moves one column per block, and only sideways', () => {
  const { log, send } = setup();
  send('pointerdown', 60, 100, 0);
  for (let x = 60; x <= 95; x += 5) send('pointermove', x, 101, x);
  send('pointerup', 95, 140, 400);
  assert.deepEqual(log, ['right', 'right', 'right']);
});

test('tap turns, flick down drops, flick up and the hold panel hold', () => {
  const { log, send, layout } = setup();
  send('pointerdown', 60, 100, 0);
  send('pointerup', 62, 101, 90);
  send('pointerdown', 60, 100, 1000);
  send('pointermove', 61, 130, 1080);
  send('pointerup', 61, 150, 1120);
  send('pointerdown', 60, 150, 2000);
  send('pointermove', 61, 120, 2080);
  send('pointerup', 61, 100, 2120);
  send('pointerdown', layout.hold.x + 20, layout.hold.y + 20, 3000);
  send('pointerup', layout.hold.x + 20, layout.hold.y + 20, 3080);
  assert.deepEqual(log, ['rotateRight', 'hardDrop', 'hold', 'hold']);
});

test('a slow drag down falls faster until the finger lifts, without a hard drop', () => {
  const { log, send, input } = setup();
  send('pointerdown', 60, 100, 0);
  send('pointermove', 60, 112, 150);
  assert.equal(input.isHeld('down'), false);
  send('pointermove', 60, 130, 400);
  assert.equal(input.isHeld('down'), true);
  send('pointerup', 60, 160, 700);
  assert.equal(input.isHeld('down'), false);
  assert.deepEqual(log, ['down']);
});

test('two thumbs work together, and a thumb can slide between left and right', () => {
  const { log, send, at, input } = setup();
  send('pointerdown', ...at('left'), 0, 1);
  send('pointerdown', ...at('rotateRight'), 50, 2);
  send('pointerup', ...at('rotateRight'), 90, 2);
  assert.equal(input.isHeld('left'), true);
  send('pointermove', ...at('right'), 200, 1);
  assert.deepEqual([input.isHeld('left'), input.isHeld('right')], [false, true]);
  send('pointercancel', ...at('right'), 300, 1);
  assert.equal(input.isHeld('right'), false);
  assert.deepEqual(log, ['left', 'rotateRight', 'right']);
});

test('outside play a tap confirms, but a touch begun during play does not', () => {
  const { log, send, state, at } = setup();
  send('pointerdown', 60, 100, 0);
  state.playing = false;
  send('pointerup', 60, 100, 100);
  assert.deepEqual(log, []);
  send('pointerdown', ...at('left'), 200);
  send('pointerup', ...at('left'), 260);
  send('pointerdown', ...at('mute'), 300);
  send('pointerup', ...at('mute'), 360);
  assert.deepEqual(log, ['confirm', 'mute']);
});
