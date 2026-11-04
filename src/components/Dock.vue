<template>
  <div class="dock" :class="'ph-' + phase">
    <!-- countdown bar while spinning -->
    <div v-if="phase === 'spinning' && spinSeconds > 0" class="timer"><i :style="{ transform: 'scaleX(' + (1 - progress) + ')' }"></i></div>

    <div class="col left"><slot name="status" /></div>

    <div class="col mid">
      <button class="cta" :class="{ stop: phase === 'spinning' }" :disabled="ctaDisabled" @click="$emit(phase === 'spinning' ? 'stop' : 'start')">
        <span class="glow"></span>
        <span class="in">
          <Icon :name="phase === 'spinning' ? 'stop' : 'play'" :size="16" />
          <span class="txt">{{ ctaText }}</span>
          <span v-if="phase === 'spinning' && spinSeconds > 0" class="secs">{{ secondsLeft }}s</span>
        </span>
      </button>
    </div>

    <span class="keyhint"><kbd>Space</kbd> {{ $t(phase === 'spinning' ? 'hintStop' : phase === 'reveal' ? 'hintNext' : 'hintStart') }}</span>

    <div class="col right">
      <label class="switch" :title="$t('allinTip')">
        <input type="checkbox" :checked="allin" :disabled="busy" @change="$emit('update:allin', $event.target.checked)" />
        <span class="track"></span>
        <span>{{ $t('allin') }}</span>
      </label>
    </div>
  </div>
</template>

<script>
import Icon from './ui/Icon';
import { t } from '@/helper/i18n';

export default {
  name: 'Dock',
  components: { Icon },
  props: {
    phase: String,
    progress: Number,
    secondsLeft: Number,
    spinSeconds: Number,
    remaining: Number,
    hasPrize: Boolean,
    allin: Boolean
  },
  computed: {
    busy() {
      return this.phase !== 'idle';
    },
    ctaDisabled() {
      if (this.phase === 'slowing') return true;
      if (this.phase === 'idle') return !this.hasPrize || this.remaining <= 0;
      return false;
    },
    ctaText() {
      if (this.phase === 'spinning') return t('ctaStop');
      if (this.phase === 'slowing') return t('ctaPicking');
      if (!this.hasPrize) return t('ctaNoPrize');
      if (this.remaining <= 0) return t('ctaOutPrize');
      return t('ctaStart');
    }
  }
};
</script>

<style scoped lang="scss">
.dock {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 24px;
  width: min(800px, 100%);
  margin: 0 auto -34px;
  padding: 10px 16px 26px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid var(--line);
  backdrop-filter: blur(10px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}
.timer {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.1);
  i {
    display: block;
    height: 100%;
    transform-origin: left;
    background: var(--grad);
    box-shadow: 0 0 16px var(--accent);
    transition: transform 0.12s linear;
  }
}
.col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  &.mid {
    align-items: center;
  }
  &.right {
    align-items: flex-end;
    padding-left: 12px;
  }
}
.keyhint {
  position: absolute;
  left: 50%;
  bottom: 7px;
  transform: translateX(-50%);
  font-size: 10.5px;
  color: var(--dim);
  white-space: nowrap;
}
.right .switch {
  text-align: left;
  line-height: 1.3;
  font-size: 12px;
  white-space: nowrap;
  gap: 8px;
  .track {
    transform: scale(0.82);
    transform-origin: left center;
    margin-right: -6px;
  }
}

.cta {
  position: relative;
  min-width: 200px;
  height: 46px;
  padding: 0;
  border: 0;
  border-radius: 14px;
  background: transparent;
  color: #fff;
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 13.5px;
  isolation: isolate;
  transition: transform 0.15s;

  .glow {
    position: absolute;
    inset: -2px;
    z-index: -2;
    border-radius: 16px;
    background: conic-gradient(from 0deg, #7c3aed, #e3d4ff, #7c3aed, #6d28d9, #7c3aed);
    filter: blur(7px);
    opacity: 0.4;
    animation: spin 3.2s linear infinite;
  }
  .in {
    position: absolute;
    inset: 0;
    z-index: -1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    border-radius: 14px;
    background: var(--grad);
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.45) inset;
  }
  &:hover:not([disabled]) {
    transform: translateY(-2px) scale(1.02);
  }
  &:active:not([disabled]) {
    transform: translateY(1px) scale(0.99);
  }
  &[disabled] {
    cursor: not-allowed;
    .glow {
      opacity: 0.12;
      animation: none;
    }
    .in {
      background: linear-gradient(135deg, #4a3b32, #2f2824);
      color: rgba(255, 255, 255, 0.6);
    }
  }
  &.stop {
    .glow {
      background: conic-gradient(from 0deg, #ffffff, #9b5cff, #ffffff, #7c3aed, #ffffff);
      animation-duration: 1.2s;
    }
    .in {
      background: linear-gradient(135deg, #1b1b1f, #2b2b31);
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85) inset;
    }
  }
  .secs {
    min-width: 38px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    font-size: 11.5px;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1100px) {
  .dock {
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 12px;
  }
  .col.left,
  .col.right {
    align-items: center;
  }
}
</style>
