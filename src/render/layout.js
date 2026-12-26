// Where everything goes, in art pixels. No Pixi here, so it can be tested on its own.

export const SCENE_W = 480;
export const SCENE_H = 270;
export const BOARD_W = 120;
export const BOARD_H = 240;
export const PANEL_W = 58;

const GAP = 4;

/**
 * Picks a layout for a space measured in CSS pixels.
 * 'desktop' always shows the whole scene, scaled in whole device pixels.
 * 'landscape' and 'portrait' fill the screen and have touch buttons.
 * fullscreen adds a button for it, where the browser allows that.
 */
export function layoutFor({ cssWidth, cssHeight, dpr = 1, touch = false, fullscreen = false }) {
  if (!touch) return desktop(cssWidth, cssHeight, dpr);
  return cssWidth > cssHeight ? landscape(cssWidth, cssHeight, fullscreen) : portrait(cssWidth, cssHeight, fullscreen);
}

function desktop(cssWidth, cssHeight, dpr) {
  const fit = Math.min((cssWidth * dpr) / SCENE_W, (cssHeight * dpr) / SCENE_H);
  const scale = Math.max(1, Math.floor(fit)) / dpr;
  return { ...wide(SCENE_W, SCENE_H), kind: 'desktop', scale, buttons: [] };
}

/** Panels on both sides of the board, as on a computer. */
function wide(width, height) {
  const x = Math.floor((width - SCENE_W) / 2);
  const y = Math.floor((height - SCENE_H) / 2) + 15;
  const right = x + 312;
  return {
    width,
    height,
    board: { x: x + 180, y },
    hold: { x: x + 110, y, h: 46 },
    stats: { x: x + 110, y: y + 71, h: 125, pitch: 28, valueY: 10, best: true },
    next: { x: right, y, h: 114, pitch: 33 },
    toast: { x: right, y: y + 131 },
    world: { x, y: height - SCENE_H, pan: 0 },
    title: { logoScale: 6, logoY: y + 13, panelY: y + 77, panelW: 236, panelH: 116 },
    finale: { lines: ['MERRY X-MAS!'], scale: 5, y: height - SCENE_H + 9, promptY: height - 11, stacked: false },
    newYear: { lines: ['HAPPY NEW YEAR!'], scale: width >= 476 ? 5 : 4, y: height - SCENE_H + 9, promptY: height - 11, stacked: false },
  };
}

function landscape(cssWidth, cssHeight, fullscreen) {
  // Tall enough for the board, and wide enough for the panels and the buttons.
  const scale = Math.min(cssHeight / 264, cssWidth / 440);
  const width = Math.floor(cssWidth / scale);
  const height = Math.floor(cssHeight / scale);
  const base = wide(width, height);
  const free = base.hold.x - 2;
  const size = Math.min(44, Math.floor((free - GAP * 3) / 2));
  const icon = 26;
  return {
    ...base,
    kind: 'landscape',
    scale,
    buttons: [
      ...clusters(width, height - 2 * size - GAP - 8, size, size),
      { name: 'pause', x: width - GAP - icon, y: 6, w: icon, h: icon },
      { name: 'mute', x: width - GAP * 2 - icon * 2, y: 6, w: icon, h: icon },
      ...(fullscreen ? [{ name: 'fullscreen', x: GAP, y: 6, w: icon, h: icon }] : []),
    ],
  };
}

/** The board and one column of panels, with the scenery and buttons below. */
function portrait(cssWidth, cssHeight, fullscreen) {
  const scale = Math.min(cssWidth / 190, cssHeight / 336);
  const width = Math.floor(cssWidth / scale);
  const height = Math.floor(cssHeight / scale);
  const y = 8 + Math.min(16, Math.floor((height - 336) / 4));
  const x = Math.floor((width - 186) / 2);
  const column = x + 128;
  const size = Math.min(44, Math.floor((width - GAP * 5) / 4));
  const rowH = Math.min(size, Math.floor((height - (y + BOARD_H + 4) - GAP * 3) / 2));
  const statsY = y + 150;
  const row = { y: y + 220, h: 22 };
  const icons = fullscreen
    ? [
      { name: 'pause', x: column - 4, w: 20, ...row },
      { name: 'mute', x: column + 17, w: 22, ...row },
      { name: 'fullscreen', x: column + 40, w: 20, ...row },
    ]
    : [
      { name: 'pause', x: column - 2, w: 30, ...row },
      { name: 'mute', x: column + 30, w: 30, ...row },
    ];
  return {
    kind: 'portrait',
    scale,
    width,
    height,
    board: { x, y },
    next: { x: column, y, h: 91, pitch: 26 },
    hold: { x: column, y: y + 98, h: 45 },
    stats: { x: column, y: statsY, h: 66, pitch: 21, valueY: 9, best: false },
    toast: { x: column, y: statsY },
    // The scene is wider than the screen, so the view wanders from side to side.
    world: { x: 0, y: height - SCENE_H, pan: Math.max(0, SCENE_W - width) },
    finale: { lines: ['MERRY', 'X-MAS!'], scale: 4, y: y + 2, promptY: y + 84, stacked: true },
    newYear: { lines: ['HAPPY', 'NEW', 'YEAR!'], scale: 4, y: y - 4, promptY: y + 118, stacked: true },
    title: { logoScale: 4, logoY: y + 22, panelY: y + 74, panelW: width - 8, panelH: 136 },
    buttons: [
      ...clusters(width, height - 2 * rowH - GAP * 2, size, rowH),
      ...icons,
    ],
  };
}

/** Moving on the left thumb, turning and dropping on the right. */
function clusters(width, y, w, h) {
  const right = width - GAP * 2 - w * 2;
  const pair = w * 2 + GAP;
  const below = y + h + GAP;
  return [
    { name: 'left', x: GAP, y, w, h },
    { name: 'right', x: GAP * 2 + w, y, w, h },
    { name: 'down', x: GAP, y: below, w: pair, h },
    { name: 'rotateLeft', x: right, y, w, h },
    { name: 'rotateRight', x: right + w + GAP, y, w, h },
    { name: 'hardDrop', x: right, y: below, w: pair, h },
  ];
}

const contains = (r, x, y, slop = 0) =>
  x >= r.x - slop && x < r.x + r.w + slop && y >= r.y - slop && y < r.y + r.h + slop;

/** The button at a point, or the nearest one just beside it. */
export function buttonAt(layout, x, y) {
  return (layout.buttons.find((b) => contains(b, x, y)) ??
    layout.buttons.find((b) => contains(b, x, y, 5)))?.name ?? null;
}

export function isOnHold(layout, x, y) {
  return contains({ ...layout.hold, w: PANEL_W }, x, y, 2);
}
