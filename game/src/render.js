// Everything drawn behind / around the gameplay: the sunset sky, sun,
// clouds, hills, barn, fences, pines, pumpkins, leaves, the ground, the
// HUD (score, distance, lives, speed, progress bar) and the four screens
// (title, pause, caught, escaped). Warm autumn colours, high contrast,
// readable when the screenshot is shrunk to a contact sheet.
import { CONFIG } from './config.js';
import { PX_PER_M } from './world.js';

const SKY_TOP = '#ff9a3c';
const SKY_MID = '#ffb347';
const SKY_LOW = '#ffe3a3';

export function drawSky(ctx, world, distanceM, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.VIEW_H);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.45, SKY_MID);
  g.addColorStop(0.75, SKY_LOW);
  g.addColorStop(1, '#f7c873');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);

  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1060, 150, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(1060, 150, 92, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly with the world.
  for (const c of world.clouds) {
    const x = ((c.x * 8 - distanceM * 8 - time * c.speed) % 1600 + 1600) % 1600 - 160;
    ctx.fillStyle = 'rgba(255, 248, 235, 0.85)';
    ctx.beginPath();
    ctx.ellipse(x, c.y, 52 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * c.s, c.y + 4, 34 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 32 * c.s, c.y + 5, 30 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills (two layers, slow parallax).
  drawHills(ctx, world, distanceM, 0.12, '#d98a4b', 470);
  drawHills(ctx, world, distanceM, 0.25, '#b96a35', 540);

  // Pine line on the far ridge.
  for (const p of world.pines) {
    const x = 300 + (p.d - distanceM) * PX_PER_M * 0.25 - 200;
    if (x < -80 || x > 1360) continue;
    drawPine(ctx, x, 560, p.h * 0.55, '#7a4a21', p.lean);
  }
}

function drawHills(ctx, world, distanceM, parallax, color, baseY) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.VIEW_H);
  for (let x = 0; x <= CONFIG.VIEW_W; x += 16) {
    const d = distanceM + (x / PX_PER_M) * parallax;
    const y = baseY - world.hillHeightAt(d) * (parallax < 0.2 ? 1.6 : 1.1);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CONFIG.VIEW_W, CONFIG.VIEW_H);
  ctx.closePath();
  ctx.fill();
}

export function drawPine(ctx, x, baseY, h, color, lean) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + lean * h, baseY - h);
  ctx.lineTo(x - h * 0.24, baseY - h * 0.45);
  ctx.lineTo(x - h * 0.1, baseY - h * 0.45);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x + h * 0.1, baseY - h * 0.45);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3413';
  ctx.fillRect(x - 4, baseY - 8, 8, 10);
}

