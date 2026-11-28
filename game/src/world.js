// The farm Giblet runs through: seeded scenery (hills, barn, fences,
// pines, pumpkins, clouds, falling leaves) and the obstacle / pickup
// schedule for the whole 1200 m. Everything is placed in metres from the
// start line, so the run is identical for a given seed.
import { CONFIG } from './config.js';
import { mulberry32, range, intRange, pick, makeNoise1D } from './random.js';

// Metres -> pixels on screen. The turkey runs at a fixed screen x; the
// world scrolls past him, so distances are measured in metres and drawn
// by converting the offset from the turkey.
export const PX_PER_M = 46;

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const noise = makeNoise1D(seed + 7);

  // --- Scenery, placed once per seed -------------------------------------
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    clouds.push({
      x: range(rng, 0, CONFIG.GOAL_DISTANCE_M),
      y: range(rng, 40, 190),
      s: range(rng, 0.7, 1.6),
      speed: range(rng, 2, 6),
    });
  }
  const pines = [];
  for (let d = 30; d < CONFIG.GOAL_DISTANCE_M; d += range(rng, 26, 60)) {
    pines.push({ d, h: range(rng, 90, 170), lean: range(rng, -0.08, 0.08) });
  }
  const fences = [];
  for (let d = 18; d < CONFIG.GOAL_DISTANCE_M; d += range(rng, 40, 90)) {
    fences.push({ d, len: range(rng, 60, 140) });
  }
  const pumpkins = [];
  for (let d = 25; d < CONFIG.GOAL_DISTANCE_M; d += range(rng, 55, 130)) {
    pumpkins.push({ d, r: range(rng, 12, 20) });
  }
  const leaves = [];
  for (let i = 0; i < 90; i++) {
    leaves.push({
      d: range(rng, 0, CONFIG.GOAL_DISTANCE_M),
      y: range(rng, 0, 620),
      s: range(rng, 3, 7),
      drift: range(rng, 8, 26),
      phase: range(rng, 0, Math.PI * 2),
      color: pick(rng, ['#e07840', '#d9a441', '#b8542e', '#c97b2d']),
    });
  }
  // The barn sits near the start (the farmhouse Giblet escapes from) and
  // the Pardon Gate — two pine posts with a golden arch — at the goal.
  const barn = { d: 6, w: 240, h: 190 };

  // --- Obstacles & pickups, one seeded schedule for the whole run --------
  // Kinds: 'fence' (jump), 'hay' (tall jump), 'oven' (timed flames),
  // 'knife' (flies at head height — slide under), 'mud' (slows you).
  const obstacles = [];
  const pickups = [];
  let d = 70; // first hazard after a gentle warm-up stretch
  let sinceCorn = 0;
  while (d < CONFIG.GOAL_DISTANCE_M - 60) {
    const progress = d / CONFIG.GOAL_DISTANCE_M;
    const gap = CONFIG.SPAWN_GAP_START + (CONFIG.SPAWN_GAP_END - CONFIG.SPAWN_GAP_START) * progress;
    d += gap + range(rng, -CONFIG.SPAWN_GAP_JITTER / 2, CONFIG.SPAWN_GAP_JITTER / 2);
    if (d >= CONFIG.GOAL_DISTANCE_M - 60) break;
    const roll = rng();
    let kind;
    if (roll < 0.3) kind = 'fence';
    else if (roll < 0.48) kind = 'hay';
    else if (roll < 0.66) kind = 'oven';
    else if (roll < 0.86) kind = 'knife';
    else kind = 'mud';
    // Never stack two ovens or two knives back to back: the player needs
    // a readable rhythm, not a wall.
    const prev = obstacles[obstacles.length - 1];
    if (prev && prev.kind === kind && (kind === 'oven' || kind === 'knife')) {
      kind = 'fence';
    }
    obstacles.push({ kind, d, seed: intRange(rng, 1, 999999), passed: false, hit: false });
    // Corn arcs over jumpable hazards; a flat trail elsewhere.
    sinceCorn += gap;
    if (kind === 'fence' || kind === 'hay') {
      for (let i = -1; i <= 1; i++) {
        pickups.push({ kind: 'corn', d: d + i * 1.1, y: 150 - Math.abs(i) * 55, taken: false });
      }
    } else if (sinceCorn > CONFIG.CORN_ARC_EVERY_M) {
      for (let i = 0; i < 4; i++) {
        pickups.push({ kind: 'corn', d: d - 6 + i * 1.4, y: 60, taken: false });
      }
      sinceCorn = 0;
    }
    // Rare treats: a golden feather (extra life) and a gravy boat
    // (slow-motion) roughly once each per run, never near the goal.
    if (rng() < 0.05 && d < CONFIG.GOAL_DISTANCE_M - 200) {
      pickups.push({ kind: 'feather', d: d + 4, y: 120, taken: false });
    }
    if (rng() < 0.04 && d > 200 && d < CONFIG.GOAL_DISTANCE_M - 200) {
      pickups.push({ kind: 'gravy', d: d + 5, y: 60, taken: false });
    }
  }

  return {
    seed,
    clouds,
    pines,
    fences,
    pumpkins,
    leaves,
    barn,
    obstacles,
    pickups,
    noise,
    // Height of the rolling hills at a world distance (drawn behind).
    hillHeightAt(distM) {
      return 40 + noise(distM * 0.02) * 34;
    },
  };
}
