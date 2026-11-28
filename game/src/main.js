// Gobble Run — main.js
// One clear job: own the game loop, the screen state machine (title -> play ->
// caught / escaped -> restart), and wire input, sound and rendering together.
// The simulation itself lives in world.js; the pictures in render.js.

import { VIEW } from './config.js';
import { createWorld, stepWorld, EVENT_HIT, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_STAGE, EVENT_SPOTTED, EVENT_PICKUP, EVENT_GOLD, EVENT_DASH, EVENT_SIZZLE, EVENT_POWERUP, EVENT_SHIELDBREAK, EVENT_LEVELUP } from './world.js';
import { enterEndlessForest } from './endless.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSE,
  ESCAPED_ENDLESS_BTN,
  drawWorld, drawTitle, drawCaught, drawEscaped, drawPause,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sounds = new SoundBank();
const input = new Input(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = params.get('seed');

let screen = SCREEN_TITLE;
let world = createWorld();
let best = 0;
let paused = false;
let lastTime = performance.now();
let elapsed = 0;

function startRun() {
  world = createWorld((Math.random() * 1e9) | 0);
  screen = SCREEN_PLAY;
  paused = false;
}

/** Keep the same run going into the Endless Forest: score and clock carry over. */
function startEndless() {
  world = enterEndlessForest(world);
  screen = SCREEN_PLAY;
  paused = false;
}

function backToTitle() {
  world = createWorld();
  screen = SCREEN_TITLE;
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) sounds.pickup(false);
  if (events & EVENT_GOLD) {
    sounds.pickup(true);
    sounds.gobble();
  }
  if (events & EVENT_POWERUP) sounds.powerup();
  if (events & EVENT_SHIELDBREAK) sounds.shieldBreak();
  if (events & EVENT_LEVELUP) sounds.levelUp();
  if (events & EVENT_DASH) sounds.flap();
  if (events & EVENT_SPOTTED) sounds.alarm();
  if (events & EVENT_SIZZLE) sounds.whoosh();
  if (events & EVENT_HIT) sounds.hit();
  if (events & EVENT_STAGE) sounds.stageClear();
  if (events & EVENT_CAUGHT) {
    sounds.caught();
    best = Math.max(best, world.score);
    screen = SCREEN_CAUGHT;
  }
  if (events & EVENT_ESCAPED) {
    sounds.win();
    best = Math.max(best, world.score);
    screen = SCREEN_ESCAPED;
  }
}

input.onAnyKey = (key) => {
  sounds.unlock();
  if (key === 'enter' && screen === SCREEN_TITLE) startRun();
  else if (key === 'r' && (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED)) startRun();
  else if (key === 'enter' && (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED)) startRun();
  else if (key === 'e' && screen === SCREEN_ESCAPED) startEndless();
};
input.onPause = () => {
  if (screen === SCREEN_PLAY) paused = !paused;
};
input.onMute = () => {
  sounds.unlock();
  sounds.toggleMute();
};
input.onRestart = () => {
  if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) startRun();
};
canvas.addEventListener('pointerdown', (event) => {
  sounds.unlock();
  if (screen === SCREEN_TITLE) startRun();
  else if (screen === SCREEN_ESCAPED) {
    // The escaped screen has two buttons: run again, or the Endless Forest.
    const rect = canvas.getBoundingClientRect();
    const gx = ((event.clientX - rect.left) / rect.width) * 960;
    const gy = ((event.clientY - rect.top) / rect.height) * 600;
    const inBtn = (b) => gx >= b.x && gx <= b.x + b.w && gy >= b.y && gy <= b.y + b.h;
    if (inBtn(ESCAPED_ENDLESS_BTN)) startEndless();
    else startRun();
  } else if (screen === SCREEN_CAUGHT) startRun();
});

// Debug/testing hook: the play-test reads the live state through this.
window.TURKEY_DEBUG = {
  get screen() { return screen; },
  get world() { return world; },
  get best() { return best; },
  start: startRun,
  startEndless,
};

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  if (screen === SCREEN_PLAY && !paused) {
    const mv = input.moveVector();
    const ctl = {
      mx: mv.x,
      my: mv.y,
      dash: input.takeDash(),
      steer: input.steering ? { x: input.pointer.x, y: input.pointer.y } : null,
    };
    const events = stepWorld(world, dt, ctl);
    handleEvents(events);
    if (world.player.gobbleCd <= 0 && Math.random() < dt * 0.25) {
      world.player.gobbleCd = 4 + Math.random() * 5;
      sounds.gobble();
    }
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, elapsed);
    if (best > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 15px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BEST SCORE ${best}`, VIEW.width / 2, 545);
    }
  } else if (screen === SCREEN_CAUGHT) drawCaught(ctx, world, elapsed);
  else if (screen === SCREEN_ESCAPED) drawEscaped(ctx, world, elapsed);
  else {
    drawWorld(ctx, world, elapsed);
    if (paused) drawPause(ctx);
  }
  requestAnimationFrame(frame);
}

// A ?shot= scene renders one frozen frame of real play for screenshots: the
// world is staged once, then drawn without advancing, so the capture is stable.
if (shotName) {
  const staged = stageShot(shotName);
  screen = staged.screen;
  world = staged.world;
  const shotElapsed = shotName === 'title' ? 1.2 : 3.0;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, shotElapsed);
  else if (screen === SCREEN_CAUGHT) drawCaught(ctx, world, shotElapsed);
  else if (screen === SCREEN_ESCAPED) drawEscaped(ctx, world, shotElapsed);
  else drawWorld(ctx, world, shotElapsed);
  window.TURKEY_DEBUG.shot = shotName;
  window.TURKEY_DEBUG.shotSeed = shotSeed;
  document.title = `Gobble Run — ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
