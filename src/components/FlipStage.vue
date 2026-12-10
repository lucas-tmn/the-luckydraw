<template>
  <div v-if="show" class="fs" :style="boxStyle">
    <!-- 1. the winning spark grows to the size of the sphere -->
    <div class="orb" :class="stage" :style="orbStyle"></div>
    <div v-if="stage === 'burst' || stage === 'pick'" class="flash"></div>

    <!-- 2. it bursts into one floating spark per character of the code -->
    <div
      v-for="(t, i) in tiles"
      v-show="stage === 'burst' || stage === 'pick'"
      :key="idx + '-' + i"
      class="pos"
      :class="{ still: t.troll }"
      :style="{ left: t.x + 'px', top: t.y + 'px' }"
    >
      <div class="dx" :style="driftStyle(t, 'x')">
        <div class="dy" :style="driftStyle(t, 'y')">
          <button
            class="tile"
            :class="[t.state, { out: out, troll: t.troll }]"
            :style="tileStyle(t, i)"
            :disabled="stage !== 'pick' || (t.state === 'open' && !t.troll) || t.state === 'gone'"
            @click="click(i)"
          >
            <span class="face front"></span>
            <span class="face back">
              <img v-if="t.troll" :src="trollImg" alt="" />
              <template v-else>{{ t.ch }}</template>
            </span>
          </button>
        </div>
      </div>
    </div>

    <div v-if="stage === 'pick'" class="hint" :style="{ top: hintTop + 'px' }">
      <span v-if="trollAt < 0">{{ $t('flipHint') }} · {{ opened }}/{{ tiles.length }}</span>
      <span v-else>{{ $t('trollHint') }}</span>
      <span v-if="items.length > 1" class="multi"> · {{ idx + 1 }}/{{ items.length }}</span>
    </div>
  </div>
</template>

<script>
import trollImg from '@/assets/troll.png';
import { sound } from '@/helper/sound';

const rnd = (a, b) => a + Math.random() * (b - a);

