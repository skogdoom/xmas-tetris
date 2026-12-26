import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { images } from '../tools/images.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const SIZES = {
  'icon-16.png': [16, 16], 'icon-32.png': [32, 32], 'icon-192.png': [192, 192],
  'apple-touch-icon.png': [180, 180], 'share.png': [1200, 630],
};

test('every page picture is a PNG of the promised size, and small enough for previews', () => {
  assert.deepEqual(Object.keys(images), Object.keys(SIZES));
  for (const [name, size] of Object.entries(SIZES)) {
    const png = images[name]();
    assert.equal(png.toString('latin1', 1, 4), 'PNG');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size, name);
    assert.ok(png.length < 300_000, `${name} is ${png.length} bytes`);
  }
});

test('the page mentions exactly the pictures that are made', () => {
  const mentioned = [...html.matchAll(/[\w-]+\.png/g)].map(([name]) => name);
  assert.deepEqual(mentioned.sort(), Object.keys(images).sort());
  assert.match(html, /property="og:image" content="https:\/\/[^"]+\/share\.png"/);
});
