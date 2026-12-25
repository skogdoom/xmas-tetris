import { PIECE_TYPES } from './pieces.js';

/** 7-bag randomiser: every run of seven pieces holds each type once. */
export class Bag {
  #queue = [];
  #random;

  constructor(random = Math.random) {
    this.#random = random;
  }

  #fill(count) {
    while (this.#queue.length < count) {
      const bag = [...PIECE_TYPES];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.#random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.#queue.push(...bag);
    }
  }

  next() {
    this.#fill(1);
    return this.#queue.shift();
  }

  peek(count) {
    this.#fill(count);
    return this.#queue.slice(0, count);
  }
}