export default {
  name: 'FlipStage',
  props: {
    show: Boolean,
    /** [{ no, code, name }] winners, one after another */
    items: { type: Array, default: () => [] },
    /** () => { cx, cy, R, w, h } of the sphere / stage on screen */
    getArea: { type: Function, default: null }
  },
  data() {
    return { idx: 0, stage: 'grow', tiles: [], trollAt: -1, opened: 0, area: { cx: 0, cy: 0, R: 200, w: 600, h: 500 }, out: false, trollImg, grown: false, D: 90 };
  },
  computed: {
    boxStyle() {
      return { left: this.area.cx + 'px', top: this.area.cy + 'px' };
    },
    orbStyle() {
      const R = this.area.R;
      const d = this.stage === 'grow' && !this.grown ? R * 0.34 : R * 2;
      return { width: d + 'px', height: d + 'px' };
    },
    hintTop() {
      return Math.round(this.area.h / 2 - 34);
    }
  },
  watch: {
    show(v) {
      if (v) this.begin(0);
      else this.reset();
    }
  },
  beforeDestroy() {
    this.reset();
  },
  methods: {
    reset() {
      clearTimeout(this.t1);
      clearTimeout(this.t2);
      clearTimeout(this.t3);
    },
    measure() {
      const a = this.getArea ? this.getArea() : null;
      if (a) this.area = a;
    },
    /** Scatter n points over the stage (relative to the centre), at least `gap` apart. */
    scatter(n, D) {
      const { w, h } = this.area;
      const A = D * 0.4; // room for the drift
      const rx = Math.max(D, w / 2 - D * 0.75 - A);
      const ry = Math.max(D, h / 2 - D * 0.9 - A - 20);
      const gap = D * 1.35;
      let best = null;
      for (let tries = 0; tries < 80; tries++) {
        const a0 = Math.random() * Math.PI * 2;
        const pts = [];
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * Math.PI * 2 + rnd(-0.45, 0.45);
          const k = n === 1 ? 0 : rnd(0.45, 1);
          pts.push({ x: Math.cos(a) * rx * k, y: Math.sin(a) * ry * k });
        }
        let min = 1e9;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
        if (!best || min > best.min) best = { pts, min };
        if (min >= gap) break;
      }
      // keep the reading order of the code roughly left to right
      return best.pts.sort((a, b) => a.x - b.x);
    },
    begin(i) {
      this.reset();
      this.idx = i;
      this.measure();
      const it = this.items[i] || { code: '' };
      const chars = Array.from(String(it.code || ''));
      const n = Math.max(1, chars.length);
      const { w, h, R } = this.area;
      this.D = Math.round(Math.max(56, Math.min(R * 0.5, w / (n * 1.5), h * 0.34)));
      const pts = this.scatter(n, this.D);
      this.tiles = chars.map((ch, k) => ({
        ch,
        state: 'closed',
        troll: false,
        x: Math.round(pts[k].x),
        y: Math.round(pts[k].y),
        ax: Math.round(rnd(0.25, 0.5) * this.D) * (Math.random() < 0.5 ? -1 : 1),
        ay: Math.round(rnd(0.25, 0.5) * this.D) * (Math.random() < 0.5 ? -1 : 1),
        px: rnd(6, 10).toFixed(1),
        py: rnd(7, 12).toFixed(1),
        d0: -rnd(0, 10).toFixed(1)
      }));
      this.trollAt = -1;
      this.opened = 0;
      this.out = false;
      this.stage = 'grow';
      this.grown = false;
      sound.grow();
      // next frame: start the growth transition
      this.t1 = setTimeout(() => (this.grown = true), 60);
      this.t2 = setTimeout(() => {
        this.stage = 'burst';
        this.$emit('burst'); // the sphere behind fades away
        sound.burst();
        this.t3 = setTimeout(() => (this.stage = 'pick'), 900);
      }, 1700);
    },
    driftStyle(t, axis) {
      return axis === 'x'
        ? { '--a': t.ax + 'px', '--p': t.px + 's', '--d': t.d0 + 's' }
        : { '--a': t.ay + 'px', '--p': t.py + 's', '--d': t.d0 / 2 + 's' };
    },
    tileStyle(t, i) {
      return {
        width: this.D + 'px',
        height: this.D + 'px',
        left: -this.D / 2 + 'px',
        top: -this.D / 2 + 'px',
        fontSize: Math.round(this.D * 0.55) + 'px',
        animationDelay: i * 70 + 'ms',
        '--fx': t.x + 'px',
        '--fy': t.y + 'px'
      };
    },
    click(i) {
      if (this.stage !== 'pick') return;
      const t = this.tiles[i];
      if (t.state === 'open' && t.troll) return this.finish();
      if (t.state !== 'closed') return;
      const last = this.opened === this.tiles.length - 1;
      this.opened++;
      t.state = 'open';
      if (last) {
        // the last spark does not show its digit: it shows the troll face
        t.troll = true;
        this.trollAt = i;
        sound.troll();
      } else {
        sound.flip(this.opened);
      }
    },
    finish() {
      if (this.out) return;
      this.out = true;
      sound.pop();
      this.t1 = setTimeout(() => {
        if (this.idx + 1 < this.items.length) this.begin(this.idx + 1);
        else this.$emit('done');
      }, 450);
    }
  }
};
</script>

<style scoped lang="scss">
.fs {
  position: fixed;
  z-index: 8;
  width: 0;
  height: 0;
}
.orb {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle closest-side, #fff 0%, #fff 14%, rgba(255, 244, 232, 0.95) 28%, rgba(255, 160, 90, 0.75) 52%, rgba(255, 106, 19, 0.35) 72%, rgba(255, 106, 19, 0) 100%);
  box-shadow: 0 0 80px 20px rgba(255, 138, 61, 0.55);
  transition: width 1.6s cubic-bezier(0.55, 0, 0.25, 1), height 1.6s cubic-bezier(0.55, 0, 0.25, 1), opacity 0.6s, transform 0.6s;
  animation: throb 0.5s ease-in-out infinite alternate;
  &.burst,
  &.pick {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.15);
  }
}
.flash {
  position: absolute;
  left: 0;
  top: 0;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 40px 10px rgba(255, 138, 61, 0.7);
  animation: ring 0.9s ease-out forwards;
  pointer-events: none;
}