export function drawGround(ctx, world, distanceM, time) {
  const ground = CONFIG.GROUND_Y;
  // Dirt track with grass edges.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, ground, CONFIG.VIEW_W, CONFIG.VIEW_H - ground);
  ctx.fillStyle = '#a9743c';
  ctx.fillRect(0, ground, CONFIG.VIEW_W, 10);
  ctx.fillStyle = '#7d9b4a';
  ctx.fillRect(0, ground - 6, CONFIG.VIEW_W, 8);
  // Scuff marks scrolling past.
  ctx.strokeStyle = 'rgba(60, 35, 10, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const wx = ((i * 137 - distanceM * PX_PER_M) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.moveTo(wx, ground + 26 + (i % 3) * 34);
    ctx.lineTo(wx + 34, ground + 26 + (i % 3) * 34);
    ctx.stroke();
  }

  // Barn near the start line.
  const bx = 300 + (world.barn.d - distanceM) * PX_PER_M;
  if (bx > -320 && bx < 1400) {
    ctx.fillStyle = '#a93226';
    ctx.fillRect(bx - 120, ground - 150, 240, 150);
    ctx.fillStyle = '#7b241c';
    ctx.beginPath();
    ctx.moveTo(bx - 132, ground - 150);
    ctx.lineTo(bx, ground - 205);
    ctx.lineTo(bx + 132, ground - 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx - 30, ground - 100);
    ctx.lineTo(bx + 30, ground - 100);
    ctx.moveTo(bx, ground - 130);
    ctx.lineTo(bx, ground - 70);
    ctx.stroke();
    ctx.fillStyle = '#5d2a20';
    ctx.fillRect(bx - 34, ground - 66, 68, 66);
  }

  // Fence runs and pumpkins scattered along the track.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 5;
  for (const f of world.fences) {
    const fx = 300 + (f.d - distanceM) * PX_PER_M;
    if (fx < -160 || fx > 1400) continue;
    ctx.beginPath();
    ctx.moveTo(fx, ground - 34);
    ctx.lineTo(fx + f.len, ground - 34);
    ctx.moveTo(fx, ground - 18);
    ctx.lineTo(fx + f.len, ground - 18);
    ctx.stroke();
  }
  for (const p of world.pumpkins) {
    const px = 300 + (p.d - distanceM) * PX_PER_M;
    if (px < -40 || px > 1320) continue;
    ctx.fillStyle = '#e07840';
    ctx.beginPath();
    ctx.ellipse(px, ground - p.r * 0.8, p.r, p.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8542e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, ground - p.r * 1.7);
    ctx.lineTo(px + 3, ground - p.r * 2.1);
    ctx.stroke();
  }

  // Falling leaves drifting down across the scene.
  for (const leaf of world.leaves) {
    const lx = 300 + (leaf.d - distanceM) * PX_PER_M + Math.sin(time + leaf.phase) * leaf.drift;
    const ly = (leaf.y + time * 22) % 640;
    if (lx < -20 || lx > 1300) continue;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + leaf.phase) * 0.8);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.s, leaf.s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // The Pardon Gate at the goal: two pine posts, a golden arch, a banner.
  const gateX = 300 + (CONFIG.GOAL_DISTANCE_M - distanceM) * PX_PER_M;
  if (gateX > -200 && gateX < 1500) {
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(gateX - 70, ground - 190, 16, 190);
    ctx.fillRect(gateX + 54, ground - 190, 16, 190);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(gateX, ground - 190, 70, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7b241c';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PARDON GATE', gateX, ground - 196);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FREEDOM — 0 m TO GO', gateX, ground - 168);
  }
}

// --- HUD -------------------------------------------------------------------
export function drawHUD(ctx, state) {
  const { score, distanceM, lives, speedMps, gap, time } = state;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(16, 14, 1248, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(score).toLocaleString('en-US')}`, 36, 56);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  const remaining = Math.max(0, CONFIG.GOAL_DISTANCE_M - distanceM);
  ctx.fillText(`GATE ${Math.ceil(remaining)} m`, 330, 54);
  ctx.fillStyle = '#fff3c4';
  ctx.fillText(`${speedMps.toFixed(1)} m/s`, 560, 54);
  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    const hx = 760 + i * 44;
    const hy = 46;
    ctx.fillStyle = i < lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 16, hy - 6, hx - 8, hy - 18, hx, hy - 8);
    ctx.bezierCurveTo(hx + 8, hy - 18, hx + 16, hy - 6, hx, hy + 10);
    ctx.fill();
  }
  // Farmer gap meter: the danger bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.roundRect(920, 30, 200, 18, 9);
  ctx.fill();
  const gapFrac = Math.max(0, Math.min(1, gap / CONFIG.FARMER_GAP_START));
  ctx.fillStyle = gap < CONFIG.GAP_WARNING_BELOW ? '#e74c3c' : '#7d9b4a';
  ctx.beginPath();
  ctx.roundRect(920, 30, 200 * gapFrac, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FARMER', 920, 66);
  if (gap < CONFIG.GAP_WARNING_BELOW && Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("HE'S RIGHT BEHIND YOU!", 640, 142);
  }
  // Progress bar: turkey, farmer, gate.
  const barY = 92;
  ctx.fillStyle = 'rgba(40, 20, 8, 0.45)';
  ctx.beginPath();
  ctx.roundRect(330, barY, 620, 10, 5);
  ctx.fill();
  const frac = Math.min(1, distanceM / CONFIG.GOAL_DISTANCE_M);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.roundRect(330, barY, 620 * frac, 10, 5);
  ctx.fill();
  // Farmer marker trails the turkey marker by the gap.
  const farmerFrac = Math.max(0, frac - gap / CONFIG.GOAL_DISTANCE_M);
  ctx.fillStyle = '#a93226';
  ctx.beginPath();
  ctx.arc(330 + 620 * farmerFrac, barY + 5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(330 + 620 * frac, barY + 5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7b241c';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GATE', 965, barY + 5);
  ctx.restore();
}

// --- Screens ---------------------------------------------------------------
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function button(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#ffd23f' : '#f7c948';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#5d2a12';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  return { x, y, w, h };
}

export function drawTitle(ctx, mouse, best) {
  panel(ctx, 290, 120, 700, 470);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARDON RUN', 640, 205);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText("Giblet's Last Thanksgiving", 640, 245);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Farmer Jed wants you for dinner. Run 1,200 m to the', 640, 300);
  ctx.fillText('Pardon Gate — jump the fences, dodge the oven and the', 640, 328);
  ctx.fillText('carving knife, and do NOT let him catch you.', 640, 356);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#fff3c4';
  ctx.fillText('SPACE / ↑ / CLICK — jump (twice for double jump)', 640, 402);
  ctx.fillText('↓ / S — slide under knives    SHIFT / → — dash', 640, 430);
  ctx.fillText('P — pause    M — mute', 640, 458);
  if (best > 0) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE: ${Math.floor(best).toLocaleString('en-US')}`, 640, 492);
  }
  const hover = mouse.x >= 490 && mouse.x <= 790 && mouse.y >= 510 && mouse.y <= 566;
  return button(ctx, 490, 510, 300, 56, '▶  START RUN', hover);
}

