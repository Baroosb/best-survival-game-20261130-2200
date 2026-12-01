// render.js - all drawing for Emberfall Wilds, premium pass: soft
// shadows under everything that stands, shaded sprites with lit and
// shadow sides, a shimmering pond, firelight that breathes, parchment
// and dark-wood HUD panels, dawn and dusk colour grading, a vignette,
// and styled title and death cards over the world.
import { WORLD_W, WORLD_H, darkness } from './world.js';
import { RECIPES, canAfford } from './player.js';

const TAU = Math.PI * 2;
const MEADOW_LIGHT = '#7cab52';
const MEADOW_DARK = '#86b659';
const PANEL_FILL = 'rgba(24,20,14,0.82)';
const PANEL_EDGE = '#c9a86a';
const PARCHMENT = '#f3e5c3';

function softShadow(pen, x, y, rx, ry, strength) {
  const grad = pen.createRadialGradient(x, y, 1, x, y, rx);
  grad.addColorStop(0, 'rgba(10,20,8,' + strength + ')');
  grad.addColorStop(1, 'rgba(10,20,8,0)');
  pen.fillStyle = grad;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, TAU);
  pen.fill();
}

function panel(pen, x, y, w, h, radius) {
  pen.fillStyle = PANEL_FILL;
  pen.beginPath();
  pen.roundRect(x, y, w, h, radius);
  pen.fill();
  pen.strokeStyle = PANEL_EDGE;
  pen.lineWidth = 1.6;
  pen.beginPath();
  pen.roundRect(x + 1, y + 1, w - 2, h - 2, radius - 1);
  pen.stroke();
  pen.strokeStyle = 'rgba(255,240,200,0.14)';
  pen.lineWidth = 1;
  pen.beginPath();
  pen.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, radius - 3);
  pen.stroke();
}

function drawPine(pen, node, timeSec) {
  const swayOffset = Math.sin(timeSec * 0.9 + node.sway) * 2;
  softShadow(pen, node.x + 6, node.y + 9, 24, 8, 0.3);
  const trunkGrad = pen.createLinearGradient(node.x - 4, 0, node.x + 4, 0);
  trunkGrad.addColorStop(0, '#7d5836');
  trunkGrad.addColorStop(1, '#54391f');
  pen.fillStyle = trunkGrad;
  pen.fillRect(node.x - 3.4, node.y - 3, 6.8, 14);
  const tierCols = ['#2c6e35', '#35823f', '#3f9149'];
  const tiers = [30, 23, 16];
  tiers.forEach((tierWidth, tierIndex) => {
    const tierY = node.y - 8 - tierIndex * 12;
    const drift = swayOffset * (tierIndex + 1) * 0.4;
    pen.fillStyle = tierCols[tierIndex];
    pen.beginPath();
    pen.moveTo(node.x - tierWidth / 2 + drift, tierY);
    pen.lineTo(node.x + tierWidth / 2 + drift, tierY);
    pen.lineTo(node.x + drift * 1.4, tierY - 17);
    pen.closePath();
    pen.fill();
    pen.fillStyle = 'rgba(255,255,220,0.13)';
    pen.beginPath();
    pen.moveTo(node.x + drift * 1.4, tierY - 17);
    pen.lineTo(node.x + tierWidth / 4 + drift, tierY);
    pen.lineTo(node.x + drift, tierY);
    pen.closePath();
    pen.fill();
  });
  if (node.pop > 0) drawPopRing(pen, node.x, node.y - 14, node.pop, '#ffe9a8');
}

function drawPopRing(pen, x, y, pop, color) {
  const radius = 12 + (1 - pop) * 30;
  pen.strokeStyle = color;
  pen.globalAlpha = Math.max(0, pop) * 0.85;
  pen.lineWidth = 2.4;
  pen.beginPath();
  pen.arc(x, y, radius, 0, TAU);
  pen.stroke();
  pen.globalAlpha = 1;
}

