<template>
  <div ref="root" class="sphere" :class="['is-' + mode, { gone: hidden }]">
    <div ref="sq" class="sq" :style="{ width: size + 'px', height: size + 'px' }">
      <div class="halo"></div>
      <div class="beams"></div>
      <div class="orbits">
        <i class="orbit o1"></i>
        <i class="orbit o2"></i>
        <i class="orbit o3"></i>
      </div>
      <div class="floor"></div>
      <div class="drag" @pointerdown="onDown"></div>
    </div>
  </div>
</template>

<script>
import { DotSphereEngine } from '@/helper/dotsphere';

export default {
  name: 'DotSphere',
  props: {
    dots: { type: Array, default: () => [] },
    phase: { type: String, default: 'idle' },
    winners: { type: Array, default: () => [] },
    special: Boolean,
    /** fade the whole sphere away (flip reveal of the special prize) */
    hidden: Boolean,
    chargeMs: { type: Number, default: 0 },
    getRowPoint: { type: Function, default: null }
  },
  data() {
    return { size: 420 };
  },
  computed: {
    mode() {
      return this.phase === 'spinning' ? 'fast' : 'idle';
    }
  },
  watch: {
    hidden(v) {
      if (this.cv) {
        this.cv.style.transition = 'opacity ' + (v ? '2s' : '0.9s');
        this.cv.style.opacity = v ? '0' : '1';
      }
    },
    dots(v) {
      if (this.engine) this.engine.setDots(v);
    },
    phase(n, o) {
      const e = this.engine;
      if (!e) return;
      const rp = no => (this.getRowPoint ? this.getRowPoint(no) : null);
      if (n === 'spinning' && o === 'idle') e.gather(rp, this.special ? this.chargeMs : 0);
      else if (n === 'slowing') e.slow(this.winners);
      else if (n === 'idle' && o !== 'idle') e.release(rp);
    }
  },
  mounted() {
    this.measure();
    const cv = document.createElement('canvas');
    cv.className = 'ld-dots-canvas';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:6;transition:opacity 0.9s;';
    document.body.appendChild(cv);
    this.cv = cv;
    this.engine = new DotSphereEngine(cv, () => {
      const el = this.$refs.sq;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: Math.min(r.width, r.height) * 0.43 };
    });
    this.engine.setDots(this.dots);
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(this.$refs.root);
    this.onResize = () => this.engine && this.engine.resize();
    window.addEventListener('resize', this.onResize);
  },
  beforeDestroy() {
    if (this.ro) this.ro.disconnect();
    window.removeEventListener('resize', this.onResize);
    if (this.engine) this.engine.destroy();
    if (this.cv && this.cv.parentNode) this.cv.parentNode.removeChild(this.cv);
  },
  methods: {
    /** Centre and radius of the sphere on screen, and the width of the stage. */
    getArea() {
      const sq = this.$refs.sq;
      const root = this.$refs.root;
      if (!sq || !root) return null;
      const r = sq.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: Math.min(r.width, r.height) * 0.43, w: root.getBoundingClientRect().width, h: root.getBoundingClientRect().height };
    },
    hideWinners() {
      if (this.engine) this.engine.hideWinners();
    },
    measure() {
      const r = this.$refs.root.getBoundingClientRect();
      this.size = Math.max(240, Math.floor(Math.min(r.width, r.height)));
    },
    onDown(e) {
      let lx = e.clientX;
      let ly = e.clientY;
      const move = ev => {
        if (this.engine) this.engine.drag(ev.clientX - lx, ev.clientY - ly);
        lx = ev.clientX;
        ly = ev.clientY;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }
  }
};
</script>

<style scoped lang="scss">
.sphere {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}
.sq {
  position: relative;
  transition: opacity 0.9s;
}
.gone .sq {
  opacity: 0;
  transition-duration: 2s;
}
.drag {
  position: absolute;
  inset: 8%;
  border-radius: 50%;
  z-index: 3;
  cursor: grab;
  touch-action: none;
  &:active {
    cursor: grabbing;
  }
}

