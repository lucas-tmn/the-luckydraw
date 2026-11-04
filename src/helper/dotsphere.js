/**
 * Plasma sphere on a 2D canvas: glowing multicolour dots rotating in 3D, light arcs, comets and
 * background particles. Dots are "pulled" from the name list into the sphere; when it stops,
 * the winners' dots fly to the centre with their names.
 */
import { PALETTE, colorIndex, GATHER_MS, GATHER_STAGGER_MS, RETURN_MS, WIN_MS } from './dots';

const TAU = Math.PI * 2;
const MAX_DOTS = 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeO = t => 1 - Math.pow(1 - t, 3);

function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSprite(rgb) {
  const s = 96;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.1, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.22, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`);
  gr.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.25)`);
  gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  return c;
}

export class DotSphereEngine {
  constructor(canvas, getArea) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.getArea = getArea;
    this.sprites = PALETTE.map(makeSprite);
    this.dots = [];
    this.bolts = [];
    this.boltAcc = 0;
    this.all = {};
    this.busy = false;
    this.pending = null;
    this.mode = 'idle';
    this.yaw = 0.5;
    this.omega = 0.22;
    this.pitchBase = -0.28;
    this.dragP = 0;
    this.energy = 0.25;
    this.t = 0;
    this.slowAt = 0;
    this.winStarted = false;
    this.winners = [];
    this.o = { x: 0, y: 0, d: 0, s: 1 };
    this.cx = 0;
    this.cy = 0;
    this.R = 200;
    this.cP = 1;
    this.sP = 0;

