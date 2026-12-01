// Sunpatch Hollow — crop catalogue and season constants.
// Every crop pays off on its own schedule: quick cheap greens early,
// slow rich fruit late, so what you plant is a real season-long choice.

export const SEASON_DAYS = 28;
export const GOAL_COINS = 300;
export const START_COINS = 40;
export const DAY_SECONDS = 75; // real seconds per garden day at normal speed
export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

// Growth is measured in "watered days": a crop only grows on days its soil
// stays damp. `days` is how many damp days it needs to ripen.
export const CROPS = [
  {
    id: 'sunbean',
    name: 'Sunbean',
    seedCost: 3,
    sellPrice: 8,
    days: 2,
    thirst: 26,
    leaf: '#7db45c',
    fruit: '#f2d13c',
    blurb: 'Fast and cheerful. The season opener.',
  },
  {
    id: 'carrot',
    name: 'Ember Carrot',
    seedCost: 4,
    sellPrice: 12,
    days: 3,
    thirst: 30,
    leaf: '#5d9a4a',
    fruit: '#e8732a',
    blurb: 'Steady roots, steady coins.',
  },
  {
    id: 'tomato',
    name: 'Lantern Tomato',
    seedCost: 6,
    sellPrice: 20,
    days: 4,
    thirst: 38,
    leaf: '#4c8a3f',
    fruit: '#d93a2b',
    blurb: 'Thirsty, but the market loves them.',
  },
  {
    id: 'berry',
    name: 'Starberry',
    seedCost: 8,
    sellPrice: 30,
    days: 5,
    thirst: 34,
    leaf: '#6a9a8a',
    fruit: '#7a4fd0',
    blurb: 'Slow sparkle. Worth the wait.',
  },
  {
    id: 'pumpkin',
    name: 'Moon Pumpkin',
    seedCost: 10,
    sellPrice: 45,
    days: 6,
    thirst: 44,
    leaf: '#557f3a',
    fruit: '#e8a13c',
    blurb: 'A whole week of patience, one big payoff.',
  },
  {
    id: 'flower',
    name: 'Dusk Marigold',
    seedCost: 5,
    sellPrice: 16,
    days: 3,
    thirst: 22,
    leaf: '#7aa85c',
    fruit: '#f28bb4',
    blurb: 'Hardy blooms that forgive a dry day.',
  },
];

export const cropById = (id) => CROPS.find((c) => c.id === id) || CROPS[0];

// Weather rolls each morning. Rain waters every bed for free.
export const WEATHERS = [
  { id: 'sunny', label: 'Sunny', weight: 5, dryBonus: 6 },
  { id: 'cloudy', label: 'Cloudy', weight: 3, dryBonus: 0 },
  { id: 'rainy', label: 'Rainy — beds watered free', weight: 2, dryBonus: -10 },
];

export function rollWeather(rand) {
  const total = WEATHERS.reduce((sum, w) => sum + w.weight, 0);
  let roll = rand() * total;
  for (const w of WEATHERS) {
    roll -= w.weight;
    if (roll <= 0) return w;
  }
  return WEATHERS[0];
}

// Growth stages shown on a bed, from bare sprout to ripe.
export const STAGES = ['sprout', 'young', 'growing', 'budding', 'ripe'];

export function stageFor(crop, growth) {
  if (growth >= 1) return 'ripe';
  if (growth >= 0.72) return 'budding';
  if (growth >= 0.45) return 'growing';
  if (growth >= 0.2) return 'young';
  return 'sprout';
}
