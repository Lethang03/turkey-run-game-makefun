// Gobble Run — runstats.js
// One clear job: remember what happened on a run and turn it into the numbers
// the end screens show. The world keeps the raw counters; this file formats
// them, so the caught and escaped screens can share one honest scorecard:
// score, corn, time, furthest stage, best corn combo, power-ups grabbed,
// dashes used and times spotted.

/** A fresh per-run tally. Lives on the world, not here. */
export function createRunStats() {
  return {
    powerups: 0,
    dashes: 0,
    spotted: 0,
    goldEaten: 0,
  };
}

/** "83 seconds" reads as 1:23 on the end screens. */
export function formatClock(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

/** The furthest stage the turkey reached, as "3/4" once the forest counts. */
export function furthestStageText(world) {
  const reached = Math.max(world.stageIndex + 1, world.bestStage || 1);
  return `${reached}/4`;
}

/**
 * The scorecard rows for the caught / escaped screens, in display order.
 * Each row is [label, value] so the renderer just lays them out in two columns.
 */
export function runStatsRows(world) {
  const rows = [
    ['SCORE', String(world.score)],
    ['CORN EATEN', String(world.corn)],
    ['TIME', formatClock(world.time)],
    ['FURTHEST STAGE', furthestStageText(world)],
    ['BEST COMBO', `x${world.maxCombo}`],
    ['POWER-UPS', String(world.stats.powerups)],
    ['DASHES', String(world.stats.dashes)],
    ['TIMES SPOTTED', String(world.stats.spotted)],
  ];
  if (world.endless) rows.push(['ENDLESS LEVEL', String(world.endlessLevel)]);
  return rows;
}
