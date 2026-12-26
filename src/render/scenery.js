import { Container } from 'pixi.js';
import { chapterOf } from '../levels.js';
import { ForestScene } from './scenes/forest.js';
import { HolyNightScene } from './scenes/holynight.js';
import { NewYearScene } from './scenes/newyear.js';
import { TreeScene } from './scenes/tree.js';
import { VillageScene } from './scenes/village.js';
import { WorkshopScene } from './scenes/workshop.js';
import { YuleScene } from './scenes/yule.js';

// One scene per chapter, and the secret level last.
const SCENES = [ForestScene, YuleScene, VillageScene, TreeScene, WorkshopScene, HolyNightScene, NewYearScene];

/** Shows the scene that belongs to a level. */
export class Scenery extends Container {
  #scene = null;
  #chapter = -1;

  constructor(width, height) {
    super();
    this.size = [width, height];
  }

  setLevel(level, instant = false) {
    const { chapter, step } = chapterOf(level);
    if (chapter !== this.#chapter) {
      this.#scene?.dispose();
      this.#scene = this.addChild(new SCENES[chapter](...this.size));
      this.#chapter = chapter;
      instant = true;
    }
    this.#scene.setStep(step, instant);
  }

  /** Lines removed on a level with a finale. Its scene builds up with them, and the last one starts the finale. */
  setFinaleStep(step) {
    this.#scene?.setFinaleStep?.(step);
  }

  /** Makes the next setLevel start with a fresh scene. */
  renew() {
    this.#chapter = -1;
  }

  /** A firework lights up the scene. */
  flash(x, y, color) {
    this.#scene?.flash?.(x, y, color);
  }

  get topColor() {
    return this.#scene?.topColor ?? '#090d26';
  }

  update(ms) {
    this.#scene?.update(ms);
  }
}
