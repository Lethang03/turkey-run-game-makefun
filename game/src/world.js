// Gobble Run — world.js
// One clear job: the whole simulation, with no DOM and no drawing, so it can be
// stepped by the game loop, by the screenshot autopilot, or by a test harness.
// The turkey runs right through three stages toward the forest gate. Farmer Gus
// chases, searches when the turkey hides in hay, and throws carving knives.
// Falling knives rain from above, the oven burns, corn scores, golden corn
// scares the farmer off. Lives run out -> caught; gate of stage 3 -> escaped.

import {
  VIEW, TURKEY, FARMER, KNIFE, CORN, OVEN, LIVES, STAGES, STAGE_BONUS, STORY_STAGE_COUNT, COMBO, POWERUP, cornNeeded, makeRng,
} from './config.js';
import { spawnPowerup, applyPowerup, nextPowerupKind, turkeySpeedMultiplier } from './powerups.js';
import { endlessTick, endlessFarmerSpeed, endlessFallInterval, endlessLevelBonusText } from './endless.js';
import { createRunStats } from './runstats.js';

export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_PICKUP = 32;
export const EVENT_GOLD = 64;
export const EVENT_DASH = 128;
export const EVENT_SIZZLE = 256;
export const EVENT_POWERUP = 512;
export const EVENT_SHIELDBREAK = 1024;
export const EVENT_LEVELUP = 2048;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const overlap = (ax, ay, ar, bx, by, bw, bh) => ax > bx - ar && ax < bx + bw + ar && ay > by - ar && ay < by + bh + ar;

export function createWorld(seed = 20261128) {
  const world = {
    seed,
    rng: makeRng(seed),
    stageIndex: 0,
    stage: STAGES[0],
    time: 0,
    score: 0,
    corn: 0,
    stageCorn: 0,
    gateOpen: false,
    lives: LIVES,
    distance: 0,
    over: false,
    escaped: false,
    banner: STAGES[0].banner,
    bannerTime: 3.2,
    heat: 0,
    spottedFlash: 0,
    player: {
      x: 90, y: 330, vx: 0, vy: 0, facing: 1,
      dashTime: 0, dashCd: 0, invuln: 0, chiliT: 0, hidden: false, runPhase: 0, gobbleCd: 0,
    },
    farmer: {
      x: 60, y: 120, vx: 0, vy: 0, facing: 1,
      state: 'chase', stateT: 0, throwCd: 2.2, lastSeen: { x: 90, y: 330 },
      scaredT: 0, walkPhase: 0,
    },
    knives: [],
    corns: [],
    powerups: [],
    particles: [],
    floats: [],
    fallTimer: 1.1,
    goldTimer: CORN.goldEverySeconds,
    powerupTimer: POWERUP.spawnEverySeconds,
    powerupCount: 0,
    shield: false,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    endless: false,
    endlessLevel: 1,
    endlessT: 0,
    bestStage: 1,
    stats: createRunStats(),
    sizzleCd: 0,
    grace: 3.0, // opening seconds: Gus is still waking up, so the player can react
  };
  spawnCornRow(world, 5);
  return world;
}

function spawnCornRow(world, count) {
  const { rng, stage } = world;
  for (let i = 0; i < count; i += 1) {
    let x;
    let y;
    let tries = 0;
    do {
      x = 120 + rng() * (VIEW.width - 260);
      y = 140 + rng() * (VIEW.height - 200);
      tries += 1;
    } while (tries < 12 && inOven(stage, x, y));
    world.corns.push({ x, y, kind: 'corn', bob: rng() * Math.PI * 2, taken: false });
  }
}

function inOven(stage, x, y) {
  const o = stage.oven;
  return x > o.x - 24 && x < o.x + o.w + 24 && y > o.y - 24 && y < o.y + o.h + 24;
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: 0.5 + world.rng() * 0.4, max: 0.9, color, size: 2 + world.rng() * 3,
    });
  }
}

function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

