/**
 * Confetti on a 2D canvas, no external dependencies.
 * Colours follow the accent - white - gold theme.
 */
const COLORS = ['#ff6a13', '#ff8a3d', '#ffc08a', '#ffffff', '#ffd166', '#fff1e6', '#e5560a'];

const rand = (a, b) => a + Math.random() * (b - a);

export function createConfetti(canvas) {
  const ctx = canvas.getContext('2d');
  let parts = [];
  let raf = 0;
  let last = 0;
  let w = 0;
  let h = 0;
  let rainUntil = 0;
  let timers = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(x, y, vx, vy) {
    const kind = Math.random();
    parts.push({
      x,
      y,
      vx,
      vy,
      size: rand(7, 14),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.3, 0.3),
      tilt: rand(0, Math.PI * 2),
      vt: rand(0.1, 0.35),
      color: COLORS[(Math.random() * COLORS.length) | 0],
      shape: kind < 0.55 ? 'rect' : kind < 0.8 ? 'circle' : 'streamer'
    });
  }

  function cannon(x, y, angleDeg, count, power) {
    for (let i = 0; i < count; i++) {
      const a = ((angleDeg + rand(-24, 24)) * Math.PI) / 180;
      const p = power * rand(0.45, 1);
      spawn(x, y, Math.cos(a) * p, Math.sin(a) * p);
    }
  }

  function draw(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    const flutter = Math.cos(p.tilt);
    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'streamer') {
      ctx.scale(1, flutter);
      ctx.fillRect(-p.size * 0.12, -p.size, p.size * 0.24, p.size * 2);
    } else {
      ctx.scale(1, flutter);
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    }
    ctx.restore();
  }

  function frame(t) {
    const dt = Math.min(2.5, (t - last) / 16.67 || 1);
    last = t;
    ctx.clearRect(0, 0, w, h);

    if (t < rainUntil) {
      for (let i = 0; i < 2; i++) spawn(rand(0, w), -20, rand(-1.2, 1.2), rand(1.5, 4));
    }

    parts = parts.filter(p => p.y < h + 40 && p.x > -80 && p.x < w + 80);
    parts.forEach(p => {
      p.vx *= Math.pow(0.985, dt);
      p.vy = p.vy * Math.pow(0.985, dt) + 0.22 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.tilt += p.vt * dt;
      draw(p);
    });

    if (parts.length || t < rainUntil) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function start() {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function later(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  return {
    resize,
    /** Two cannons from the bottom corners + confetti raining from the top. */
    fire() {
      resize();
      const power = Math.max(14, Math.min(w, h) / 38);
      const burst = () => {
        cannon(0, h, -62, 80, power);
        cannon(w, h, -118, 80, power);
      };
      burst();
      rainUntil = performance.now() + 3500;
      later(650, burst);
      later(1500, () => cannon(w / 2, h * 0.9, -90, 70, power * 1.15));
      start();
    },
    clear() {
      timers.forEach(clearTimeout);
      timers = [];
      parts = [];
      rainUntil = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    }
  };
}