function drawBerryBush(pen, node) {
  softShadow(pen, node.x + 3, node.y + 8, 19, 6, 0.26);
  const blobs = [[0, 0, 14, '#3f7d3a'], [-11, 3, 10, '#356e31'], [11, 3, 10, '#4a8a42'], [-4, -7, 9, '#4f9046']];
  for (const [offX, offY, radius, col] of blobs) {
    pen.fillStyle = col;
    pen.beginPath();
    pen.arc(node.x + offX, node.y + offY, radius, 0, TAU);
    pen.fill();
  }
  pen.fillStyle = 'rgba(255,255,220,0.16)';
  pen.beginPath();
  pen.arc(node.x - 5, node.y - 6, 5.5, 0, TAU);
  pen.fill();
  if (node.ripe === false) return;
  const berrySpots = [[-7, -4], [5, -8], [9, 3], [-2, 5], [-11, 2]];
  for (const [offX, offY] of berrySpots) {
    pen.fillStyle = '#e0485e';
    pen.beginPath();
    pen.arc(node.x + offX, node.y + offY, 3.2, 0, TAU);
    pen.fill();
    pen.fillStyle = 'rgba(255,255,255,0.55)';
    pen.beginPath();
    pen.arc(node.x + offX - 1, node.y + offY - 1, 1.1, 0, TAU);
    pen.fill();
  }
  if (node.pop > 0) drawPopRing(pen, node.x, node.y, node.pop, '#ffb3c0');
}

function drawBoulder(pen, node) {
  softShadow(pen, node.x + 4, node.y + 9, 21, 6, 0.28);
  pen.fillStyle = '#84898f';
  pen.beginPath();
  pen.moveTo(node.x - 16, node.y + 8);
  pen.lineTo(node.x - 9, node.y - 10);
  pen.lineTo(node.x + 4, node.y - 14);
  pen.lineTo(node.x + 16, node.y + 2);
  pen.lineTo(node.x + 11, node.y + 9);
  pen.closePath();
  pen.fill();
  pen.fillStyle = '#aeb4bb';
  pen.beginPath();
  pen.moveTo(node.x - 9, node.y - 10);
  pen.lineTo(node.x + 4, node.y - 14);
  pen.lineTo(node.x + 8, node.y - 3);
  pen.lineTo(node.x - 3, node.y + 1);
  pen.closePath();
  pen.fill();
  pen.strokeStyle = 'rgba(40,42,46,0.4)';
  pen.lineWidth = 1.2;
  pen.beginPath();
  pen.moveTo(node.x - 3, node.y + 1);
  pen.lineTo(node.x + 1, node.y + 6);
  pen.moveTo(node.x + 8, node.y - 3);
  pen.lineTo(node.x + 12, node.y + 3);
  pen.stroke();
  if (node.pop > 0) drawPopRing(pen, node.x, node.y - 4, node.pop, '#dfe6ee');
}

function drawCampfire(pen, placed, timeSec) {
  softShadow(pen, placed.x + 3, placed.y + 8, 24, 8, 0.3);
  pen.fillStyle = '#5a4632';
  pen.beginPath();
  pen.arc(placed.x, placed.y + 4, 16, 0, TAU);
  pen.fill();
  pen.fillStyle = '#9aa0a4';
  for (let i = 0; i < 7; i += 1) {
    const ang = (i / 7) * TAU + placed.flicker;
    pen.beginPath();
    pen.arc(placed.x + Math.cos(ang) * 15, placed.y + 4 + Math.sin(ang) * 5, 3.1, 0, TAU);
    pen.fill();
  }
  pen.strokeStyle = '#4a3826';
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(placed.x - 11, placed.y + 6);
  pen.lineTo(placed.x + 11, placed.y + 1);
  pen.moveTo(placed.x - 10, placed.y + 1);
  pen.lineTo(placed.x + 10, placed.y + 7);
  pen.stroke();
  const flickerScale = 1 + Math.sin(timeSec * 11 + placed.flicker) * 0.16;
  const flameGrad = pen.createRadialGradient(placed.x, placed.y - 2, 1, placed.x, placed.y - 4, 16 * flickerScale);
  flameGrad.addColorStop(0, '#fff3b0');
  flameGrad.addColorStop(0.45, '#ffb347');
  flameGrad.addColorStop(1, 'rgba(255,110,40,0.05)');
  pen.fillStyle = flameGrad;
  pen.beginPath();
  pen.ellipse(placed.x, placed.y - 5, 9 * flickerScale, 15 * flickerScale, 0, 0, TAU);
  pen.fill();
  pen.fillStyle = '#ffd23c';
  pen.beginPath();
  pen.ellipse(placed.x, placed.y - 3, 4.4 * flickerScale, 8.5 * flickerScale, 0, 0, TAU);
  pen.fill();
  pen.fillStyle = 'rgba(255,190,90,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const rise = (timeSec * 22 + i * 17 + placed.flicker * 30) % 26;
    const emberX = placed.x + Math.sin(timeSec * 3 + i * 2.4) * 5;
    pen.beginPath();
    pen.arc(emberX, placed.y - 8 - rise, 1.5, 0, TAU);
    pen.fill();
  }
}

