// Farmer Jed, the chaser. He runs a fixed gap behind the turkey; the gap
// is the game's real health bar. Hits and mud let him close in, corn and
// clean jumps push him back. When the gap hits zero he grabs the turkey:
// a life is lost and Giblet bursts ahead. Drawn procedurally — straw hat,
// overalls, pitchfork, angry moustache.
import { CONFIG } from './config.js';

export function createFarmer() {
  return {
    gap: CONFIG.FARMER_GAP_START, // metres behind the turkey
    runPhase: 0,
    grabTimer: 0, // lunge animation after a grab
    shouting: false,
  };
}

export function updateFarmer(f, dt, speedMps) {
  // He keeps pace with the run; the gap itself is moved by game events
  // (hits, corn, jumps) in main.js, not by his speed.
  f.runPhase += dt * (9 + speedMps * 0.5);
  if (f.grabTimer > 0) f.grabTimer -= dt;
  f.shouting = f.gap < CONFIG.GAP_WARNING_BELOW;
}

// Screen x of the farmer, from the gap in metres. The gap is drawn
// compressed (90 px + 8 px per metre, not the world's 46 px per metre):
// at the true scale a 26 m gap would put him a whole screen behind the
// turkey and the chase would be invisible. The HUD's danger bar always
// shows the true gap in metres.
export function farmerScreenX(f, turkeyX) {
  const px = 90 + f.gap * 8;
  return Math.max(turkeyX - px, -90);
}

export function drawFarmer(ctx, f, x, time) {
  const y = CONFIG.GROUND_Y;
  const swing = Math.sin(f.runPhase) * 16;
  const lunge = f.grabTimer > 0 ? Math.sin(f.grabTimer * 18) * 8 : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Legs (overalls).
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -46);
  ctx.lineTo(-4 + swing, 0);
  ctx.moveTo(6, -46);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Body: red plaid shirt.
  ctx.fillStyle = '#a93226';
  ctx.beginPath();
  ctx.roundRect(-16, -88, 34, 46, 8);
  ctx.fill();
  ctx.strokeStyle = '#7b241c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -72);
  ctx.lineTo(18, -72);
  ctx.moveTo(-16, -58);
  ctx.lineTo(18, -58);
  ctx.moveTo(1, -88);
  ctx.lineTo(1, -42);
  ctx.stroke();
  // Overalls straps.
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -88);
  ctx.lineTo(-6, -62);
  ctx.moveTo(12, -88);
  ctx.lineTo(8, -62);
  ctx.stroke();
  // Arm reaching forward, holding the pitchfork.
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(12, -80);
  ctx.lineTo(34, -64 + Math.sin(f.runPhase * 2) * 3);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, -96);
  ctx.lineTo(44, -52);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(44 + i * 6, -52);
    ctx.lineTo(48 + i * 6, -70);
    ctx.stroke();
  }
  // Head, moustache, angry brows.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(2, -102, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.ellipse(2, -96, 10, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c1a12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6, -108);
  ctx.lineTo(0, -105);
  ctx.moveTo(10, -108);
  ctx.lineTo(4, -105);
  ctx.stroke();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(-3, -104, 2, 0, Math.PI * 2);
  ctx.arc(7, -104, 2, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath();
  ctx.ellipse(2, -112, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -116, 13, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a93226';
  ctx.fillRect(-11, -117, 26, 4);

  // Shout bubble when he is close: the warning the player reads.
  if (f.shouting) {
    const bobY = Math.sin(time * 6) * 3;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = 'GOBBLE ALL YOU WANT — DINNER TIME!';
    const w = ctx.measureText(label).width + 24;
    // Keep the bubble on screen when the farmer runs near the left edge.
    const cx = Math.max(w / 2 + 8, 10);
    const bx = cx - w / 2;
    const by = -168 + bobY;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#a93226';
    ctx.beginPath();
    ctx.moveTo(cx - 6, by + 32);
    ctx.lineTo(cx + 2, by + 44);
    ctx.lineTo(cx + 6, by + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7b241c';
    ctx.fillText(label, cx, by + 22);
  }
  ctx.restore();
}