function hurtPlayer(world, events, fromX, fromY) {
  const p = world.player;
  if (p.invuln > 0 || world.over) return events;
  // A hit breaks the corn chain, shield or no shield: the feast is over.
  world.combo = 0;
  world.comboT = 0;
  if (world.shield) {
    world.shield = false;
    p.invuln = 1.0;
    burst(world, p.x, p.y, '#ffd94d', 18, 200);
    floatText(world, p.x, p.y - 30, 'SHIELD SAVED YOU!', '#ffd94d');
    const dx = p.x - fromX;
    const dy = p.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    p.vx = (dx / d) * 300;
    p.vy = (dy / d) * 300;
    return events | EVENT_SHIELDBREAK;
  }
  world.lives -= 1;
  world.heat = 0;
  p.invuln = TURKEY.invulnTime;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  p.vx = (dx / d) * 420;
  p.vy = (dy / d) * 420;
  burst(world, p.x, p.y, '#ffffff', 14, 180);
  burst(world, p.x, p.y, '#c96a2e', 8, 120);
  floatText(world, p.x, p.y - 30, '-1 LIFE', '#ff5a4e');
  if (world.lives <= 0) {
    world.over = true;
    return events | EVENT_CAUGHT;
  }
  return events | EVENT_HIT;
}

function nextStage(world) {
  world.stageIndex += 1;
  world.bestStage = Math.max(world.bestStage, world.stageIndex + 1);
  world.stage = STAGES[world.stageIndex];
  world.score += STAGE_BONUS;
  world.banner = world.stage.banner;
  world.bannerTime = 3.2;
  world.knives.length = 0;
  world.corns.length = 0;
  world.powerups.length = 0;
  world.player.x = 90;
  world.player.y = 330;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invuln = 1.2;
  world.farmer.x = 60;
  world.farmer.y = 120;
  world.farmer.state = 'chase';
  world.farmer.throwCd = 2.4;
  world.farmer.scaredT = 0;
  world.fallTimer = 1.2;
  world.heat = 0;
  world.stageCorn = 0;
  world.gateOpen = false;
  spawnCornRow(world, 5);
  floatText(world, 480, 260, `STAGE BONUS +${STAGE_BONUS}`, '#ffd94d');
}

/**
 * Step the world one fixed tick. `ctl` is {mx, my, dash, steer} where steer is
 * {x, y} in game coordinates or null. Returns a bitmask of EVENT_* flags.
 */
