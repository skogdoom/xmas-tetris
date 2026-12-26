const REPEAT_DELAY_MS = 160;
const REPEAT_MS = 40;

const KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowUp: 'rotateRight',
  KeyX: 'rotateRight',
  KeyZ: 'rotateLeft',
  Space: 'hardDrop',
  KeyC: 'hold',
  KeyP: 'pause',
  Escape: 'pause',
  Enter: 'confirm',
  KeyM: 'mute',
  KeyF: 'fullscreen',
  KeyN: 'nextLevel',
};

/** Held actions from keys and touch buttons. onPress gets each once; left/right repeat through update(). */
export class Input {
  #held = new Set();
  #direction = 0;
  #timer = 0;
  #onPress;

  constructor(target, onPress) {
    this.#onPress = onPress;
    target.addEventListener('keydown', (e) => {
      const action = KEYS[e.code];
      if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) this.press(action);
    });
    target.addEventListener('keyup', (e) => {
      if (KEYS[e.code]) this.release(KEYS[e.code]);
    });
  }

  press(action) {
    if (this.#held.has(action)) return;
    this.#held.add(action);
    if (action === 'left' || action === 'right') this.#setDirection(action === 'left' ? -1 : 1);
    this.#onPress(action);
  }

  release(action) {
    this.#held.delete(action);
    if (action === 'left' && this.#direction === -1) this.#setDirection(this.isHeld('right') ? 1 : 0);
    if (action === 'right' && this.#direction === 1) this.#setDirection(this.isHeld('left') ? -1 : 0);
  }

  isHeld(action) {
    return this.#held.has(action);
  }

  /** Forget all keys, for when the window loses focus and keyup never arrives. */
  reset() {
    this.#held.clear();
    this.#setDirection(0);
  }

  /** Calls onMove(-1 or 1) for each repeat that is due. */
  update(ms, onMove) {
    if (this.#direction === 0) return;
    this.#timer -= ms;
    while (this.#timer <= 0) {
      onMove(this.#direction);
      this.#timer += REPEAT_MS;
    }
  }

  #setDirection(direction) {
    this.#direction = direction;
    this.#timer = REPEAT_DELAY_MS;
  }
}
