import { Container } from '../../vendor/pixi.min.mjs';
import { LEVELS_PER_CHAPTER, chapterOf } from '../levels.js';
import { ForestScene } from './scenes/forest.js';

// One scene per chapter. Until all six exist, later levels keep the last one.
const SCENES = [ForestScene];

/** Shows the scene that belongs to a level. */
export class Scenery extends Container {
  #scene = null;
  #chapter = -1;

  constructor(width, height) {
    super();
    this.size = [width, height];
  }

  setLevel(level, instant = false) {
    let { chapter, step } = chapterOf(level);
    if (chapter >= SCENES.length) {
      chapter = SCENES.length - 1;
      step = LEVELS_PER_CHAPTER;
    }
    if (chapter !== this.#chapter) {
      this.#scene?.destroy({ children: true });
      this.#scene = this.addChild(new SCENES[chapter](...this.size));
      this.#chapter = chapter;
      instant = true;
    }
    this.#scene.setStep(step, instant);
  }

  update(ms) {
    this.#scene?.update(ms);
  }
}