function drawHut(pen, placed) {
  softShadow(pen, placed.x + 4, placed.y + 14, 38, 9, 0.3);
  pen.fillStyle = '#7a5a38';
  pen.beginPath();
  pen.moveTo(placed.x - 31, placed.y + 13);
  pen.lineTo(placed.x, placed.y - 27);
  pen.lineTo(placed.x + 31, placed.y + 13);
  pen.closePath();
  pen.fill();
  pen.fillStyle = 'rgba(255,235,190,0.14)';
  pen.beginPath();
  pen.moveTo(placed.x, placed.y - 27);
  pen.lineTo(placed.x + 31, placed.y + 13);
  pen.lineTo(placed.x + 8, placed.y + 13);
  pen.closePath();
  pen.fill();
  pen.strokeStyle = 'rgba(52,36,18,0.55)';
  pen.lineWidth = 1.4;
  for (let i = -2; i <= 2; i += 1) {
    pen.beginPath();
    pen.moveTo(placed.x + i * 6 - 3, placed.y + 13 - Math.abs(i) * 0);
    pen.lineTo(placed.x + i * 2.4, placed.y - 20 + Math.abs(i) * 4);
    pen.stroke();
  }
  pen.fillStyle = '#4c3520';
  pen.beginPath();
  pen.moveTo(placed.x - 10, placed.y + 13);
  pen.lineTo(placed.x, placed.y - 6);
  pen.lineTo(placed.x + 10, placed.y + 13);
  pen.closePath();
  pen.fill();
  pen.strokeStyle = '#332412';
  pen.lineWidth = 2.4;
  pen.beginPath();
  pen.moveTo(placed.x - 31, placed.y + 13);
  pen.lineTo(placed.x + 31, placed.y + 13);
  pen.stroke();
}

function drawPalisade(pen, placed) {
  softShadow(pen, placed.x + 3, placed.y + 13, 24, 6, 0.28);
  const stakeOffsets = [-13, 0, 13];
  stakeOffsets.forEach((offX, idx) => {
    pen.fillStyle = idx === 1 ? '#96754e' : '#84643f';
    pen.beginPath();
    pen.moveTo(placed.x + offX - 4.4, placed.y + 13);
    pen.lineTo(placed.x + offX, placed.y - 15);
    pen.lineTo(placed.x + offX + 4.4, placed.y + 13);
    pen.closePath();
    pen.fill();
    pen.fillStyle = 'rgba(255,240,200,0.16)';
    pen.fillRect(placed.x + offX - 4.4, placed.y - 4, 2.2, 17);
  });
  pen.strokeStyle = '#5d422a';
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.moveTo(placed.x - 17, placed.y + 1);
  pen.lineTo(placed.x + 17, placed.y + 1);
  pen.stroke();
}

function drawBuilding(pen, placed, timeSec) {
  if (typeof placed.age === 'number' && placed.age < 0.7) {
    drawPopRing(pen, placed.x, placed.y, 1 - placed.age / 0.7, '#ffe9a8');
  }
  if (placed.kind === 'fire') drawCampfire(pen, placed, timeSec);
  else if (placed.kind === 'hut') drawHut(pen, placed);
  else drawPalisade(pen, placed);
}