export function stepWorld(world, dt, ctl) {
  let events = 0;
  if (world.over) return events;
  world.time += dt;
  const p = world.player;
  const f = world.farmer;
  const stage = world.stage;
  const rng = world.rng;

  // --- turkey movement -------------------------------------------------
  let mx = ctl.mx || 0;
  let my = ctl.my || 0;
  if (ctl.steer) {
    const dx = ctl.steer.x - p.x;
    const dy = ctl.steer.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) {
      mx = dx / d;
      my = dy / d;
    } else {
      mx = 0;
      my = 0;
    }
  }
  if (ctl.dash && p.dashCd <= 0 && p.dashTime <= 0) {
    p.dashTime = TURKEY.dashTime;
    p.dashCd = TURKEY.dashCooldown;
    world.stats.dashes += 1;
    events |= EVENT_DASH;
    burst(world, p.x, p.y, '#fff3c4', 8, 140);
  }
  const speed = p.dashTime > 0 ? TURKEY.dashSpeed : TURKEY.speed * turkeySpeedMultiplier(world);
  const targetVx = mx * speed;
  const targetVy = my * speed;
  const k = Math.min(1, (TURKEY.accel / speed) * dt);
  p.vx += (targetVx - p.vx) * k;
  p.vy += (targetVy - p.vy) * k;
  p.x = clamp(p.x + p.vx * dt, 24, VIEW.width - 24);
  p.y = clamp(p.y + p.vy * dt, 118, VIEW.height - 24);
  if (Math.abs(p.vx) > 20) p.facing = p.vx > 0 ? 1 : -1;
  const moving = Math.hypot(p.vx, p.vy);
  p.runPhase += moving * dt * 0.055;
  world.distance += (moving * dt) / 50;
  p.dashTime = Math.max(0, p.dashTime - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.chiliT = Math.max(0, (p.chiliT || 0) - dt);
  p.gobbleCd = Math.max(0, p.gobbleCd - dt);
  // A corn combo only lives while the turkey keeps eating: 4 quiet seconds ends it.
  world.comboT = Math.max(0, world.comboT - dt);
  if (world.comboT <= 0) world.combo = 0;
  if (world.bannerTime > 0) world.bannerTime -= dt;
  if (world.spottedFlash > 0) world.spottedFlash -= dt;
  world.sizzleCd = Math.max(0, world.sizzleCd - dt);

  // --- hiding in hay ----------------------------------------------------
  const wasHidden = p.hidden;
  p.hidden = false;
  for (const h of stage.hay) {
    if (p.x > h.x && p.x < h.x + h.w && p.y > h.y - 6 && p.y < h.y + h.h) {
      if (dist(p, f) > FARMER.spotRange) p.hidden = true;
    }
  }
  if (!wasHidden && p.hidden) floatText(world, p.x, p.y - 34, 'HIDDEN!', '#b7e39a');

  // --- farmer AI ---------------------------------------------------------
  f.stateT += dt;
  f.throwCd -= dt;
  f.scaredT = Math.max(0, f.scaredT - dt);
  const stageFarmerSpeed = FARMER.baseSpeed + FARMER.speedPerStage * world.stageIndex;
  const farmerSpeed = world.endless
    ? endlessFarmerSpeed(stageFarmerSpeed, world.endlessLevel)
    : stageFarmerSpeed;
  // Gus corners the turkey near the gate: he runs faster and throws sooner.
  const cornered = p.x > 640;
  const farmerBoost = cornered ? 1.18 : 1;
  if (f.scaredT > 0) {
    f.state = 'scared';
  } else if (p.hidden && f.state === 'chase') {
    f.state = 'search';
    f.stateT = 0;
  } else if (!p.hidden && f.state === 'search') {
    f.state = 'chase';
    f.stateT = 0;
    world.spottedFlash = 0.9;
    world.stats.spotted += 1;
    events |= EVENT_SPOTTED;
  }
  let tx;
  let ty;
  if (f.state === 'scared') {
    tx = f.x < VIEW.width / 2 ? 60 : VIEW.width - 60;
    ty = f.y < VIEW.height / 2 ? 130 : VIEW.height - 60;
  } else if (f.state === 'search') {
    tx = f.lastSeen.x;
    ty = f.lastSeen.y;
    if (f.stateT > FARMER.searchTime) {
      f.state = 'chase';
      f.stateT = 0;
    }
  } else {
    tx = p.x;
    ty = p.y;
    f.lastSeen = { x: p.x, y: p.y };
  }
  const fdx = tx - f.x;
  const fdy = ty - f.y;
  const fd = Math.hypot(fdx, fdy);
  const fs0 = f.state === 'scared' ? FARMER.scaredSpeed : farmerSpeed * farmerBoost;
  const fs = world.grace > 0 ? fs0 * 0.45 : fs0;
  world.grace = Math.max(0, world.grace - dt);
  if (fd > 6) {
    f.vx = (fdx / fd) * fs;
    f.vy = (fdy / fd) * fs;
  } else {
    f.vx = 0;
    f.vy = 0;
  }
  f.x = clamp(f.x + f.vx * dt, 24, VIEW.width - 24);
  f.y = clamp(f.y + f.vy * dt, 118, VIEW.height - 24);
  if (Math.abs(f.vx) > 10) f.facing = f.vx > 0 ? 1 : -1;
  f.walkPhase += Math.hypot(f.vx, f.vy) * dt * 0.05;

  // Farmer throws a carving knife when he can see the turkey.
  const throwEvery = Math.max(1.4, (FARMER.throwInterval + FARMER.throwIntervalPerStage * world.stageIndex) * (cornered ? 0.7 : 1));
  if (f.throwCd <= 0 && f.state === 'chase' && !p.hidden && dist(p, f) < FARMER.throwRange) {
    f.throwCd = throwEvery * (0.85 + rng() * 0.3);
    const aim = 0.55 + rng() * 0.3;
    const px = p.x + p.vx * aim;
    const py = p.y + p.vy * aim;
    const adx = px - f.x;
    const ady = py - f.y;
    const ad = Math.hypot(adx, ady) || 1;
    world.knives.push({
      x: f.x, y: f.y - 10, vx: (adx / ad) * KNIFE.throwSpeed, vy: (ady / ad) * KNIFE.throwSpeed,
      kind: 'thrown', angle: Math.atan2(ady, adx), spin: 0, active: true,
    });
    events |= EVENT_SIZZLE; // reused as a soft "whoosh" cue by the caller
  }

  // Farmer catches the turkey on touch (a dashing turkey bounces off instead).
  if (dist(p, f) < TURKEY.radius + FARMER.radius - 6) {
    if (p.dashTime > 0) {
      f.scaredT = 1.2;
      f.x = clamp(f.x - p.vx * 0.12, 24, VIEW.width - 24);
      burst(world, f.x, f.y, '#ffd94d', 10, 150);
      floatText(world, f.x, f.y - 40, 'BUMPED!', '#ffd94d');
    } else {
      events |= hurtPlayer(world, events, f.x, f.y);
      if (world.over) return events;
    }
  }

  // --- falling knives ------------------------------------------------------
  world.fallTimer -= dt;
  const fallBase = Math.max(0.7, KNIFE.fallInterval + KNIFE.fallIntervalPerStage * world.stageIndex);
  const fallEvery = world.endless ? endlessFallInterval(fallBase, world.endlessLevel) : fallBase;
  if (world.fallTimer <= 0) {
    world.fallTimer = fallEvery * (0.8 + rng() * 0.4);
    world.knives.push({
      x: 60 + rng() * (VIEW.width - 120), y: 100,
      vx: (rng() - 0.5) * 40,
      vy: KNIFE.fallSpeed + KNIFE.fallSpeedPerStage * world.stageIndex + rng() * 40,
      kind: 'fall', angle: 0, spin: (rng() - 0.5) * 2.4, active: true,
    });
  }
  for (const kn of world.knives) {
    if (!kn.active) continue;
    kn.x += kn.vx * dt;
    kn.y += kn.vy * dt;
    if (kn.kind === 'fall') kn.angle += kn.spin * dt;
    if (kn.y > VIEW.height + 30 || kn.x < -30 || kn.x > VIEW.width + 30 || kn.y < 80) kn.active = false;
    if (kn.active && Math.hypot(kn.x - p.x, kn.y - p.y) < KNIFE.radius + TURKEY.radius - 6) {
      kn.active = false;
      events |= hurtPlayer(world, events, kn.x, kn.y);
      if (world.over) return events;
    }
  }
  world.knives = world.knives.filter((kn) => kn.active);

  // --- the oven ------------------------------------------------------------
  const o = stage.oven;
  if (overlap(p.x, p.y, TURKEY.radius - 4, o.x, o.y, o.w, o.h)) {
    world.heat += dt;
    if (world.sizzleCd <= 0) {
      world.sizzleCd = 0.5;
      events |= EVENT_SIZZLE;
      burst(world, p.x, p.y - 10, '#ff9a3c', 4, 90);
    }
    if (world.heat >= OVEN.heatToBurn) {
      events |= hurtPlayer(world, events, o.x + o.w / 2, o.y + o.h / 2);
      if (world.over) return events;
    }
  } else {
    world.heat = Math.max(0, world.heat - dt * 2.5);
  }

  // --- corn ------------------------------------------------------------------
  for (const c of world.corns) {
    if (c.taken) continue;
    c.bob += dt * 3;
    if (Math.hypot(c.x - p.x, c.y - p.y) < TURKEY.radius + 16) {
      c.taken = true;
      const gold = c.kind === 'gold';
      world.corn += 1;
      if (!gold) {
        world.stageCorn += 1;
        if (world.stageCorn >= cornNeeded(world.stageIndex) && !world.gateOpen) {
          world.gateOpen = true;
          floatText(world, world.stage.gate.x, world.stage.gate.y - 24, 'GATE OPEN!', '#7fd94d');
        }
      } else {
        world.stats.goldEaten += 1;
      }
      // Corn eaten within the combo window chains: +25% score per link, to x2.5.
      // The chain itself caps at 8 — past that the turkey is just well fed.
      world.combo = world.comboT > 0 ? Math.min(COMBO.maxChain, world.combo + 1) : 1;
      world.comboT = COMBO.windowSeconds;
      world.maxCombo = Math.max(world.maxCombo, world.combo);
      const comboMult = Math.min(COMBO.maxMultiplier, 1 + COMBO.stepBonus * (world.combo - 1));
      const gained = Math.round((gold ? CORN.goldScore : CORN.score) * comboMult);
      world.score += gained;
      floatText(world, c.x, c.y - 22, world.combo >= 2 ? `+${gained} COMBO x${world.combo}!` : `+${gained}`, gold ? '#ffd94d' : '#ffe9a8');
      burst(world, c.x, c.y, gold ? '#ffd94d' : '#ffcf4d', gold ? 16 : 9, 130);
      if (gold) {
        f.scaredT = 3.0;
        events |= EVENT_GOLD;
      } else {
        events |= EVENT_PICKUP;
      }
    }
  }
  world.corns = world.corns.filter((c) => !c.taken);
  if (world.corns.filter((c) => c.kind === 'corn').length < CORN.target) spawnCornRow(world, 1);
  world.goldTimer -= dt;
  if (world.goldTimer <= 0) {
    world.goldTimer = CORN.goldEverySeconds;
    let x;
    let y;
    let tries = 0;
    do {
      x = 140 + rng() * (VIEW.width - 280);
      y = 150 + rng() * (VIEW.height - 220);
      tries += 1;
    } while (tries < 12 && inOven(stage, x, y));
    world.corns.push({ x, y, kind: 'gold', bob: 0, taken: false });
  }

  // --- power-ups -------------------------------------------------------------
  world.powerupTimer -= dt;
  if (world.powerupTimer <= 0) {
    world.powerupTimer = POWERUP.spawnEverySeconds;
    spawnPowerup(world, nextPowerupKind(world.powerupCount));
    world.powerupCount += 1;
  }
  for (const pu of world.powerups) {
    if (pu.taken) continue;
    pu.bob += dt * 3;
    if (Math.hypot(pu.x - p.x, pu.y - p.y) < TURKEY.radius + 18) {
      pu.taken = true;
      const note = applyPowerup(world, pu.kind);
      floatText(world, pu.x, pu.y - 24, note, pu.kind === 'shield' ? '#ffd94d' : '#ff6a3c');
      burst(world, pu.x, pu.y, pu.kind === 'shield' ? '#ffd94d' : '#ff6a3c', 14, 150);
      events |= EVENT_POWERUP;
    }
  }
  world.powerups = world.powerups.filter((pu) => !pu.taken);

  // --- the gate (locked until the turkey has eaten enough corn) ------------
  // In the Endless Forest there is no gate and no way out.
  const g = stage.gate;
  if (!world.endless && world.gateOpen && p.x + TURKEY.radius > g.x && p.y > g.y - 10 && p.y < g.y + g.h + 10) {
    if (world.stageIndex >= STORY_STAGE_COUNT - 1) {
      world.over = true;
      world.escaped = true;
      world.score += Math.max(0, 1000 - Math.floor(world.time) * 5);
      return events | EVENT_ESCAPED;
    }
    nextStage(world);
    return events | EVENT_STAGE;
  }

  // --- endless levels --------------------------------------------------------
  if (endlessTick(world, dt)) {
    floatText(world, 480, 200, `LEVEL ${world.endlessLevel}! ${endlessLevelBonusText()}`, '#ffd94d');
    events |= EVENT_LEVELUP;
  }

  // --- particles & floating text ----------------------------------------------
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const ft of world.floats) {
    ft.y -= 34 * dt;
    ft.life -= dt;
  }
  world.floats = world.floats.filter((ft) => ft.life > 0);

  return events;
}
