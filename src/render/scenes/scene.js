import { Container, Sprite, Texture } from '../../../vendor/pixi.min.mjs';
import { PixelCanvas, seededRandom } from '../pixels.js';

const FADE_MS = 1500;

/**
 * Base for the chapter scenes. A subclass paints the still picture in paint(c, step)
 * and adds moving things with fromStep(step, object), which shows them from that step on.
 */
export class Scene extends Container {
  #backdrops = new Map();
  #appearing = [];
  #twinkles = [];
  #step = 0;
  #flakes = [];
  #snow = null;

  constructor(width, height) {
    super();
    this.sceneWidth = width;
    this.sceneHeight = height;
    this.time = 0;
    this.topColor = '#090d26'; // continues the sky above the picture on tall screens
    this.back = this.addChild(new Container());
  }

  paint(_canvas, _step) {}
  onStep(_step, _previous) {}
  animate(_ms, _step) {}

  fromStep(step, object, parent = this) {
    if (object.parent !== parent) parent.addChild(object);
    object.visible = false;
    this.#appearing.push({ step, object });
    return object;
  }

  addTwinkle(x, y, phase, parent = this) {
    const sprite = parent.addChild(new Sprite(Texture.WHITE));
    sprite.setSize(1);
    sprite.position.set(Math.floor(x), Math.floor(y));
    this.#twinkles.push({ sprite, phase: phase * 19 });
  }

  addStars(count = 26, seed = 5) {
    const random = seededRandom(seed);
    for (let i = 0; i < count; i++) {
      this.addTwinkle(random() * this.sceneWidth, random() ** 1.4 * 140, random());
    }
  }

  addSnow(count) {
    const random = seededRandom(9);
    this.#snow = this.addChild(new Container());
    for (let i = 0; i < count; i++) {
      const near = i % 5 === 0;
      const sprite = this.#snow.addChild(new Sprite(Texture.WHITE));
      sprite.setSize(near ? 2 : 1);
      sprite.alpha = near ? 0.95 : 0.4 + random() * 0.4;
      this.#flakes.push({
        sprite,
        x: random() * this.sceneWidth,
        y: random() * this.sceneHeight,
        speed: near ? 24 + random() * 8 : 10 + random() * 9,
        sway: random() * 6.28,
      });
    }
    return this.#snow;
  }

  setStep(step, instant = false) {
    if (step === this.#step) return;
    const previous = this.#step;
    this.#step = step;
    if (!this.#backdrops.has(step)) {
      const canvas = new PixelCanvas(this.sceneWidth, this.sceneHeight);
      this.paint(canvas, step);
      this.#backdrops.set(step, canvas.toTexture());
    }
    const sprite = this.back.addChild(new Sprite(this.#backdrops.get(step)));
    sprite.alpha = instant ? 1 : 0;
    for (const { step: from, object } of this.#appearing) {
      if (object.visible !== step >= from) {
        object.visible = step >= from;
        object.fade = instant ? 1 : 0;
        object.alpha = object.fade;
      }
    }
    this.onStep(step, previous);
  }

  update(ms) {
    this.time += ms;
    const newest = this.back.children.at(-1);
    if (newest.alpha < 1) newest.alpha = Math.min(1, newest.alpha + ms / FADE_MS);
    while (this.back.children.length > 1 && newest.alpha >= 1) this.back.children[0].destroy();

    for (const { object } of this.#appearing) {
      if (object.visible && object.fade < 1) {
        object.fade = Math.min(1, object.fade + ms / FADE_MS);
        object.alpha = object.fade;
      }
    }
    for (const { sprite, phase } of this.#twinkles) {
      sprite.alpha = Math.max(0, Math.sin(this.time / 900 + phase)) ** 3;
    }
    if (this.#snow?.visible) this.#updateSnow(ms);
    this.animate(ms, this.#step);
  }

  /** Frees the painted pictures too, since each scene paints its own. */
  dispose() {
    this.destroy({ children: true });
    for (const texture of this.#backdrops.values()) texture.destroy(true);
  }

  #updateSnow(ms) {
    for (const flake of this.#flakes) {
      flake.y += (flake.speed * ms) / 1000;
      if (flake.y > this.sceneHeight) flake.y -= this.sceneHeight + 4;
      const x = flake.x + Math.sin(this.time / 1400 + flake.sway) * 5 + flake.y * 0.12;
      const wrapped = ((Math.floor(x) % this.sceneWidth) + this.sceneWidth) % this.sceneWidth;
      flake.sprite.position.set(wrapped, Math.floor(flake.y));
    }
  }
}
