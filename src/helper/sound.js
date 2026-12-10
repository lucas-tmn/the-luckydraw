/**
 * Sound:
 *  - idle background music: two music tracks (src/assets/audio) played in turn, on a loop
 *  - spin: a synthesised sci-fi effect (power-up sweep, rotating hum and whoosh, digital blips)
 *    that rises while the sphere speeds up and falls as it slows down
 *  - win: the winning jingle (src/assets/audio/winning.mp3)
 *  - special prize: synthesised energy riser and final blast
 * Levels are intentionally moderate so the sound never gets tiring.
 */
import { getPref, setPref } from './storage';
import idle1 from '@/assets/audio/idle-1.mp3';
import idle2 from '@/assets/audio/idle-2.mp3';
import winning from '@/assets/audio/winning.mp3';

const IDLE_TRACKS = [idle1, idle2];
const MUSIC_VOL = 0.4;
const WIN_VOL = 0.85;

const MASTER_GAIN = 0.82;

let enabled = getPref('sound', true);
let ctx = null;
let master = null;
let noiseBuf = null;
let bgm = null;
let trackNo = 0;
let winAudio = null;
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

// ---- background music: the two idle tracks, one after the other ------------------
function fadeAudio(el, to, ms, done) {
  const from = el.volume;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step);
    else if (done) done();
  };
  step();
}

function startMusic(onBlocked) {
  const el = new Audio();
  el.preload = 'auto';
  let alive = true;
  const playTrack = () => {
    el.src = IDLE_TRACKS[trackNo % IDLE_TRACKS.length];
    el.volume = 0;
    el.play().then(() => fadeAudio(el, MUSIC_VOL, 1500)).catch(() => {
      // autoplay blocked before the first click: let the next gesture try again
      if (alive) {
        alive = false;
        onBlocked();
      }
    });
  };
  el.addEventListener('ended', () => {
    if (!alive) return;
    trackNo++;
    playTrack();
  });
  playTrack();
  return {
    stop() {
      alive = false;
      fadeAudio(el, 0, 800, () => el.pause());
    }
  };
}

// ---- spin sound: sci-fi power-up, rotating hum + whoosh, digital blips ------------
const SCALE = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

function startSpin(c) {
  const b = bus(c, 0.15);
  const t0 = performance.now();
  const T = c.currentTime;
  let slowAt = 0;
  let alive = true;
  let timer = null;
  let blipTimer = null;

  // power-up sweep + whoosh at the start
  const sw = c.createOscillator();
  const swf = c.createBiquadFilter();
  const swg = c.createGain();
  sw.type = 'sawtooth';
  sw.frequency.setValueAtTime(70, T);
  sw.frequency.exponentialRampToValueAtTime(760, T + 1.1);
  swf.type = 'lowpass';
  swf.frequency.setValueAtTime(300, T);
  swf.frequency.exponentialRampToValueAtTime(5000, T + 1.1);
  swg.gain.setValueAtTime(0.0001, T);
  swg.gain.exponentialRampToValueAtTime(0.1, T + 0.25);
  swg.gain.exponentialRampToValueAtTime(0.0001, T + 1.4);
  sw.connect(swf);
  swf.connect(swg);
  swg.connect(b);
  sw.start(T);
  sw.stop(T + 1.5);
  grain(c, b, 900, 0.7, 1.2, 0.1, 'bandpass');

  // rotating hum: two detuned saws through a low-pass, with a tremolo that follows the spin
  const hf = c.createBiquadFilter();
  const hg = c.createGain();
  hf.type = 'lowpass';
  hf.Q.value = 3;
  hg.gain.value = 0.05;
  hf.connect(hg);
  hg.connect(b);
  const h1 = c.createOscillator();
  const h2 = c.createOscillator();
  h1.type = 'sawtooth';
  h2.type = 'sawtooth';
  h2.detune.value = 14;
  h1.connect(hf);
  h2.connect(hf);
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lg.gain.value = 0.03;
  lfo.connect(lg);
  lg.connect(hg.gain);
  [h1, h2, lfo].forEach(o => o.start(T));

  // whoosh sweeping left-right-left like the rotating sphere
  const nz = c.createBufferSource();
  nz.buffer = whiteNoise(c);
  nz.loop = true;
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.Q.value = 1.6;
  const ng = c.createGain();
  ng.gain.value = 0.0001;
  nz.connect(nf);
  nf.connect(ng);
  let pan = null;
  let plfo = null;
  let plg = null;
  if (c.createStereoPanner) {
    pan = c.createStereoPanner();
    plfo = c.createOscillator();
    plg = c.createGain();
    plg.gain.value = 0.85;
    plfo.connect(plg);
    plg.connect(pan.pan);
    ng.connect(pan);
    pan.connect(b);
    plfo.start(T);
  } else {
    ng.connect(b);
  }
  nz.start(T);

  // 0 → 1 while the sphere speeds up, 1 → 0 while it slows down
  const level = () => {
    const now = performance.now();
    if (!slowAt) return Math.min(1, (now - t0) / 2200);
    return 1 - Math.min(1, (now - slowAt) / 2300) * 0.92;
  };

  const update = () => {
    if (!alive) return;
    const k = level();
    const t = c.currentTime;
    const f = 62 + 70 * k * k;
    h1.frequency.setTargetAtTime(f, t, 0.12);
    h2.frequency.setTargetAtTime(f * 1.505, t, 0.12);
    hf.frequency.setTargetAtTime(320 + 2100 * k, t, 0.12);
    lfo.frequency.setTargetAtTime(2.5 + 13 * k, t, 0.12);
    nf.frequency.setTargetAtTime(500 + 2600 * k, t, 0.12);
    ng.gain.setTargetAtTime(0.02 + 0.09 * k, t, 0.15);
    if (plfo) plfo.frequency.setTargetAtTime(0.5 + 3.2 * k, t, 0.12);
    timer = setTimeout(update, 90);
  };
  update();

  // sparse digital blips; the higher the spin, the denser
  const blipLoop = () => {
    if (!alive) return;
    const k = level();
    const f = SCALE[(Math.random() * SCALE.length) | 0];
    blip(c, b, f, 0.012 + 0.02 * k);
    blipTimer = setTimeout(blipLoop, 1000 / (2.5 + 9 * k) * (0.6 + Math.random() * 0.8));
  };
  blipLoop();

  return {
    slow() {
      slowAt = performance.now();
      // a short falling "power-down" sweep
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1100, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 1.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(g);
      g.connect(b);
      o.start(t);
      o.stop(t + 1.8);
    },
    stop(fast) {
      alive = false;
      clearTimeout(timer);
      clearTimeout(blipTimer);
      fadeOut(b, c, fast ? 0.1 : 0.4);
      const end = c.currentTime + (fast ? 0.2 : 0.6);
      [h1, h2, lfo, nz, plfo].forEach(o => o && o.stop(end));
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
    bgm = startMusic(() => (bgm = null));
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
    if (!enabled) return;
    if (!winAudio) winAudio = new Audio(winning);
    winAudio.volume = WIN_VOL;
    winAudio.currentTime = 0;
    winAudio.play().catch(() => {});
  }
};
