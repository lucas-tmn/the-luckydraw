<template>
  <canvas ref="cv" class="ambient"></canvas>
</template>

<script>
// Slow-drifting glow particles in the background. `energy` 0..1 speeds them up while spinning.
export default {
  name: 'Ambient',
  props: { energy: { type: Number, default: 0 } },
  mounted() {
    this.ctx = this.$refs.cv.getContext('2d');
    this.parts = [];
    this.e = 0;
    this.resize();
    window.addEventListener('resize', this.resize);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  },
  beforeDestroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
  },
  methods: {
    resize() {
      const cv = this.$refs.cv;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = cv.clientWidth;
      this.h = cv.clientHeight;
      cv.width = Math.round(this.w * dpr);
      cv.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(40, Math.min(120, Math.round((this.w * this.h) / 17000)));
      this.parts = [];
      for (let i = 0; i < n; i++) this.parts.push(this.make(true));
    },
    make(anywhere) {
      return {
        x: Math.random() * this.w,
        y: anywhere ? Math.random() * this.h : this.h + 10,
        r: 0.7 + Math.random() * 2.2,
        v: 0.12 + Math.random() * 0.45,
        ph: Math.random() * Math.PI * 2,
        a: 0.25 + Math.random() * 0.6,
        warm: Math.random() < 0.75
      };
    },
    frame(t) {
      const dt = Math.min(3, (t - this.last) / 16.67 || 1);
      this.last = t;
      this.e += (this.energy - this.e) * 0.04 * dt; // smoothing
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      const speed = 1 + this.e * 4.5;
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        p.y -= p.v * speed * dt;
        p.ph += 0.01 * dt;
        p.x += Math.sin(p.ph) * 0.25 * dt;
        if (p.y < -10) this.parts[i] = this.make(false);
        const tw = 0.65 + 0.35 * Math.sin(p.ph * 3);
        const a = p.a * tw;
        const c = p.warm ? '155,92,255' : '255,255,255';
        ctx.fillStyle = 'rgba(' + c + ',' + (a * 0.18).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.2832);
        ctx.fill();
        ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fill();
      }
      this.raf = requestAnimationFrame(this.frame);
    }
  }
};
</script>

<style scoped>
.ambient {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}
</style>