function drawWolf(pen, wolf, timeSec) {
  softShadow(pen, wolf.x + 3, wolf.y + 9, 21, 6, 0.3);
  pen.strokeStyle = '#31363d';
  pen.lineWidth = 3;
  const legSwing = Math.sin(timeSec * 9 + wolf.x) * 3;
  pen.beginPath();
  pen.moveTo(wolf.x - 9, wolf.y + 5);
  pen.lineTo(wolf.x - 9 + legSwing, wolf.y + 12);
  pen.moveTo(wolf.x + 9, wolf.y + 5);
  pen.lineTo(wolf.x + 9 - legSwing, wolf.y + 12);
  pen.stroke();
  const bodyGrad = pen.createLinearGradient(wolf.x, wolf.y - 10, wolf.x, wolf.y + 10);
  bodyGrad.addColorStop(0, '#4a5058');
  bodyGrad.addColorStop(1, '#2f3339');
  pen.fillStyle = bodyGrad;
  pen.beginPath();
  pen.ellipse(wolf.x, wolf.y, 17.5, 9.5, 0, 0, TAU);
  pen.fill();
  pen.beginPath();
  pen.arc(wolf.x + 15, wolf.y - 5, 7.5, 0, TAU);
  pen.fill();
  pen.beginPath();
  pen.moveTo(wolf.x + 10, wolf.y - 11);
  pen.lineTo(wolf.x + 12, wolf.y - 18);
  pen.lineTo(wolf.x + 15.5, wolf.y - 11.5);
  pen.closePath();
  pen.fill();
  pen.beginPath();
  pen.moveTo(wolf.x + 16, wolf.y - 12);
  pen.lineTo(wolf.x + 19, wolf.y - 18);
  pen.lineTo(wolf.x + 21, wolf.y - 11);
  pen.closePath();
  pen.fill();
  const tailWag = Math.sin(timeSec * 6 + wolf.x) * 3;
  pen.strokeStyle = '#31363d';
  pen.lineWidth = 3.2;
  pen.beginPath();
  pen.moveTo(wolf.x - 16, wolf.y - 2);
  pen.lineTo(wolf.x - 26, wolf.y - 6 + tailWag);
  pen.stroke();
  pen.fillStyle = '#ffb13c';
  pen.beginPath();
  pen.arc(wolf.x + 17.5, wolf.y - 6, 1.9, 0, TAU);
  pen.fill();
  pen.fillStyle = '#e8e8e8';
  pen.beginPath();
  pen.moveTo(wolf.x + 20, wolf.y - 1);
  pen.lineTo(wolf.x + 22.5, wolf.y + 2);
  pen.lineTo(wolf.x + 19, wolf.y + 2);
  pen.closePath();
  pen.fill();
}

function drawRabbit(pen, rabbit) {
  softShadow(pen, rabbit.x + 2, rabbit.y + 5, 10, 3.6, 0.24);
  pen.fillStyle = '#d8d1c4';
  pen.beginPath();
  pen.ellipse(rabbit.x, rabbit.y, 8.4, 5.8, 0, 0, TAU);
  pen.fill();
  pen.fillStyle = '#efe9dd';
  pen.beginPath();
  pen.arc(rabbit.x + 7, rabbit.y - 3, 3.9, 0, TAU);
  pen.fill();
  pen.fillStyle = '#d8d1c4';
  pen.fillRect(rabbit.x + 5.4, rabbit.y - 11, 2.3, 6.4);
  pen.fillRect(rabbit.x + 8.6, rabbit.y - 11, 2.3, 6.4);
  pen.fillStyle = '#e8a0b4';
  pen.beginPath();
  pen.arc(rabbit.x + 10.2, rabbit.y - 3.4, 1.1, 0, TAU);
  pen.fill();
}

function drawMara(pen, p, timeSec) {
  const bobOffset = p.moving ? Math.sin(timeSec * 11) * 2 : 0;
  softShadow(pen, p.x + 2, p.y + 13, 15, 5.4, 0.34);
  pen.fillStyle = '#2f4636';
  pen.fillRect(p.x - 8, p.y + 2 + bobOffset * 0.3, 6, 11);
  pen.fillRect(p.x + 2, p.y + 2 - bobOffset * 0.3, 6, 11);
  const coatGrad = pen.createLinearGradient(p.x - 10, 0, p.x + 10, 0);
  coatGrad.addColorStop(0, '#c05c33');
  coatGrad.addColorStop(1, '#96421f');
  pen.fillStyle = coatGrad;
  pen.beginPath();
  pen.roundRect(p.x - 10, p.y - 9 + bobOffset * 0.4, 20, 15, 5);
  pen.fill();
  pen.fillStyle = '#e8c15a';
  pen.fillRect(p.x - 10, p.y - 3 + bobOffset * 0.4, 20, 2.6);
  pen.fillStyle = '#e8b98a';
  pen.beginPath();
  pen.arc(p.x, p.y - 15 + bobOffset * 0.4, 7.6, 0, TAU);
  pen.fill();
  pen.fillStyle = '#4a3520';
  pen.beginPath();
  pen.arc(p.x, p.y - 17.4 + bobOffset * 0.4, 7.6, 3.4, 6.0);
  pen.fill();
  pen.fillRect(p.x - 8.4, p.y - 19.4 + bobOffset * 0.4, 16.8, 3.6);
  pen.fillStyle = '#37503e';
  pen.fillRect(p.x - 8.4, p.y - 16.4 + bobOffset * 0.4, 16.8, 1.8);
  if (p.flash > 0) {
    pen.globalAlpha = Math.min(0.55, p.flash * 0.55);
    pen.fillStyle = '#e03024';
    pen.beginPath();
    pen.arc(p.x, p.y - 4, 17, 0, TAU);
    pen.fill();
    pen.globalAlpha = 1;
  }
  if (p.swing > 0) drawAxeSwing(pen, p);
}

