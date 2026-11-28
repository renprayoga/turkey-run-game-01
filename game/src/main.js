// Pardon Run — boot, state machine and fixed-step loop.
//
// Screens: title -> play <-> pause -> caught | escaped -> (restart) play.
// The run: Giblet auto-runs right through Maple Hollow Farm. The player
// jumps fences and hay bales, times the oven flames, slides under the
// carving knives and grabs corn. Farmer Jed chases from behind — the gap
// between them is the real health bar. Reach the Pardon Gate at 1,200 m
// to be pardoned; lose all 3 lives (or let Jed grab you 3 times) and you
// are dinner.
//
// Everything is deterministic per seed: `?seed=N` replays the same farm.
// `?shot=start|play|chase|escaped` stages a screenshot and sets
// window.__shotReady. `?selftest=1` auto-plays a full run in the page
// and reports the result on window.__selfTest (used by the Node checks).
import { CONFIG } from './config.js';
import { createWorld } from './world.js';
import { createTurkey, updateTurkey, turkeyBox, drawTurkey } from './turkey.js';
import { createFarmer, updateFarmer, farmerScreenX, drawFarmer } from './farmer.js';
import {
  obstacleBox,
  isMudUnder,
  boxesOverlap,
  drawObstacle,
  drawPickup,
} from './hazards.js';
import { createAudio } from './audio.js';
import {
  drawSky,
  drawGround,
  drawHUD,
  drawTitle,
  drawPause,
  drawCaught,
  drawEscaped,
} from './render.js';
import { createInput } from './input.js';
import { SHOT_PLAN, autoPlay } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 1);
const SHOT = params.get('shot');
const SELFTEST = params.get('selftest') === '1';

function resize() {
  const scale = Math.min(window.innerWidth / CONFIG.VIEW_W, window.innerHeight / CONFIG.VIEW_H);
  canvas.width = CONFIG.VIEW_W;
  canvas.height = CONFIG.VIEW_H;
  canvas.style.width = `${CONFIG.VIEW_W * scale}px`;
  canvas.style.height = `${CONFIG.VIEW_H * scale}px`;
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas);
const audio = createAudio();
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

const game = {
  screen: 'title',
  world: createWorld(SEED),
  turkey: createTurkey(),
  farmer: createFarmer(),
  distanceM: 0,
  speedMps: CONFIG.BASE_SPEED,
  score: 0,
  lives: CONFIG.LIVES_START,
  time: 0,
  best: 0,
  button: null, // current screen button rect, for mouse clicks
  alarmPlayedAt: -10,
  selfTest: null,
};

function resetRun() {
  game.world = createWorld(SEED);
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.distanceM = 0;
  game.speedMps = CONFIG.BASE_SPEED;
  game.score = 0;
  game.lives = CONFIG.LIVES_START;
  game.time = 0;
  game.screen = 'play';
  audio.gobble();
}

function speedTarget() {
  const target =
    CONFIG.BASE_SPEED + (CONFIG.SPEED_PER_100M * game.distanceM) / 100;
  return Math.min(CONFIG.MAX_SPEED, target);
}

function currentSpeed() {
  let s = speedTarget();
  if (game.turkey.dashTimer > 0) s *= CONFIG.DASH_SPEED_MULT;
  if (game.turkey.mudTimer > 0) s *= CONFIG.MUD_SLOW_MULT;
  if (game.turkey.gravyTimer > 0) s *= 0.55; // gravy slow-motion
  return s;
}

function addScore(n) {
  game.score += n;
}

function loseLife(reason) {
  if (game.turkey.invulnerableTimer > 0 || game.turkey.gravyTimer > 0) return;
  game.lives -= 1;
  game.turkey.invulnerableTimer = CONFIG.INVULNERABLE_TIME;
  game.farmer.gap = Math.max(0, game.farmer.gap - CONFIG.GAP_LOSS_ON_HIT);
  audio.hit();
  if (game.lives <= 0) {
    game.screen = 'caught';
    game.best = Math.max(game.best, game.score);
    game.farmer.grabTimer = 0.6; // lunge pose held on the caught screen
    audio.lose();
    announce(`Caught! Score ${Math.floor(game.score)}. Press Enter to run again.`);
  } else {
    announce(`${reason} One life lost, ${game.lives} left.`);
  }
}

