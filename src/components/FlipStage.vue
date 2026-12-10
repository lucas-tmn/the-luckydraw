<template>
  <div v-if="show" class="fs" :style="boxStyle">
    <!-- 1. the winning spark grows to the size of the sphere -->
    <div class="orb" :class="stage" :style="orbStyle"></div>
    <div v-if="stage === 'burst' || stage === 'pick'" class="flash"></div>

    <!-- 2. it bursts into one smaller spark per character of the code -->
    <div v-if="stage === 'burst' || stage === 'pick'" class="row" :style="{ gap: gap + 'px' }">
      <button
        v-for="(t, i) in tiles"
        :key="i"
        class="tile"
        :class="[t.state, { out: out }]"
        :style="tileStyle(i)"
        :disabled="stage !== 'pick' || t.state !== 'closed'"
        @click="flip(i)"
      >
        <span class="face front"></span>
        <span class="face back">{{ t.ch }}</span>
      </button>
      <!-- the last tile that gets clicked turns into the troll face -->
      <button v-if="troll >= 0" class="tile troll-hit" :class="{ out: out }" :style="trollStyle" @click="finish">
        <span class="face troll"><img :src="trollImg" alt="" /></span>
      </button>
    </div>

    <div v-if="stage === 'pick'" class="hint" :style="{ top: Math.round(D / 2 + 34) + 'px' }">
      <span v-if="troll < 0">{{ $t('flipHint') }} · {{ opened }}/{{ tiles.length }}</span>
      <span v-else>{{ $t('trollHint') }}</span>
      <span v-if="items.length > 1" class="multi"> · {{ idx + 1 }}/{{ items.length }}</span>
    </div>
  </div>
</template>

<script>
import trollImg from '@/assets/troll.png';
import { sound } from '@/helper/sound';

