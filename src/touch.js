// Distances are in art pixels. One block is 12.
const STEP = 11;
const AXIS_LOCK = 7;
const FLICK_DISTANCE = 22;
const FLICK_MS = 280;
const TAP_MS = 350;

const ON_RELEASE = new Set(['pause', 'mute', 'fullscreen']);
const SLIDING = new Set(['left', 'right']);

/**
 * Fingers on the canvas. On a button they press it. Elsewhere they are gestures:
 * drag sideways to move, drag down to fall faster, flick down to drop, flick up to hold,
 * tap to turn. Outside play, a tap anywhere confirms.
 *
 * options: isEnabled(), toArt(event) -> {x, y}, buttonAt(x, y), isOnHold(x, y), isPlaying(),
 * input (press/release), act(action), confirm(), onPressed(names)
 */
export class TouchControls {
  #fingers = new Map();

  constructor(target, options) {
    this.options = options;
    target.addEventListener('pointerdown', (e) => {
      if (!options.isEnabled()) return;
      e.preventDefault();
      target.setPointerCapture?.(e.pointerId);
      this.#down(e);
    });
    target.addEventListener('pointermove', (e) => this.#move(e));
    target.addEventListener('pointerup', (e) => this.#up(e));
    target.addEventListener('pointercancel', (e) => this.#cancel(e));
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  reset() {
    for (const finger of this.#fingers.values()) this.#letGo(finger);
    this.#fingers.clear();
    this.#report();
  }

  #down(e) {
    const { x, y } = this.options.toArt(e);
    const playing = this.options.isPlaying();
    let button = this.options.buttonAt(x, y);
    if (button && !playing && !ON_RELEASE.has(button)) button = null;
    const finger = { button, playing, x, y, anchorX: x, axis: null, time: e.timeStamp, held: null };
    this.#fingers.set(e.pointerId, finger);
    if (button && !ON_RELEASE.has(button)) this.#hold(finger, button);
    this.#report();
  }

  #move(e) {
    const finger = this.#fingers.get(e.pointerId);
    if (!finger) return;
    const { x, y } = this.options.toArt(e);
    if (finger.button) {
      // A thumb may slide between left and right without lifting.
      const over = this.options.buttonAt(x, y);
      if (SLIDING.has(finger.button) && SLIDING.has(over) && over !== finger.button) {
        this.#letGo(finger);
        finger.button = over;
        this.#hold(finger, over);
        this.#report();
      }
      return;
    }
    if (!finger.playing || !this.options.isPlaying()) return;

    const dx = x - finger.x;
    const dy = y - finger.y;
    if (!finger.axis && Math.max(Math.abs(dx), Math.abs(dy)) > AXIS_LOCK) {
      finger.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (finger.axis === 'x') {
      while (Math.abs(x - finger.anchorX) >= STEP) {
        const direction = Math.sign(x - finger.anchorX);
        finger.anchorX += direction * STEP;
        this.options.act(direction < 0 ? 'left' : 'right');
      }
    } else if (finger.axis === 'y' && !finger.held && dy > AXIS_LOCK && e.timeStamp - finger.time > FLICK_MS) {
      this.#hold(finger, 'down');
    }
  }

  #up(e) {
    const finger = this.#fingers.get(e.pointerId);
    if (!finger) return;
    this.#fingers.delete(e.pointerId);
    this.#letGo(finger);
    this.#report();
    const { x, y } = this.options.toArt(e);
    const { act, confirm, isPlaying, isOnHold } = this.options;

    if (finger.button) {
      if (ON_RELEASE.has(finger.button) && this.options.buttonAt(x, y) === finger.button) act(finger.button);
      return;
    }
    const dx = x - finger.x;
    const dy = y - finger.y;
    const elapsed = e.timeStamp - finger.time;
    const still = !finger.axis && Math.hypot(dx, dy) <= AXIS_LOCK * 1.5;
    if (!finger.playing) {
      if (still && !isPlaying()) confirm();
      return;
    }
    if (!isPlaying()) return;
    if (still && elapsed < TAP_MS) act(isOnHold(finger.x, finger.y) ? 'hold' : 'rotateRight');
    else if (finger.axis !== 'x' && elapsed <= FLICK_MS && Math.abs(dy) >= FLICK_DISTANCE) {
      act(dy > 0 ? 'hardDrop' : 'hold');
    }
  }

  #cancel(e) {
    const finger = this.#fingers.get(e.pointerId);
    if (!finger) return;
    this.#fingers.delete(e.pointerId);
    this.#letGo(finger);
    this.#report();
  }

  #hold(finger, action) {
    finger.held = action;
    this.options.input.press(action);
  }

  #letGo(finger) {
    if (!finger.held) return;
    const { held } = finger;
    finger.held = null;
    // Another finger may still be on the same button.
    if (![...this.#fingers.values()].some((f) => f.held === held)) this.options.input.release(held);
  }

  #report() {
    this.options.onPressed([...this.#fingers.values()].map((f) => f.button).filter(Boolean));
  }
}