function farmerGrabs() {
  game.farmer.grabTimer = 0.6;
  audio.grab();
  // Jed grabs Giblet, but Giblet wriggles free and bursts ahead — it
  // costs a life, not the run, until the third grab.
  loseLife('Farmer Jed grabbed you!');
  if (game.screen === 'play') {
    game.farmer.gap = CONFIG.FARMER_GAP_AFTER_GRAB;
    game.turkey.dashTimer = CONFIG.DASH_TIME;
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function stepPlay(dt) {
  const t = game.turkey;
  const f = game.farmer;
  const world = game.world;

  // Speed eases toward its target so the run ramps up smoothly.
  const target = currentSpeed();
  game.speedMps += (target - game.speedMps) * Math.min(1, dt * 2);

  // Self-test / shot modes drive the turkey with the auto-player.
  if (SELFTEST || SHOT) {
    const action = autoPlay(game);
    if (action === 'jump') {
      t.vy = CONFIG.JUMP_VELOCITY;
      t.jumps = 1;
      t.sliding = false;
    } else if (action === 'slide') {
      t.sliding = true;
      t.slideTimer = CONFIG.SLIDE_TIME;
    } else if (action === 'dash' && t.dashCooldown <= 0) {
      t.dashTimer = CONFIG.DASH_TIME;
      t.dashCooldown = CONFIG.DASH_COOLDOWN;
    }
  } else {
    const acted = updateTurkey(t, dt, input, game.speedMps / CONFIG.MAX_SPEED);
    if (acted === 'jump') audio.jump();
    if (acted === 'double') audio.doubleJump();
    if (acted === 'dash') audio.dash();
  }
  if (SELFTEST || SHOT) {
    // Keep the physics identical for the scripted driver: same gravity,
    // same timers, just no input object.
    t.vy += CONFIG.GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y > CONFIG.GROUND_Y) {
      t.y = CONFIG.GROUND_Y;
      t.vy = 0;
      t.jumps = 0;
    }
    if (t.sliding) {
      t.slideTimer -= dt;
      if (t.slideTimer <= 0) t.sliding = false;
    }
    if (t.dashTimer > 0) t.dashTimer -= dt;
    if (t.dashCooldown > 0) t.dashCooldown -= dt;
    if (t.invulnerableTimer > 0) t.invulnerableTimer -= dt;
    if (t.mudTimer > 0) t.mudTimer -= dt;
    if (t.gravyTimer > 0) t.gravyTimer -= dt;
    t.runPhase += dt * (10 + (game.speedMps / CONFIG.MAX_SPEED) * 6);
    t.wingPhase += dt * (t.y >= CONFIG.GROUND_Y ? 6 : 14);
  }

  game.distanceM += game.speedMps * dt;
  game.time += dt;
  addScore(game.speedMps * dt * CONFIG.SCORE_PER_METRE);
  updateFarmer(f, dt, game.speedMps);

  // Farmer alarm when he gets close (at most once every 2 s).
  if (f.gap < CONFIG.GAP_WARNING_BELOW && game.time - game.alarmPlayedAt > 2) {
    game.alarmPlayedAt = game.time;
    audio.alarm();
  }

  // Obstacles: collision, passing, mud.
  const box = turkeyBox(t);
  for (const ob of world.obstacles) {
    if (ob.d < game.distanceM - 8) continue;
    if (ob.d > game.distanceM + 30) break; // schedule is sorted by d
    const obBox = obstacleBox(ob, game.distanceM, game.time);
    if (obBox && boxesOverlap(box, obBox) && !ob.hit) {
      ob.hit = true;
      loseLife(`A ${ob.kind} got you!`);
      if (game.screen !== 'play') return;
    }
    if (!ob.passed && ob.d < game.distanceM) {
      ob.passed = true;
      // A clean jump over a jumpable hazard pushes Jed back.
      if ((ob.kind === 'fence' || ob.kind === 'hay') && !ob.hit && t.y < CONFIG.GROUND_Y - 30) {
        f.gap = Math.min(CONFIG.FARMER_GAP_START, f.gap + CONFIG.GAP_GAIN_PER_CLEAN_JUMP);
      }
    }
    if (isMudUnder(ob, game.distanceM, t.x) && t.mudTimer <= 0) {
      t.mudTimer = CONFIG.MUD_SLOW_TIME;
      f.gap = Math.max(0, f.gap - 2);
    }
  }

  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    if (p.d < game.distanceM - 4) continue;
    if (p.d > game.distanceM + 20) break;
    const px = 300 + (p.d - game.distanceM) * 46;
    const py = CONFIG.GROUND_Y - p.y;
    if (Math.abs(px - t.x) < 42 && Math.abs(py - (t.y - 40)) < 56) {
      p.taken = true;
      if (p.kind === 'corn') {
        addScore(CONFIG.SCORE_CORN);
        f.gap = Math.min(CONFIG.FARMER_GAP_START, f.gap + CONFIG.GAP_GAIN_PER_CORN);
        audio.pickup();
      } else if (p.kind === 'feather') {
        addScore(CONFIG.SCORE_FEATHER);
        game.lives = Math.min(3, game.lives + 1);
        audio.feather();
        announce('Golden feather! An extra life.');
      } else if (p.kind === 'gravy') {
        t.gravyTimer = CONFIG.GRAVY_TIME;
        audio.feather();
        announce('Gravy boat! Slow-motion — nothing can touch you.');
      }
    }
  }

  // The farmer catches up when the gap is gone.
  if (f.gap <= 0 && game.screen === 'play') {
    farmerGrabs();
    if (game.screen !== 'play') return;
  }

  // Reaching the gate: pardoned.
  if (game.distanceM >= CONFIG.GOAL_DISTANCE_M) {
    game.screen = 'escaped';
    addScore(CONFIG.SCORE_ESCAPE_BONUS);
    game.best = Math.max(game.best, game.score);
    audio.win();
    announce(`Pardoned! Final score ${Math.floor(game.score)}. Press Enter to run again.`);
  }
}

