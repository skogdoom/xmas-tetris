import { PixelCanvas } from './pixels.js';

export const BLOCK = 12;

// Every piece has its own colour AND its own mark, so colour is never the only clue.
const STYLES = {
  I: { base: '#6fd3ef', light: '#c9f4ff', dark: '#3488ad', mark: [[2, 5], [3, 5], [4, 5], [5, 5]] },
  O: { base: '#f2c13d', light: '#ffeb9a', dark: '#b07a1c', mark: [[3, 3], [4, 3], [3, 4], [4, 4]] },
  T: { base: '#a765d6', light: '#dcb0f7', dark: '#6b3896', mark: [[2, 3], [3, 3], [4, 3], [5, 3], [3, 4], [4, 4]] },
  S: { base: '#3fa34d', light: '#92dc8c', dark: '#1f6637', mark: [[2, 5], [3, 4], [4, 3], [5, 2]] },
  Z: { base: '#d63a3a', light: '#ff9284', dark: '#8c1f2e', mark: [[2, 2], [3, 3], [4, 4], [5, 5]] },
  J: { base: '#4668d9', light: '#9db6ff', dark: '#283a91', mark: [[5, 2], [5, 3], [5, 4], [5, 5], [4, 5]] },
  L: { base: '#e8833a', light: '#ffc48c', dark: '#a04d1c', mark: [[2, 2], [2, 3], [2, 4], [2, 5], [3, 5]] },
};

export function paintBlock(type, size = BLOCK) {
  const { base, light, dark, mark } = STYLES[type];
  const c = new PixelCanvas(size, size);
  c.rect(0, 0, size, size, dark);
  c.rect(0, 0, size - 1, size - 1, light);
  c.rect(1, 1, size - 2, size - 2, base);
  if (size === BLOCK) for (const [x, y] of mark) c.set(x + 2, y + 2, dark);
  return c;
}

function paintGhost(type) {
  const { light } = STYLES[type];
  const c = new PixelCanvas(BLOCK, BLOCK);
  c.rect(0, 0, BLOCK, 1, light);
  c.rect(0, BLOCK - 1, BLOCK, 1, light);
  c.rect(0, 0, 1, BLOCK, light);
  c.rect(BLOCK - 1, 0, 1, BLOCK, light);
  return c;
}

export function createBlockTextures() {
  const solid = {};
  const ghost = {};
  for (const type of Object.keys(STYLES)) {
    solid[type] = paintBlock(type).toTexture();
    ghost[type] = paintGhost(type).toTexture();
  }
  return { solid, ghost };
}