    const r = rngOf(20241104);
    // Great-circle arcs + comets travelling along them
    this.arcs = [0, 5, 2, 4, 1, 6, 8, 3].map(ci => {
      let n = [r() - 0.5, r() - 0.5, r() - 0.5];
      const nl = Math.hypot(n[0], n[1], n[2]) || 1;
      n = n.map(v => v / nl);
      let ref = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]];
      const ul = Math.hypot(u[0], u[1], u[2]) || 1;
      u = u.map(v => v / ul);
      const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      return { u, v, c: ci, extra: r() * TAU, spd: (0.1 + r() * 0.18) * (r() < 0.5 ? -1 : 1), th: r() * TAU, cs: 0.9 + r() * 0.9 };
    });
    // Sparkling particles inside the sphere
    this.amb = [];
    for (let i = 0; i < 230; i++) {
      const z = 2 * r() - 1;
      const a = r() * TAU;
      const q = Math.sqrt(1 - z * z);
      const k = Math.cbrt(r()) * 0.97;
      this.amb.push({ x: q * Math.cos(a) * k, y: q * Math.sin(a) * k, z: z * k, c: (r() * PALETTE.length) | 0, s: 0.012 + r() * 0.03, ph: r() * TAU });
    }
    this.fx = new Float32Array(81);
    this.fy = new Float32Array(81);
    this.fz = new Float32Array(81);

    this.resize();
    this.alive = true;
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------------------------------------------------------------- data
  makeDot(it, i) {
    const r = rngOf(it.no * 7919 + 13);
    const shell = r() < 0.55;
    const rad = shell ? 0.84 + r() * 0.13 : 0.18 + Math.cbrt(r()) * 0.6;
    const z = 2 * r() - 1;
    const a = r() * TAU;
    const q = Math.sqrt(1 - z * z);
    return {
      no: it.no, idx: i, c: colorIndex(it.no),
      x: q * Math.cos(a) * rad, y: q * Math.sin(a) * rad, z: z * rad,
      base: 0.8 + r() * 0.55, ph: r() * TAU, swirl: i % 2 ? 1 : -1,
      state: 'list', alpha: 1, alphaT: 1, hl: 0, sc: 1, scT: 1,
      t0: 0, dur: 1, fx: 0, fy: 0, tx: 0, ty: 0, sx: 0, sy: 0
    };
  }

  setDots(items) {
    if (this.busy) {
      this.pending = items;
      return;
    }
    this.pending = null;
    this.all = {};
    items.forEach(it => {
      this.all[it.no] = it.name || '';
    });
    let list = items;
    if (items.length > MAX_DOTS) {
      const idx = items.map((_, i) => i);
      for (let i = 0; i < MAX_DOTS; i++) {
        const j = i + Math.floor(Math.random() * (idx.length - i));
        const t = idx[i];
        idx[i] = idx[j];
        idx[j] = t;
      }
      list = idx.slice(0, MAX_DOTS).sort((a, b) => a - b).map(i => items[i]);
    }
    this.dots = list.map((it, i) => this.makeDot(it, i));
  }

  fallback() {
    return { x: this.cx - this.R * 1.7, y: this.cy };
  }

  /** Dots are pulled from the list rows into the sphere, which then spins up. */
  gather(rowPoint) {
    if (!this.dots.length || this.mode === 'fast') return;
    const now = performance.now();
    const n = this.dots.length;
    this.busy = true;
    this.mode = 'fast';
    this.winStarted = false;
    this.winners = [];
    this.dots.forEach((d, i) => {
      const p = rowPoint(d.no) || this.fallback();
      d.fx = p.x;
      d.fy = p.y;
      d.t0 = now + (n > 1 ? i / (n - 1) : 0) * GATHER_STAGGER_MS;
      d.dur = GATHER_MS;
      d.state = 'in';
      d.alpha = d.alphaT = 1;
      d.hl = 0;
      d.sc = d.scT = 1;
    });
  }

  /** Decelerate, then bring the winners' dots to the centre. */
  slow(nos) {
    if (this.mode !== 'fast') return;
    this.mode = 'slow';
    this.slowAt = performance.now();
    this.winStarted = false;
    const map = {};
    this.dots.forEach(d => (map[d.no] = d));
    const want = {};
    nos.forEach(no => (want[no] = true));
    const winners = [];
    nos.forEach(no => {
      let d = map[no];
      if (!d) {
        // The winner has no dot (very large list): borrow another dot
        d = this.dots.find(x => !want[x.no] && winners.indexOf(x) < 0);
        if (!d) return;
        d.no = no;
        d.c = colorIndex(no);
        map[no] = d;
      }
      d.hl = 1;
      winners.push(d);
    });
    this.winners = winners;
  }

  startWin(now) {
    this.winStarted = true;
    const ws = this.winners;
    const n = ws.length;
    const R = this.R;
    const cols = Math.min(n, Math.max(1, Math.ceil(Math.sqrt(n * 1.7))));
    const rows = Math.ceil(n / cols);
    const sx = Math.min(R * 0.62, (R * 1.8) / cols);
    const sy = Math.min(R * 0.5, (R * 1.4) / rows);
    const scT = n <= 4 ? 2.9 : n <= 12 ? 2 : 1.3;
    this.labels = n <= 16;
    this.dots.forEach(d => {
      if (ws.indexOf(d) < 0) d.alphaT = 0.07;
    });
    ws.forEach((d, i) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - row * cols : cols;
      const col = i - row * cols;
      d.fx = d.sx;
      d.fy = d.sy;
      d.tx = this.cx + (col - (inRow - 1) / 2) * sx;
      d.ty = this.cy + (row - (rows - 1) / 2) * sy - (this.labels ? R * 0.04 : 0);
      d.t0 = now + i * 40;
      d.dur = WIN_MS;
      d.scT = scT;
      d.state = 'win';
    });
  }

  /** Every dot flies back to the list. */
  release(rowPoint) {
    this.mode = 'idle';
    this.winStarted = false;
    const now = performance.now();
    const act = this.dots.filter(d => d.state !== 'list');
    act.forEach((d, i) => {
      const p = rowPoint(d.no) || this.fallback();
      d.fx = d.sx;
      d.fy = d.sy;
      d.tx = p.x;
      d.ty = p.y;
      d.t0 = now + (i / (act.length || 1)) * 300;
      d.dur = RETURN_MS;
      d.state = 'out';
      d.sc0 = d.sc;
      d.hl = 0;
    });
    this.winners = [];
    if (!act.length) this.finish();
  }

  finish() {
    this.busy = false;
    this.dots.forEach(d => {
      d.state = 'list';
    });
    if (this.pending) this.setDots(this.pending);
  }

  drag(dx, dy) {
    this.yaw += dx * 0.008;
    this.dragP = clamp(this.dragP + dy * 0.005, -0.7, 0.7);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    dpr = Math.max(1, Math.min(dpr, Math.sqrt(5e6 / (w * h))));
    this.cv.width = Math.round(w * dpr);
    this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px';
    this.cv.style.height = h + 'px';
    this.w = w;
    this.h = h;
    this.dpr = dpr;
  }

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
  }

  // --------------------------------------------------------------- loop
  P(x, y, z, yaw) {
    const cY = Math.cos(yaw);
    const sY = Math.sin(yaw);
    const x1 = x * cY + z * sY;
    const z1 = -x * sY + z * cY;
    const y2 = y * this.cP - z1 * this.sP;
    const z2 = y * this.sP + z1 * this.cP;
    const s = 1 / (1 - z2 * 0.16);
    const o = this.o;
    o.x = this.cx + x1 * this.R * s;
    o.y = this.cy + y2 * this.R * s;
    o.d = (z2 + 1) / 2;
    o.s = s;
    return o;
  }

  loop(now) {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;

    const a = this.getArea();
    if (a) {
      this.cx = a.cx;
      this.cy = a.cy;
      this.R = a.R;
    }
    const m = this.mode;
    const tgt = m === 'fast' ? 5.2 : m === 'slow' ? 0.45 : 0.22;
    const rate = m === 'fast' ? 1.8 : m === 'slow' ? 3 : 2;
    this.omega += (tgt - this.omega) * (1 - Math.exp(-rate * dt));
    this.yaw += this.omega * dt;
    const et = m === 'fast' ? 1 : m === 'slow' ? 0.7 : 0.25;
    this.energy += (et - this.energy) * (1 - Math.exp(-2 * dt));
    const pitch = this.pitchBase + this.dragP + 0.1 * Math.sin(this.t * 0.35);
    this.cP = Math.cos(pitch);
    this.sP = Math.sin(pitch);

    if (m === 'slow' && !this.winStarted && now - this.slowAt > 900) this.startWin(now);

    this.draw(now, dt);

    if (this.busy && m === 'idle' && this.dots.every(d => d.state === 'list')) this.finish();
  }

  /** Small lightning bolts between dots passing close to each other (more when spinning fast). */
  zaps(now, dt) {
    const c = this.ctx;
    const R = this.R;
    const fast = this.mode === 'fast';
    this.boltAcc += (fast ? 14 : this.mode === 'slow' ? 4 : 1.5) * dt;
    const orb = [];
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      if (d.state === 'orb' && d.alpha > 0.5 && d.dep > 0.3) orb.push(d);
    }
    while (this.boltAcc >= 1) {
      this.boltAcc -= 1;
      if (orb.length < 2 || this.bolts.length > 20) continue;
      const a = orb[(Math.random() * orb.length) | 0];
      let best = null;
      let bd = 1e9;
      for (let k = 0; k < orb.length; k++) {
        const b = orb[k];
        if (b === a) continue;
        const dd = Math.hypot(b.sx - a.sx, b.sy - a.sy);
        if (dd < bd && dd > R * 0.02) {
          bd = dd;
          best = b;
        }
      }
      if (best && bd < R * (fast ? 0.3 : 0.22)) this.bolts.push({ a, b: best, t0: now, life: 110 + Math.random() * 100 });
    }
    if (!this.bolts.length) return;
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const next = [];
    for (let i = 0; i < this.bolts.length; i++) {
      const B = this.bolts[i];
      const k = (now - B.t0) / B.life;
      if (k >= 1 || B.a.state !== 'orb' || B.b.state !== 'orb') continue;
      next.push(B);
      const al = (1 - k) * (0.65 + 0.35 * Math.random());
      const x0 = B.a.sx;
      const y0 = B.a.sy;
      const dx = B.b.sx - x0;
      const dy = B.b.sy - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const seg = 6;
      c.beginPath();
      c.moveTo(x0, y0);
      for (let s = 1; s < seg; s++) {
        const u = s / seg;
        const j = (Math.random() - 0.5) * len * 0.3;
        c.lineTo(x0 + dx * u + nx * j, y0 + dy * u + ny * j);
      }
      c.lineTo(B.b.sx, B.b.sy);
      const col = PALETTE[B.a.c];
      c.globalAlpha = 1;
      c.lineWidth = Math.max(2.5, R * 0.011);
      c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.3 * al})`;
      c.stroke();
      c.lineWidth = Math.max(1, R * 0.0036);
      c.strokeStyle = `rgba(255,255,255,${0.85 * al})`;
      c.stroke();
      this.put(B.a.c, x0, y0, R * 0.11, 0.5 * al);
      this.put(B.b.c, B.b.sx, B.b.sy, R * 0.11, 0.5 * al);
    }
    this.bolts = next;
    c.globalAlpha = 1;
  }

  put(ci, x, y, dia, alpha) {
    if (alpha <= 0.003 || dia < 1) return;
    const c = this.ctx;
    c.globalAlpha = alpha > 1 ? 1 : alpha;
    c.drawImage(this.sprites[ci], x - dia / 2, y - dia / 2, dia, dia);
  }

  draw(now, dt) {
    const c = this.ctx;
    const { cx, cy, R, energy: e, t } = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, this.w, this.h);

    // Sphere body
    let g = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
    g.addColorStop(0, 'rgba(10,8,14,0.5)');
    g.addColorStop(0.8, 'rgba(10,8,14,0.42)');
    g.addColorStop(1, 'rgba(24,10,4,0.5)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, R, 0, TAU);
    c.fill();

    c.globalCompositeOperation = 'lighter';
    g = c.createRadialGradient(cx - R * 0.3, cy - R * 0.35, 0, cx, cy, R);
    g.addColorStop(0, `rgba(168,115,255,${0.12 + 0.1 * e})`);
    g.addColorStop(0.6, 'rgba(124,58,237,0.05)');
    g.addColorStop(0.92, `rgba(124,58,237,${0.1 + 0.14 * e})`);
    g.addColorStop(1, `rgba(185,140,255,${0.3 + 0.2 * e})`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, R, 0, TAU);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = `rgba(124,58,237,${0.12 + 0.1 * e})`;
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = `rgba(210,185,255,${0.55 + 0.3 * e})`;
    c.stroke();

    // Outer glow
    g = c.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.55);
    g.addColorStop(0, `rgba(140,70,245,${0.22 + 0.2 * e})`);
    g.addColorStop(0.45, `rgba(110,40,225,${0.07 + 0.08 * e})`);
    g.addColorStop(1, 'rgba(110,40,225,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, R * 1.55, 0, TAU);
    c.fill();

    // Multicolour nebula drifting inside the sphere
    c.save();
    c.beginPath();
    c.arc(cx, cy, R * 0.985, 0, TAU);
    c.clip();
    const NEB = [2, 5, 4, 1];
    for (let k = 0; k < NEB.length; k++) {
      const ang = t * (0.3 + k * 0.07) + k * 1.6;
      const px = cx + Math.cos(ang) * R * 0.42;
      const py = cy + Math.sin(ang * 1.3) * R * 0.34;
      const col = PALETTE[NEB[k]];
      const ng = c.createRadialGradient(px, py, 0, px, py, R * 0.72);
      ng.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.15 + 0.06 * e})`);
      ng.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      c.fillStyle = ng;
      c.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    c.restore();

    // Multicolour rim running around the sphere
    if (c.createConicGradient) {
      const cg = c.createConicGradient(t * 0.5, cx, cy);
      const stops = [0, 2, 3, 4, 5, 6, 1, 0];
      stops.forEach((pi, i) => {
        const col = PALETTE[pi];
        cg.addColorStop(i / (stops.length - 1), `rgba(${col[0]},${col[1]},${col[2]},0.9)`);
      });
      c.lineWidth = 2.2;
      c.strokeStyle = cg;
      c.globalAlpha = 0.55 + 0.3 * e;
      c.beginPath();
      c.arc(cx, cy, R, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }

    // Background particles
    for (let i = 0; i < this.amb.length; i++) {
      const p = this.amb[i];
      const o = this.P(p.x, p.y, p.z, this.yaw * 0.85 + 0.4);
      const tw = 0.55 + 0.45 * Math.sin(t * 2 + p.ph);
      this.put(p.c, o.x, o.y, R * p.s * 3.2 * (0.7 + o.d * 0.6), (0.25 + 0.65 * o.d) * tw * (0.7 + 0.4 * e));
    }

    // Light arcs + comets
    const N = 80;
    for (let k = 0; k < this.arcs.length; k++) {
      const A = this.arcs[k];
      A.extra += A.spd * dt * (1 + e * 1.5);
      A.th += A.cs * dt * (1 + e * 2.2);
      const yaw = this.yaw + A.extra;
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * TAU;
        const ct = Math.cos(th);
        const st = Math.sin(th);
        const o = this.P(A.u[0] * ct + A.v[0] * st, A.u[1] * ct + A.v[1] * st, A.u[2] * ct + A.v[2] * st, yaw);
        this.fx[i] = o.x;
        this.fy[i] = o.y;
        this.fz[i] = o.d;
      }
      const col = PALETTE[A.c];
      for (let side = 0; side < 2; side++) {
        c.beginPath();
        let prev = false;
        for (let i = 0; i <= N; i++) {
          const on = side === 1 ? this.fz[i] >= 0.5 : this.fz[i] < 0.5;
          if (on) {
            if (prev) c.lineTo(this.fx[i], this.fy[i]);
            else c.moveTo(this.fx[i], this.fy[i]);
          }
          prev = on;
        }
        if (side === 0) {
          c.lineWidth = 1;
          c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},0.14)`;
          c.stroke();
        } else {
          const ea = 0.7 + 0.5 * e;
          c.lineWidth = 10;
          c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.1 * ea})`;
          c.stroke();
          c.lineWidth = 3.2;
          c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.55 * ea})`;
          c.stroke();
          c.lineWidth = 1.3;
          c.strokeStyle = `rgba(255,255,255,${0.8 * ea})`;
          c.stroke();
        }
      }
      for (let j = 0; j < 8; j++) {
        const th = A.th - j * 0.05;
        const ct = Math.cos(th);
        const st = Math.sin(th);
        const o = this.P(A.u[0] * ct + A.v[0] * st, A.u[1] * ct + A.v[1] * st, A.u[2] * ct + A.v[2] * st, yaw);
        const f = 1 - j / 8;
        this.put(A.c, o.x, o.y, R * 0.15 * f * (0.6 + o.d * 0.6), f * (0.55 + 0.45 * o.d));
      }
    }

    // Participant dots
    const labels = [];
    const fast = this.omega > 1.4;
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      if (d.state === 'list') continue;
      const br = 1 + 0.025 * Math.sin(t * 1.7 + d.ph);
      let x, y, alpha, sc, dep;

      if (d.state === 'in' || d.state === 'orb' || d.state === 'win' || d.state === 'out') {
        if (d.state === 'in' && now >= d.t0 + d.dur) d.state = 'orb';
        if (d.state === 'out' && now >= d.t0 + d.dur) {
          d.state = 'list';
          continue;
        }
        if (d.state === 'win' && now >= d.t0 + d.dur) {
          d.sc = d.scT;
        }
      }

      if (d.state === 'in') {
        const k = (now - d.t0) / d.dur;
        if (k < 0) continue;
        const o = this.P(d.x * br, d.y * br, d.z * br, this.yaw);
        const e1 = easeIO(clamp(k, 0, 1));
        const px = o.x;
        const py = o.y;
        const bez = kk => {
          const dx = px - d.fx;
          const dy = py - d.fy;
          const len = Math.hypot(dx, dy);
          const mx = (d.fx + px) / 2 + (-dy / (len || 1)) * len * 0.3 * d.swirl;
          const my = (d.fy + py) / 2 + (dx / (len || 1)) * len * 0.3 * d.swirl - len * 0.1;
          const u = 1 - kk;
          return [u * u * d.fx + 2 * u * kk * mx + kk * kk * px, u * u * d.fy + 2 * u * kk * my + kk * kk * py];
        };
        const [bx, by] = bez(e1);
        sc = 0.45 + 0.55 * e1;
        alpha = Math.min(1, k * 4);
        const dia = R * 0.15 * d.base * sc * (0.8 + o.d * 0.4);
        for (let j = 4; j >= 1; j--) {
          const [tx, ty] = bez(Math.max(0, e1 - j * 0.035));
          this.put(d.c, tx, ty, dia * (1 - j * 0.14), alpha * (0.5 - j * 0.1));
        }
        this.put(d.c, bx, by, dia, alpha);
        d.sx = bx;
        d.sy = by;
        continue;
      }

      if (d.state === 'orb') {
        d.alpha += (d.alphaT - d.alpha) * (1 - Math.exp(-6 * dt));
        const o = this.P(d.x * br, d.y * br, d.z * br, this.yaw);
        x = o.x;
        y = o.y;
        dep = o.d;
        d.sx = x;
        d.sy = y;
        d.dep = dep;
        const pulse = d.hl ? d.hl * (0.5 + 0.5 * Math.sin(t * 14)) : 0;
        const dia = R * (this.omega > 2.5 ? 0.15 : 0.18) * d.base * (0.7 + dep * 0.6) * o.s * (1 + 0.45 * pulse);
        alpha = (0.4 + 0.6 * dep) * d.alpha;
        const fk = clamp((this.omega - 1) / 3, 0, 1); // spinning fast: reduce glow to avoid blowing out to white
        this.put(d.c, x, y, dia * 2.1, 0.2 * alpha * (1 - fk * 0.85));
        if (fast) {
          for (let j = 1; j <= 3; j++) {
            const og = this.P(d.x * br, d.y * br, d.z * br, this.yaw - this.omega * 0.017 * j);
            this.put(d.c, og.x, og.y, dia * (1 - j * 0.12), alpha * (0.3 - j * 0.08));
          }
        }
        this.put(d.c, x, y, dia, alpha);
        if (d.hl) this.put(d.c, x, y, dia * 2.2, 0.35 * pulse * d.alpha);
        continue;
      }

      if (d.state === 'win') {
        const k = clamp((now - d.t0) / d.dur, 0, 1);
        if (now < d.t0) {
          // not its turn yet: keeps rotating with the sphere
          const o = this.P(d.x, d.y, d.z, this.yaw);
          d.sx = o.x;
          d.sy = o.y;
          this.put(d.c, o.x, o.y, R * 0.2 * d.base, 1);
          continue;
        }
        const e2 = easeO(k);
        x = d.fx + (d.tx - d.fx) * e2;
        y = d.fy + (d.ty - d.fy) * e2;
        d.sc = 1 + (d.scT - 1) * e2;
        d.sx = x;
        d.sy = y;
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        const dia = R * 0.15 * d.base * d.sc * (1 + 0.1 * pulse);
        this.put(d.c, x, y, dia * 2.4, 0.3 + 0.2 * pulse);
        this.put(d.c, x, y, dia, 1);
        if (this.labels) labels.push({ d, x, y, dia, a: clamp((k - 0.3) / 0.5, 0, 1) });
        continue;
      }

      if (d.state === 'out') {
        const k = (now - d.t0) / d.dur;
        const kk = easeIO(clamp(k, 0, 1));
        if (k < 0) {
          this.put(d.c, d.fx, d.fy, R * 0.15 * d.base * (d.sc0 || 1), d.alpha);
          continue;
        }
        const dx = d.tx - d.fx;
        const dy = d.ty - d.fy;
        const len = Math.hypot(dx, dy);
        const mx = (d.fx + d.tx) / 2 + (-dy / (len || 1)) * len * 0.25 * d.swirl;
        const my = (d.fy + d.ty) / 2 + (dx / (len || 1)) * len * 0.25 * d.swirl;
        const u = 1 - kk;
        x = u * u * d.fx + 2 * u * kk * mx + kk * kk * d.tx;
        y = u * u * d.fy + 2 * u * kk * my + kk * kk * d.ty;
        const s0 = d.sc0 || 1;
        const dia = R * 0.15 * d.base * (s0 + (0.4 - s0) * kk);
        this.put(d.c, x, y, dia, Math.max(0.2, d.alpha) * (1 - kk * 0.4));
        d.sx = x;
        d.sy = y;
      }
    }

    this.zaps(now, dt);

    // Winner names
    if (labels.length) {
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      const fs = clamp(R * 0.075, 13, 24);
      c.font = `800 ${fs}px "Montserrat Variable", "Segoe UI", Arial, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'top';
      labels.forEach(L => {
        c.globalAlpha = L.a;
        c.shadowColor = 'rgba(124,58,237,0.95)';
        c.shadowBlur = 14;
        c.fillStyle = '#fff';
        c.fillText(this.all[L.d.no] || 'No. ' + L.d.no, L.x, L.y + L.dia * 0.42);
      });
      c.shadowBlur = 0;
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
}
