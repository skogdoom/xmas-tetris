import { Texture } from '../../vendor/pixi.min.mjs';

export const BLOCK = 12;

// Every piece has its own colour AND its own mark, so colour is never the only clue.
const STYLES = {
  I: { base: '#6fd3ef', light: '#c9f4ff', dark: '#3488ad', mark: [[2, 5], [3, 5], [4, 5], [5, 5]] },
  O: { base: '#f2c13d', light: '#ffeb9a', dark: '#b07a1c', mark: [[3, 3], [4, 3], [3, 4], [4, 4]] },
  T: { base: '#a765d6', light: '#dcb0f7', dark: '#6b3896', mark: [[2, 3], [3, 3], [4, 3], [5, 3], [3, 4], [4, 4]] },
  S: { base: '#3fa34d', light: '#92dc8c', dark: '#1f6637', mark: [[2, 5], [3, 4], [4, 3], [5, 2]] },
  Z: { base: '#d63a3a', light: '#ff9284', dark: '#8c1f2e', mark: [[2, 2], [3, 3], [4, 4], [5, 5]] },
  J: { base: '#4668d9', light: '#9db6ff', dark: '#283a91', mark: [[2, 2], [2, 3], [2, 4], [2, 5], [3, 5]] },
  L: { base: '#e8833a', light: '#ffc48c', dark: '#a04d1c', mark: [[5, 2], [5, 3], [5, 4], [5, 5], [4, 5]] },
};

function draw(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = BLOCK;
  canvas.height = BLOCK;
  const ctx = canvas.getContext('2d');
  paint((color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  });
  return Texture.from(canvas);
}

export function createBlockTextures() {
  const solid = {};
  const ghost = {};
  for (const [type, { base, light, dark, mark }] of Object.entries(STYLES)) {
    solid[type] = draw((rect) => {
      rect(dark, 0, 0, BLOCK, BLOCK);
      rect(light, 0, 0, BLOCK - 1, BLOCK - 1);
      rect(base, 1, 1, BLOCK - 2, BLOCK - 2);
      for (const [x, y] of mark) rect(dark, x + 2, y + 2, 1, 1);
    });
    ghost[type] = draw((rect) => {
      rect(light, 0, 0, BLOCK, 1);
      rect(light, 0, BLOCK - 1, BLOCK, 1);
      rect(light, 0, 0, 1, BLOCK);
      rect(light, BLOCK - 1, 0, 1, BLOCK);
    });
  }
  return { solid, ghost };
}