function drawAxeSwing(pen, p) {
  pen.save();
  pen.strokeStyle = 'rgba(255,255,255,0.35)';
  pen.lineWidth = 5;
  pen.beginPath();
  pen.arc(p.x, p.y - 2, 24, p.dir > 0 ? -0.9 : Math.PI - 2.2, p.dir > 0 ? 0.7 : Math.PI - 0.6);
  pen.stroke();
  pen.translate(p.x + p.dir * 11, p.y - 4);
  pen.rotate(p.dir * (1.9 - p.swing * 1.6));
  pen.strokeStyle = '#6d4c2f';
  pen.lineWidth = 3.4;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(p.dir * 13, -7);
  pen.stroke();
  pen.fillStyle = '#ccd2d8';
  pen.fillRect(p.dir * 11 - 2, -12, 6, 8);
  pen.fillStyle = '#8f979e';
  pen.fillRect(p.dir * 11 - 2, -5, 6, 2);
  pen.restore();
}

function drawMeter(pen, x, y, width, fraction, color, darkColor, label) {
  const grad = pen.createLinearGradient(x, y, x + width, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, darkColor);
  pen.fillStyle = '#1d1a13';
  pen.fillRect(x, y, width, 12);
  pen.fillStyle = grad;
  pen.fillRect(x, y, Math.max(0, width * fraction), 12);
  pen.fillStyle = 'rgba(255,255,255,0.2)';
  pen.fillRect(x, y, Math.max(0, width * fraction), 4);
  pen.strokeStyle = 'rgba(0,0,0,0.35)';
  pen.lineWidth = 1;
  for (let tick = 1; tick < 5; tick += 1) {
    pen.beginPath();
    pen.moveTo(x + (width / 5) * tick, y);
    pen.lineTo(x + (width / 5) * tick, y + 12);
    pen.stroke();
  }
  pen.fillStyle = '#fff';
  pen.font = 'bold 10px system-ui';
  pen.textAlign = 'left';
  pen.fillText(label, x + 5, y + 10);
}

function paintMeadow(pen, viewW, viewH, camX, camY, world) {
  pen.fillStyle = MEADOW_LIGHT;
  pen.fillRect(camX - 10, camY - 10, viewW + 20, viewH + 20);
  pen.fillStyle = MEADOW_DARK;
  const firstGridX = Math.floor(camX / 130) * 130;
  const firstGridY = Math.floor(camY / 130) * 130;
  for (let gx = firstGridX; gx < camX + viewW + 130; gx += 130) {
    for (let gy = firstGridY; gy < camY + viewH + 130; gy += 130) {
      const checkerSum = gx / 130 + gy / 130;
      if (checkerSum % 2 === 0) pen.fillRect(gx, gy, 130, 130);
    }
  }
  for (const patch of world.patches) {
    const offScreen = patch.x + patch.rx < camX || patch.x - patch.rx > camX + viewW || patch.y + patch.ry < camY || patch.y - patch.ry > camY + viewH;
    if (offScreen) continue;
    pen.fillStyle = patch.tone > 0.55 ? 'rgba(214,186,110,0.13)' : 'rgba(46,92,38,0.14)';
    pen.beginPath();
    pen.ellipse(patch.x, patch.y, patch.rx, patch.ry, patch.rot, 0, TAU);
    pen.fill();
  }
  for (const fleck of world.flecks) {
    const offScreen = fleck.x < camX - 6 || fleck.x > camX + viewW + 6 || fleck.y < camY - 6 || fleck.y > camY + viewH + 6;
    if (offScreen) continue;
    pen.fillStyle = fleck.tone > 0.6 ? 'rgba(240,230,170,0.35)' : 'rgba(30,70,26,0.3)';
    pen.fillRect(fleck.x, fleck.y, fleck.s, fleck.s * 0.6);
  }
  pen.strokeStyle = '#5d8a3c';
  pen.lineWidth = 2;
  for (const tuft of world.tufts) {
    const offScreen = tuft.x < camX - 20 || tuft.x > camX + viewW + 20 || tuft.y < camY - 20 || tuft.y > camY + viewH + 20;
    if (offScreen) continue;
    pen.beginPath();
    pen.moveTo(tuft.x - 4 * tuft.s, tuft.y);
    pen.lineTo(tuft.x - 2 * tuft.s, tuft.y - 8 * tuft.s);
    pen.moveTo(tuft.x, tuft.y);
    pen.lineTo(tuft.x, tuft.y - 10 * tuft.s);
    pen.moveTo(tuft.x + 4 * tuft.s, tuft.y);
    pen.lineTo(tuft.x + 3 * tuft.s, tuft.y - 7 * tuft.s);
    pen.stroke();
    if (tuft.flower) {
      pen.fillStyle = '#f2edfa';
      pen.beginPath();
      pen.arc(tuft.x, tuft.y - 10 * tuft.s, 2.3, 0, TAU);
      pen.fill();
      pen.fillStyle = '#e8c15a';
      pen.beginPath();
      pen.arc(tuft.x, tuft.y - 10 * tuft.s, 0.9, 0, TAU);
      pen.fill();
    }
  }
}

