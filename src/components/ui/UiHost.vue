<template>
  <div>
    <div class="toasts">
      <transition-group name="t" tag="div" class="toasts-in">
        <div v-for="t in ui.toasts" :key="t.id" class="toast" :class="t.type">
          <Icon :name="t.type === 'error' ? 'x' : 'check'" :size="16" />
          <span>{{ t.message }}</span>
        </div>
      </transition-group>
    </div>

    <div v-if="ui.dialog" class="c-back" @mousedown.self="ui.dialog.resolve(false)">
      <div class="c" role="alertdialog" aria-modal="true">
        <h3>{{ ui.dialog.title }}</h3>
        <p>{{ ui.dialog.message }}</p>
        <div class="c-actions">
          <button class="btn" @click="ui.dialog.resolve(false)">{{ ui.dialog.cancelText }}</button>
          <button
            ref="ok"
            class="btn"
            :class="ui.dialog.danger ? 'btn-danger' : 'btn-primary'"
            @click="ui.dialog.resolve(true)"
          >
            {{ ui.dialog.okText }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Icon from './Icon';
import { ui } from '@/helper/ui';

export default {
  name: 'UiHost',
  components: { Icon },
  data() {
    return { ui };
  },
  watch: {
    'ui.dialog'(d) {
      if (d) this.$nextTick(() => this.$refs.ok && this.$refs.ok.focus());
    }
  },
  mounted() {
    // capture phase: Esc closes the confirm dialog before the modal underneath
    window.addEventListener('keydown', this.onKey, true);
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKey, true);
  },
  methods: {
    onKey(e) {
      if (!ui.dialog) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        ui.dialog.resolve(false);
      }
    }
  }
};
</script>

<style scoped lang="scss">
.toasts {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 28px;
  z-index: 100;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.toasts-in {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.toast {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: min(560px, 92vw);
  padding: 12px 18px;
  border-radius: 14px;
  background: rgba(24, 24, 28, 0.96);
  border: 1px solid var(--line-2);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
  font-size: 14px;
  font-weight: 600;
  svg {
    color: var(--accent-2);
  }
  &.error {
    border-color: rgba(255, 120, 100, 0.5);
    svg {
      color: #ff8d7e;
    }
  }
}
.t-enter-active,
.t-leave-active {
  transition: all 0.3s;
}
.t-enter,
.t-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

.c-back {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(4, 4, 6, 0.66);
  backdrop-filter: blur(6px);
}
.c {
  width: min(440px, 100%);
  padding: 26px;
  border-radius: 20px;
  background: #18181c;
  border: 1px solid var(--line-2);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
  h3 {
    font-size: 18px;
    font-weight: 800;
  }
  p {
    margin-top: 10px;
    color: var(--muted);
    line-height: 1.6;
    font-size: 14px;
  }
}
.c-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 22px;
}
</style>
