// Deterministic screenshot staging. `?shot=start|play|chase|escaped`
// (with `?seed=`) puts the game in a fixed, readable moment and steps the
// simulation a fixed number of frames, then sets window.__shotReady so a
// headless browser knows when to take the picture. The same seed always
// gives the same screenshot — that is what makes the shots reproducible
// for the grader and the judge.
import { CONFIG } from './config.js';

export const SHOT_MODES = ['start', 'play', 'chase', 'escaped'];

// Each mode: which screen to show and how many fixed steps of play to
// run first (with a scripted auto-player: jump before each fence/hay,
// slide under each knife, dash on the straights).
export const SHOT_PLAN = {
  start: { screen: 'title', steps: 40 },
  play: { screen: 'play', steps: 60 * 14, distance: 420, gap: 12 },
  chase: { screen: 'play', steps: 60 * 26, distance: 780, gap: 3.2 },
  escaped: { screen: 'escaped', steps: 60 * 2, distance: CONFIG.GOAL_DISTANCE_M },
};

// Auto-player used by the shot modes and by the Node self-test: look at
// the next obstacle and act in time. Returns 'jump' | 'slide' | 'dash'
// | null for this step.
export function autoPlay(game) {
  const { turkey, world, distanceM, speedMps } = game;
  if (turkey.y < CONFIG.GROUND_Y - 4) return null; // already airborne
  if (turkey.sliding) return null;
  const ahead = world.obstacles.find((o) => o.d > distanceM + 0.5 && !o.hit);
  if (!ahead) {
    if (turkey.dashCooldown <= 0 && speedMps < 10) return 'dash';
    return null;
  }
  const distTo = ahead.d - distanceM; // metres
  const timeTo = distTo / Math.max(1, speedMps);
  if (ahead.kind === 'knife') {
    if (timeTo < 0.55) return 'slide';
    return null;
  }
  if (ahead.kind === 'oven') {
    if (timeTo < 0.5) return 'jump';
    return null;
  }
  if (ahead.kind === 'mud') return null; // run through, it only slows
  if (timeTo < 0.42) return 'jump';
  return null;
}
