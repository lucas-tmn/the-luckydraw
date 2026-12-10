<template>
  <div class="m-back" @mousedown.self="$emit('close')">
    <div class="m" :style="{ maxWidth: width + 'px' }" role="dialog" aria-modal="true">
      <header class="m-head">
        <div class="m-title">
          <span v-if="icon" class="m-ico"><Icon :name="icon" :size="18" /></span>
          {{ title }}
        </div>
        <button class="m-x" :title="$t('closeEsc')" @click="$emit('close')"><Icon name="x" :size="18" /></button>
      </header>
      <div class="m-body"><slot /></div>
      <footer v-if="$slots.footer" class="m-foot"><slot name="footer" /></footer>
    </div>
  </div>
</template>

<script>
import Icon from './Icon';

export default {
  name: 'Modal',
  components: { Icon },
  props: {
    title: String,
    icon: String,
    width: { type: Number, default: 720 }
  },
  mounted() {
    window.addEventListener('keydown', this.onKey);
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKey);
  },
  methods: {
    onKey(e) {
      if (e.key === 'Escape') this.$emit('close');
    }
  }
};
</script>

<style scoped lang="scss">
.m-back {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(4, 4, 6, 0.72);
  backdrop-filter: blur(8px);
  animation: fade 0.2s ease-out;
}
.m {
  width: 100%;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  background: linear-gradient(180deg, #1b1b20 0%, #121215 100%);
  border: 1px solid var(--line-2);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 106, 19, 0.08), 0 -1px 0 rgba(255, 138, 61, 0.5) inset;
  animation: pop 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  overflow: hidden;
}
.m-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--line);
}
.m-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.01em;
}
.m-ico {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--grad);
  box-shadow: 0 6px 18px rgba(255, 106, 19, 0.4);
}
.m-x {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 0;
  background: transparent;
  color: var(--muted);
  transition: background 0.2s, color 0.2s;
  &:hover {
    background: var(--glass-2);
    color: #fff;
  }
}
.m-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 22px;
}
.m-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 22px;
  border-top: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.2);
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@keyframes pop {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.96);
  }
}
</style>
