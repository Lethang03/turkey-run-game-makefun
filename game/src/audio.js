// Gobble Run — audio.js
// One clear job: every sound is synthesized live with WebAudio oscillators and
// filtered noise. No audio files, no network, and the game plays fine muted or
// when audio is unavailable (every call is guarded).

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Call from a user gesture; creating the context earlier is blocked. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freqA, freqB, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  _noise(seconds, filterFreq, volume, when = 0, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + seconds + 0.02);
  }

  /** The turkey's gobble: three quick pitch-wobbling honks. */
  gobble() {
    this._tone(320, 180, 0.09, 'sawtooth', 0.25);
    this._tone(380, 200, 0.09, 'sawtooth', 0.25, 0.1);
    this._tone(300, 150, 0.14, 'sawtooth', 0.28, 0.2);
  }

  /** Wing flap on a dash. */
  flap() {
    this._noise(0.16, 900, 0.3);
    this._tone(180, 320, 0.12, 'triangle', 0.12);
  }

  /** Corn picked up: a bright two-note pop. */
  pickup(gold) {
    this._tone(gold ? 660 : 520, gold ? 990 : 780, 0.1, 'sine', 0.3);
    this._tone(gold ? 990 : 780, gold ? 1320 : 1040, 0.12, 'sine', 0.25, 0.07);
  }

  /** A power-up grabbed: a bright rising chime. */
  powerup() {
    this._tone(660, 660, 0.09, 'sine', 0.3);
    this._tone(880, 880, 0.09, 'sine', 0.3, 0.08);
    this._tone(1320, 1320, 0.16, 'sine', 0.28, 0.16);
  }

  /** The feather shield shatters: a metallic clang, then a low thud. */
  shieldBreak() {
    this._noise(0.12, 3200, 0.3, 0, 'highpass');
    this._tone(1200, 300, 0.18, 'square', 0.16);
    this._tone(140, 70, 0.2, 'sine', 0.3, 0.1);
  }

  /** An endless level rises: a bold two-note fanfare. */
  levelUp() {
    this._tone(523, 523, 0.12, 'triangle', 0.3);
    this._tone(784, 784, 0.2, 'triangle', 0.3, 0.12);
    this._tone(1047, 1047, 0.24, 'triangle', 0.28, 0.26);
  }

  /** Farmer spots the turkey: a short two-tone alarm. */
  alarm() {
    this._tone(740, 740, 0.12, 'square', 0.16);
    this._tone(587, 587, 0.12, 'square', 0.16, 0.14);
    this._tone(740, 740, 0.16, 'square', 0.16, 0.28);
  }

  /** A knife whistles past / a hit lands. */
  hit() {
    this._noise(0.2, 2400, 0.35, 0, 'highpass');
    this._tone(220, 60, 0.25, 'sawtooth', 0.3);
  }

  /** A knife is thrown: a quick whoosh. */
  whoosh() {
    this._noise(0.18, 1400, 0.2);
  }

  /** The oven sizzles when the turkey gets too close. */
  sizzle() {
    this._noise(0.35, 3200, 0.12, 0, 'highpass');
  }

  /** Caught: a sad descending slide. */
  caught() {
    this._tone(392, 370, 0.2, 'triangle', 0.3);
    this._tone(370, 311, 0.22, 'triangle', 0.3, 0.2);
    this._tone(311, 196, 0.5, 'triangle', 0.32, 0.42);
  }

  /** Escaped: a little victory arpeggio with a gobble on top. */
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, f, 0.22, 'triangle', 0.28, i * 0.11));
    this._tone(330, 190, 0.12, 'sawtooth', 0.2, 0.5);
  }

  /** Stage cleared: a rising chirp. */
  stageClear() {
    this._tone(440, 880, 0.28, 'sine', 0.28);
    this._tone(660, 990, 0.2, 'sine', 0.2, 0.12);
  }
}
