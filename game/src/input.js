// Gobble Run — input.js
// One clear job: turn keyboard, mouse and touch into one small input state the
// simulation reads every frame. Arrows/WASD steer, Space/Shift/click/tap dashes,
// holding the pointer steers the turkey toward it, P pauses, M mutes, R restarts.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false, active: false };
    this.dashQueued = false;
    this.onPause = null;
    this.onMute = null;
    this.onRestart = null;
    this.onAnyKey = null;
    this._canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      this.keys.add(key);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (key === ' ' || key === 'shift') this.dashQueued = true;
      if (key === 'p' && this.onPause) this.onPause();
      if (key === 'm' && this.onMute) this.onMute();
      if (key === 'r' && this.onRestart) this.onRestart();
      if (this.onAnyKey) this.onAnyKey(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    const toGame = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * 960,
        y: ((clientY - rect.top) / rect.height) * 600,
      };
    };
    canvas.addEventListener('pointerdown', (event) => {
      const p = toGame(event.clientX, event.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.active = true;
      this.dashQueued = true;
      if (this.onAnyKey) this.onAnyKey('pointer');
    });
    canvas.addEventListener('pointermove', (event) => {
      const p = toGame(event.clientX, event.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.active = true;
    });
    canvas.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });
    canvas.addEventListener('pointerleave', () => {
      this.pointer.active = false;
      this.pointer.down = false;
    });
  }

  /** Movement vector from keys, normalised; {x, y} in -1..1. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  /** True while the pointer is held down (steer mode). */
  get steering() {
    return this.pointer.down;
  }

  takeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }
}