// Halo behind the sphere
.halo {
  position: absolute;
  inset: 2%;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 50%, rgba(255, 106, 19, 0.5) 0%, rgba(255, 106, 19, 0.22) 38%, rgba(255, 106, 19, 0) 68%);
  filter: blur(6px);
  animation: pulse 4.5s ease-in-out infinite;
  z-index: 0;
}
// Sweeping light beam
.beams {
  position: absolute;
  inset: -6%;
  border-radius: 50%;
  background: conic-gradient(from 0deg, rgba(255, 138, 61, 0) 0deg, rgba(255, 138, 61, 0.2) 18deg, rgba(255, 138, 61, 0) 46deg, rgba(255, 255, 255, 0) 180deg, rgba(255, 255, 255, 0.1) 200deg, rgba(255, 255, 255, 0) 226deg);
  -webkit-mask: radial-gradient(circle, transparent 36%, #000 37%, #000 62%, transparent 70%);
  mask: radial-gradient(circle, transparent 36%, #000 37%, #000 62%, transparent 70%);
  animation: spin 14s linear infinite;
  z-index: 1;
  opacity: 0.9;
}
// Tilted 3D orbit rings
.orbits {
  position: absolute;
  inset: 0;
  perspective: 1100px;
  transform-style: preserve-3d;
  z-index: 2;
  pointer-events: none;
}
.orbit {
  position: absolute;
  inset: 3%;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 138, 61, 0.45);
  box-shadow: 0 0 24px rgba(255, 106, 19, 0.28), inset 0 0 24px rgba(255, 106, 19, 0.12);
  animation: orbit var(--dur) linear infinite;
  &::after {
    content: '';
    position: absolute;
    top: -6px;
    left: calc(50% - 6px);
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 14px 4px rgba(255, 138, 61, 0.95);
  }
  &.o1 {
    --rx: 74deg;
    --ry: 0deg;
    --dur: 16s;
  }
  &.o2 {
    --rx: 74deg;
    --ry: 60deg;
    --dur: 22s;
    inset: 0%;
    border-color: rgba(255, 255, 255, 0.22);
    animation-direction: reverse;
    &::after {
      background: var(--accent-2);
      box-shadow: 0 0 14px 4px rgba(255, 255, 255, 0.6);
    }
  }
  &.o3 {
    --rx: 74deg;
    --ry: -60deg;
    --dur: 28s;
    inset: 6%;
    border-style: dashed;
    border-color: rgba(255, 138, 61, 0.35);
    &::after {
      display: none;
    }
  }
}
.floor {
  position: absolute;
  left: 14%;
  right: 14%;
  bottom: -2%;
  height: 9%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 106, 19, 0.55) 0%, rgba(255, 106, 19, 0) 70%);
  filter: blur(8px);
  z-index: 0;
}

// Spinning fast: every effect intensifies
.is-fast {
  .halo {
    animation-duration: 0.9s;
    background: radial-gradient(circle at 50% 50%, rgba(255, 106, 19, 0.55) 0%, rgba(255, 106, 19, 0.24) 40%, rgba(255, 106, 19, 0) 70%);
  }
  .beams {
    animation-duration: 2.2s;
    opacity: 1;
  }
  .orbit {
    --dur: 3.2s;
    border-color: rgba(210, 185, 255, 0.85);
    &.o2 {
      --dur: 4.4s;
    }
    &.o3 {
      --dur: 5.6s;
    }
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes orbit {
  from {
    transform: rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(0deg);
  }
  to {
    transform: rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(360deg);
  }
}
@keyframes pulse {
  0%,
  100% {
    transform: scale(0.96);
    opacity: 0.85;
  }
  50% {
    transform: scale(1.04);
    opacity: 1;
  }
}
</style>
