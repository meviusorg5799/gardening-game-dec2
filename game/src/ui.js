// Sunpatch Hollow — DOM interface: season calendar, tool row, seed pouch,
// harvest basket, market stall and the title / season-end overlay.

import { CROPS, SEASON_DAYS, GOAL_COINS } from './config.js';
import { basketValue, basketCount, seasonResult } from './state.js';

export const TOOLS = [
  { id: 'plant', label: 'Plant', icon: '🌱', key: '1', hint: 'Plant: click an empty bed to sow the held seed.' },
  { id: 'water', label: 'Water', icon: '💧', key: '2', hint: 'Water: click a bed to water it with the can. Refill at the well.' },
  { id: 'harvest', label: 'Harvest', icon: '🧺', key: '3', hint: 'Harvest: click a RIPE crop to pick it into the basket.' },
  { id: 'clear', label: 'Clear', icon: '🪓', key: '4', hint: 'Clear: click a bed to pull a crop up and free the bed.' },
];

const el = (id) => document.getElementById(id);

let toastTimer = 0;

export function showToast(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

export function buildCalendar() {
  const cal = el('calendar');
  cal.innerHTML = '';
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.textContent = d;
    cell.id = `cal-${d}`;
    cal.appendChild(cell);
  }
}

export function buildTools(onPick) {
  const row = el('tool-row');
  row.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.id = `tool-${tool.id}`;
    btn.innerHTML = `<span class="tool-icon">${tool.icon}</span>${tool.label}<span class="tool-key">key ${tool.key}</span>`;
    btn.addEventListener('click', () => onPick(tool.id));
    row.appendChild(btn);
  }
}

export function buildSeeds(onPick, onBuy) {
  const list = el('seed-list');
  list.innerHTML = '';
  for (const crop of CROPS) {
    const row = document.createElement('div');
    row.className = 'seed-row';
    row.id = `seed-${crop.id}`;
    row.title = crop.blurb;
    row.innerHTML = `
      <span class="swatch" style="background:${crop.fruit}"></span>
      <span class="seed-name">${crop.name}</span>
      <span class="seed-meta">${crop.days} damp days<br>sells ${crop.sellPrice}c</span>
      <span class="seed-count" id="seed-count-${crop.id}">0</span>
      <button type="button" class="buy-btn" id="buy-${crop.id}">Buy ${crop.seedCost}c</button>`;
    row.addEventListener('click', (ev) => {
      if (ev.target.id === `buy-${crop.id}`) onBuy(crop.id);
      else onPick(crop.id);
    });
    list.appendChild(row);
  }
}

export function updateHud(state) {
  el('coins').textContent = state.coins;
  el('earned').textContent = state.earned;
  el('goal-line').innerHTML = `Goal: earn <b>${GOAL_COINS}</b> coins before winter`;
  el('day-label').textContent = `Day ${state.day} of ${SEASON_DAYS}`;
  el('weather-label').textContent = state.weather ? state.weather.label : '';
  el('day-progress-fill').style.width = `${Math.round(state.dayTime * 100)}%`;
  el('day-summary').textContent = state.message;

  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = el(`cal-${d}`);
    if (!cell) continue;
    cell.className = 'cal-day'
      + (d < state.day ? ' done' : '')
      + (d === state.day ? ' today' : '')
      + (state.weatherHistory[d - 1] === 'rainy' ? ' rainy' : '');
  }

  for (const tool of TOOLS) {
    const btn = el(`tool-${tool.id}`);
    if (btn) btn.classList.toggle('selected', state.tool === tool.id);
  }
  const held = TOOLS.find((t) => t.id === state.tool);
  el('tool-hint').textContent = held ? held.hint : '';

  for (const crop of CROPS) {
    const row = el(`seed-${crop.id}`);
    const count = el(`seed-count-${crop.id}`);
    const buy = el(`buy-${crop.id}`);
    if (!row || !count || !buy) continue;
    const n = state.seeds[crop.id] || 0;
    count.textContent = n;
    row.classList.toggle('selected', state.selectedSeed === crop.id && state.tool === 'plant');
    row.classList.toggle('empty', n <= 0);
    buy.disabled = state.coins < crop.seedCost;
  }

  const basket = el('basket-list');
  basket.innerHTML = '';
  if (basketCount(state) === 0) {
    basket.innerHTML = '<div class="basket-empty">Empty — ripe crops will land here.</div>';
  } else {
    for (const crop of CROPS) {
      const n = state.basket[crop.id] || 0;
      if (!n) continue;
      const row = document.createElement('div');
      row.className = 'basket-row';
      row.innerHTML = `
        <span class="swatch" style="background:${crop.fruit}"></span>
        <span class="basket-name">${crop.name} × ${n}</span>
        <span class="basket-value">${n * crop.sellPrice}c</span>`;
      basket.appendChild(row);
    }
  }
  const value = basketValue(state);
  const sellBtn = el('sell-button');
  sellBtn.disabled = value <= 0;
  sellBtn.textContent = value > 0 ? `Sell basket at market — ${value} coins` : 'Sell basket at market';
  el('basket-note').textContent = value > 0
    ? 'The market stall is waiting. Selling fills the purse for more seeds.'
    : 'Harvest ripe crops, then sell them here.';
}

export function showOverlay(kind, state) {
  const overlay = el('overlay');
  const title = el('overlay-title');
  const text = el('overlay-text');
  const stats = el('overlay-stats');
  const button = el('overlay-button');
  overlay.classList.add('visible');
  if (kind === 'title') {
    title.textContent = 'Sunpatch Hollow';
    text.textContent = 'Tend 24 beds through a 28-day spring. Plant six crops that ripen on different schedules, keep the soil damp with your watering can, harvest into the basket and sell at market — earn 300 coins before winter closes the gate.';
    stats.innerHTML = '<span><b>24</b>beds</span><span><b>6</b>crops</span><span><b>28</b>days</span><span><b>300c</b>goal</span>';
    button.textContent = 'Start the season';
  } else {
    const r = seasonResult(state);
    title.textContent = r.title;
    text.textContent = r.text;
    stats.innerHTML = `<span><b>${r.earned}c</b>earned</span><span><b>${r.harvested}</b>harvested</span><span><b>${r.planted}</b>planted</span><span><b>${r.coins}c</b>in purse</span>`;
    button.textContent = 'Plant a new season';
  }
}

export function hideOverlay() {
  el('overlay').classList.remove('visible');
}

export function setSoundLabel(on) {
  el('mute-button').textContent = on ? 'Sound: on (M)' : 'Sound: off (M)';
}

export function setPauseLabel(paused) {
  el('pause-button').textContent = paused ? 'Resume (P)' : 'Pause (P)';
}