function paintPond(pen, pond, timeSec) {
  pen.strokeStyle = 'rgba(214,186,110,0.5)';
  pen.lineWidth = 7;
  pen.beginPath();
  pen.arc(pond.x, pond.y, pond.r + 4, 0, TAU);
  pen.stroke();
  const waterGrad = pen.createRadialGradient(pond.x - 60, pond.y - 50, 30, pond.x, pond.y, pond.r);
  waterGrad.addColorStop(0, '#6ea8dc');
  waterGrad.addColorStop(0.7, '#4d84c4');
  waterGrad.addColorStop(1, '#3c6ea8');
  pen.fillStyle = waterGrad;
  pen.beginPath();
  pen.arc(pond.x, pond.y, pond.r, 0, TAU);
  pen.fill();
  pen.strokeStyle = 'rgba(255,255,255,0.4)';
  pen.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const shimmerY = pond.y - 90 + i * 42;
    const shimmerX = pond.x - 90 + Math.sin(timeSec * 1.4 + i * 1.9) * 22;
    pen.beginPath();
    pen.moveTo(shimmerX, shimmerY);
    pen.lineTo(shimmerX + 52, shimmerY);
    pen.stroke();
  }
}

function paintGradeAndVignette(pen, viewW, viewH, state) {
  const phase = state.phase;
  if (phase >= 0.4 && phase < 0.56) {
    const duskAmt = phase < 0.5 ? (phase - 0.4) / 0.1 : 1 - (phase - 0.5) / 0.06;
    pen.fillStyle = 'rgba(255,128,44,' + (0.13 * Math.max(0, duskAmt)) + ')';
    pen.fillRect(0, 0, viewW, viewH);
  }
  if (phase >= 0.9 && phase < 1) {
    pen.fillStyle = 'rgba(255,170,150,' + (0.08 * (1 - (phase - 0.9) / 0.1)) + ')';
    pen.fillRect(0, 0, viewW, viewH);
  }
  const vig = pen.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.42, viewW / 2, viewH / 2, viewH * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,10,4,0.3)');
  pen.fillStyle = vig;
  pen.fillRect(0, 0, viewW, viewH);
}

