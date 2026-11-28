// Seeded random numbers (mulberry32). The whole run — scenery, obstacle
// order, pickup placement — comes from one seed, so `?seed=1` replays the
// same farm every time and the screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Small helpers that all take the rng explicitly, so call order is the
// only thing that decides the stream.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Deterministic 1D value noise for the hills: smooth, seeded, cheap.
export function makeNoise1D(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const grid = new Float32Array(256);
  for (let i = 0; i < 256; i++) grid[i] = rng() * 2 - 1;
  const fade = (t) => t * t * (3 - 2 * t);
  return function noise(x) {
    const xi = Math.floor(x);
    const xf = x - xi;
    const a = grid[((xi % 256) + 256) % 256];
    const b = grid[(((xi + 1) % 256) + 256) % 256];
    return a + (b - a) * fade(xf);
  };
}
