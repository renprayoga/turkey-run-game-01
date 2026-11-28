// Hazards: the oven, the carving knife, fences, hay bales and mud.
// Each obstacle is placed at a world distance (metres); its screen x is
// the turkey's x plus the offset. Collision boxes are forgiving on purpose
// — a graze is not a hit — because a runner that feels unfair is not fun.
import { CONFIG } from './config.js';
import { PX_PER_M } from './world.js';
import { mulberry32 } from './random.js';

// Oven flame cycle: 1.6 s roaring, 1.2 s low. The player times the pass
// or jumps clean over the oven while the flame is low.
export function ovenFlameAt(time, seed) {
  const rng = mulberry32(seed);
  const offset = rng() * 2.8; // each oven starts its cycle differently
  const t = (time + offset) % 2.8;
  return t < 1.6 ? 1 : 0.25; // 1 = roaring, 0.25 = low embers
}

export function obstacleScreenX(ob, distanceM) {
  return 300 + (ob.d - distanceM) * PX_PER_M;
}

// Box the player must avoid. Returns null when the hazard is harmless
// right now (oven flame low counts as a smaller box, knife only at its
// flying height, mud only slows — no damage box at all).
export function obstacleBox(ob, distanceM, time) {
  const x = obstacleScreenX(ob, distanceM);
  if (x < -160 || x > 1440) return null;
  const ground = CONFIG.GROUND_Y;
  switch (ob.kind) {
    case 'fence':
      return { x: x - 22, y: ground - 62, w: 44, h: 62 };
    case 'hay':
      return { x: x - 34, y: ground - 92, w: 68, h: 92 };
    case 'oven': {
      const flame = ovenFlameAt(time, ob.seed);
      const h = flame > 0.5 ? 150 : 64;
      return { x: x - 40, y: ground - h, w: 80, h };
    }
    case 'knife': {
      // The knife sweeps across at head height, dipping in a sine arc.
      const ky = ground - 96 + Math.sin(time * 3 + ob.seed) * 18;
      return { x: x - 34, y: ky - 12, w: 68, h: 24 };
    }
    case 'mud':
      return null; // slows, never hurts
    default:
      return null;
  }
}

export function isMudUnder(ob, distanceM, turkeyX) {
  if (ob.kind !== 'mud') return false;
  const x = obstacleScreenX(ob, distanceM);
  return Math.abs(x - turkeyX) < 52;
}

export function boxesOverlap(a, b) {
  // Forgiving: shrink both boxes by 6 px on each side before testing.
  return (
    a.x + 6 < b.x + b.w - 6 &&
    a.x + a.w - 6 > b.x + 6 &&
    a.y + 6 < b.y + b.h - 6 &&
    a.y + a.h - 6 > b.y + 6
  );
}

export function drawObstacle(ctx, ob, distanceM, time) {
  const x = obstacleScreenX(ob, distanceM);
  if (x < -200 || x > 1480) return;
  const ground = CONFIG.GROUND_Y;
  switch (ob.kind) {
    case 'fence': {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 22, ground);
      ctx.lineTo(x - 22, ground - 58);
      ctx.moveTo(x + 22, ground);
      ctx.lineTo(x + 22, ground - 58);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 30, ground - 22);
      ctx.lineTo(x + 30, ground - 22);
      ctx.moveTo(x - 30, ground - 46);
      ctx.lineTo(x + 30, ground - 46);
      ctx.stroke();
      break;
    }
    case 'hay': {
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.arc(x, ground - 44, 42, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#a8842a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 14, ground - 84 + Math.abs(i) * 8);
        ctx.lineTo(x + i * 14, ground - 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8c93a';
      ctx.beginPath();
      ctx.arc(x - 12, ground - 60, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'oven': {
      const flame = ovenFlameAt(time, ob.seed);
      // Brick oven body.
      ctx.fillStyle = '#7a3b2e';
      ctx.beginPath();
      ctx.roundRect(x - 42, ground - 64, 84, 64, 8);
      ctx.fill();
      ctx.fillStyle = '#5d2a20';
      ctx.fillRect(x - 42, ground - 64, 84, 10);
      // Glowing door.
      ctx.fillStyle = flame > 0.5 ? '#ff9d00' : '#7a3b1e';
      ctx.beginPath();
      ctx.roundRect(x - 24, ground - 52, 48, 40, 12);
      ctx.fill();
      ctx.strokeStyle = '#3d1a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 24, ground - 32);
      ctx.lineTo(x + 24, ground - 32);
      ctx.stroke();
      // Flame licking out of the top when roaring.
      if (flame > 0.5) {
        const flick = Math.sin(time * 22 + ob.seed) * 6;
        ctx.fillStyle = '#ff6a00';
        ctx.beginPath();
        ctx.moveTo(x - 26, ground - 64);
        ctx.quadraticCurveTo(x - 30 + flick, ground - 120, x, ground - 138);
        ctx.quadraticCurveTo(x + 30 - flick, ground - 120, x + 26, ground - 64);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.moveTo(x - 14, ground - 64);
        ctx.quadraticCurveTo(x - 10, ground - 104, x, ground - 112);
        ctx.quadraticCurveTo(x + 10, ground - 104, x + 14, ground - 64);
        ctx.closePath();
        ctx.fill();
      }
      // Chimney smoke.
      ctx.fillStyle = 'rgba(120,120,120,0.5)';
      ctx.beginPath();
      ctx.arc(x + 26 + Math.sin(time * 2) * 4, ground - 92 - ((time * 12) % 40), 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'knife': {
      const ky = ground - 96 + Math.sin(time * 3 + ob.seed) * 18;
      ctx.save();
      ctx.translate(x, ky);
      ctx.rotate(-0.35 + Math.sin(time * 3 + ob.seed) * 0.1);
      // Blade with a glint.
      ctx.fillStyle = '#d7dee8';
      ctx.beginPath();
      ctx.moveTo(-34, -5);
      ctx.lineTo(18, -7);
      ctx.lineTo(34, 0);
      ctx.lineTo(18, 7);
      ctx.lineTo(-34, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-24, -4, 34, 2);
      // Handle.
      ctx.fillStyle = '#5d3413';
      ctx.beginPath();
      ctx.roundRect(-52, -7, 20, 14, 4);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'mud': {
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x, ground - 2, 58, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6a45';
      ctx.beginPath();
      ctx.ellipse(x - 14, ground - 4, 16, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 18, ground - 3, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

export function drawPickup(ctx, p, distanceM, time) {
  const x = 300 + (p.d - distanceM) * PX_PER_M;
  if (x < -60 || x > 1340) return;
  const bob = Math.sin(time * 4 + p.d) * 4;
  if (p.kind === 'corn') {
    const y = CONFIG.GROUND_Y - p.y + bob;
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.ellipse(x, y, 12, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0a92e';
    for (let r = -1; r <= 1; r++) {
      ctx.fillRect(x - 7 + r * 7, y - 11, 2, 22);
    }
    ctx.fillStyle = '#4e9b47';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 12);
    ctx.lineTo(x + 10, y + 12);
    ctx.lineTo(x, y + 24);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'feather') {
    const y = CONFIG.GROUND_Y - p.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2) * 0.2);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 20, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0a92e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  } else if (p.kind === 'gravy') {
    const y = CONFIG.GROUND_Y - p.y + bob;
    ctx.fillStyle = '#f5f0e6';
    ctx.beginPath();
    ctx.roundRect(x - 16, y - 12, 32, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(x, y - 10, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAVY', x, y + 5);
  }
}