export default {
  name: 'FlipStage',
  props: {
    show: Boolean,
    /** [{ no, code, name }] winners, one after another */
    items: { type: Array, default: () => [] },
    /** () => { cx, cy, R, w } of the sphere on screen */
    getArea: { type: Function, default: null }
  },
  data() {
    return { idx: 0, stage: 'grow', tiles: [], troll: -1, opened: 0, area: { cx: 0, cy: 0, R: 200, w: 600 }, out: false, trollImg, grown: false };
  },
  computed: {
    boxStyle() {
      return { left: this.area.cx + 'px', top: this.area.cy + 'px' };
    },
    D() {
      const n = Math.max(1, this.tiles.length);
      const a = this.area;
      const maxW = Math.max(240, Math.min(a.w * 0.94, a.R * 2.5));
      return Math.round(Math.min(a.R * 0.6, (maxW + 0.0) / (n * 1.25 - 0.25)));
    },
    gap() {
      return Math.round(this.D * 0.25);
    },
    orbStyle() {
      const R = this.area.R;
      const d = this.stage === 'grow' && !this.grown ? R * 0.34 : R * 2;
      return { width: d + 'px', height: d + 'px' };
    },
    trollStyle() {
      const t = this.tiles.length ? this.tiles[this.troll] : null;
      return t ? { width: this.D + 'px', height: this.D + 'px', left: this.tileX(this.troll) + 'px' } : {};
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
    begin(i) {
      this.reset();
      this.idx = i;
      this.measure();
      const it = this.items[i] || { code: '' };
      const chars = Array.from(String(it.code || ''));
      this.tiles = chars.map(ch => ({ ch, state: 'closed' }));
      this.troll = -1;
      this.opened = 0;
      this.out = false;
      this.stage = 'grow';
      this.grown = false;
      sound.grow();
      // next frame: start the growth transition
      this.t1 = setTimeout(() => (this.grown = true), 60);
      this.t2 = setTimeout(() => {
        this.stage = 'burst';
        sound.burst();
        this.t3 = setTimeout(() => (this.stage = 'pick'), 900);
      }, 1700);
    },
    /** x offset of tile i from the centre of the row */
    tileX(i) {
      const n = this.tiles.length;
      return (i - (n - 1) / 2) * (this.D + this.gap) - this.D / 2;
    },
    tileStyle(i) {
      return {
        width: this.D + 'px',
        height: this.D + 'px',
        left: this.tileX(i) + 'px',
        fontSize: Math.round(this.D * 0.55) + 'px',
        animationDelay: i * 70 + 'ms',
        '--fx': this.tileX(i) + this.D / 2 + 'px'
      };
    },
    flip(i) {
      if (this.stage !== 'pick') return;
      const t = this.tiles[i];
      if (t.state !== 'closed') return;
      const last = this.opened === this.tiles.length - 1;
      this.opened++;
      if (last) {
        // the last spark does not show its digit: it shows the troll face
        this.troll = i;
        t.state = 'gone';
        sound.troll();
      } else {
        t.state = 'open';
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
  background: radial-gradient(circle, #fff 0%, #fff 14%, rgba(255, 244, 232, 0.95) 28%, rgba(255, 160, 90, 0.75) 52%, rgba(255, 106, 19, 0.35) 72%, rgba(255, 106, 19, 0) 100%);
  box-shadow: 0 0 80px 20px rgba(255, 138, 61, 0.55);
  transition: width 1.6s cubic-bezier(0.55, 0, 0.25, 1), height 1.6s cubic-bezier(0.55, 0, 0.25, 1), opacity 0.5s, transform 0.5s;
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
.row {
  position: absolute;
  left: 0;
  top: 0;
}
.tile {
  position: absolute;
  top: 0;
  border: 0;
  padding: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  perspective: 600px;
  font-family: inherit;
  font-weight: 900;
  color: #fff;
  transform: translateY(-50%);
  animation: tile-in 0.75s cubic-bezier(0.2, 1.1, 0.3, 1.2) both;
  &:disabled {
    cursor: default;
  }
  &.out {
    animation: tile-out 0.4s ease-in forwards;
  }
  &.gone {
    animation: tile-gone 0.2s ease-out forwards;
    pointer-events: none;
  }
  .face {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    backface-visibility: hidden;
    transition: transform 0.6s cubic-bezier(0.3, 0.9, 0.3, 1.2);
  }
  .front {
    background: radial-gradient(circle, #fff 0%, #fff 22%, rgba(255, 230, 205, 0.95) 46%, rgba(255, 138, 61, 0.65) 74%, rgba(255, 106, 19, 0.2) 100%);
    box-shadow: 0 0 34px 8px rgba(255, 138, 61, 0.65);
    animation: glow 1.4s ease-in-out infinite alternate;
  }
  &:not(:disabled):hover .front {
    box-shadow: 0 0 50px 16px rgba(255, 170, 100, 0.95);
    transform: scale(1.08);
  }
  .back {
    transform: rotateY(180deg);
    background: linear-gradient(145deg, #ff9a55, #ff6a13 55%, #e5560a);
    box-shadow: 0 0 34px 6px rgba(255, 106, 19, 0.6), inset 0 0 0 3px rgba(255, 255, 255, 0.85);
    text-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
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
.tile.troll-hit {
  cursor: pointer;
  animation: troll-in 0.55s cubic-bezier(0.2, 1.2, 0.3, 1.2) forwards;
  &.out {
    animation: troll-out 0.45s ease-in forwards;
  }
  .troll {
    background: #fff;
    overflow: hidden;
    box-shadow: 0 0 40px 10px rgba(255, 138, 61, 0.8), inset 0 0 0 4px #ff6a13;
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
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
@keyframes troll-in {
  from {
    opacity: 0;
    transform: translateY(-50%) scale(0.2) rotate(-25deg);
  }
  to {
    opacity: 1;
    transform: translateY(-50%) scale(1.3) rotate(0);
  }
}
@keyframes tile-in {
  from {
    opacity: 0;
    transform: translate(calc(var(--fx, 0px) * -1), -50%) scale(0.05);
  }
  to {
    opacity: 1;
    transform: translateY(-50%) scale(1);
  }
}
@keyframes tile-out {
  to {
    opacity: 0;
    transform: translateY(-50%) scale(0.05);
  }
}
@keyframes tile-gone {
  from {
    opacity: 1;
    transform: translateY(-50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-50%) scale(0.3);
  }
}
@keyframes troll-out {
  from {
    opacity: 1;
    transform: translateY(-50%) scale(1.3);
  }
  to {
    opacity: 0;
    transform: translateY(-50%) scale(2.2);
  }
}
</style>