function paintNightVeil(pen, viewW, viewH, camX, camY, state) {
  const darkAmount = darkness(state.phase);
  if (darkAmount <= 0.02) return;
  if (!draw.veilCanvas) {
    draw.veilCanvas = document.createElement('canvas');
    draw.veilCanvas.width = viewW;
    draw.veilCanvas.height = viewH;
  }
  const veilPen = draw.veilCanvas.getContext('2d');
  veilPen.clearRect(0, 0, viewW, viewH);
  veilPen.globalCompositeOperation = 'source-over';
  veilPen.fillStyle = 'rgba(9,12,42,' + (0.68 * darkAmount) + ')';
  veilPen.fillRect(0, 0, viewW, viewH);
  veilPen.globalCompositeOperation = 'destination-out';
  const cutHole = (screenX, screenY, radius, strength) => {
    const gradient = veilPen.createRadialGradient(screenX, screenY, 6, screenX, screenY, radius);
    gradient.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    veilPen.fillStyle = gradient;
    veilPen.beginPath();
    veilPen.arc(screenX, screenY, radius, 0, TAU);
    veilPen.fill();
  };
  const p = state.player;
  cutHole(p.x - camX, p.y - camY, 100, 0.52 * darkAmount);
  for (const placed of state.builds) {
    if (placed.kind === 'fire') {
      const breathing = 178 + Math.sin(state.t * 9 + placed.flicker * 3) * 15;
      cutHole(placed.x - camX, placed.y - camY, breathing, 0.97 * darkAmount);
    }
  }
  pen.drawImage(draw.veilCanvas, 0, 0);
  for (const placed of state.builds) {
    if (placed.kind !== 'fire') continue;
    const glowRadius = 155 + Math.sin(state.t * 9 + placed.flicker * 3) * 10;
    const glow = pen.createRadialGradient(placed.x - camX, placed.y - camY, 4, placed.x - camX, placed.y - camY, glowRadius);
    glow.addColorStop(0, 'rgba(255,160,55,' + (0.16 * darkAmount) + ')');
    glow.addColorStop(1, 'rgba(255,150,50,0)');
    pen.fillStyle = glow;
    pen.beginPath();
    pen.arc(placed.x - camX, placed.y - camY, glowRadius, 0, TAU);
    pen.fill();
  }
}

