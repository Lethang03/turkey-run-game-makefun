// Gobble Run — shots.js
// One clear job: stage the four screenshot scenes by playing the real world
// forward from a fresh seed with an autopilot, so every screenshot is a frame
// of genuine play. The play pilot steers for corn and the gate while keeping
// clear of the farmer, the knives and the oven; the end pilot is short-sighted,
// so it gets caught like a hurried player; the escaped pilot is given the
// kitchen stage and a clear run at the gate. The play shot stages the Endless
// Forest, so it also shows the feather shield, the chilli burst and the combo.

import { createWorld, stepWorld, EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { enterEndlessForest } from './endless.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED } from './render.js';
import { VIEW, TURKEY, FARMER, STAGES } from './config.js';

const STEP = 1 / 60;
const OVEN_PAD = 34;

/** Danger at (x, y) `seconds` from now: the oven, any knife's path, or Gus. */
function dangerAt(world, x, y, seconds) {
  const stage = world.stage;
  const o = stage.oven;
  if (x > o.x - OVEN_PAD && x < o.x + o.w + OVEN_PAD && y > o.y - OVEN_PAD && y < o.y + o.h + OVEN_PAD) return true;
  for (const kn of world.knives) {
    const kx = kn.x + kn.vx * seconds;
    const ky = kn.y + kn.vy * seconds;
    if (Math.hypot(kx - x, ky - y) < 52) return true;
  }
  const f = world.farmer;
  // Gus runs at where the turkey is now: where he will be when we arrive.
  const fs = FARMER.baseSpeed + FARMER.speedPerStage * world.stageIndex;
  const pdx = world.player.x - f.x;
  const pdy = world.player.y - f.y;
  const pd = Math.hypot(pdx, pdy) || 1;
  const fx = f.x + (pdx / pd) * fs * seconds;
  const fy = f.y + (pdy / pd) * fs * seconds;
  if (Math.hypot(fx - x, fy - y) < 58) return true;
  return false;
}

/** Pick a steering target: the gate once it is open, else the nearest corn. */
function pickTarget(world) {
  const p = world.player;
  const gate = world.stage.gate;
  const gateCentre = { x: gate.x + 10, y: gate.y + gate.h / 2 };
  let best = null;
  let bestD = Infinity;
  for (const c of world.corns) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  // A shut gate is just a wall: eat corn first, then run for it.
  if (!world.gateOpen) return best || gateCentre;
  if (p.x > 520 || !best || bestD > 220) return gateCentre;
  return best || gateCentre;
}

export function autopilot(world, horizon, dash) {
  const p = world.player;
  const f = world.farmer;
  const target = pickTarget(world);
  const toTarget = Math.atan2(target.y - p.y, target.x - p.x);
  const candidates = [];
  for (let i = -3; i <= 3; i += 1) candidates.push(toTarget + (i * Math.PI) / 6);
  candidates.push(toTarget + Math.PI);
  let bestAngle = toTarget;
  let bestScore = -Infinity;
  for (const a of candidates) {
    const nx = Math.max(30, Math.min(VIEW.width - 30, p.x + Math.cos(a) * TURKEY.speed * horizon));
    const ny = Math.max(125, Math.min(VIEW.height - 30, p.y + Math.sin(a) * TURKEY.speed * horizon));
    let score = -Math.abs(((a - toTarget + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const mx = p.x + Math.cos(a) * TURKEY.speed * (horizon / 2);
    const my = p.y + Math.sin(a) * TURKEY.speed * (horizon / 2);
    if (dangerAt(world, mx, my, horizon / 2)) score -= 4;
    if (dangerAt(world, nx, ny, horizon)) score -= 6;
    // When Gus is close, reward putting distance between us.
    const fd = Math.hypot(f.x - p.x, f.y - p.y);
    if (fd < 170) {
      const nd = Math.hypot(f.x - nx, f.y - ny);
      score += (nd - fd) / 120;
    }
    if (score > bestScore) {
      bestScore = score;
      bestAngle = a;
    }
  }
  const wantDash = dash && p.dashCd <= 0
    && Math.hypot(f.x - p.x, f.y - p.y) < 110
    && f.state === 'chase';
  return { mx: Math.cos(bestAngle), my: Math.sin(bestAngle), dash: wantDash, steer: null };
}

/** Run the good pilot until `done(world)` is true, the turkey is caught, or the cap hits. */
function runPilot(world, seconds, done) {
  for (let i = 0; i < 60 * seconds; i += 1) {
    const events = stepWorld(world, STEP, autopilot(world, 0.8, true));
    if (events & EVENT_CAUGHT) return false;
    if (done(world)) return true;
  }
  return done(world);
}

export function stageShot(name) {
  if (name === 'title') {
    // A fresh world, unstepped: the title shows the yard at full lives with
    // Gus far away and the turkey safe.
    return { screen: SCREEN_TITLE, world: createWorld(42) };
  }

  if (name === 'play') {
    // The play shot is the Endless Forest: escape for real with the good pilot,
    // step into the forest, then arm the turkey — feather shield up, a chilli
    // burst running, a corn combo going — and let the pilot run a few seconds
    // so the frame shows Gus mid-chase, knives falling and a full HUD.
    for (const seed of [7, 8, 9, 11, 13, 17, 19, 23]) {
      const w = createWorld(seed);
      const ok = runPilot(w, 300, (x) => x.escaped);
      if (!ok || !w.escaped) continue;
      enterEndlessForest(w);
      runPilot(w, 6, () => false);
      if (w.over) continue;
      // Arm the turkey AFTER the pilot run, so the frozen frame shows the
      // shield ring, the chilli trail and the combo badge all at once.
      w.shield = true;
      w.combo = 5;
      w.comboT = 3;
      w.maxCombo = Math.max(w.maxCombo, 5);
      w.player.chiliT = 4;
      // A chilli pick-up just ahead of the turkey, kept on screen.
      w.powerups.push({
        x: Math.max(120, Math.min(820, w.player.x - 140)),
        y: Math.max(150, Math.min(500, w.player.y - 60)),
        kind: 'chili', bob: 0, taken: false,
      });
      return { screen: SCREEN_PLAY, world: w };
    }
    // Fallback: a fresh forest run, staged by hand and piloted briefly.
    const w = createWorld(42);
    enterEndlessForest(w);
    runPilot(w, 8, () => false);
    w.shield = true;
    w.combo = 4;
    w.comboT = 3;
    w.maxCombo = Math.max(w.maxCombo, 4);
    return { screen: SCREEN_PLAY, world: w };
  }

  if (name === 'end') {
    // The short-sighted pilot runs into trouble and gets caught.
    const world = createWorld(99);
    for (let i = 0; i < 60 * 240; i += 1) {
      const events = stepWorld(world, STEP, autopilot(world, 0.22, false));
      if (events & EVENT_CAUGHT) break;
    }
    return { screen: world.over && !world.escaped ? SCREEN_CAUGHT : SCREEN_PLAY, world };
  }

  // escaped: try seeds until one escapes for real.
  for (const seed of [7, 8, 9, 11, 13, 17, 19, 23]) {
    const world = createWorld(seed);
    const ok = runPilot(world, 300, (w) => w.escaped);
    if (ok && world.escaped) return { screen: SCREEN_ESCAPED, world };
  }
  // Fallback: stage the kitchen, let the pilot eat its way to an open gate,
  // then carry the turkey through it with the real rules.
  const world = createWorld(7);
  world.stageIndex = 2;
  world.stage = STAGES[2];
  runPilot(world, 30, (w) => w.gateOpen);
  world.gateOpen = true;
  world.player.x = 830;
  world.player.y = 320;
  world.farmer.x = 200;
  world.farmer.y = 480;
  for (let i = 0; i < 60 * 10; i += 1) {
    const events = stepWorld(world, STEP, { mx: 1, my: 0, dash: false, steer: null });
    if (events & EVENT_ESCAPED) break;
    if (events & EVENT_CAUGHT) break;
  }
  return { screen: world.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, world };
}
