// Sunpatch Hollow — canvas rendering: sky, beds, crops at every growth
// stage, the gardener with tool in hand, weather and sparkle effects.
// All art is procedural shapes; there are no image files.

import { COLS, ROWS, cropById, stageFor } from './config.js';

export const VIEW_W = 860;
export const VIEW_H = 560;

const BED_X = 34;
const BED_Y = 104;
const BED_W = 116;
const BED_H = 90;
const GAP_X = 15;
const GAP_Y = 13;

export function bedRect(col, row) {
  return {
    x: BED_X + col * (BED_W + GAP_X),
    y: BED_Y + row * (BED_H + GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function wellRect() {
  return { x: 30, y: 502, w: 96, h: 50 };
}

export function plotFromPoint(px, py) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = bedRect(col, row);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

export function pointInWell(px, py) {
  const r = wellRect();
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

// ---- tiny particle bursts (water drops, harvest sparkles, soil puffs) ----
const particles = [];

export function burst(x, y, color, count = 12, speed = 60) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: 0.55 + Math.random() * 0.3,
      age: 0,
      color,
      size: 2 + Math.random() * 2.5,
    });
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- helpers ----
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerp(a, b, t) { return a + (b - a) * t; }

function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  const m = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// ---- sky & weather ----
function drawSky(ctx, state, time) {
  const dayT = state.dayTime;
  const grad = ctx.createLinearGradient(0, 0, 0, 110);
  const rainy = state.weather && state.weather.id === 'rainy';
  const cloudy = state.weather && state.weather.id === 'cloudy';
  grad.addColorStop(0, rainy ? '#7d9bb5' : cloudy ? '#a8c4d8' : '#8ecdf0');
  grad.addColorStop(1, rainy ? '#a9bfae' : '#dff3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, 112);

  // sun travels across the sky as the day passes
  if (!rainy) {
    const sx = lerp(90, VIEW_W - 90, dayT);
    const sy = 62 - Math.sin(dayT * Math.PI) * 34;
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sx, sy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b01e';
    ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
  }

  // drifting clouds
  ctx.fillStyle = rainy ? 'rgba(90,110,130,0.85)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((time * (6 + i * 2) + i * 230) % (VIEW_W + 180)) - 90;
    const cy = 22 + (i % 2) * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy + 3, 30, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 28, cy + 4, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // distant hills
  ctx.fillStyle = '#a8d69a';
  ctx.beginPath();
  ctx.moveTo(0, 112);
  ctx.quadraticCurveTo(180, 74, 380, 104);
  ctx.quadraticCurveTo(560, 128, 720, 96);
  ctx.quadraticCurveTo(800, 82, VIEW_W, 100);
  ctx.lineTo(VIEW_W, 112);
  ctx.closePath();
  ctx.fill();
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(120,180,230,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = (i * 137 + Math.floor(time * 420)) % VIEW_W;
    const y = (i * 89 + Math.floor(time * 560)) % VIEW_H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
}

// ---- ground, fence, well ----
function drawGround(ctx) {
  ctx.fillStyle = '#9ccb6e';
  ctx.fillRect(0, 112, VIEW_W, VIEW_H - 112);
  // mowed stripes
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) ctx.fillRect(0, 112 + i * 76, VIEW_W, 38);
  }
  // dirt path along the bottom
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(0, 496, VIEW_W, 64);
  ctx.fillStyle = 'rgba(120,90,40,0.18)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 173) % VIEW_W, 512 + ((i * 37) % 40), 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // picket fence along the top of the garden
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 106, VIEW_W, 7);
  for (let x = 8; x < VIEW_W; x += 34) {
    ctx.fillRect(x, 94, 9, 24);
    ctx.beginPath();
    ctx.moveTo(x, 94); ctx.lineTo(x + 4.5, 86); ctx.lineTo(x + 9, 94);
    ctx.closePath(); ctx.fill();
  }
}

function drawWell(ctx, state) {
  const r = wellRect();
  const cx = r.x + r.w / 2;
  // stone ring
  ctx.fillStyle = '#9a948a';
  ctx.beginPath(); ctx.ellipse(cx, r.y + 30, 40, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6f6a62';
  ctx.beginPath(); ctx.ellipse(cx, r.y + 27, 32, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a6a8a';
  ctx.beginPath(); ctx.ellipse(cx, r.y + 26, 27, 9, 0, 0, Math.PI * 2); ctx.fill();
  // posts + little roof + bucket
  ctx.fillStyle = '#7a5a2e';
  ctx.fillRect(r.x + 8, r.y - 6, 6, 34);
  ctx.fillRect(r.x + r.w - 14, r.y - 6, 6, 34);
  ctx.fillStyle = '#a8452e';
  ctx.beginPath();
  ctx.moveTo(r.x + 2, r.y - 6); ctx.lineTo(cx, r.y - 22); ctx.lineTo(r.x + r.w - 2, r.y - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a4622';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx, r.y - 10); ctx.lineTo(cx, r.y + 12); ctx.stroke();
  ctx.fillStyle = '#b98a4a';
  ctx.fillRect(cx - 7, r.y + 12, 14, 10);
  // label
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Well — can ${state.canWater}/${state.canMax}`, cx, r.y + 52);
}

// ---- beds and crops ----
function drawBed(ctx, state, col, row, hover, isGardener) {
  const plot = state.plots[row * COLS + col];
  const r = bedRect(col, row);
  const damp = plot.moisture / 100;

  // wooden frame
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#a06a3a';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, 7, 4);
  ctx.fill();

  // soil: pale when dry, dark chocolate when soaked
  ctx.fillStyle = mixColor('#c9a86a', '#5d3d20', damp);
  roundRect(ctx, r.x, r.y, r.w, r.h, 6);
  ctx.fill();

  // tilled rows
  ctx.strokeStyle = 'rgba(60,38,16,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }

  // moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 6, r.y + r.h - 11, r.w - 12, 6, 3);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 20 ? '#4aa3e0' : '#e05a3c';
  roundRect(ctx, r.x + 6, r.y + r.h - 11, (r.w - 12) * damp, 6, 3);
  ctx.fill();

  if (plot.crop) drawCrop(ctx, plot, r);

  // highlight: hovered bed or the bed the gardener stands at
  if (hover && hover.col === col && hover.row === row) {
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 9);
    ctx.stroke();
  } else if (isGardener) {
    ctx.strokeStyle = 'rgba(255,243,176,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawCrop(ctx, plot, r) {
  const crop = cropById(plot.crop);
  const stage = stageFor(crop, plot.growth);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 16;
  const g = plot.growth;

  // a little row of three plants per bed
  for (const off of [-30, 0, 30]) {
    const x = cx + off;
    const sway = Math.sin((x + plot.growth * 40) * 0.4) * 1.2;
    if (stage === 'sprout') {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY - 9); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(x - 4, baseY - 10, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 4, baseY - 10, 5, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    } else {
      const h = 14 + g * 30;
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway, baseY - h * 0.6, x + sway * 1.6, baseY - h);
      ctx.stroke();
      // leaves
      ctx.fillStyle = crop.leaf;
      const leafN = stage === 'young' ? 2 : 3;
      for (let i = 0; i < leafN; i++) {
        const ly = baseY - h * (0.35 + i * 0.22);
        const dir = i % 2 === 0 ? -1 : 1;
        ctx.beginPath();
        ctx.ellipse(x + dir * 7 + sway, ly, 7, 3.6, dir * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // fruit / flower appears from budding onward
      if (stage === 'budding' || stage === 'ripe') {
        const ripe = stage === 'ripe';
        const fr = ripe ? 7.5 : 4.5;
        ctx.fillStyle = ripe ? crop.fruit : mixColor(crop.fruit, '#b7d69a', 0.55);
        if (crop.id === 'carrot') {
          // carrot tops: orange shoulders poking from the soil
          ctx.fillStyle = ripe ? crop.fruit : '#e8a13c';
          ctx.beginPath(); ctx.ellipse(x, baseY - 2, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        } else if (crop.id === 'flower') {
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(x + sway * 1.6 + Math.cos(a) * fr * 0.8, baseY - h + Math.sin(a) * fr * 0.8, fr * 0.62, fr * 0.4, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffd94d';
          ctx.beginPath(); ctx.arc(x + sway * 1.6, baseY - h, 3, 0, Math.PI * 2); ctx.fill();
        } else if (crop.id === 'pumpkin') {
          ctx.beginPath(); ctx.ellipse(x + 4, baseY - 5, ripe ? 11 : 6, ripe ? 8 : 4.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(120,60,10,0.4)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(x + 4, baseY - 5, ripe ? 6 : 3, ripe ? 8 : 4.5, 0, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(x + sway * 1.6, baseY - h - 2, fr, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x - 6 + sway, baseY - h * 0.7, fr * 0.75, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath(); ctx.arc(x + sway * 1.6 - 2, baseY - h - 4, fr * 0.32, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  // stage label + ripe sparkle
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.textAlign = 'center';
  const label = stage === 'ripe' ? `${crop.name} — RIPE!` : `${crop.name} · ${stage}`;
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = stage === 'ripe' ? 'rgba(217,165,31,0.92)' : 'rgba(46,36,24,0.72)';
  roundRect(ctx, cx - tw / 2, r.y + 4, tw, 16, 8);
  ctx.fill();
  ctx.fillStyle = stage === 'ripe' ? '#4a3400' : '#fdf6e3';
  ctx.fillText(label, cx, r.y + 16);
}

// ---- the gardener, tool in hand ----
function drawWateringCan(ctx, x, y, face) {
  // body
  ctx.fillStyle = '#4aa3e0';
  roundRect(ctx, x - 9, y - 6, 18, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#35719e';
  roundRect(ctx, x - 9, y - 6, 18, 4, 2);
  ctx.fill();
  // spout + rose head
  ctx.strokeStyle = '#35719e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x + face * 8, y - 2);
  ctx.lineTo(x + face * 17, y - 8);
  ctx.stroke();
  ctx.fillStyle = '#2c5a7d';
  ctx.beginPath(); ctx.ellipse(x + face * 18, y - 8, 4, 3, face * 0.5, 0, Math.PI * 2); ctx.fill();
  // handle
  ctx.strokeStyle = '#35719e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x - face * 2, y - 8, 6, Math.PI, 0);
  ctx.stroke();
}

function drawToolInHand(ctx, state, hx, hy, face) {
  if (state.tool === 'water') {
    drawWateringCan(ctx, hx + face * 4, hy + 6, face);
  } else if (state.tool === 'plant') {
    // seed pouch
    ctx.fillStyle = '#c9a86a';
    roundRect(ctx, hx - 7, hy + 1, 14, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(hx - 7, hy + 1, 14, 4);
    ctx.fillStyle = cropById(state.selectedSeed).fruit;
    ctx.beginPath(); ctx.arc(hx, hy + 8, 3, 0, Math.PI * 2); ctx.fill();
  } else if (state.tool === 'harvest') {
    // little basket
    ctx.fillStyle = '#b98a4a';
    ctx.beginPath();
    ctx.moveTo(hx - 9, hy + 2); ctx.lineTo(hx + 9, hy + 2); ctx.lineTo(hx + 6, hy + 13); ctx.lineTo(hx - 6, hy + 13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy + 2, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath(); ctx.arc(hx - 3, hy + 1, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2d13c';
    ctx.beginPath(); ctx.arc(hx + 3, hy + 1, 3.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // shovel
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(hx, hy - 8); ctx.lineTo(hx + face * 3, hy + 8); ctx.stroke();
    ctx.fillStyle = '#9a948a';
    ctx.beginPath();
    ctx.moveTo(hx + face * 3 - 5, hy + 8); ctx.lineTo(hx + face * 3 + 5, hy + 8); ctx.lineTo(hx + face * 3, hy + 17);
    ctx.closePath(); ctx.fill();
  }
}

function drawGardener(ctx, state, time) {
  const g = state.gardener;
  const r = bedRect(g.col, g.row);
  const bob = Math.sin(time * 2.2) * 1.6;
  const x = r.x + r.w - 16;
  const y = r.y + r.h - 8 + bob;
  const face = g.face || 1;

  // shadow
  ctx.fillStyle = 'rgba(40,60,20,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.fillStyle = '#6b5732';
  ctx.fillRect(x - 7, y - 14, 5.5, 14);
  ctx.fillRect(x + 1.5, y - 14, 5.5, 14);
  // boots
  ctx.fillStyle = '#4a3400';
  ctx.fillRect(x - 8, y - 3, 7, 3.5);
  ctx.fillRect(x + 1, y - 3, 7, 3.5);
  // body (apron)
  ctx.fillStyle = '#e08a3c';
  roundRect(ctx, x - 9, y - 34, 18, 21, 5);
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x - 6, y - 30, 12, 15, 3);
  ctx.fill();
  // arm reaching toward the bed with the tool
  const hx = x + face * 13;
  const hy = y - 22;
  ctx.strokeStyle = '#e8b08a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + face * 7, y - 30); ctx.lineTo(hx, hy); ctx.stroke();
  drawToolInHand(ctx, state, hx, hy, face);
  // head + straw hat
  ctx.fillStyle = '#f2c79a';
  ctx.beginPath(); ctx.arc(x, y - 42, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c2a12';
  ctx.beginPath(); ctx.arc(x + face * 3.5, y - 43, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d13c';
  ctx.beginPath(); ctx.ellipse(x, y - 47, 14, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 50, 8, 5, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e08a3c';
  ctx.fillRect(x - 8, y - 49, 16, 3);
}

// ---- the whole scene ----
export function drawScene(ctx, state, hover, dt, time) {
  drawSky(ctx, state, time);
  drawGround(ctx);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const isG = state.gardener.col === col && state.gardener.row === row;
      drawBed(ctx, state, col, row, hover, isG);
    }
  }
  drawWell(ctx, state);
  drawGardener(ctx, state, time);
  stepParticles(dt);
  drawParticles(ctx);
  if (state.weather && state.weather.id === 'rainy' && state.screen !== 'title') drawRain(ctx, time);

  // gentle dusk tint as the day runs out
  if (state.screen === 'play' && state.dayTime > 0.78) {
    ctx.fillStyle = `rgba(230,120,60,${(state.dayTime - 0.78) * 0.9})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(46,36,24,0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — the garden rests', VIEW_W / 2, VIEW_H / 2);
  }
}