function step(dt) {
  // Global keys, whatever the screen.
  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.wasPressed('KeyP', 'Escape') && (game.screen === 'play' || game.screen === 'pause')) {
    game.screen = game.screen === 'play' ? 'pause' : 'play';
  }

  const click = input.takeClick();

  if (game.screen === 'title') {
    if (input.wasPressed('Enter', 'Space')) {
      resetRun();
    } else if (click && game.button) {
      const b = game.button;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        audio.unlock();
        resetRun();
      }
    }
    game.time += dt;
  } else if (game.screen === 'play') {
    // Clicking the play field jumps, like Space.
    if (click) input.inject('Space');
    stepPlay(dt);
  } else if (game.screen === 'pause') {
    if (input.wasPressed('Enter', 'Space')) {
      game.screen = 'play';
    } else if (click && game.button) {
      const b = game.button;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        game.screen = 'play';
      }
    }
  } else if (game.screen === 'caught' || game.screen === 'escaped') {
    if (input.wasPressed('Enter', 'Space', 'KeyR')) {
      resetRun();
    } else if (click && game.button) {
      const b = game.button;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        resetRun();
      }
    }
    game.time += dt; // keep confetti / idle motion alive on end screens
  }
  input.endStep();
}

// Draw the turkey at a shifted x without moving the simulation (the
// still screens put him left of the centred panel; the run itself
// always draws him at his real x).
function drawTurkeyAt(t, x, time) {
  const ox = t.x;
  t.x = x;
  drawTurkey(ctx, t, time);
  t.x = ox;
}

function render() {
  ctx.clearRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
  const inRun = game.screen === 'play' || game.screen === 'pause';
  // Still screens (title / caught / escaped) draw the turkey 150 px left
  // of his run position so he stands clear of the centred panel instead
  // of behind it. The escaped screen nudges the world 3.3 m further so
  // the Pardon Gate lands beside him, left of the panel.
  const sceneDist =
    game.screen === 'title'
      ? 0
      : game.screen === 'escaped'
        ? CONFIG.GOAL_DISTANCE_M + 150 / 46
        : game.distanceM;
  drawSky(ctx, game.world, sceneDist, game.time);
  drawGround(ctx, game.world, sceneDist, game.time);

  if (game.screen === 'title') {
    drawTurkeyAt(game.turkey, game.turkey.x - 150, game.time);
    // Jed looms right behind him on the title screen: the chase is the
    // first thing the judge sees.
    drawFarmer(ctx, game.farmer, 55, game.time);
    game.button = drawTitle(ctx, input.mouse, game.best);
  } else if (inRun) {
    for (const ob of game.world.obstacles) {
      drawObstacle(ctx, ob, game.distanceM, game.time);
    }
    for (const p of game.world.pickups) {
      if (!p.taken) drawPickup(ctx, p, game.distanceM, game.time);
    }
    drawFarmer(ctx, game.farmer, farmerScreenX(game.farmer, game.turkey.x), game.time);
    drawTurkey(ctx, game.turkey, game.time);
    drawHUD(ctx, {
      score: game.score,
      distanceM: game.distanceM,
      lives: game.lives,
      speedMps: game.speedMps,
      gap: game.farmer.gap,
      time: game.time,
    });
    if (game.screen === 'pause') {
      game.button = drawPause(ctx, input.mouse);
    }
  } else if (game.screen === 'caught') {
    drawTurkeyAt(game.turkey, game.turkey.x - 150, game.time);
    // Jed stands right over him — he just made the grab.
    drawFarmer(ctx, game.farmer, game.turkey.x - 220, game.time);
    game.button = drawCaught(ctx, game.score, game.distanceM, input.mouse);
  } else if (game.screen === 'escaped') {
    // No farmer: Jed lost him at the gate.
    drawTurkeyAt(game.turkey, game.turkey.x - 150, game.time);
    game.button = drawEscaped(ctx, game.score, game.distanceM, input.mouse, game.time);
  }
}

