<template>
  <transition name="rv">
    <div v-if="show" class="rv" @click.self="$emit('close')">
      <canvas ref="confetti" class="confetti"></canvas>
      <div class="burst"></div>

      <div class="inner" :class="size">
        <div class="eyebrow"><Icon name="sparkle" :size="18" /> {{ $t('congrats') }} <Icon name="sparkle" :size="18" /></div>
        <h2 class="title">{{ heading }}</h2>
        <div v-if="prize" class="lucky">{{ winners.length > 1 ? $t('luckyMany') : $t('luckyOne') }}</div>

        <div v-if="prize && prize.gift" class="gift noimg">
          <div class="gift-txt"><small>{{ $t('gift') }}</small>{{ prize.gift }}</div>
        </div>

        <div class="grp">
        <div class="cards">
          <div v-for="(w, i) in winners" :key="w.no" class="card" :style="{ '--i': i }">
            <div class="shine"></div>
            <div class="avatar"><span>{{ w.no }}</span></div>
            <div class="nm" :style="{ fontSize: nameSize(w.name) }">{{ w.name || $t('no', { n: w.no }) }}</div>
            <div v-if="w.name" class="no">{{ $t('no', { n: w.no }) }}</div>
          </div>
        </div>

        <button class="btn btn-primary next" @click="$emit('close')">{{ $t('cont') }} <kbd>Space</kbd></button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import Icon from './ui/Icon';
import { t } from '@/helper/i18n';
import { createConfetti } from '@/helper/confetti';

export default {
  name: 'RevealOverlay',
  components: { Icon },
  props: {
    show: Boolean,
    prize: Object,
    winners: { type: Array, default: () => [] }
  },
  computed: {
    heading() {
      if (this.prize) return this.prize.name;
      return this.winners.length > 1 ? t('luckyMany') : t('luckyOne');
    },
    size() {
      const n = this.winners.length;
      return n <= 3 ? 'lg' : n <= 8 ? 'md' : 'sm';
    }
  },
  watch: {
    show(v) {
      if (v) {
        this.$nextTick(() => {
          if (!this.$refs.confetti) return;
          this.cf = createConfetti(this.$refs.confetti);
          this.cf.fire();
          this.t2 = setTimeout(() => this.cf && this.cf.fire(), 4200);
        });
      } else {
        clearTimeout(this.t2);
        if (this.cf) this.cf.clear();
      }
    }
  },
  beforeDestroy() {
    clearTimeout(this.t2);
    if (this.cf) this.cf.clear();
  },
  methods: {
    nameSize(name) {
      const len = (name || '').length;
      const k = this.size === 'lg' ? 1 : this.size === 'md' ? 0.78 : 0.62;
      const base = len <= 8 ? 30 : len <= 14 ? 24 : len <= 22 ? 19 : 16;
      return Math.round(base * k * 1.15) + 'px';
    }
  }
};
</script>