// each spark: static position -> slow drift on x -> slow drift on y (different periods, so it wanders)
.pos {
  position: absolute;
  width: 0;
  height: 0;
}
.dx,
.dy {
  position: absolute;
  width: 0;
  height: 0;
  animation: drift var(--p) ease-in-out var(--d) infinite alternate;
}
.dx {
  --axis: x;
  animation-name: drift-x;
}
.dy {
  animation-name: drift-y;
}
// the pointer is over a spark: it holds still so it can be clicked
.pos:hover .dx,
.pos:hover .dy,
.pos.still .dx,
.pos.still .dy {
  animation-play-state: paused;
}
.tile {
  position: absolute;
  border: 0;
  padding: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  perspective: 600px;
  font-family: inherit;
  font-weight: 900;
  color: #fff;
  animation: tile-in 0.9s cubic-bezier(0.2, 1.1, 0.3, 1.2) both;
  &:disabled {
    cursor: default;
  }
  &.out {
    animation: tile-out 0.45s ease-in forwards;
  }
  &.troll.open {
    animation: none;
    transform: scale(1.35);
    transition: transform 0.5s cubic-bezier(0.2, 1.3, 0.3, 1.2);
    cursor: pointer;
  }
  .face {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    // an uneven, softly morphing outline so it reads as a spot of light rather than a perfect circle
    border-radius: 54% 46% 50% 50% / 48% 54% 46% 52%;
    backface-visibility: hidden;
    transition: transform 0.6s cubic-bezier(0.3, 0.9, 0.3, 1.2);
    animation: morph 7s ease-in-out infinite alternate;
  }
  .front {
    background: radial-gradient(circle closest-side, #fff 0%, #fff 20%, rgba(255, 238, 220, 0.92) 38%, rgba(255, 160, 90, 0.55) 58%, rgba(255, 106, 19, 0.2) 78%, rgba(255, 106, 19, 0) 100%);
    box-shadow: 0 0 40px 12px rgba(255, 138, 61, 0.45);
    animation: morph 7s ease-in-out infinite alternate, glow 1.4s ease-in-out infinite alternate;
  }
  &:not(:disabled):hover .front {
    box-shadow: 0 0 60px 22px rgba(255, 170, 100, 0.7);
  }
  .back {
    transform: rotateY(180deg);
    background: radial-gradient(circle closest-side, #ff9a55 0%, #ff6a13 46%, rgba(255, 106, 19, 0.8) 68%, rgba(255, 106, 19, 0.38) 100%);
    box-shadow: 0 0 38px 8px rgba(255, 106, 19, 0.38);
    text-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: inherit;
      -webkit-mask-image: radial-gradient(circle closest-side, #000 60%, transparent 100%);
      mask-image: radial-gradient(circle closest-side, #000 60%, transparent 100%);
    }
  }
  &.troll .back {
    background: radial-gradient(circle closest-side, #fff 0%, #fff 55%, rgba(255, 138, 61, 0.6) 80%, rgba(255, 106, 19, 0) 100%);
  }
  &.open {
    .front {
      transform: rotateY(-180deg);
    }
    .back {
      transform: rotateY(0deg);
    }
  }
}
.hint {
  position: absolute;
  left: 0;
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent-2);
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(8, 8, 10, 0.72);
  border: 1px solid rgba(255, 138, 61, 0.45);
  pointer-events: none;
}
@keyframes drift-x {
  from {
    transform: translateX(calc(var(--a) * -1));
  }
  to {
    transform: translateX(var(--a));
  }
}
@keyframes drift-y {
  from {
    transform: translateY(calc(var(--a) * -1));
  }
  to {
    transform: translateY(var(--a));
  }
}
@keyframes morph {
  0% {
    border-radius: 54% 46% 50% 50% / 48% 54% 46% 52%;
  }
  50% {
    border-radius: 47% 53% 55% 45% / 54% 46% 54% 46%;
  }
  100% {
    border-radius: 51% 49% 46% 54% / 46% 52% 48% 54%;
  }
}
@keyframes throb {
  from {
    filter: brightness(1);
  }
  to {
    filter: brightness(1.25);
  }
}
@keyframes glow {
  from {
    filter: brightness(0.92);
  }
  to {
    filter: brightness(1.12);
  }
}
@keyframes ring {
  from {
    transform: scale(1);
    opacity: 1;
  }
  to {
    transform: scale(60);
    opacity: 0;
  }
}
@keyframes tile-in {
  from {
    opacity: 0;
    transform: translate(calc(var(--fx) * -1), calc(var(--fy) * -1)) scale(0.05);
  }
  to {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
}
@keyframes tile-out {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.1);
  }
}
</style>