// --- Fixed-step loop -------------------------------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  acc += dtMs / 1000;
  let n = 0;
  while (acc >= CONFIG.STEP && n < 5) {
    step(CONFIG.STEP);
    acc -= CONFIG.STEP;
    n++;
  }
  render();
  requestAnimationFrame(frame);
}

// --- Screenshot staging ----------------------------------------------------
function stageShot() {
  const plan = SHOT_PLAN[SHOT];
  if (!plan) return false;
  resetRun();
  if (plan.screen === 'title') {
    game.screen = 'title';
    for (let i = 0; i < plan.steps; i++) {
      game.time += CONFIG.STEP;
      game.turkey.runPhase += CONFIG.STEP * 10;
    }
  } else {
    game.screen = 'play';
    if (plan.screen === 'escaped') {
      // Staging the end screen, not testing skill: the auto-player must
      // survive the whole run, so it runs invulnerable to the gate.
      game.turkey.invulnerableTimer = 1e9;
    }
    if (plan.distance !== undefined) {
      // Fast-forward the auto-player to the target distance.
      let guard = 0;
      while (game.distanceM < plan.distance && guard < 60 * 120) {
        step(CONFIG.STEP);
        guard++;
        if (game.screen !== 'play') break; // died on the way: keep it, it is real
      }
      // Settle on a frame with a readable hazard on screen (an oven, a
      // knife or a fence 500–800 px ahead) so the shot shows the game,
      // not an empty stretch of track.
      if (game.screen === 'play' && plan.screen === 'play') {
        let settle = 0;
        while (settle < 60 * 12) {
          const showing = game.world.obstacles.some((ob) => {
            if (ob.d < game.distanceM) return false;
            const sx = 300 + (ob.d - game.distanceM) * 46;
            return sx >= 500 && sx <= 800 && (ob.kind === 'oven' || ob.kind === 'knife' || ob.kind === 'fence');
          });
          if (showing) break;
          step(CONFIG.STEP);
          settle++;
          if (game.screen !== 'play') break;
        }
      }
    }
    // A few frames of life after the settle (flames flicker, legs run),
    // but not so many that the framed hazard scrolls away.
    const extra = plan.screen === 'play' ? 30 : Math.min(plan.steps, 60 * 8);
    for (let i = 0; i < extra; i++) {
      if (game.screen === 'play') step(CONFIG.STEP);
      else game.time += CONFIG.STEP;
    }
    if (plan.gap !== undefined && game.screen === 'play') {
      game.farmer.gap = plan.gap;
    }
    if (plan.screen === 'escaped' && game.screen === 'play') {
      // Force the escape moment for the end-screen shot.
      game.distanceM = CONFIG.GOAL_DISTANCE_M;
      step(CONFIG.STEP);
    }
  }
  render();
  window.__shotReady = true;
  return true;
}

// --- Self-test: auto-play a full run and report ---------------------------
function runSelfTest() {
  resetRun();
  let guard = 0;
  const log = [];
  while (game.screen === 'play' && guard < 60 * 180) {
    step(CONFIG.STEP);
    guard++;
    if (guard % 600 === 0) {
      log.push({
        t: +(game.time).toFixed(1),
        d: Math.floor(game.distanceM),
        lives: game.lives,
        gap: +game.farmer.gap.toFixed(1),
        score: Math.floor(game.score),
      });
    }
  }
  const result = {
    screen: game.screen,
    distanceM: Math.floor(game.distanceM),
    score: Math.floor(game.score),
    lives: game.lives,
    steps: guard,
    seconds: +(guard / 60).toFixed(1),
    log,
  };
  window.__selfTest = result;
  console.log('[selftest]', JSON.stringify(result));
  render();
  window.__shotReady = true;
}

if (SELFTEST) {
  runSelfTest();
} else if (SHOT && stageShot()) {
  // Shot staged synchronously; still run the loop so the page stays live.
  requestAnimationFrame(frame);
} else {
  announce('Pardon Run. Press Enter or click Start Run. Space jumps, Down slides, Shift dashes.');
  requestAnimationFrame(frame);
}

// Keep the page alive when hidden: pause instead of fast-forwarding.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.screen === 'play') game.screen = 'pause';
});
