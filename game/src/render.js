// Gobble Run — render.js
// One clear job: draw everything with canvas vector shapes — the turkey, Farmer
// Gus, the farm, the barn, the kitchen, the oven, the knives, the HUD and every
// screen. No images, no external assets; every picture on screen is code here.

import { VIEW, STAGES, ENDLESS, cornNeeded } from './config.js';
import { runStatsRows } from './runstats.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_PAUSE = 'pause';

/** Click targets on the ESCAPED screen, in game coordinates (960x600). */
export const ESCAPED_RESTART_BTN = { x: 330, y: 420, w: 300, h: 36 };
export const ESCAPED_ENDLESS_BTN = { x: 330, y: 462, w: 300, h: 36 };

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, stroke, weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// --- the turkey ---------------------------------------------------------------
export function drawTurkey(ctx, x, y, facing, phase, opts = {}) {
  const { dash = false, invuln = false, hidden = false, scale = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  if (invuln && Math.floor(performance.now() / 90) % 2 === 0) ctx.globalAlpha = 0.45;
  if (hidden) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);
  const bob = Math.sin(phase) * 2;
  const flap = dash ? Math.sin(phase * 2.4) * 0.9 : Math.sin(phase) * 0.25;

  // tail feathers
  for (let i = -2; i <= 2; i += 1) {
    const a = -Math.PI / 2 + i * 0.42;
    const fx = Math.cos(a) * 26;
    const fy = -14 + Math.sin(a) * 24;
    ctx.fillStyle = i % 2 === 0 ? '#b4551f' : '#8a3d16';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 9, 17, a + Math.PI / 2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.ellipse(fx * 0.92, fy * 0.92, 4.5, 9, a + Math.PI / 2, 0, TAU);
    ctx.fill();
  }
  // wing
  ctx.fillStyle = '#a34d1c';
  ctx.save();
  ctx.translate(-4, -2);
  ctx.rotate(flap * 0.7 - 0.3);
  ctx.beginPath();
  ctx.ellipse(-8, 0, 15, 9, -0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
  // body
  ctx.fillStyle = '#c96a2e';
  ellipse(ctx, 0, bob * 0.4, 21, 18);
  ctx.fillStyle = '#e08a3e';
  ellipse(ctx, 2, 4 + bob * 0.4, 15, 11);
  // legs
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  const step = Math.sin(phase) * 6;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(-6 + step, 26);
  ctx.moveTo(6, 14);
  ctx.lineTo(6 - step, 26);
  ctx.stroke();
  // neck + head
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.ellipse(14, -16 + bob * 0.4, 7, 13, 0.35, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8b06a';
  ellipse(ctx, 19, -28 + bob * 0.4, 10, 9);
  // beak + wattle + snood
  ctx.fillStyle = '#f2b01e';
  ctx.beginPath();
  ctx.moveTo(27, -30 + bob * 0.4);
  ctx.lineTo(36, -26 + bob * 0.4);
  ctx.lineTo(27, -23 + bob * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d43d2e';
  ctx.beginPath();
  ctx.ellipse(24, -20 + bob * 0.4, 3.5, 6, 0.2, 0, TAU);
  ctx.fill();
  // eye
  ctx.fillStyle = '#1c1c1c';
  ellipse(ctx, 21, -31 + bob * 0.4, 2.2, 2.6);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 22, -32 + bob * 0.4, 0.8, 0.8);
  ctx.restore();
}

// --- Farmer Gus ------------------------------------------------------------------
export function drawFarmer(ctx, x, y, facing, phase, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const bob = Math.sin(phase) * 2.5;
  const scared = state === 'scared';
  const searching = state === 'search';
  // legs
  ctx.strokeStyle = '#3a2e22';
  ctx.lineWidth = 6;
  const step = Math.sin(phase) * 7;
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(-7 + step, 28);
  ctx.moveTo(7, 8);
  ctx.lineTo(7 - step, 28);
  ctx.stroke();
  // overalls
  ctx.fillStyle = '#3f6db3';
  rr(ctx, -14, -12 + bob * 0.3, 28, 24, 7);
  ctx.fill();
  // shirt
  ctx.fillStyle = scared ? '#e8e0c8' : '#c94f3d';
  rr(ctx, -15, -24 + bob * 0.3, 30, 16, 6);
  ctx.fill();
  // arms: one holds a knife when chasing, both flail when scared
  ctx.strokeStyle = '#c94f3d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (scared) {
    ctx.moveTo(-13, -20);
    ctx.lineTo(-24, -34);
    ctx.moveTo(13, -20);
    ctx.lineTo(24, -34);
  } else {
    ctx.moveTo(-13, -20);
    ctx.lineTo(-20, -6);
    ctx.moveTo(13, -20);
    ctx.lineTo(22, -2);
  }
  ctx.stroke();
  if (!scared) drawKnifeShape(ctx, 24, 2, -0.9, 0.8);
  // head + hat
  ctx.fillStyle = '#f0c08a';
  ellipse(ctx, 0, -32 + bob * 0.3, 11, 11);
  // beard
  ctx.fillStyle = '#e8e0c8';
  ctx.beginPath();
  ctx.ellipse(3, -24 + bob * 0.3, 8, 6, 0.2, 0, TAU);
  ctx.fill();
  // eyes (wide when searching, squeezed when scared)
  ctx.fillStyle = '#1c1c1c';
  const eyeH = searching ? 3.2 : 2;
  ellipse(ctx, 4, -34 + bob * 0.3, 1.8, eyeH);
  ellipse(ctx, 10, -34 + bob * 0.3, 1.8, eyeH);
  // straw hat
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -40 + bob * 0.3, 17, 5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d9b84e';
  ctx.beginPath();
  ctx.ellipse(0, -43 + bob * 0.3, 10, 5, 0, 0, TAU);
  ctx.fill();
  if (searching) {
    text(ctx, '?', 22, -52, 22, '#ffd94d');
  }
  if (scared) {
    text(ctx, '!', 22, -52, 24, '#ff5a4e');
  }
  ctx.restore();
}

function drawKnifeShape(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(20, -2);
  ctx.lineTo(26, 0);
  ctx.lineTo(20, 2);
  ctx.lineTo(0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1e';
  rr(ctx, -10, -3.5, 10, 7, 3);
  ctx.fill();
  ctx.restore();
}

// --- scenery -----------------------------------------------------------------------
function drawHay(ctx, h) {
  ctx.fillStyle = '#d9a83c';
  rr(ctx, h.x, h.y, h.w, h.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8892a';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(h.x + 8, h.y + (h.h * i) / 4);
    ctx.lineTo(h.x + h.w - 8, h.y + (h.h * i) / 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8c96a';
  rr(ctx, h.x + 6, h.y + 6, h.w - 12, 12, 6);
  ctx.fill();
}

function drawOven(ctx, oven, label, t) {
  const o = oven;
  // heat glow
  const flicker = 0.55 + Math.sin(t * 6) * 0.12 + Math.sin(t * 11) * 0.08;
  ctx.save();
  ctx.globalAlpha = flicker * 0.5;
  ctx.fillStyle = '#ff7a1e';
  rr(ctx, o.x - 14, o.y - 14, o.w + 28, o.h + 28, 18);
  ctx.fill();
  ctx.restore();
  // body
  ctx.fillStyle = '#6e3b22';
  rr(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.fill();
  ctx.fillStyle = '#8a4a2a';
  rr(ctx, o.x + 8, o.y + 8, o.w - 16, o.h - 16, 8);
  ctx.fill();
  // door with fire
  ctx.fillStyle = '#2a150c';
  rr(ctx, o.x + 18, o.y + o.h - 58, o.w - 36, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ff9a1e';
  ctx.beginPath();
  for (let i = 0; i < 3; i += 1) {
    const fx = o.x + 34 + i * ((o.w - 68) / 2);
    const fh = 18 + Math.sin(t * 7 + i * 2) * 7;
    ctx.moveTo(fx - 9, o.y + o.h - 18);
    ctx.quadraticCurveTo(fx, o.y + o.h - 18 - fh, fx + 9, o.y + o.h - 18);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, o.x + o.w / 2, o.y + o.h - 26, 14, 7);
  // chimney + smoke
  ctx.fillStyle = '#5a3a2a';
  rr(ctx, o.x + o.w - 44, o.y - 34, 22, 36, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,240,240,0.55)';
  for (let i = 0; i < 3; i += 1) {
    const sy = o.y - 40 - ((t * 22 + i * 26) % 78);
    ellipse(ctx, o.x + o.w - 33 + Math.sin(t * 2 + i) * 6, sy, 7, 5);
  }
  text(ctx, 'HOT!', o.x + o.w / 2, o.y + 22, 15, '#ffd94d');
  text(ctx, label, o.x + o.w / 2, o.y + o.h + 16, 11, '#ffe9c4', 'center', 'bold', 'Verdana');
}

function drawGate(ctx, gate, t, open, needText) {
  const g = gate;
  ctx.fillStyle = open ? '#4d7a2e' : '#6e3b22';
  rr(ctx, g.x - 8, g.y - 14, g.w + 16, g.h + 28, 8);
  ctx.fill();
  ctx.fillStyle = open ? '#7fae4c' : '#8a5a3a';
  for (let i = 0; i < 4; i += 1) {
    rr(ctx, g.x + 2, g.y + 8 + i * 36, g.w - 4, 10, 4);
    ctx.fill();
  }
  if (!open) {
    // padlock on a shut gate
    ctx.fillStyle = '#ffd94d';
    rr(ctx, g.x + g.w / 2 - 9, g.y + g.h / 2 - 6, 18, 15, 3);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(g.x + g.w / 2, g.y + g.h / 2 - 6, 7, Math.PI, 0);
    ctx.stroke();
    text(ctx, needText, g.x + g.w / 2, g.y + g.h + 34, 11, '#ffd94d', 'center', 'bold', 'Verdana');
  }
  const glow = 0.5 + Math.sin(t * 3) * 0.25;
  ctx.save();
  ctx.globalAlpha = open ? glow : 0.25;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(g.x + g.w / 2, g.y - 30);
  ctx.lineTo(g.x + g.w / 2 + 12, g.y - 8);
  ctx.lineTo(g.x + g.w / 2 - 12, g.y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'FOREST', g.x + g.w / 2, g.y - 34, 11, '#ffffff', 'center', 'bold', 'Verdana');
}

function drawPowerup(ctx, pu) {
  const bobY = Math.sin(pu.bob) * 3;
  ctx.save();
  ctx.translate(pu.x, pu.y + bobY);
  // halo so the pick-up reads from across the field
  ctx.globalAlpha = 0.3 + Math.sin(pu.bob * 2) * 0.12;
  ctx.fillStyle = pu.kind === 'shield' ? '#ffd94d' : '#ff6a3c';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (pu.kind === 'shield') {
    // a golden feather: vane + shaft + quill
    ctx.rotate(-0.6);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, -2, 3.5, 10, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b8892a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 16);
    ctx.stroke();
  } else {
    // a chilli pepper: red pod, green stem
    ctx.rotate(0.5);
    ctx.fillStyle = '#e83a24';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 13, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff7a5c';
    ctx.beginPath();
    ctx.ellipse(-2, -3, 3, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#4d8a2e';
    ctx.beginPath();
    ctx.ellipse(0, -14, 5, 3.5, 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawCorn(ctx, c) {
  const bobY = Math.sin(c.bob) * 3;
  const gold = c.kind === 'gold';
  ctx.save();
  ctx.translate(c.x, c.y + bobY);
  if (gold) {
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(c.bob * 2) * 0.15;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.rotate(0.5);
  ctx.fillStyle = gold ? '#ffd94d' : '#ffcf4d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = gold ? '#e8a13c' : '#e8a13c';
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillRect(i * 4 - 1, -9, 2, 18);
  }
  ctx.fillStyle = '#5a8a2e';
  ctx.beginPath();
  ctx.ellipse(0, -14, 7, 4, -0.4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, stage, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.55, stage.sky[1]);
  grad.addColorStop(0.551, stage.grass);
  grad.addColorStop(1, stage.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // sun / moon — at night the moon hangs on the left, clear of the HUD text
  const night = stage === STAGES[2] || stage === STAGES[3];
  if (night) {
    ctx.fillStyle = '#ffe9a8';
    ellipse(ctx, 140, 60, 26, 26);
    ctx.fillStyle = '#e8d28a';
    ellipse(ctx, 132, 54, 6, 6);
    ellipse(ctx, 148, 66, 4, 4);
  } else {
    ctx.fillStyle = '#fff2b0';
    ellipse(ctx, 820, 60, 30, 30);
    ctx.strokeStyle = 'rgba(255,242,176,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(820 + Math.cos(a) * 38, 60 + Math.sin(a) * 38);
      ctx.lineTo(820 + Math.cos(a) * 48, 60 + Math.sin(a) * 48);
      ctx.stroke();
    }
  }
  // clouds / stars
  ctx.fillStyle = night ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 260 + t * 6) % 1100) - 60;
    const cy = 34 + i * 18;
    if (night) {
      ellipse(ctx, cx, cy, 2, 2);
    } else {
      ellipse(ctx, cx, cy, 26, 11);
      ellipse(ctx, cx + 18, cy + 3, 20, 9);
    }
  }
  // distant hills + trees
  ctx.fillStyle = stage === STAGES[2] ? '#3a4a26' : '#5d8a3a';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(240, 250, 480, 330);
  ctx.quadraticCurveTo(720, 270, 960, 330);
  ctx.lineTo(960, 360);
  ctx.lineTo(0, 360);
  ctx.closePath();
  ctx.fill();
  for (const tx of [60, 300, 880]) {
    ctx.fillStyle = '#3d5a22';
    ctx.beginPath();
    ctx.moveTo(tx, 330);
    ctx.lineTo(tx + 18, 270);
    ctx.lineTo(tx + 36, 330);
    ctx.closePath();
    ctx.fill();
  }
  // ground texture
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 26; i += 1) {
    const gx = (i * 97) % 960;
    const gy = 380 + ((i * 53) % 200);
    ellipse(ctx, gx, gy, 14, 4);
  }
  // fence
  for (const fn of stage.fences) {
    ctx.fillStyle = '#8a5a2a';
    ctx.fillRect(fn.x, fn.y, fn.w, 4);
    ctx.fillRect(fn.x, fn.y + 8, fn.w, 3);
    for (let px = 20; px < VIEW.width; px += 90) {
      ctx.fillRect(px, fn.y - 6, 6, 20);
    }
  }
}

// --- HUD --------------------------------------------------------------------------
function drawHud(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.72)';
  rr(ctx, 8, 8, VIEW.width - 16, 46, 10);
  ctx.fill();
  text(ctx, `SCORE ${world.score}`, 24, 31, 20, '#ffd94d', 'left');
  // corn progress toward the gate — in the forest there is no gate, so show the total
  if (world.endless) {
    text(ctx, `🌽 ${world.corn}`, 200, 31, 18, '#ffe9a8', 'left');
  } else {
    text(ctx, `🌽 ${Math.min(world.stageCorn, cornNeeded(world.stageIndex))}/${cornNeeded(world.stageIndex)}`, 200, 31, 18, world.gateOpen ? '#7fd94d' : '#ffe9a8', 'left');
  }
  // lives as hearts
  for (let i = 0; i < 3; i += 1) {
    const hx = 330 + i * 30;
    ctx.fillStyle = i < world.lives ? '#ff5a4e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, 36);
    ctx.bezierCurveTo(hx - 10, 26, hx - 14, 34, hx, 42);
    ctx.bezierCurveTo(hx + 14, 34, hx + 10, 26, hx, 36);
    ctx.fill();
  }
  // corn combo: eating fast multiplies the score, up to x2.5
  if (world.combo >= 2) {
    text(ctx, `COMBO x${world.combo}`, 420, 31, 18, '#ffd94d', 'left');
  }
  // active power-up: a feather shield that blocks one hit, or a chilli speed burst
  if (world.shield) {
    text(ctx, 'SHIELD', 530, 31, 14, '#ffd94d', 'left', 'bold', 'Verdana');
  } else if (world.player.chiliT > 0) {
    text(ctx, `CHILLI ${Math.ceil(world.player.chiliT)}s`, 530, 31, 14, '#ff6a3c', 'left', 'bold', 'Verdana');
  }
  // stage + progress to the gate (in the forest: the endless level instead).
  // The label stays short on purpose: the dash indicator sits at x=900.
  const stageLabel = world.endless ? `ENDLESS FOREST · LV ${world.endlessLevel}` : world.stage.name;
  text(ctx, stageLabel, 640, 24, 13, '#ffffff', 'left', 'bold', 'Verdana');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 640, 34, 180, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7fd94d';
  const prog = world.endless
    ? Math.min(1, world.endlessT / ENDLESS.levelSeconds)
    : Math.min(1, Math.max(0, (world.player.x - 90) / 820));
  rr(ctx, 640, 34, 180 * prog, 8, 4);
  ctx.fill();
  // dash cooldown
  const ready = world.player.dashCd <= 0;
  text(ctx, ready ? 'DASH READY' : 'DASH…', 900, 31, 13, ready ? '#7fd94d' : '#c8b89a', 'right', 'bold', 'Verdana');
  ctx.restore();
  // heat warning
  if (world.heat > 0.1) {
    ctx.save();
    ctx.fillStyle = `rgba(255,90,30,${0.25 + world.heat * 0.4})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'TOO HOT! GET OUT OF THE OVEN!', VIEW.width / 2, 84, 20, '#ffd94d');
    ctx.restore();
  }
  // spotted flash
  if (world.spottedFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, world.spottedFlash);
    outlineText(ctx, 'SPOTTED!', VIEW.width / 2, 130, 34, '#ff5a4e', '#5a0e08');
    ctx.restore();
  }
  // banner
  if (world.bannerTime > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTime);
    outlineText(ctx, world.banner, VIEW.width / 2, 560, 22, '#ffffff', '#3a2408');
    ctx.restore();
  }
}

// --- main scene -----------------------------------------------------------------------
export function drawWorld(ctx, world, t) {
  const stage = world.stage;
  drawBackground(ctx, stage, t);
  // The Endless Forest has no oven and no gate: just trees, corn and Gus.
  if (!world.endless) {
    drawOven(ctx, stage.oven, stage.ovenLabel, t);
    drawGate(ctx, stage.gate, t, world.gateOpen, `EAT ${cornNeeded(world.stageIndex) - world.stageCorn} MORE CORN`);
  }
  for (const h of stage.hay) drawHay(ctx, h);
  for (const c of world.corns) drawCorn(ctx, c);
  for (const pu of world.powerups) drawPowerup(ctx, pu);
  // farmer's thrown/falling knives
  for (const kn of world.knives) drawKnifeShape(ctx, kn.x, kn.y, kn.angle, kn.kind === 'thrown' ? 1.15 : 1);
  // farmer (behind the turkey when chasing from the left)
  drawFarmer(ctx, world.farmer.x, world.farmer.y, world.farmer.facing, world.farmer.walkPhase, world.farmer.state);
  // turkey
  const p = world.player;
  // a chilli burst leaves a trail of sparks behind the turkey
  if (p.chiliT > 0) {
    ctx.save();
    ctx.fillStyle = '#ff6a3c';
    for (let i = 0; i < 5; i += 1) {
      const sx = p.x - p.facing * (18 + i * 9) + Math.sin(t * 20 + i * 2) * 4;
      const sy = p.y + 8 + Math.cos(t * 16 + i) * 5;
      ctx.globalAlpha = 0.7 - i * 0.12;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  drawTurkey(ctx, p.x, p.y, p.facing, p.runPhase, {
    dash: p.dashTime > 0, invuln: p.invuln > 0, hidden: p.hidden,
  });
  // a feather shield rings the turkey in gold until it blocks a hit
  if (world.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,77,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, 32 + Math.sin(t * 5) * 2, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(p.x + 26, p.y - 26, 3, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x - 26, p.y + 20, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // particles + floating text
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
    ctx.restore();
  }
  for (const ft of world.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.max);
    text(ctx, ft.text, ft.x, ft.y, 15, ft.color, 'center', 'bold', 'Verdana');
    ctx.restore();
  }
  drawHud(ctx, world);
  // pause hint
  text(ctx, 'Arrows / WASD move · Space or Click = dash · Hold mouse to steer · P pause · M mute', VIEW.width / 2, 592, 11, 'rgba(255,255,255,0.75)', 'center', 'normal', 'Verdana');
}

// --- screens ----------------------------------------------------------------------------
/** Two-column scorecard shared by the CAUGHT and ESCAPED screens. */
function drawStatsGrid(ctx, world, y0) {
  const rows = runStatsRows(world);
  const half = Math.ceil(rows.length / 2);
  const left = rows.slice(0, half);
  const right = rows.slice(half);
  ctx.textBaseline = 'middle';
  left.forEach((row, i) => {
    text(ctx, row[0], 250, y0 + i * 22, 13, '#c8b89a', 'left', 'bold', 'Verdana');
    text(ctx, row[1], 430, y0 + i * 22, 14, '#ffffff', 'right', 'bold', 'Verdana');
  });
  right.forEach((row, i) => {
    text(ctx, row[0], 530, y0 + i * 22, 13, '#c8b89a', 'left', 'bold', 'Verdana');
    text(ctx, row[1], 710, y0 + i * 22, 14, '#ffffff', 'right', 'bold', 'Verdana');
  });
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(28,16,6,0.78)';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  panel(ctx, 180, 80, 600, 460);
  // big turkey mascot
  drawTurkey(ctx, 480, 190, 1, t * 6, { scale: 1.7 });
  outlineText(ctx, 'GOBBLE RUN', 480, 268, 56, '#ffd94d', '#5a2408');
  text(ctx, 'A Thanksgiving escape — outrun Farmer Gus,', 480, 312, 17, '#ffe9c4');
  text(ctx, 'dodge the carving knives and the hot oven,', 480, 336, 17, '#ffe9c4');
  text(ctx, 'grab the corn and reach the forest gate!', 480, 360, 17, '#ffe9c4');
  text(ctx, 'MOVE  Arrows / WASD / hold mouse to steer', 480, 396, 14, '#ffffff', 'center', 'bold', 'Verdana');
  text(ctx, 'DASH  Space / Shift / Click or tap', 480, 418, 14, '#ffffff', 'center', 'bold', 'Verdana');
  text(ctx, 'EAT CORN to open the forest gate · HIDE in the hay bales — Gus loses your scent', 480, 440, 14, '#b7e39a', 'center', 'bold', 'Verdana');
  ctx.save();
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7fd94d';
  rr(ctx, 320, 454, 320, 34, 17);
  ctx.fill();
  text(ctx, '▶  CLICK OR PRESS ENTER TO PLAY', 480, 472, 14, '#1c2a10', 'center', 'bold', 'Verdana');
  ctx.restore();
  text(ctx, 'NEW: golden feather = shield · chilli = speed burst · fast corn = combo up to x2.5', 480, 506, 12, '#ffd94d', 'center', 'bold', 'Verdana');
  text(ctx, 'Escape the kitchen to unlock the ENDLESS FOREST — 4 stages, 3 lives, how long can you last?', 480, 524, 12, '#c8b89a', 'center', 'normal', 'Verdana');
}

export function drawCaught(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.save();
  ctx.fillStyle = 'rgba(60,8,4,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  panel(ctx, 210, 70, 540, 452);
  drawFarmer(ctx, 330, 200, 1, 0, 'chase');
  drawTurkey(ctx, 620, 215, -1, 0, { scale: 0.9 });
  outlineText(ctx, 'CAUGHT!', 480, 282, 54, '#ff5a4e', '#4a0800');
  text(ctx, world.endless
    ? `The forest finally got you at level ${world.endlessLevel} — dinner is served…`
    : 'Farmer Gus has you — dinner is served…', 480, 324, 17, '#ffe9c4');
  drawStatsGrid(ctx, world, 352);
  text(ctx, 'Tip: dash through Gus to bump him, hide in hay,', 480, 452, 14, '#b7e39a');
  text(ctx, 'grab the feather shield — and never linger in the oven glow.', 480, 472, 14, '#b7e39a');
  ctx.save();
  ctx.globalAlpha = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 340, 488, 280, 32, 16);
  ctx.fill();
  text(ctx, '↻  PRESS R OR CLICK TO RETRY', 480, 504, 14, '#3a2408', 'center', 'bold', 'Verdana');
  ctx.restore();
}

export function drawEscaped(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.save();
  ctx.fillStyle = 'rgba(10,30,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  panel(ctx, 180, 70, 600, 440);
  drawTurkey(ctx, 480, 175, 1, t * 6, { scale: 1.7 });
  // confetti feathers
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TAU;
    const r = 150 + Math.sin(t * 2 + i) * 14;
    ctx.fillStyle = ['#ffd94d', '#ff9a3c', '#7fd94d', '#ff5a4e'][i % 4];
    ellipse(ctx, 480 + Math.cos(a) * r, 175 + Math.sin(a) * r * 0.7, 4, 3);
  }
  outlineText(ctx, 'ESCAPED!', 480, 256, 56, '#7fd94d', '#0e3a08');
  text(ctx, 'You made it to the forest — no Thanksgiving dinner today!', 480, 300, 17, '#ffe9c4');
  drawStatsGrid(ctx, world, 322);
  text(ctx, 'The turkey lives to gobble another day.', 480, 404, 14, '#b7e39a');
  ctx.save();
  ctx.globalAlpha = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.fillStyle = '#ffd94d';
  rr(ctx, ESCAPED_RESTART_BTN.x, ESCAPED_RESTART_BTN.y, ESCAPED_RESTART_BTN.w, ESCAPED_RESTART_BTN.h, 18);
  ctx.fill();
  text(ctx, '↻  PRESS R OR CLICK TO RUN AGAIN', 480, 438, 13, '#3a2408', 'center', 'bold', 'Verdana');
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.75 + Math.sin(t * 4 + 1) * 0.25;
  ctx.fillStyle = '#7fd94d';
  rr(ctx, ESCAPED_ENDLESS_BTN.x, ESCAPED_ENDLESS_BTN.y, ESCAPED_ENDLESS_BTN.w, ESCAPED_ENDLESS_BTN.h, 18);
  ctx.fill();
  text(ctx, '🌲  PRESS E FOR THE ENDLESS FOREST', 480, 480, 13, '#0e2a10', 'center', 'bold', 'Verdana');
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  panel(ctx, 330, 220, 300, 140);
  outlineText(ctx, 'PAUSED', 480, 268, 36, '#ffd94d', '#3a2408');
  text(ctx, 'Press P to keep running', 480, 308, 15, '#ffe9c4');
}
