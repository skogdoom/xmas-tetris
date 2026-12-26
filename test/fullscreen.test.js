import test from 'node:test';
import assert from 'node:assert/strict';
import { FullScreen } from '../src/fullscreen.js';

function fakePage({ enabled = true, refuse = false } = {}) {
  const page = new EventTarget();
  const change = (element) => {
    page.fullscreenElement = element;
    page.dispatchEvent(new Event('fullscreenchange'));
  };
  page.fullscreenEnabled = enabled;
  page.fullscreenElement = null;
  page.documentElement = {
    requestFullscreen: async () => {
      if (refuse) throw new TypeError('not allowed');
      change(page.documentElement);
    },
  };
  page.exitFullscreen = async () => change(null);
  return { page, change };
}

test('toggle goes in and out, and only leaving another way is reported', async () => {
  const { page, change } = fakePage();
  let left = 0;
  const screen = new FullScreen(page, () => { left += 1; });
  await screen.toggle();
  assert.equal(screen.active, true);
  await screen.toggle();
  assert.deepEqual([screen.active, left], [false, 0]);
  await screen.toggle();
  change(null);
  assert.deepEqual([screen.active, left], [false, 1]);
});

test('a browser without full screen, or one that says no, does no harm', async () => {
  for (const options of [{ enabled: false }, { refuse: true }]) {
    const screen = new FullScreen(fakePage(options).page, () => assert.fail('should not leave'));
    await screen.toggle();
    assert.equal(screen.active, false);
  }
});
