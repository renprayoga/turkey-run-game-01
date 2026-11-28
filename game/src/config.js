// Pardon Run — tuning constants. One place for every number the game
// balances on, so difficulty can be tuned without touching the systems.
export const CONFIG = {
  // Canvas the game is designed for (scales to the window, keeps ratio).
  VIEW_W: 1280,
  VIEW_H: 800,
  GROUND_Y: 660,

  // The run: how far Giblet must travel to reach the Pardon Gate.
  GOAL_DISTANCE_M: 1200,
  BASE_SPEED: 7.0, // m/s at the start line
  MAX_SPEED: 13.0, // m/s at full sprint
  SPEED_PER_100M: 0.35, // speed gained per 100 m travelled

  // The farmer: gap in metres behind the turkey. A hit costs gap, a
  // clean stretch earns it back. Gap <= 0 means the farmer grabs him.
  FARMER_GAP_START: 26,
  FARMER_GAP_AFTER_GRAB: 18,
  GAP_LOSS_ON_HIT: 12,
  GAP_GAIN_PER_CORN: 0.8,
  GAP_GAIN_PER_CLEAN_JUMP: 0.4,
  GAP_WARNING_BELOW: 8,

  // Lives and scoring.
  LIVES_START: 3,
  SCORE_PER_METRE: 10,
  SCORE_CORN: 100,
  SCORE_FEATHER: 250,
  SCORE_ESCAPE_BONUS: 2000,

  // Turkey physics (pixels, seconds).
  GRAVITY: 2600,
  JUMP_VELOCITY: -980,
  DOUBLE_JUMP_VELOCITY: -820,
  SLIDE_TIME: 0.55,
  DASH_TIME: 0.22,
  DASH_COOLDOWN: 1.6,
  DASH_SPEED_MULT: 1.9,
  INVULNERABLE_TIME: 1.4,
  MUD_SLOW_MULT: 0.55,
  MUD_SLOW_TIME: 1.2,

  // Power-ups.
  GRAVY_TIME: 3.0, // slow-motion + invulnerable seconds

  // Spawning (metres between obstacle groups, tightens with distance).
  SPAWN_GAP_START: 55,
  SPAWN_GAP_END: 34,
  SPAWN_GAP_JITTER: 14,
  CORN_ARC_EVERY_M: 90,

  // Fixed-step loop.
  STEP: 1 / 60,
};
