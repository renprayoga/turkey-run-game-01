// Giblet, the turkey. Fixed screen x, world scrolls past him. Physics:
// run, jump (with a double jump), slide under knives, dash for a burst.
// Drawn procedurally on canvas — brown body, fanned tail, red wattle,
// flapping wings, running legs — no image assets.
import { CONFIG } from './config.js';

export function createTurkey() {
  return {
    x: 300, // fixed screen position
    y: CONFIG.GROUND_Y, // feet on the ground
    vy: 0,
    jumps: 0,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerableTimer: 0,
    mudTimer: 0,
    gravyTimer: 0,
    runPhase: 0,
    wingPhase: 0,
    dead: false,
  };
}

export function updateTurkey(t, dt, input, speedMult) {
  const onGround = t.y >= CONFIG.GROUND_Y;
  if (onGround) {
    t.y = CONFIG.GROUND_Y;
    t.vy = 0;
    t.jumps = 0;
  }

  // Jump / double jump.
  if (input.wasPressed('Space', 'ArrowUp', 'KeyW')) {
    if (onGround) {
      t.vy = CONFIG.JUMP_VELOCITY;
      t.jumps = 1;
      t.sliding = false;
      return 'jump';
    } else if (t.jumps === 1) {
      t.vy = CONFIG.DOUBLE_JUMP_VELOCITY;
      t.jumps = 2;
      return 'double';
    }
  }
  // Slide: low profile under the flying knives.
  if (input.wasPressed('ArrowDown', 'KeyS') && onGround) {
    t.sliding = true;
    t.slideTimer = CONFIG.SLIDE_TIME;
  }
  // Dash: a short burst that also clears a little extra gap.
  if (input.wasPressed('ShiftLeft', 'ShiftRight', 'ArrowRight', 'KeyD') && t.dashCooldown <= 0) {
    t.dashTimer = CONFIG.DASH_TIME;
    t.dashCooldown = CONFIG.DASH_COOLDOWN;
    return 'dash';
  }

  t.vy += CONFIG.GRAVITY * dt;
  t.y += t.vy * dt;
  if (t.y > CONFIG.GROUND_Y) {
    t.y = CONFIG.GROUND_Y;
    t.vy = 0;
  }

  if (t.sliding) {
    t.slideTimer -= dt;
    if (t.slideTimer <= 0 || !onGround) t.sliding = false;
  }
  if (t.dashTimer > 0) t.dashTimer -= dt;
  if (t.dashCooldown > 0) t.dashCooldown -= dt;
  if (t.invulnerableTimer > 0) t.invulnerableTimer -= dt;
  if (t.mudTimer > 0) t.mudTimer -= dt;
  if (t.gravyTimer > 0) t.gravyTimer -= dt;

  // Run cycle speeds up with the world speed.
  t.runPhase += dt * (10 + speedMult * 6);
  t.wingPhase += dt * (onGround ? 6 : 14);
  return null;
}

// Body box used for collisions (smaller when sliding).
export function turkeyBox(t) {
  if (t.sliding) return { x: t.x - 34, y: t.y - 34, w: 76, h: 34 };
  return { x: t.x - 26, y: t.y - 78, w: 56, h: 78 };
}

export function drawTurkey(ctx, t, time) {
  const blink = t.invulnerableTimer > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const bob = Math.sin(t.runPhase * 2) * (t.y >= CONFIG.GROUND_Y ? 3 : 0);
  const x = t.x;
  const y = t.y + bob;

  ctx.save();
  ctx.translate(x, y);

  if (t.sliding) {
    // Low, stretched slide: body horizontal, tail up behind.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(-6, -16, 40, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(28, -18, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head forward, beak out.
    ctx.fillStyle = '#a06838';
    ctx.beginPath();
    ctx.arc(44, -20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8912d';
    ctx.beginPath();
    ctx.moveTo(54, -23);
    ctx.lineTo(66, -18);
    ctx.lineTo(54, -14);
    ctx.closePath();
    ctx.fill();
    // Legs trailing.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.lineTo(-48, 0);
    ctx.moveTo(-26, -8);
    ctx.lineTo(-40, 0);
    ctx.stroke();
  } else {
    const legSwing = Math.sin(t.runPhase) * (t.y >= CONFIG.GROUND_Y ? 14 : 4);
    const air = t.y < CONFIG.GROUND_Y;
    // Tail fan: five feathers fanning behind.
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.32;
      const len = 52 - Math.abs(i) * 7;
      ctx.strokeStyle = i % 2 === 0 ? '#8b5a2b' : '#6e3f1c';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -52);
      ctx.lineTo(-14 + Math.cos(a) * len, -52 + Math.sin(a) * len);
      ctx.stroke();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(-14 + Math.cos(a) * len, -52 + Math.sin(a) * len, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Legs.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -22);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -22);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(0, -44, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -40, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping harder in the air.
    const flap = Math.sin(t.wingPhase) * (air ? 0.9 : 0.35);
    ctx.fillStyle = '#5d3413';
    ctx.save();
    ctx.translate(-4, -48);
    ctx.rotate(-0.5 + flap);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck + head.
    ctx.fillStyle = '#a06838';
    ctx.beginPath();
    ctx.ellipse(20, -72, 9, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(28, -86, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = '#e8912d';
    ctx.beginPath();
    ctx.moveTo(38, -88);
    ctx.lineTo(52, -84);
    ctx.lineTo(38, -80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(34, -76, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(31, -89, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Little red head tuft.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, -98);
    ctx.lineTo(24, -104);
    ctx.moveTo(30, -98);
    ctx.lineTo(30, -105);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
