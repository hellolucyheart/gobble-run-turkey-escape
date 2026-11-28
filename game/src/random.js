// Gobble Run — a small seeded random generator. Every random choice in the game flows from
// one of these, started from a fixed seed, so a run with the same seed and the same inputs
// plays out identically, step for step.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class SeededRandom {
  constructor(seed) {
    this.next = mulberry32(seed);
  }

  // A float in [min, max).
  range(min, max) {
    return min + this.next() * (max - min);
  }

  // An integer in [min, max], both ends included.
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  // True with the given probability (0..1).
  chance(probability) {
    return this.next() < probability;
  }

  // One entry of the array, uniformly.
  pick(entries) {
    return entries[Math.floor(this.next() * entries.length)];
  }
}
