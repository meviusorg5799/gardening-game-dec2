// Sunpatch Hollow — game loop, screens and wiring.
// Title → play (plant, water, harvest, sell, day after day) → season-end
// summary → restart. The day clock runs in real time; N ends a day early.

import { DAY_SECONDS, CROPS, cropById } from './config.js';
import {
  newGame, applyTool, buySeed, sellBasket, endDay, refillCan, seasonResult,
} from './state.js';
import { drawScene, bedRect, burst, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import {
  buildCalendar, buildTools, buildSeeds, updateHud, showToast,
  showOverlay, hideOverlay, setSoundLabel, setPauseLabel,
} from './ui.js';
import {
  playPlant, playWater, playHarvest, playCoin, playClear, playDeny,
  playDayEnd, playSeasonEnd, setMuted, isMuted,
} from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

let state = newGame();
let hover = null;
let lastFrame = performance.now();
let elapsed = 0;

function bedCenter(col, row) {
  const r = bedRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function feedback(result, soundOk) {
  showToast(result.why);
  if (result.ok) soundOk();
  else playDeny();
  updateHud(state);
}

function useToolAt(col, row) {
  if (state.screen !== 'play') return;
  state.gardener.col = col;
  state.gardener.row = row;
  const toolBefore = state.tool;
  const result = applyTool(state, col, row);
  const c = bedCenter(col, row);
  if (result.ok) {
    if (toolBefore === 'plant') burst(c.x, c.y + 10, '#8a5a33', 10, 55);
    if (toolBefore === 'water') burst(c.x, c.y - 6, '#4aa3e0', 16, 80);
    if (toolBefore === 'harvest') burst(c.x, c.y - 8, '#ffd94d', 14, 75);
    if (toolBefore === 'clear') burst(c.x, c.y + 8, '#a08a5c', 10, 55);
  }
  const sounds = { plant: playPlant, water: playWater, harvest: playHarvest, clear: playClear };
  feedback(result, sounds[toolBefore] || playPlant);
}

function finishDay() {
  if (state.screen !== 'play') return;
  const { seasonOver } = endDay(state);
  if (seasonOver) {
    playSeasonEnd(seasonResult(state).won);
    showOverlay('end', state);
  } else {
    playDayEnd();
    showToast(state.message);
  }
  updateHud(state);
}

function startSeason() {
  const seed = (Date.now() % 100000) + 7;
  state = newGame(seed);
  state.screen = 'play';
  hideOverlay();
  setPauseLabel(false);
  showToast('Day 1 — plant something. Sunbeans ripen in just 2 damp days.');
  updateHud(state);
}

function togglePause() {
  if (state.screen === 'play') {
    state.screen = 'paused';
    setPauseLabel(true);
  } else if (state.screen === 'paused') {
    state.screen = 'play';
    setPauseLabel(false);
  }
}

function toggleMute() {
  setMuted(!isMuted());
  setSoundLabel(!isMuted());
}

// ---- demo gardens for screenshots (also a nice title backdrop) ----
function demoGarden(mode) {
  const s = newGame(424242);
  const plan = [
    ['sunbean', 1.0, 80], ['carrot', 0.66, 55], ['tomato', 0.5, 70], ['flower', 0.25, 40],
    ['berry', 0.8, 65], ['pumpkin', 0.33, 30], ['sunbean', 0.5, 25], ['tomato', 1.0, 85],
    ['carrot', 0.05, 90], ['flower', 1.0, 75], ['berry', 0.2, 45], ['sunbean', 0.75, 60],
    ['pumpkin', 0.83, 70], [null, 0, 35], ['carrot', 1.0, 80], ['tomato', 0.25, 15],
    ['flower', 0.66, 55], ['berry', 1.0, 90], [null, 0, 20], ['sunbean', 0.1, 65],
    ['tomato', 0.75, 50], ['pumpkin', 0.5, 40], ['carrot', 0.33, 75], ['flower', 0.5, 60],
  ];
  plan.forEach(([crop, growth, moisture], i) => {
    s.plots[i].crop = crop;
    s.plots[i].growth = growth;
    s.plots[i].moisture = moisture;
  });
  s.planted = 21;
  if (mode === 'cover') {
    s.day = 12;
    s.weatherHistory = Array.from({ length: 11 }, (_, i) => (i % 4 === 2 ? 'rainy' : 'sunny'));
    s.basket = { sunbean: 3, carrot: 2 };
    s.coins = 86;
    s.earned = 132;
    s.screen = 'title';
  } else if (mode === 'water') {
    s.day = 9;
    s.tool = 'water';
    s.gardener = { col: 2, row: 1, face: 1 };
    s.canWater = 6;
    s.coins = 64;
    s.earned = 96;
    s.screen = 'play';
  } else if (mode === 'market') {
    s.day = 17;
    s.tool = 'harvest';
    s.gardener = { col: 4, row: 2, face: -1 };
    s.basket = { tomato: 4, berry: 3, pumpkin: 1, sunbean: 5, flower: 2 };
    s.seeds = { sunbean: 4, carrot: 6, tomato: 3, berry: 2, pumpkin: 1, flower: 5 };
    s.coins = 118;
    s.earned = 214;
    s.harvested = 19;
    s.screen = 'play';
  } else if (mode === 'end') {
    s.day = 28;
    s.coins = 342;
    s.earned = 318;
    s.harvested = 47;
    s.planted = 58;
    s.screen = 'end';
  }
  return s;
}

function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return false;
  state = demoGarden(shot);
  if (shot === 'cover') showOverlay('title', state);
  else if (shot === 'end') showOverlay('end', state);
  else hideOverlay();
  if (shot === 'water') {
    const c = bedCenter(2, 1);
    burst(c.x, c.y - 6, '#4aa3e0', 20, 85);
  }
  updateHud(state);
  return true;
}

// ---- wiring ----
buildCalendar();
buildTools((tool) => {
  state.tool = tool;
  updateHud(state);
});
buildSeeds(
  (cropId) => {
    state.selectedSeed = cropId;
    state.tool = 'plant';
    showToast(`${cropById(cropId).name} seed in hand — click an empty bed.`);
    updateHud(state);
  },
  (cropId) => feedback(buySeed(state, cropId), playCoin),
);

document.getElementById('sell-button').addEventListener('click', () => {
  feedback(sellBasket(state), playCoin);
});
document.getElementById('end-day-button').addEventListener('click', finishDay);
document.getElementById('pause-button').addEventListener('click', togglePause);
document.getElementById('mute-button').addEventListener('click', toggleMute);
document.getElementById('overlay-button').addEventListener('click', startSeason);

attachInput(canvas, {
  getState: () => state,
  onHover: (plot) => { hover = plot; },
  onPlot: useToolAt,
  onWell: () => {
    if (state.screen !== 'play') return;
    feedback(refillCan(state), playWater);
  },
  onTool: (tool) => { state.tool = tool; updateHud(state); },
  onSeed: (cropId) => {
    state.selectedSeed = cropId;
    state.tool = 'plant';
    updateHud(state);
  },
  onMove: () => updateHud(state),
  onEndDay: finishDay,
  onPause: togglePause,
  onMute: toggleMute,
  onConfirm: () => {
    if (state.screen === 'title' || state.screen === 'end') startSeason();
  },
});

if (!applyShotMode()) {
  showOverlay('title', state);
  updateHud(state);
}

// A small handle for automated play-tests and screenshot drives.
window.__garden = {
  get state() { return state; },
  startSeason,
  useToolAt,
  finishDay,
  demoGarden: (mode) => {
    state = demoGarden(mode);
    if (mode === 'cover') showOverlay('title', state);
    else if (mode === 'end') showOverlay('end', state);
    else hideOverlay();
    updateHud(state);
    return state.screen;
  },
  crops: CROPS.map((c) => c.id),
  view: { w: VIEW_W, h: VIEW_H },
};

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  elapsed += dt;
  if (state.screen === 'play') {
    state.dayTime += dt / DAY_SECONDS;
    if (state.dayTime >= 1) finishDay();
    updateHud(state);
  }
  drawScene(ctx, state, hover, dt, elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
