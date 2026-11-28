// Gobble Run — endless.js
// One clear job: the Endless Forest, the fourth stage you unlock by escaping
// the kitchen. There is no gate here and no way out: corn keeps coming, Gus
// gets faster every level, knives rain harder, and the run ends only when the
// turkey is caught. The score, corn and clock carry over from the escape, so
// an endless run is the same run, just with nowhere left to hide.

import { STAGES, LIVES, ENDLESS, STAGE_BONUS } from './config.js';

export const ENDLESS_STAGE_INDEX = 3;

/**
 * Turn a just-escaped world into an endless run. Lives are restored to full
 * (a fresh chase deserves a fresh turkey), everything the player earned stays,
 * and the forest stage replaces the kitchen.
 */
export function enterEndlessForest(world) {
  world.stageIndex = ENDLESS_STAGE_INDEX;
  world.stage = STAGES[ENDLESS_STAGE_INDEX];
  world.endless = true;
  world.endlessLevel = 1;
  world.endlessT = 0;
  world.over = false;
  world.escaped = false;
  world.lives = LIVES;
  world.gateOpen = false;
  world.stageCorn = 0;
  world.heat = 0;
  world.knives.length = 0;
  world.corns.length = 0;
  world.powerups.length = 0;
  world.player.x = 90;
  world.player.y = 330;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invuln = 1.5;
  world.player.chiliT = 0;
  world.farmer.x = 60;
  world.farmer.y = 120;
  world.farmer.state = 'chase';
  world.farmer.stateT = 0;
  world.farmer.throwCd = 2.4;
  world.farmer.scaredT = 0;
  world.fallTimer = 1.2;
  world.powerupTimer = 6;
  world.banner = world.stage.banner;
  world.bannerTime = 3.2;
  return world;
}

/**
 * Advance the endless clock. Every ENDLESS.levelSeconds the level rises: Gus
 * runs faster, knives fall sooner, and the player banks a level bonus.
 * Returns true on the tick a level rises, so the caller can flash it.
 */
export function endlessTick(world, dt) {
  if (!world.endless || world.over) return false;
  world.endlessT += dt;
  if (world.endlessT >= ENDLESS.levelSeconds) {
    world.endlessT -= ENDLESS.levelSeconds;
    world.endlessLevel += 1;
    world.score += ENDLESS.levelBonus;
    return true;
  }
  return false;
}

/** Gus's chase speed in the forest: his stage speed plus a per-level bonus. */
export function endlessFarmerSpeed(stageSpeed, level) {
  return stageSpeed + ENDLESS.farmerSpeedPerLevel * (level - 1);
}

/** How often knives rain in the forest: faster every level, never below the floor. */
export function endlessFallInterval(baseInterval, level) {
  return Math.max(
    ENDLESS.minFallInterval,
    baseInterval + ENDLESS.fallIntervalPerLevel * (level - 1),
  );
}

/** The stage bonus text uses the same bonus as a cleared stage. */
export function endlessLevelBonusText() {
  return `LEVEL BONUS +${ENDLESS.levelBonus}`;
}