function paintHud(pen, viewW, viewH, camX, camY, state) {
  const p = state.player;
  panel(pen, 12, 10, 184, 56, 9);
  drawMeter(pen, 20, 17, 168, p.hp / 100, '#e0524a', '#a02c26', 'HEALTH ' + Math.ceil(p.hp));
  drawMeter(pen, 20, 41, 168, p.hunger / 100, '#eda93e', '#b06f14', 'HUNGER ' + Math.ceil(p.hunger));

  const nightNow = state.phase > 0.52 && state.phase < 0.98;
  panel(pen, viewW - 166, 10, 154, 56, 9);
  pen.fillStyle = nightNow ? '#aebfff' : '#ffe9a8';
  pen.font = 'bold 15px system-ui';
  pen.textAlign = 'center';
  pen.fillText(nightNow ? '☾ DAY ' + state.day + ' — NIGHT' : '☀ DAY ' + state.day + ' — DAY', viewW - 89, 33);
  pen.fillStyle = '#cfe3c0';
  pen.font = '11px system-ui';
  const dayHint = nightNow ? 'Wolves hunt. Stay by a fire.' : 'Gather, build, eat.';
  pen.fillText(dayHint, viewW - 89, 52);

  const slots = [
    ['🪵', p.inv.wood, 'Wood'],
    ['🪨', p.inv.stone, 'Stone'],
    ['🫐', p.inv.berry, 'Berry (Q)'],
  ];
  slots.forEach((slot, slotIndex) => {
    const slotX = 16 + slotIndex * 62;
    panel(pen, slotX, viewH - 66, 54, 52, 8);
    pen.font = '19px system-ui';
    pen.textAlign = 'center';
    pen.fillText(slot[0], slotX + 27, viewH - 39);
    pen.fillStyle = '#fff';
    pen.font = 'bold 12px system-ui';
    pen.fillText(slot[2].split(' ')[0] + ' ' + slot[1], slotX + 27, viewH - 22);
  });

  panel(pen, viewW - 256, viewH - 104, 244, 90, 9);
  pen.fillStyle = '#ffe9a8';
  pen.font = 'bold 11px system-ui';
  pen.textAlign = 'left';
  pen.fillText('BUILD (keys 1-3)', viewW - 242, viewH - 85);
  pen.font = '11px system-ui';
  RECIPES.forEach((recipe, recipeIndex) => {
    pen.fillStyle = canAfford(p, recipe) ? '#bfe3a8' : '#8a8f85';
    const costText = Object.entries(recipe.cost).map(([res, amt]) => amt + ' ' + res).join(' ');
    pen.fillText(recipe.key + ' ' + recipe.name + ' — ' + costText, viewW - 242, viewH - 65 + recipeIndex * 17);
  });

  if (p.near && p.dead === false) {
    let promptLabel = 'E — break rock';
    if (p.near.kind === 'bush') promptLabel = 'E — pick berries';
    if (p.near.kind === 'tree') promptLabel = 'E — chop tree';
    pen.font = 'bold 13px system-ui';
    const promptWidth = pen.measureText(promptLabel).width + 24;
    panel(pen, p.x - camX - promptWidth / 2, p.y - camY - 60, promptWidth, 26, 8);
    pen.fillStyle = '#fff';
    pen.textAlign = 'center';
    pen.fillText(promptLabel, p.x - camX, p.y - camY - 42);
  }

  if (state.toast) {
    pen.font = 'bold 14px system-ui';
    const toastWidth = pen.measureText(state.toast.text).width + 28;
    panel(pen, viewW / 2 - toastWidth / 2, 64, toastWidth, 30, 9);
    pen.fillStyle = '#ffe9a8';
    pen.textAlign = 'center';
    pen.fillText(state.toast.text, viewW / 2, 84);
  }

  pen.fillStyle = 'rgba(255,255,255,0.88)';
  pen.font = '11px system-ui';
  pen.textAlign = 'left';
  pen.fillText('WASD move · E gather · Q eat berry · 1/2/3 build', 16, viewH - 76);

  if (state.title && p.dead === false) {
    const fade = state.titleAge > 2.6 ? Math.max(0, 1 - (state.titleAge - 2.6) / 0.8) : 1;
    pen.save();
    pen.globalAlpha = fade;
    panel(pen, viewW / 2 - 215, 104, 430, 92, 12);
    pen.fillStyle = PARCHMENT;
    pen.font = 'bold 34px Georgia, serif';
    pen.textAlign = 'center';
    pen.fillText('EMBERFALL WILDS', viewW / 2, 146);
    pen.fillStyle = '#cfe3c0';
    pen.font = '13px system-ui';
    pen.fillText('Gather by day. Build before dark. Outlast the wolves.', viewW / 2, 172);
    pen.restore();
  }

  if (p.dead) {
    pen.fillStyle = 'rgba(8,6,10,0.74)';
    pen.fillRect(0, 0, viewW, viewH);
    panel(pen, viewW / 2 - 265, viewH / 2 - 86, 530, 158, 14);
    pen.fillStyle = '#ff8a7a';
    pen.font = 'bold 31px Georgia, serif';
    pen.textAlign = 'center';
    pen.fillText('THE WILDS CLAIM MARA', viewW / 2, viewH / 2 - 34);
    pen.fillStyle = PARCHMENT;
    pen.font = '17px system-ui';
    const plural = state.day > 1 ? 's' : '';
    pen.fillText('Mara survived ' + state.day + ' day' + plural, viewW / 2, viewH / 2 + 2);
    pen.fillStyle = '#cfe3c0';
    pen.font = '14px system-ui';
    pen.fillText('Press R to start again', viewW / 2, viewH / 2 + 34);
  }
}

export function draw(pen, viewW, viewH, state) {
  const world = state.world;
  const p = state.player;
  const camX = Math.max(0, Math.min(WORLD_W - viewW, p.x - viewW / 2));
  const camY = Math.max(0, Math.min(WORLD_H - viewH, p.y - viewH / 2));
  pen.save();
  pen.translate(-camX, -camY);
  paintMeadow(pen, viewW, viewH, camX, camY, world);
  paintPond(pen, world.pond, state.t);
  for (const node of world.nodes) {
    const offScreen = node.x < camX - 60 || node.x > camX + viewW + 60 || node.y < camY - 60 || node.y > camY + viewH + 60;
    if (offScreen) continue;
    if (node.hp <= 0) continue;
    if (node.kind === 'tree') drawPine(pen, node, state.t);
    else if (node.kind === 'bush') drawBerryBush(pen, node);
    else drawBoulder(pen, node);
  }
  for (const placed of state.builds) drawBuilding(pen, placed, state.t);
  for (const rabbit of state.creatures.rabbits) drawRabbit(pen, rabbit);
  for (const wolf of state.creatures.wolves) drawWolf(pen, wolf, state.t);
  drawMara(pen, p, state.t);
  pen.restore();
  paintNightVeil(pen, viewW, viewH, camX, camY, state);
  paintGradeAndVignette(pen, viewW, viewH, state);
  paintHud(pen, viewW, viewH, camX, camY, state);
}
