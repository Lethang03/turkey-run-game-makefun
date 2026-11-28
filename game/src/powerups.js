// Gobble Run — powerups.js
// One clear job: the two pick-ups that help the turkey fight back, and what
// each one does when collected. A golden feather is a shield: it blocks the
// next hit outright, then shatters. A chilli pepper is a speed burst: the
// turkey runs 35% faster for five seconds and leaves a trail of sparks.
// Power-ups spawn on a timer, alternating kinds, somewhere the oven is not.

import { VIEW, POWERUP } from './config.js';

export const POWERUP_SHIELD = 'shield';
export const POWERUP_CHILI = 'chili';

/** The two kinds, in spawn order: shield first, then chilli, then shield... */
export function nextPowerupKind(spawnCount) {
  return spawnCount % 2 === 0 ? POWERUP_SHIELD : POWERUP_CHILI;
}

/** Drop one power-up of `kind` at a random spot clear of the oven. */
export function spawnPowerup(world, kind) {
  const stage = world.stage;
  const o = stage.oven;
  let x = 200;
  let y = 300;
  for (let tries = 0; tries < 12; tries += 1) {
    x = 140 + world.rng() * (VIEW.width - 280);
    y = 150 + world.rng() * (VIEW.height - 220);
    const inOven = x > o.x - 30 && x < o.x + o.w + 30 && y > o.y - 30 && y < o.y + o.h + 30;
    if (!inOven) break;
  }
  world.powerups.push({ x, y, kind, bob: 0, taken: false });
  return world.powerups[world.powerups.length - 1];
}

/**
 * Apply a collected power-up to the world. Returns the floating text to show.
 * The shield sits on the turkey until it blocks a hit; the chilli sets a
 * countdown the movement code reads every tick.
 */
export function applyPowerup(world, kind) {
  if (kind === POWERUP_SHIELD) {
    world.shield = true;
    world.stats.powerups += 1;
    return 'FEATHER SHIELD! One hit blocked';
  }
  world.player.chiliT = POWERUP.chiliSeconds;
  world.stats.powerups += 1;
  return 'CHILLI BURST! +35% speed';
}

/** How fast the turkey runs right now: the chilli multiplies its base speed. */
export function turkeySpeedMultiplier(world) {
  return world.player.chiliT > 0 ? POWERUP.chiliSpeed : 1;
}
