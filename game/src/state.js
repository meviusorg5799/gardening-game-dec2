// Sunpatch Hollow — garden state and the rules of a day.
// Soil moisture carries between days, crops grow only while damp,
// and the season ends after day 28 whether the basket is full or not.

import {
  COLS, ROWS, PLOT_COUNT, SEASON_DAYS, GOAL_COINS, START_COINS,
  CROPS, cropById, rollWeather, stageFor,
} from './config.js';

// Small seeded RNG so a season can be replayed and screenshots are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rand() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 35, wateredToday: false };
}

export function newGame(seed = 20261202) {
  const rand = makeRng(seed);
  const state = {
    screen: 'title', // title | play | paused | end
    day: 1,
    dayTime: 0, // 0..1 through the current day
    weather: null,
    weatherHistory: [],
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds: { sunbean: 6, carrot: 4, tomato: 2, berry: 0, pumpkin: 0, flower: 3 },
    basket: {}, // cropId -> count
    tool: 'plant', // plant | water | harvest | clear
    selectedSeed: 'sunbean',
    gardener: { col: 2, row: 1, face: 1 },
    canWater: 8, // watering-can charges; refills at the well (free, one click)
    canMax: 8,
    message: 'Morning. The soil is fresh and ready.',
    rand,
    seed,
  };
  startDay(state, true);
  return state;
}

export function startDay(state, first = false) {
  state.dayTime = 0;
  state.weather = rollWeather(state.rand);
  state.weatherHistory[state.day - 1] = state.weather.id;
  for (const plot of state.plots) plot.wateredToday = false;
  if (state.weather.id === 'rainy') {
    for (const plot of state.plots) plot.moisture = Math.min(100, plot.moisture + 55);
    state.message = first
      ? 'Rain on the first morning — every bed drinks for free.'
      : `Day ${state.day}: rain! Every bed is watered for free.`;
  } else if (!first) {
    state.message = `Day ${state.day} dawns ${state.weather.label.toLowerCase()}. Check the thirsty beds.`;
  }
  state.canWater = state.canMax;
}

export function plotAt(state, col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function plantSeed(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return { ok: false, why: 'No bed there.' };
  if (plot.crop) return { ok: false, why: 'That bed is already growing something.' };
  const crop = cropById(state.selectedSeed);
  if ((state.seeds[crop.id] || 0) <= 0) {
    return { ok: false, why: `No ${crop.name} seeds left — buy more in the pouch.` };
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0.02;
  state.planted += 1;
  return { ok: true, why: `${crop.name} planted. Keep the soil damp.` };
}

export function waterPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return { ok: false, why: 'No bed there.' };
  if (state.canWater <= 0) {
    return { ok: false, why: 'The can is empty — click the well to refill it.' };
  }
  if (plot.moisture >= 95) return { ok: false, why: 'That soil is already soaked.' };
  state.canWater -= 1;
  plot.moisture = Math.min(100, plot.moisture + 45);
  plot.wateredToday = true;
  return { ok: true, why: 'Watered. The soil darkens and drinks.' };
}

export function refillCan(state) {
  state.canWater = state.canMax;
  return { ok: true, why: 'Watering can refilled at the well.' };
}

export function harvestPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.crop) return { ok: false, why: 'Nothing growing there to harvest.' };
  const crop = cropById(plot.crop);
  if (plot.growth < 1) {
    return { ok: false, why: `${crop.name} is still ${stageFor(crop, plot.growth)} — give it damp days.` };
  }
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  state.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  return { ok: true, why: `${crop.name} harvested into the basket.` };
}

export function clearPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.crop) return { ok: false, why: 'That bed is already empty.' };
  const name = cropById(plot.crop).name;
  plot.crop = null;
  plot.growth = 0;
  return { ok: true, why: `Cleared the ${name}. The bed is ready again.` };
}

export function applyTool(state, col, row) {
  if (state.tool === 'plant') return plantSeed(state, col, row);
  if (state.tool === 'water') return waterPlot(state, col, row);
  if (state.tool === 'harvest') return harvestPlot(state, col, row);
  return clearPlot(state, col, row);
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) {
    return { ok: false, why: `A ${crop.name} seed costs ${crop.seedCost} coins — sell some harvest first.` };
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  return { ok: true, why: `Bought a ${crop.name} seed for ${crop.seedCost} coins.` };
}

export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) total += (state.basket[crop.id] || 0) * crop.sellPrice;
  return total;
}

export function basketCount(state) {
  let total = 0;
  for (const crop of CROPS) total += state.basket[crop.id] || 0;
  return total;
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) return { ok: false, why: 'The basket is empty — harvest something ripe first.' };
  state.coins += value;
  state.earned += value;
  state.basket = {};
  return { ok: true, why: `Sold the basket for ${value} coins. The market stall smiles.` };
}

// Night falls: damp crops grow, all soil dries a little, the calendar turns.
export function endDay(state) {
  let grew = 0;
  let ripe = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (plot.crop) {
      const crop = cropById(plot.crop);
      if (plot.moisture >= 20) {
        const before = plot.growth;
        plot.growth = Math.min(1, plot.growth + 1 / crop.days);
        if (plot.growth > before) grew += 1;
        if (before < 1 && plot.growth >= 1) ripe += 1;
      } else {
        thirsty += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - crop.thirst - state.weather.dryBonus);
    } else {
      plot.moisture = Math.max(0, plot.moisture - 12 - state.weather.dryBonus);
    }
  }
  const notes = [];
  if (grew) notes.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (ripe) notes.push(`${ripe} ripened — harvest time!`);
  if (thirsty) notes.push(`${thirsty} went thirsty and stalled`);
  state.message = notes.length ? `Night falls: ${notes.join(', ')}.` : 'Night falls quietly over the hollow.';

  if (state.day >= SEASON_DAYS) {
    state.screen = 'end';
    return { seasonOver: true };
  }
  state.day += 1;
  startDay(state);
  return { seasonOver: false };
}

export function seasonResult(state) {
  const won = state.earned >= GOAL_COINS;
  return {
    won,
    earned: state.earned,
    goal: GOAL_COINS,
    harvested: state.harvested,
    planted: state.planted,
    coins: state.coins,
    title: won ? 'A Basket Worth Bragging About' : 'Winter Came First',
    text: won
      ? `You earned ${state.earned} coins in ${SEASON_DAYS} days — past the ${GOAL_COINS}-coin goal. The hollow eats well this winter.`
      : `The season ended at ${state.earned} of ${GOAL_COINS} coins. Next spring, plant the slow rich crops earlier and never let a bed go thirsty.`,
  };
}

export function moveGardener(state, dc, dr) {
  const g = state.gardener;
  g.col = Math.max(0, Math.min(COLS - 1, g.col + dc));
  g.row = Math.max(0, Math.min(ROWS - 1, g.row + dr));
  if (dc !== 0) g.face = dc;
}
