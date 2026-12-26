/**
 * Full screen for the whole page. Not every browser allows it: iPhones do not.
 * onLeave is called when the player leaves some other way than toggle(), such as with Esc.
 */
export class FullScreen {
  #page;
  #leaving = false;

  constructor(page, onLeave) {
    this.#page = page;
    page.addEventListener('fullscreenchange', () => {
      if (!this.active && !this.#leaving) onLeave();
      this.#leaving = false;
    });
  }

  get available() {
    return Boolean(this.#page.fullscreenEnabled && this.#page.documentElement.requestFullscreen);
  }

  get active() {
    return Boolean(this.#page.fullscreenElement);
  }

  /** Browsers only allow this in answer to a key or a touch, and may still say no. */
  async toggle() {
    if (!this.available) return;
    try {
      if (this.active) {
        this.#leaving = true;
        await this.#page.exitFullscreen();
      } else {
        await this.#page.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
    } catch {
      this.#leaving = false; // the game plays on as it was
    }
  }
}
