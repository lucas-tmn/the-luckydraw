/**
 * Sound, fully synthesised with the Web Audio API (no audio files):
 *  - background music while idle: a soft chill groove
 *  - spin sound: light ticks that speed up, then slow down with the sphere
 *  - win sound: a short bell chime
 * Levels are intentionally low so the sound never gets loud or tiring.
 */
import { getPref, setPref } from './storage';

const MASTER_GAIN = 0.82;

let enabled = getPref('sound', true);
let ctx = null;
let master = null;
let noiseBuf = null;
let bgm = null;
let spin = null;
let charge = null;

function audioCtx() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(ctx.destination);
  }
  // Browsers only allow audio after a user gesture
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function whiteNoise(c) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/** A gain node connected to the master output that fades in. */
function bus(c, fadeIn) {
  const b = c.createGain();
  const t = c.currentTime;
  b.gain.setValueAtTime(0.0001, t);
  b.gain.exponentialRampToValueAtTime(1, t + fadeIn);
  b.connect(master);
  return b;
}

function fadeOut(g, c, sec) {
  const t = c.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
}

/** Soft bell: fundamental plus two quiet overtones. */
function bell(c, dest, freq, start, dur, gain) {
  const t0 = c.currentTime + start;
  [[1, 1], [2.01, 0.35], [3.98, 0.12]].forEach(([mult, level]) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain * level, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  });
}

/** Short filtered noise burst (hi-hat / tick). */
function grain(c, dest, freq, q, dur, gain, type) {
  const t = c.currentTime;
  const s = c.createBufferSource();
  s.buffer = whiteNoise(c);
  const f = c.createBiquadFilter();
  f.type = type || 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(dest);
  s.start(t);
  s.stop(t + dur + 0.02);
}

/** Short rising sine blip. */
function blip(c, dest, freq, gain) {
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + 0.2);
}

// ---- background music: chill groove (soft chords, bass and hi-hats) -------------
function startGroove(c) {
  const b = bus(c, 2);
  const eighth = 60 / 92 / 2;
  const CHORDS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  const BASS = [55, 43.65, 65.41, 49];
  let step = 0;
  let next = c.currentTime + 0.1;

  const tone = (type, freq, t, dur, gain, lowpass) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const lp = c.createBiquadFilter();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.15, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.type = 'lowpass';
    lp.frequency.value = lowpass;
    o.connect(g);
    g.connect(lp);
    lp.connect(b);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  const schedule = (s, t) => {
    const bar = Math.floor(s / 8) % 4;
    const k = s % 8;
    if (k === 0) CHORDS[bar].forEach(f => tone('triangle', f, t, eighth * 8, 0.02, 900));
    if (k === 0 || k === 3 || k === 4 || k === 7) tone('sine', BASS[bar], t, eighth * 1.6, 0.09, 400);
    if (k % 2 === 1) grain(c, b, 8000, 0.7, 0.04, 0.012, 'highpass');
  };

  // Look-ahead scheduler: keeps the beat steady even if the main thread is busy
  const timer = setInterval(() => {
    while (next < c.currentTime + 0.25) {
      schedule(step, next);
      next += eighth;
      step++;
    }
  }, 60);

  return {
    stop() {
      clearInterval(timer);
      fadeOut(b, c, 0.8);
    }
  };
}

// ---- spin sound: soft ticks that accelerate, then decelerate like a roulette wheel
function startSpin(c) {
  const b = bus(c, 0.4);
  const t0 = performance.now();
  let slowAt = 0;
  let alive = true;
  let timer = null;

  const profile = () => {
    const now = performance.now();
    if (!slowAt) {
      const k = Math.min(1, (now - t0) / 2200);
      return { rate: 4 + 13 * k, level: 0.35 + 0.65 * k };
    }
    const k = Math.min(1, (now - slowAt) / 2300);
    return { rate: 17 * (1 - k) + 2.2 * k, level: 1 - 0.7 * k };
  };

  const loop = () => {
    if (!alive) return;
    const { rate, level } = profile();
    grain(c, b, 3200, 2.5, 0.025, 0.05 * level);
    blip(c, b, 620 + rate * 16, 0.03 * level);
    timer = setTimeout(loop, 1000 / rate);
  };
  loop();

  return {
    slow() {
      slowAt = performance.now();
    },
    stop(fast) {
      alive = false;
      clearTimeout(timer);
      fadeOut(b, c, fast ? 0.1 : 0.3);
    }
  };
}

// ---- special prize: rising energy riser and a final blast -----------------------
function startCharge(c, ms) {
  const b = bus(c, 0.6);
  const t = c.currentTime;
  const dur = Math.max(3, ms / 1000);
  const mk = (type, f0, f1, g0, g1) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(g0, t);
    g.gain.exponentialRampToValueAtTime(g1, t + dur);
    o.connect(g);
    g.connect(b);
    o.start(t);
    return { o, g };
  };
  const a = mk('sine', 110, 1700, 0.012, 0.085);
  const d = mk('triangle', 55, 880, 0.01, 0.05);
  // fast tremolo that speeds up: sounds like energy building
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lfo.frequency.setValueAtTime(3, t);
  lfo.frequency.exponentialRampToValueAtTime(26, t + dur);
  lg.gain.value = 0.03;
  lfo.connect(lg);
  lg.connect(a.g.gain);
  lfo.start(t);
  return {
    stop(fast) {
      fadeOut(b, c, fast ? 0.08 : 0.25);
      [a.o, d.o, lfo].forEach(o => o.stop(c.currentTime + 0.4));
    }
  };
}

function playBoom(c) {
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(28, t + 0.9);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + 1.2);
  grain(c, master, 1800, 0.6, 0.9, 0.35, 'lowpass');
  grain(c, master, 6000, 0.8, 0.5, 0.12, 'highpass');
  [523.25, 784, 1046.5, 1568].forEach((f, i) => bell(c, master, f, 0.15 + i * 0.1, 2.2, 0.06));
}

// ---- win sound: a short chime ---------------------------------------------------
function playChime(c) {
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(c, master, f, i * 0.13, 1.8, 0.07));
  bell(c, master, 523.25, 0, 2.2, 0.05);
}

// ---- public API -----------------------------------------------------------------
export const sound = {
  get enabled() {
    return enabled;
  },
  setEnabled(v) {
    enabled = !!v;
    setPref('sound', enabled);
    if (!enabled) {
      this.stopBgm();
      this.stopSpin(true);
    }
  },
  playBgm() {
    if (!enabled || bgm) return;
    const c = audioCtx();
    if (c) bgm = startGroove(c);
  },
  stopBgm() {
    if (!bgm) return;
    const h = bgm;
    bgm = null;
    h.stop();
  },
  playSpin() {
    if (!enabled) return;
    this.stopSpin(true);
    const c = audioCtx();
    if (c) spin = startSpin(c);
  },
  slowSpin() {
    if (spin) spin.slow();
  },
  /** Special prize: riser that builds up for `ms` milliseconds. */
  charge(ms) {
    if (!enabled) return;
    const c = audioCtx();
    if (c) charge = startCharge(c, ms);
  },
  /** Special prize: the final blast. */
  boom() {
    if (charge) {
      charge.stop(true);
      charge = null;
    }
    const c = enabled && audioCtx();
    if (c) playBoom(c);
  },
  stopSpin(fast) {
    if (charge) {
      charge.stop(fast);
      charge = null;
    }
    if (!spin) return;
    const h = spin;
    spin = null;
    h.stop(fast);
  },
  /** Played when winners are announced. */
  fanfare() {
    const c = enabled && audioCtx();
    if (c) playChime(c);
  }
};
