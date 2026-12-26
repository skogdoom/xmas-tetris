const SPEED = 40; // art pixels a second
const BEFORE = 160; // a flight starts this far outside, as the reindeer reach far ahead of the sleigh
const AFTER = 60; // and ends this far outside on the other side

/**
 * Santa's sleigh and Odin crossing the sky from left to right. No Pixi here, so it can be tested.
 * They take turns, or once together is set, follow each other well apart.
 * flights holds how far each has come, or null while waiting out of sight.
 */
export class Parade {
  flights = [0, null];
  together = false;

  constructor(width) {
    this.lap = BEFORE + width + AFTER;
  }

  update(ms) {
    this.flights = this.flights.map((flown) => (flown === null ? null : flown + (ms * SPEED) / 1000));
    this.flights.forEach((flown, i) => {
      if (flown === null || flown < this.lap) return;
      const other = 1 - i;
      if (this.flights[other] === null) {
        this.flights[i] = null;
        this.flights[other] = 0;
      } else {
        this.flights[i] = 0;
      }
    });
    // The one waiting sets off when the other is far enough ahead, but will not be caught up either.
    const waiting = this.flights.indexOf(null);
    if (!this.together || waiting < 0) return;
    const ahead = this.flights[1 - waiting] / this.lap;
    if (ahead > 0.3 && ahead < 0.7) this.flights[waiting] = 0;
  }

  /** Where each one is, or null when out of sight. */
  get positions() {
    return this.flights.map((flown) => (flown === null ? null : {
      x: Math.round(flown) - BEFORE,
      y: Math.round(112 - Math.sin((flown / this.lap) * Math.PI) * 50),
    }));
  }
}
