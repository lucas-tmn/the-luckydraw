/**
 * Sound:
 *  - idle background music: two music tracks (src/assets/audio) played in turn, on a loop
 *  - spin: a playful synthesised effect (bubbly start run, glassy plinks and wooden clicks of energy
 *    particles colliding inside the sphere) that gets busier as the sphere speeds up and calms as it slows
 *  - win: the winning jingle (src/assets/audio/winning.mp3)
 *  - special prize: synthesised energy riser and final blast
 * Levels are intentionally moderate so the sound never gets tiring.
 */
import { getPref, setPref } from './storage';
import idle1 from '@/assets/audio/idle-1.mp3';
import idle2 from '@/assets/audio/idle-2.mp3';
import winning from '@/assets/audio/winning.mp3';

const IDLE_TRACKS = [idle1, idle2];
// Volume sliders (0-100): music, spin effects, winning jingle. Saved in this browser.
const vol = {
  music: getPref('volMusic', 40),
  fx: getPref('volFx', 70),
  win: getPref('volWin', 40)
};
const PREF_KEY = { music: 'volMusic', fx: 'volFx', win: 'volWin' };
const level = k => Math.max(0, Math.min(100, vol[k])) / 100;


let enabled = getPref('sound', true);
let ctx = null;
let master = null;
let noiseBuf = null;
let bgm = null;
let trackNo = 0;
let winAudio = null;
let musicEl = null;
let spin = null;
let charge = null;

function audioCtx() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = enabled ? level('fx') : 0;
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
function fadeAudio(el, target, ms, done) {
  const from = el.volume;
  const t0 = performance.now();
  const step = () => {
    const to = typeof target === 'function' ? target() : target;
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
  musicEl = el;
  let alive = true;
  const playTrack = () => {
    el.src = IDLE_TRACKS[trackNo % IDLE_TRACKS.length];
    el.volume = 0;
    el.play().then(() => fadeAudio(el, () => level('music'), 1500)).catch(() => {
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
    stop(now) {
      alive = false;
      if (musicEl === el) musicEl = null;
      if (now) {
        el.pause();
        return;
      }
      fadeAudio(el, 0, 800, () => el.pause());
    }
  };
}

// ---- spin sound: playful plinks of energy particles colliding inside the sphere --
// C major pentatonic, so any random combination of plinks sounds happy.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

function panner(c, dest, p) {
  if (!c.createStereoPanner) return dest;
  const n = c.createStereoPanner();
  n.pan.value = p;
  n.connect(dest);
  return n;
}

/** Glassy "tink": two inharmonic partials with a fast decay (a bead hitting glass). */
function tink(c, dest, freq, gain, p) {
  const t = c.currentTime;
  const out = panner(c, dest, p);
  [[1, 1], [2.76, 0.28], [5.4, 0.08]].forEach(([m, w]) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * w, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28 / (0.6 + m * 0.4));
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.35);
  });
}

/** Wooden "tok": a very short pitch drop (a ball bumping into the wall). */
function tok(c, dest, freq, gain, p) {
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.05);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g);
  g.connect(panner(c, dest, p));
  o.start(t);
  o.stop(t + 0.1);
}

