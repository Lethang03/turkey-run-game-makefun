// Gobble Run — config.js
// One clear job: every tunable number and the three stage layouts live here,
// so tuning the game never means hunting through the simulation or the drawing.
// The game is "Gobble Run": a turkey flees Thanksgiving dinner across the farmyard,
// the barn and the kitchen, chased by Farmer Gus, dodging his carving knives and
// the hot oven, until it reaches the forest gate. Original work, drawn and sounded
// entirely in code — no images, no audio files, no network.

export const VIEW = { width: 960, height: 600 };

export const TURKEY = {
  radius: 20,
  speed: 250,
  dashSpeed: 560,
  dashTime: 0.2,
  dashCooldown: 0.9,
  invulnTime: 1.6,
  accel: 2400,
};

export const FARMER = {
  radius: 24,
  baseSpeed: 168,
  speedPerStage: 24,
  scaredSpeed: 90,
  throwInterval: 2.9,
  throwIntervalPerStage: -0.45,
  throwRange: 560,
  spotRange: 170,
  searchTime: 3.2,
};

export const KNIFE = {
  fallInterval: 1.9,
  fallIntervalPerStage: -0.3,
  fallSpeed: 185,
  fallSpeedPerStage: 38,
  throwSpeed: 400,
  radius: 13,
};

export const CORN = { score: 50, goldScore: 150, target: 5, goldEverySeconds: 13 };
export const OVEN = { heatToBurn: 0.65 };
export const LIVES = 3;
export const STAGE_BONUS = 500;
/** The three story stages; stage 4 (the Endless Forest) is unlocked, not gated. */
export const STORY_STAGE_COUNT = 3;
/** Corn the turkey must eat in a stage before its gate swings open. */
export function cornNeeded(stageIndex) {
  return 4 + stageIndex;
}

/** Corn eaten quickly chains into a combo: each step adds +25% score, to x2.5. */
export const COMBO = { windowSeconds: 3, stepBonus: 0.25, maxMultiplier: 2.5, maxChain: 8 };

/** Power-ups: a golden feather (shield) and a chilli pepper (speed burst). */
export const POWERUP = {
  spawnEverySeconds: 11,
  shieldSeconds: 0, // a shield lasts until it blocks one hit
  chiliSeconds: 5,
  chiliSpeed: 1.35,
};

/** The Endless Forest: after escaping, Gus gets faster every level. */
export const ENDLESS = {
  levelSeconds: 25,
  farmerSpeedPerLevel: 14,
  fallIntervalPerLevel: -0.12,
  minFallInterval: 0.55,
  levelBonus: 250,
};

// Stage layouts. The oven moves each stage so the hot zone is always a new
// problem: a smokehouse oven in the yard, a brick oven in the barn, and the big
// kitchen range guarding the forest gate.
export const STAGES = [
  {
    name: '1 · THE FARMYARD',
    sky: ['#ffd98a', '#ffb35c'],
    ground: '#c98f4e',
    grass: '#7fae4c',
    oven: { x: 700, y: 66, w: 170, h: 110 },
    ovenLabel: 'SMOKEHOUSE OVEN',
    gate: { x: 908, y: 250, w: 44, h: 150 },
    hay: [
      { x: 150, y: 380, w: 120, h: 78 },
      { x: 420, y: 130, w: 120, h: 78 },
      { x: 620, y: 420, w: 120, h: 78 },
    ],
    fences: [{ x: 0, y: 96, w: 960, h: 10 }],
    banner: 'Run for the gate — Gus is coming!',
  },
  {
    name: '2 · THE BARN',
    sky: ['#e8a06a', '#c96f3f'],
    ground: '#a9713d',
    grass: '#6d8f3e',
    oven: { x: 380, y: 300, w: 200, h: 120 },
    ovenLabel: 'BRICK OVEN',
    gate: { x: 908, y: 250, w: 44, h: 150 },
    hay: [
      { x: 120, y: 150, w: 130, h: 84 },
      { x: 700, y: 130, w: 120, h: 78 },
      { x: 180, y: 430, w: 120, h: 78 },
      { x: 640, y: 430, w: 120, h: 78 },
    ],
    fences: [{ x: 0, y: 96, w: 960, h: 10 }],
    banner: 'The barn is hotter — mind the oven!',
  },
  {
    name: '3 · THE KITCHEN',
    sky: ['#3d2b4d', '#5d3a52'],
    ground: '#8a5a3b',
    grass: '#4d5a2e',
    oven: { x: 640, y: 120, w: 220, h: 300 },
    ovenLabel: 'THE BIG RANGE',
    gate: { x: 908, y: 250, w: 44, h: 150 },
    hay: [
      { x: 130, y: 430, w: 120, h: 78 },
      { x: 420, y: 130, w: 120, h: 78 },
    ],
    fences: [{ x: 0, y: 96, w: 960, h: 10 }],
    banner: 'Last stretch — the forest gate is past the range!',
  },
  {
    name: '4 · THE ENDLESS FOREST',
    sky: ['#1e3a24', '#2e5a30'],
    ground: '#4a3a22',
    grass: '#2e5a30',
    oven: { x: -400, y: -400, w: 10, h: 10 }, // no oven in the woods: it is off-screen
    ovenLabel: '',
    gate: { x: 908, y: 250, w: 44, h: 150 },
    hay: [
      { x: 150, y: 380, w: 120, h: 78 },
      { x: 420, y: 130, w: 120, h: 78 },
      { x: 640, y: 430, w: 120, h: 78 },
    ],
    fences: [{ x: 0, y: 96, w: 960, h: 10 }],
    banner: 'ENDLESS FOREST — how long can you last?',
  },
];

export const GATE_LABEL = 'FOREST GATE';

/** Deterministic RNG (mulberry32) so a seed always replays the same run. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