export function drawPause(ctx, mouse) {
  panel(ctx, 390, 260, 500, 220);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('The farmer waits for no turkey… except now.', 640, 372);
  const hover = mouse.x >= 490 && mouse.x <= 790 && mouse.y >= 400 && mouse.y <= 456;
  return button(ctx, 490, 400, 300, 56, 'RESUME', hover);
}

export function drawCaught(ctx, score, distanceM, mouse) {
  panel(ctx, 290, 140, 700, 440);
  ctx.fillStyle = '#ff5a3c';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAUGHT!', 640, 220);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Dinner is served… and you are it.', 640, 264);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Score: ${Math.floor(score).toLocaleString('en-US')}    Distance: ${Math.floor(distanceM)} m`, 640, 320);
  ctx.fillText('Farmer Jed hangs the apron with a smile.', 640, 352);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Tip: corn pushes the farmer back. Jump cleanly and he falls behind.', 640, 392);
  const hover = mouse.x >= 490 && mouse.x <= 790 && mouse.y >= 440 && mouse.y <= 496;
  return button(ctx, 490, 440, 300, 56, '↻  RUN AGAIN', hover);
}

export function drawEscaped(ctx, score, distanceM, mouse, time) {
  panel(ctx, 290, 130, 700, 460);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARDONED!', 640, 210);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Giblet reached the Pardon Gate — no dinner tonight!', 640, 254);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Distance: ${Math.floor(distanceM)} m    Escape bonus: +${CONFIG.SCORE_ESCAPE_BONUS}`, 640, 310);
  ctx.fillText(`Final score: ${Math.floor(score).toLocaleString('en-US')}`, 640, 344);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('The forest is yours. Gobble freely, Giblet.', 640, 384);
  // Confetti.
  for (let i = 0; i < 40; i++) {
    const cx = (i * 173 + time * 60) % 1280;
    const cy = (i * 97 + time * 120) % 800;
    ctx.fillStyle = ['#ffd23f', '#e74c3c', '#7d9b4a', '#ff9a3c'][i % 4];
    ctx.fillRect(cx, cy, 8, 12);
  }
  const hover = mouse.x >= 490 && mouse.x <= 790 && mouse.y >= 440 && mouse.y <= 496;
  return button(ctx, 490, 440, 300, 56, '↻  RUN AGAIN', hover);
}