function startSpin(c) {
  const b = bus(c, 0.05);
  const t0 = performance.now();
  let slowAt = 0;
  let alive = true;
  let timer = null;

  // cheerful run of notes at the start, like a game starting
  [0, 2, 4, 5, 7].forEach((n, i) => {
    setTimeout(() => alive && bell(c, b, SCALE[n], 0, 0.5, 0.05), i * 70);
  });

  // soft rolling bed that follows the spin, panning left and right
  const nz = c.createBufferSource();
  nz.buffer = whiteNoise(c);
  nz.loop = true;
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 1500;
  nf.Q.value = 0.8;
  const ng = c.createGain();
  ng.gain.value = 0.0001;
  nz.connect(nf);
  nf.connect(ng);
  let plfo = null;
  if (c.createStereoPanner) {
    const pn = c.createStereoPanner();
    plfo = c.createOscillator();
    const pg = c.createGain();
    pg.gain.value = 0.7;
    plfo.frequency.value = 0.8;
    plfo.connect(pg);
    pg.connect(pn.pan);
    ng.connect(pn);
    pn.connect(b);
    plfo.start();
  } else {
    ng.connect(b);
  }
  nz.start();

  // 0 -> 1 while the sphere speeds up, then falls back while it slows down
  const level = () => {
    const now = performance.now();
    if (!slowAt) return Math.min(1, 0.25 + (now - t0) / 1800);
    return Math.max(0.12, 1 - (now - slowAt) / 2300);
  };

  const hit = () => {
    const k = level();
    const r = Math.random();
    const p = Math.random() * 1.7 - 0.85;
    const f = SCALE[(Math.random() * SCALE.length) | 0];
    const v = 0.5 + Math.random() * 0.5;
    if (r < 0.6) tink(c, b, f, 0.07 * v, p);
    else if (r < 0.85) tok(c, b, 380 + Math.random() * 420, 0.1 * v, p);
    else grain(c, b, 7500, 1.2, 0.03, 0.035 * v, 'highpass');
    // sometimes two particles collide almost at once
    if (Math.random() < 0.25 * k) setTimeout(() => alive && tink(c, b, SCALE[(Math.random() * SCALE.length) | 0], 0.05 * v, -p), 30 + Math.random() * 50);
  };

  const loop = () => {
    if (!alive) return;
    const k = level();
    const t = c.currentTime;
    hit();
    ng.gain.setTargetAtTime(0.01 + 0.035 * k, t, 0.15);
    nf.frequency.setTargetAtTime(900 + 1800 * k, t, 0.15);
    if (plfo) plfo.frequency.setTargetAtTime(0.5 + 2.2 * k, t, 0.15);
    timer = setTimeout(loop, 1000 / (5 + 17 * k) * (0.6 + Math.random() * 0.8));
  };
  loop();

  return {
    slow() {
      slowAt = performance.now();
      // a little falling glissando as the sphere calms down
      [9, 7, 5, 3, 1].forEach((n, i) => {
        setTimeout(() => alive && bell(c, b, SCALE[n], 0, 0.5, 0.04), i * 110);
      });
    },
    stop(fast) {
      alive = false;
      clearTimeout(timer);
      fadeOut(b, c, fast ? 0.1 : 0.3);
      const end = c.currentTime + (fast ? 0.2 : 0.5);
      nz.stop(end);
      if (plfo) plfo.stop(end);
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
  const a = mk('sine', 220, 1500, 0.01, 0.045);
  const d = mk('triangle', 110, 760, 0.008, 0.028);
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
    if (master) master.gain.value = enabled ? level('fx') : 0;
    if (!enabled) {
      // muted: stop everything right away, no fade-outs
      this.stopBgm(true);
      this.stopSpin(true);
      if (winAudio) winAudio.pause();
    }
  },
  getVolume(kind) {
    return vol[kind];
  },
  /** kind: 'music' | 'fx' | 'win', v: 0-100. Applies at once and is saved. */
  setVolume(kind, v) {
    vol[kind] = Math.max(0, Math.min(100, Math.round(v)));
    setPref(PREF_KEY[kind], vol[kind]);
    if (kind === 'music' && musicEl) musicEl.volume = level('music');
    if (kind === 'fx' && master && enabled) master.gain.value = level('fx');
  },
  /** Short sample so the user can judge the level while dragging a slider. */
  preview(kind) {
    if (!enabled) return;
    if (kind === 'win') this.fanfare();
    else if (kind === 'fx') {
      const c = audioCtx();
      if (!c) return;
      [0, 2, 4, 6, 3].forEach((n, i) => setTimeout(() => tink(c, master, SCALE[n], 0.07, (i % 2 ? 1 : -1) * 0.5), i * 90));
    }
  },
  playBgm() {
    if (!enabled || bgm) return;
    bgm = startMusic(() => (bgm = null));
  },
  stopBgm(now) {
    if (!bgm) return;
    const h = bgm;
    bgm = null;
    h.stop(now);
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
  /** Flip reveal: the winning spark grows. */
  grow() {
    const c = enabled && audioCtx();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(1300, t + 1.65);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 1.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 1.9);
    [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => tink(c, master, SCALE[n] / 2, 0.05, 0), 250 + i * 270));
  },
  /** Flip reveal: the spark bursts into the digits. */
  burst() {
    const c = enabled && audioCtx();
    if (!c) return;
    grain(c, master, 3000, 0.7, 0.5, 0.12, 'highpass');
    [0, 2, 4, 6, 8].forEach((n, i) => setTimeout(() => tink(c, master, SCALE[n], 0.08, (i - 2) * 0.4), i * 60));
  },
  /** Flip reveal: a digit is turned over (rises with each one). */
  flip(n) {
    const c = enabled && audioCtx();
    if (!c) return;
    tok(c, master, 520, 0.1, 0);
    tink(c, master, SCALE[Math.min(SCALE.length - 1, (n || 1) + 1)], 0.1, 0);
  },
  /** Flip reveal: the troll face. A cartoon "boing", then a sad trombone (wah wah wah waaah) and a cymbal tss. */
  troll() {
    const c = enabled && audioCtx();
    if (!c) return;
    const t0 = c.currentTime;
    // boing: a springy pitch wobble
    const bo = c.createOscillator();
    const bg = c.createGain();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    bo.type = 'sine';
    bo.frequency.setValueAtTime(140, t0);
    bo.frequency.exponentialRampToValueAtTime(620, t0 + 0.12);
    bo.frequency.exponentialRampToValueAtTime(210, t0 + 0.42);
    lfo.frequency.value = 26;
    lg.gain.value = 70;
    lfo.connect(lg);
    lg.connect(bo.frequency);
    bg.gain.setValueAtTime(0.0001, t0);
    bg.gain.exponentialRampToValueAtTime(0.55, t0 + 0.02);
    bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    bo.connect(bg);
    bg.connect(master);
    bo.start(t0);
    lfo.start(t0);
    bo.stop(t0 + 0.55);
    lfo.stop(t0 + 0.55);
    // sad trombone: wah, wah, wah, waaaah (the last one sags and wobbles)
    [[233.08, 0.38, 0.3], [220, 0.76, 0.3], [207.65, 1.14, 0.3], [196, 1.52, 1.1]].forEach(([f, d, len], i) => {
      const t = t0 + d;
      const last = i === 3;
      const o = c.createOscillator();
      const o2 = c.createOscillator();
      const flt = c.createBiquadFilter();
      const g = c.createGain();
      o.type = 'sawtooth';
      o2.type = 'square';
      o.frequency.setValueAtTime(f, t);
      o2.frequency.setValueAtTime(f * 1.005, t);
      if (last) {
        o.frequency.setValueAtTime(f, t + 0.25);
        o.frequency.exponentialRampToValueAtTime(f * 0.74, t + len);
        o2.frequency.setValueAtTime(f * 1.005, t + 0.25);
        o2.frequency.exponentialRampToValueAtTime(f * 0.74 * 1.005, t + len);
        const v = c.createOscillator();
        const vg = c.createGain();
        v.frequency.value = 6.5;
        vg.gain.value = 5;
        v.connect(vg);
        vg.connect(o.detune);
        vg.connect(o2.detune);
        v.start(t + 0.3);
        v.stop(t + len + 0.1);
      }
      // "wah": the filter opens then closes again
      flt.type = 'lowpass';
      flt.Q.value = 3;
      flt.frequency.setValueAtTime(260, t);
      flt.frequency.exponentialRampToValueAtTime(1500, t + 0.11);
      flt.frequency.exponentialRampToValueAtTime(380, t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
      g.gain.setValueAtTime(0.5, t + len * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
      o.connect(flt);
      o2.connect(flt);
      flt.connect(g);
      g.connect(master);
      o.start(t);
      o2.start(t);
      o.stop(t + len + 0.1);
      o2.stop(t + len + 0.1);
    });
    // cymbal "tss" to finish the joke
    const n = c.createBufferSource();
    n.buffer = whiteNoise(c);
    const hp = c.createBiquadFilter();
    const ng = c.createGain();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    const tt = t0 + 2.7;
    ng.gain.setValueAtTime(0.0001, tt);
    ng.gain.exponentialRampToValueAtTime(0.35, tt + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, tt + 0.5);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    n.start(tt);
    n.stop(tt + 0.6);
  },
  pop() {
    const c = enabled && audioCtx();
    if (c) blip(c, master, 900, 0.1);
  },
  fanfare() {
    if (!enabled) return;
    if (!winAudio) winAudio = new Audio(winning);
    winAudio.volume = level('win');
    winAudio.currentTime = 0;
    winAudio.play().catch(() => {});
  }
};