<style scoped lang="scss">
.rv {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 24px;
  background: radial-gradient(ellipse at 50% 45%, rgba(40, 18, 6, 0.86) 0%, rgba(4, 4, 6, 0.95) 70%);
  backdrop-filter: blur(6px);
}
.confetti {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}
.burst {
  position: absolute;
  left: 50%;
  top: 46%;
  width: 150vmax;
  height: 150vmax;
  margin: -75vmax 0 0 -75vmax;
  background: repeating-conic-gradient(from 0deg, rgba(155, 92, 255, 0.14) 0deg 6deg, transparent 6deg 18deg);
  -webkit-mask: radial-gradient(circle, #000 0%, transparent 38%);
  mask: radial-gradient(circle, #000 0%, transparent 38%);
  animation: spin 40s linear infinite;
  pointer-events: none;
}
.inner {
  position: relative;
  z-index: 2;
  width: min(1200px, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(10px, 2.2vh, 22px);
  text-align: center;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 22px;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.4em;
  font-size: clamp(12px, 1.5vh, 15px);
  color: #fff;
  background: rgba(124, 58, 237, 0.18);
  border: 1px solid rgba(155, 92, 255, 0.6);
  box-shadow: 0 0 30px rgba(124, 58, 237, 0.35);
  svg {
    color: var(--accent-2);
  }
  animation: drop 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
}
.title {
  font-size: clamp(36px, 8.5vh, 84px);
  line-height: 1.05;
  font-weight: 900;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  background: linear-gradient(100deg, #fff 0%, #e3d4ff 30%, #9b5cff 50%, #e3d4ff 70%, #fff 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 6px 30px rgba(124, 58, 237, 0.55));
  animation: drop 0.7s 0.1s cubic-bezier(0.2, 0.9, 0.3, 1.3) both, shimmer 3.5s linear infinite;
}
.lucky {
  margin-top: -6px;
  font-size: clamp(13px, 2vh, 20px);
  font-weight: 800;
  letter-spacing: 0.4em;
  text-transform: uppercase;
  color: var(--accent-2);
  animation: drop 0.7s 0.2s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
}
.gift {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 10px 24px 10px 10px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid var(--line-2);
  animation: drop 0.7s 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
  &.noimg {
    padding: 14px 30px;
  }
}
.gift-img {
  width: clamp(80px, 15vh, 150px);
  height: clamp(64px, 12vh, 120px);
  border-radius: 14px;
  background: radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.05));
  display: grid;
  place-items: center;
  overflow: hidden;
  img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
}
.gift-txt {
  text-align: left;
  font-size: clamp(16px, 2.6vh, 26px);
  font-weight: 800;
  line-height: 1.3;
  max-width: 460px;
  small {
    display: block;
    margin-bottom: 4px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--accent-2);
  }
}
.grp {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: fit-content;
  max-width: 100%;
}
.cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: clamp(10px, 1.8vh, 18px);
  max-height: 46vh;
  overflow-y: auto;
  padding: 8px 6px;
}
.card {
  --w: 230px;
  --av: 92px;
  position: relative;
  width: var(--w);
  padding: 20px 14px 16px;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffffff 0%, #f3ecff 100%);
  color: #17171b;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5), 0 0 0 3px rgba(155, 92, 255, 0.9), 0 0 50px rgba(124, 58, 237, 0.5);
  overflow: hidden;
  opacity: 0;
  animation: card-in 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  animation-delay: calc(0.45s + var(--i) * 0.22s);

  .shine {
    position: absolute;
    inset: 0;
    background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.85) 50%, transparent 65%);
    transform: translateX(-120%);
    animation: shine 1.4s ease-out both;
    animation-delay: calc(1s + var(--i) * 0.22s);
  }
  .avatar {
    display: grid;
    place-items: center;
    width: var(--av);
    height: var(--av);
    margin: 0 auto 12px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--grad);
    color: #fff;
    font-weight: 900;
    font-size: calc(var(--av) * 0.38);
    box-shadow: 0 8px 24px rgba(124, 58, 237, 0.5);
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
  .nm {
    font-weight: 900;
    line-height: 1.2;
    word-break: break-word;
  }
  .no {
    margin-top: 6px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent-d);
  }
}
.lg .card {
  --w: 280px;
  --av: 112px;
}
.md .card {
  --w: 200px;
  --av: 76px;
  padding: 16px 12px 14px;
}
.sm .card {
  --w: 158px;
  --av: 56px;
  padding: 12px 10px 12px;
  border-radius: 16px;
}
.next {
  margin: 4px 6px 0;
  height: 48px;
  padding: 0 28px;
  justify-content: center;
  font-size: 15px;
  animation: drop 0.7s 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
  kbd {
    background: rgba(0, 0, 0, 0.25);
    border-color: rgba(255, 255, 255, 0.3);
    color: #fff;
  }
}

.rv-enter-active {
  transition: opacity 0.4s;
}
.rv-leave-active {
  transition: opacity 0.25s;
}
.rv-enter,
.rv-leave-to {
  opacity: 0;
}
@keyframes drop {
  from {
    opacity: 0;
    transform: translateY(-26px) scale(0.9);
  }
}
@keyframes card-in {
  0% {
    opacity: 0;
    transform: translateY(60px) scale(0.7) rotate(-4deg);
  }
  100% {
    opacity: 1;
    transform: none;
  }
}
@keyframes shine {
  to {
    transform: translateX(120%);
  }
}
@keyframes shimmer {
  to {
    background-position: -250% 0;
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
