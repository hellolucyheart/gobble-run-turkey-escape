// Gobble Run — everything the player sees, drawn with canvas shapes only (no image files):
// a sunset farm, a very determined turkey, the farmer and his net, ovens, hay bales, fences,
// flying carving knives and golden corn. Drawing reads the world's state and never changes
// it, and every moving part is positioned from the world's own clock and distance, so a
// staged scene renders the same frame every time.

import {
  ESCAPE_GOAL_METERS,
  FARMER_START_GAP,
  GROUND_Y,
  TURKEY_X,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { KNIFE_HEIGHT, OBSTACLE_SPECS } from './world.js';

const INK = '#3a2410';

export function drawScene(ctx, world) {
  drawBackground(ctx, world);
  for (const corn of world.corns) drawCorn(ctx, world, corn);
  for (const obstacle of world.obstacles) drawObstacle(ctx, world, obstacle);
  if (world.escapeProgress > 0.85 || world.status === 'escaped') drawBarnGate(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawParticles(ctx, world);
  if (world.status === 'caught') drawNetOverTurkey(ctx, world);
  if (world.status === 'running' || world.status === 'caught' || world.status === 'escaped') {
    drawHud(ctx, world);
  }
}

function drawBackground(ctx, world) {
  const scroll = world.distancePx;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#ffe9b8');
  sky.addColorStop(0.55, '#ffc98a');
  sky.addColorStop(1, '#ff9e64');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);

  // Sun, low and golden.
  ctx.fillStyle = 'rgba(255, 243, 176, 0.5)';
  ctx.beginPath();
  ctx.arc(1052, 128, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1052, 128, 54, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowest of all.
  ctx.fillStyle = 'rgba(255, 252, 244, 0.85)';
  for (let i = 0; i < 6; i += 1) {
    const cx = mod(i * 337 - scroll * 0.08, 1500) - 140;
    const cy = 58 + (i % 3) * 48;
    drawCloud(ctx, cx, cy, 34 + (i % 2) * 12);
  }

  // A neighbour barn and silo slide by far behind the field.
  const barnX = 1560 - mod(scroll * 0.15, 1700);
  ctx.fillStyle = '#b06a44';
  ctx.fillRect(barnX, 392, 150, 110);
  ctx.fillStyle = '#8a4b2f';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, 392);
  ctx.lineTo(barnX + 75, 336);
  ctx.lineTo(barnX + 162, 392);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c452a';
  ctx.fillRect(barnX + 58, 436, 36, 66);
  ctx.fillStyle = '#c9ccd1';
  ctx.fillRect(barnX + 178, 348, 40, 154);
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath();
  ctx.arc(barnX + 198, 348, 20, Math.PI, 0);
  ctx.fill();

  // Rolling hill line.
  ctx.fillStyle = '#e8935a';
  ctx.beginPath();
  ctx.moveTo(0, 502);
  for (let x = 0; x <= VIEW_WIDTH; x += 64) {
    ctx.lineTo(x, 502 - Math.sin((x + scroll * 0.2) * 0.004) * 16);
  }
  ctx.lineTo(VIEW_WIDTH, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Corn field band: two rows of stalks at mid parallax.
  for (let i = 0; i < 34; i += 1) {
    const sx = i * 46 - mod(scroll * 0.45, 46);
    const sway = Math.sin(world.time * 1.4 + i * 1.7) * 3;
    ctx.strokeStyle = i % 2 ? '#c07f27' : '#a96f1f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx, GROUND_Y);
    ctx.quadraticCurveTo(sx + sway, 540, sx + sway * 1.6, 486 + (i % 3) * 9);
    ctx.stroke();
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.ellipse(sx + sway * 1.6, 500 + (i % 3) * 9, 6, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fence line, nearer and faster.
  ctx.strokeStyle = '#7a4a26';
  ctx.fillStyle = '#8a5a30';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 552);
  ctx.lineTo(VIEW_WIDTH, 552);
  ctx.moveTo(0, 580);
  ctx.lineTo(VIEW_WIDTH, 580);
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const fx = i * 120 - mod(scroll * 0.7, 120);
    ctx.fillRect(fx, 536, 10, 70);
  }

  // The dirt track itself, with scrolling dashes so speed reads at a glance.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#7fae3f';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 13);
  ctx.fillStyle = 'rgba(60, 36, 16, 0.35)';
  for (let i = 0; i < 16; i += 1) {
    const dx = i * 96 - mod(scroll, 96);
    ctx.fillRect(dx, GROUND_Y + 34 + (i % 3) * 22, 44, 7);
  }
}

function drawCloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + 4, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + 5, r * 0.95, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarnGate(ctx, world) {
  const gx = 952;
  ctx.fillStyle = '#8a3b2a';
  ctx.fillRect(gx, 356, 22, 250);
  ctx.fillRect(gx + 218, 356, 22, 250);
  ctx.fillStyle = '#a34a32';
  ctx.fillRect(gx - 8, 336, 256, 24);
  // Open doors, swung wide.
  ctx.fillStyle = '#b5533c';
  ctx.save();
  ctx.translate(gx + 4, 470);
  ctx.rotate(-0.5);
  ctx.fillRect(0, -104, 16, 208);
  ctx.restore();
  ctx.save();
  ctx.translate(gx + 236, 470);
  ctx.rotate(0.5);
  ctx.fillRect(-16, -104, 16, 208);
  ctx.restore();
  // The banner over the gate.
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, gx + 28, 372, 184, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#8a3b2a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', gx + 120, 401);
  if (world.status === 'escaped') {
    ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
    ctx.beginPath();
    ctx.moveTo(gx + 120, 420);
    ctx.lineTo(gx + 40, GROUND_Y);
    ctx.lineTo(gx + 200, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawTurkey(ctx, world) {
  const turkey = world.turkey;
  const x = TURKEY_X;
  const feetY = turkey.y;
  const duck = turkey.ducking;
  const blink = turkey.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;

  const bodyY = feetY - (duck ? 36 : 54);
  const runSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 15 : 6;

  // Legs, scissoring as it runs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const side of [0, 1]) {
    const swing = side === 0 ? runSwing : -runSwing;
    const hipX = x - 6 + (side === 0 ? -8 : 10);
    ctx.beginPath();
    ctx.moveTo(hipX, bodyY + 22);
    ctx.lineTo(hipX + swing * 0.5, feetY - 16);
    ctx.lineTo(hipX + swing, feetY - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hipX + swing - 7, feetY - 2);
    ctx.lineTo(hipX + swing + 8, feetY - 2);
    ctx.stroke();
  }

  // Tail fan: five banded feathers behind the body.
  const tailBaseX = x - 40;
  const tailBaseY = bodyY - 2;
  const featherColors = ['#7c452a', '#a85f2a', '#c97b3f', '#a85f2a', '#7c452a'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -2.25 + i * 0.34 + (duck ? 0.25 : 0);
    ctx.save();
    ctx.translate(tailBaseX, tailBaseY);
    ctx.rotate(angle);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(34, 0, 36, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.ellipse(58, 0, 9, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body and breast.
  ctx.fillStyle = '#a85f2a';
  ctx.beginPath();
  ctx.ellipse(x, bodyY, 54, duck ? 31 : 39, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c97b3f';
  ctx.beginPath();
  ctx.ellipse(x + 16, bodyY + 4, 36, duck ? 23 : 29, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing: flaps hard on the double jump, otherwise tucked with a running tremble.
  const flapAngle = turkey.wingFlap > 0
    ? Math.sin((0.28 - turkey.wingFlap) * 46) * 0.75 - 0.3
    : Math.sin(turkey.runPhase * 0.6) * 0.07;
  ctx.save();
  ctx.translate(x - 2, bodyY - 2);
  ctx.rotate(flapAngle);
  ctx.fillStyle = '#8a4b23';
  ctx.beginPath();
  ctx.ellipse(4, 8, 34, 17, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f3a1a';
  ctx.beginPath();
  ctx.ellipse(10, 12, 22, 10, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, stretched forward — this turkey has somewhere to be.
  const headX = x + (duck ? 56 : 46);
  const headY = bodyY - (duck ? 8 : 34);
  ctx.strokeStyle = '#a85f2a';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x + 30, bodyY - 8);
  ctx.quadraticCurveTo(x + 44, bodyY - 20, headX - 6, headY + 6);
  ctx.stroke();
  ctx.fillStyle = '#b96f33';
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Snood and wattle, proudly red.
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.ellipse(headX + 12, headY + 9, 5, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(headX + 8, headY - 16, 5, 10);
  // Beak.
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(headX + 13, headY - 3);
  ctx.lineTo(headX + 30, headY + 1);
  ctx.lineTo(headX + 13, headY + 6);
  ctx.closePath();
  ctx.fill();
  // Eye, fixed on the gate.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 5, headY - 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(headX + 7, headY - 4, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = TURKEY_X - 52 - gap - 58;
  if (x < -120) return;
  const feetY = GROUND_Y;
  const phase = world.turkey.runPhase * 1.12;
  const swing = Math.sin(phase) * 13;
  const close = gap < 170;

  ctx.save();
  // Legs in overalls, pumping.
  ctx.strokeStyle = '#33526e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  for (const side of [0, 1]) {
    const s = side === 0 ? swing : -swing;
    ctx.beginPath();
    ctx.moveTo(x + (side === 0 ? -8 : 8), feetY - 74);
    ctx.lineTo(x + s * 0.6, feetY - 34);
    ctx.lineTo(x + s, feetY - 4);
    ctx.stroke();
  }
  // Boots.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x + swing - 10, feetY - 9, 20, 8);
  ctx.fillRect(x - swing - 10, feetY - 9, 20, 8);

  // Torso: red plaid shirt under overall bib.
  ctx.fillStyle = '#b03a2e';
  roundRect(ctx, x - 27, feetY - 138, 54, 70, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 20, 14, 0.5)';
  ctx.lineWidth = 3;
  for (const off of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(x + off, feetY - 138);
    ctx.lineTo(x + off, feetY - 68);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d6484';
  roundRect(ctx, x - 20, feetY - 108, 40, 42, 6);
  ctx.fill();

  // Back arm pumps; front arm reaches with the net when he is close.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x - 22, feetY - 128);
  ctx.lineTo(x - 34, feetY - 96 + swing * 0.5);
  ctx.stroke();
  const handX = x + 30;
  const handY = feetY - 118 + (close ? -8 : swing * 0.4);
  ctx.beginPath();
  ctx.moveTo(x + 22, feetY - 128);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Head and straw hat, jaw set.
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(x, feetY - 156, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(x, feetY - 168, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, feetY - 170, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(x + 6, feetY - 158, 5, 3);
  ctx.fillRect(x + 4, feetY - 146, 12, 3);

  // The net: a long pole and a wide hoop, angled at the turkey.
  const netX = handX + (close ? 74 : 56);
  const netY = handY - 26;
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(netX - 18, netY + 12);
  ctx.stroke();
  drawNetHoop(ctx, netX, netY, 36);
  ctx.restore();
}

function drawNetHoop(ctx, cx, cy, r) {
  ctx.strokeStyle = '#5b6670';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 244, 246, 0.75)';
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + i * (r / 2.6));
    ctx.lineTo(cx + r, cy + i * (r / 2.6));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + i * (r / 2.6), cy - r);
    ctx.lineTo(cx + i * (r / 2.6), cy + r);
    ctx.stroke();
  }
}

function drawNetOverTurkey(ctx, world) {
  const y = world.turkey.y;
  drawNetHoop(ctx, TURKEY_X + 6, y - 52, 66);
}

function drawObstacle(ctx, world, obstacle) {
  const spec = OBSTACLE_SPECS[obstacle.kind];
  const x = obstacle.x;
  const base = GROUND_Y;
  ctx.save();
  if (obstacle.kind === 'oven') {
    ctx.fillStyle = '#3c4148';
    roundRect(ctx, x, base - spec.top, spec.width, spec.top, 8);
    ctx.fill();
    ctx.fillStyle = '#26292e';
    roundRect(ctx, x + 12, base - spec.top + 26, spec.width - 24, 46, 6);
    ctx.fill();
    const flicker = 0.75 + Math.sin(world.time * 11 + x) * 0.25;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 40, ${0.95})`;
    ctx.beginPath();
    ctx.ellipse(x + spec.width / 2, base - spec.top + 52, 16, 12 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.ellipse(x + spec.width / 2, base - spec.top + 55, 7, 6 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#565d66';
    ctx.fillRect(x + 10, base - spec.top - 14, 14, 16);
    for (const off of [18, 44, 70]) {
      ctx.fillStyle = '#1d1f23';
      ctx.beginPath();
      ctx.arc(x + off, base - spec.top + 13, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e4572e';
    roundRect(ctx, x + 28, base - 20, 40, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + 48, base - 10);
  } else if (obstacle.kind === 'bale') {
    ctx.fillStyle = '#e0aa4e';
    roundRect(ctx, x, base - spec.top, spec.width, spec.top, 26);
    ctx.fill();
    ctx.strokeStyle = '#b9822e';
    ctx.lineWidth = 4;
    for (const off of [16, 38, 60]) {
      ctx.beginPath();
      ctx.arc(x + off, base - spec.top / 2, 13, 0.4, Math.PI * 1.6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 6, base - spec.top + 8);
    ctx.lineTo(x + spec.width - 6, base - spec.top + 8);
    ctx.stroke();
  } else if (obstacle.kind === 'fence') {
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(x, base - spec.top, 9, spec.top);
    ctx.fillRect(x + spec.width - 9, base - spec.top, 9, spec.top);
    ctx.fillRect(x - 4, base - spec.top + 12, spec.width + 8, 10);
    ctx.fillRect(x - 4, base - spec.top + 40, spec.width + 8, 10);
    ctx.fillStyle = '#d8c9a8';
    ctx.fillRect(x - 4, base - spec.top + 22, spec.width + 8, 3);
  } else if (obstacle.kind === 'knife') {
    const centreY = base - KNIFE_HEIGHT + Math.sin(obstacle.age * 6.2) * 10;
    ctx.translate(x + spec.width / 2, centreY);
    ctx.rotate(Math.sin(obstacle.age * 6.2) * 0.09 - 0.06);
    // Blade, point first (it flies toward the turkey, point to the left).
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(-spec.width / 2, 0);
    ctx.lineTo(-8, -11);
    ctx.lineTo(34, -9);
    ctx.lineTo(34, 9);
    ctx.lineTo(-8, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aeb6bd';
    ctx.fillRect(-8, 6, 42, 4);
    // Handle.
    ctx.fillStyle = '#7a4a26';
    roundRect(ctx, 34, -8, 26, 16, 7);
    ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath();
    ctx.arc(42, 0, 2.6, 0, Math.PI * 2);
    ctx.arc(52, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCorn(ctx, world, corn) {
  const y = GROUND_Y - corn.lift + Math.sin(world.time * 3 + corn.phase) * 5;
  const x = corn.x;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath();
  ctx.ellipse(-8, 12, 12, 5, -0.7, 0, Math.PI * 2);
  ctx.ellipse(8, 12, 12, 5, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let row = -2; row <= 2; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 5, row * 6, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const left = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, left);
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';

  panel(ctx, 16, 14, 252, 52);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(`SCORE ${world.score}`, 32, 48);
  panel(ctx, 16, 74, 252, 40);
  drawCornIcon(ctx, 36, 94);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`Corn × ${world.cornCollected}`, 56, 101);

  // Escape bar, centre top: fill it to reach the barn gate.
  panel(ctx, 420, 14, 440, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 436, 30, 356, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#7fae3f';
  if (world.escapeProgress > 0) {
    roundRect(ctx, 436, 30, 356 * world.escapeProgress, 20, 10);
    ctx.fill();
  }
  ctx.fillStyle = '#a34a32';
  ctx.fillRect(806, 24, 34, 26);
  ctx.beginPath();
  ctx.moveTo(802, 24);
  ctx.lineTo(823, 10);
  ctx.lineTo(844, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(world.meters)} / ${ESCAPE_GOAL_METERS} m`, 614, 60);

  // Distance and lives, top right.
  panel(ctx, 1006, 14, 258, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(world.meters)} m`, 1248, 48);
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, 1032 + i * 30, 41, i < world.lives);
  }

  // Farmer pressure bar, bottom left: empty means the net is on your tail.
  panel(ctx, 16, VIEW_HEIGHT - 46, 300, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', 28, VIEW_HEIGHT - 25);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 104, VIEW_HEIGHT - 38, 196, 14, 7);
  ctx.fill();
  const gapShare = Math.min(1, world.farmerGap / (FARMER_START_GAP + 130));
  ctx.fillStyle = gapShare < 0.3 ? '#e4572e' : '#f2a007';
  if (gapShare > 0) {
    roundRect(ctx, 104, VIEW_HEIGHT - 38, 196 * gapShare, 14, 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawCornIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-13, -4, -8, -14, 0, -7);
  ctx.bezierCurveTo(8, -14, 13, -4, 0, 8);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#e4572e';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(46, 26, 12, 0.55)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
}

export function drawTitleOverlay(ctx, world) {
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  shade.addColorStop(0, 'rgba(58, 30, 8, 0.42)');
  shade.addColorStop(0.6, 'rgba(58, 30, 8, 0.1)');
  shade.addColorStop(1, 'rgba(58, 30, 8, 0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5d3a1e';
  ctx.font = '900 104px Georgia, serif';
  ctx.fillText('GOBBLE RUN', VIEW_WIDTH / 2 + 4, 168 + 4);
  ctx.fillStyle = '#fff7e0';
  ctx.fillText('GOBBLE RUN', VIEW_WIDTH / 2, 168);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'italic bold 34px Georgia, serif';
  ctx.fillText('The Great Turkey Escape', VIEW_WIDTH / 2, 218);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.66)';
  roundRect(ctx, 330, 258, 620, 118, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Thanksgiving is coming, and you are the main course.', VIEW_WIDTH / 2, 296);
  ctx.fillText('Outrun the farmer, dodge ovens and flying carving knives,', VIEW_WIDTH / 2, 328);
  ctx.fillText('grab corn to keep your legs, and reach the barn gate!', VIEW_WIDTH / 2, 358);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.66)';
  roundRect(ctx, 330, 396, 620, 92, 16);
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK — jump, twice for a wing flap', VIEW_WIDTH / 2, 430);
  ctx.fillText('↓ / S — duck the knives (or dive faster)', VIEW_WIDTH / 2, 462);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.66)';
  roundRect(ctx, 398, 516, 484, 48, 24);
  ctx.fill();
  const pulse = 0.72 + Math.sin(world.time * 4) * 0.28;
  ctx.fillStyle = `rgba(255, 211, 77, ${pulse})`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to run!', VIEW_WIDTH / 2, 549);
}

export function drawEndOverlay(ctx, world) {
  const escaped = world.status === 'escaped';
  ctx.fillStyle = 'rgba(46, 22, 6, 0.52)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = '900 92px Georgia, serif';
  ctx.fillStyle = '#5d3a1e';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_WIDTH / 2 + 4, 204 + 4);
  ctx.fillStyle = escaped ? '#ffd34d' : '#ff8a70';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_WIDTH / 2, 204);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText(world.endReason, VIEW_WIDTH / 2, 256);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.7)';
  roundRect(ctx, 440, 292, 400, 148, 16);
  ctx.fill();
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Distance  ${Math.floor(world.meters)} m`, VIEW_WIDTH / 2, 338);
  ctx.fillText(`Score  ${world.score}`, VIEW_WIDTH / 2, 378);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(`Corn  × ${world.cornCollected}`, VIEW_WIDTH / 2, 418);

  ctx.fillStyle = 'rgba(46, 26, 12, 0.66)';
  roundRect(ctx, 403, 468, 474, 46, 23);
  ctx.fill();
  const pulse = 0.72 + Math.sin(world.time * 4) * 0.28;
  ctx.fillStyle = `rgba(255, 211, 77, ${pulse})`;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Press R or click to run again', VIEW_WIDTH / 2, 500);
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}
