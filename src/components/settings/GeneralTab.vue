<template>
  <div class="form">
    <div class="two">
      <div class="field">
        <label>{{ $t('eventTitle') }}</label>
        <input v-model="c.title" class="input" maxlength="60" placeholder="My event" />
      </div>
      <div class="field">
        <label>{{ $t('eventSub') }}</label>
        <input v-model="c.subtitle" class="input" maxlength="60" placeholder="Lucky Draw" />
      </div>
    </div>

    <div class="field">
      <label>{{ $t('spinTime') }}</label>
      <div class="range">
        <input v-model.number="c.spinSeconds" type="range" min="0" max="30" step="1" />
        <b>{{ c.spinSeconds ? $t('seconds', { n: c.spinSeconds }) : $t('manual') }}</b>
      </div>
      <div class="hint">{{ $t('spinHint') }}</div>
    </div>

    <div class="field">
      <label>{{ $t('specialTime') }}</label>
      <div class="range">
        <input v-model.number="c.specialSeconds" type="range" min="0" max="30" step="1" />
        <b>{{ c.specialSeconds ? $t('seconds', { n: c.specialSeconds }) : $t('manual') }}</b>
      </div>
      <div class="hint">{{ $t('specialTimeHint') }}</div>
    </div>

    <div class="field">
      <label>{{ $t('volumes') }}</label>
      <div v-for="v in vols" :key="v.k" class="vrow">
        <span class="vl">{{ $t(v.label) }}</span>
        <div class="range">
          <input v-model.number="vv[v.k]" type="range" min="0" max="100" step="5" @input="setVol(v.k)" @change="preview(v.k)" />
          <b>{{ vv[v.k] }}%</b>
        </div>
      </div>
      <div class="hint">{{ $t('volumesHint') }}</div>
    </div>
  </div>
</template>

<script>
import { state } from '@/helper/store';
import { sound } from '@/helper/sound';

export default {
  name: 'GeneralTab',
  data() {
    return {
      vols: [
        { k: 'music', label: 'volMusic' },
        { k: 'fx', label: 'volFx' },
        { k: 'win', label: 'volWin' }
      ],
      vv: { music: sound.getVolume('music'), fx: sound.getVolume('fx'), win: sound.getVolume('win') }
    };
  },
  methods: {
    setVol(k) {
      sound.setVolume(k, this.vv[k]);
    },
    preview(k) {
      sound.preview(k);
    }
  },
  computed: {
    c() {
      return state.config;
    }
  }
};
</script>

<style scoped lang="scss">
.form {
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
}
.vrow {
  display: grid;
  grid-template-columns: 150px 1fr;
  align-items: center;
  gap: 12px;
  .vl {
    font-size: 13px;
    color: var(--muted);
  }
}
.range {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 42px;
  b {
    flex: none;
    min-width: 76px;
    text-align: right;
    font-size: 14px;
    color: var(--accent-2);
  }
}
@media (max-width: 720px) {
  .two {
    grid-template-columns: 1fr;
  }
}
</style>
