<template>
  <Modal :title="$t('settings')" icon="sliders" :width="860" @close="$emit('close')">
    <nav class="tabs">
      <button v-for="t in tabs" :key="t.key" :class="{ on: cur === t.key }" @click="cur = t.key">
        <Icon :name="t.icon" :size="16" /> {{ t.label }}
      </button>
    </nav>
    <div class="pane">
      <GeneralTab v-if="cur === 'general'" />
      <PrizesTab v-else-if="cur === 'prizes'" ref="prizes" />
      <PeopleTab v-else-if="cur === 'people'" ref="people" />
      <DataTab v-else />
    </div>
    <template #footer>
      <span class="auto"><Icon name="check" :size="14" /> {{ $t('autoSaved') }}</span>
      <div class="fr">
        <button v-if="cur === 'prizes'" class="btn" @click="$refs.prizes.add()"><Icon name="plus" :size="16" /> {{ $t('addPrize') }}</button>
        <template v-if="cur === 'people'">
          <label class="sz">
            <span>{{ $t('sampleSize') }}</span>
            <input v-model.number="size" class="input" type="number" min="1" max="1000" />
          </label>
          <button class="btn" @click="fillSample"><Icon name="sparkle" :size="15" /> {{ $t('fillSample') }}</button>
        </template>
        <button v-if="cur !== 'data'" class="btn btn-primary" @click="$emit('close')">{{ $t('done') }}</button>
      </div>
    </template>
  </Modal>
</template>

<script>
import Modal from './ui/Modal';
import Icon from './ui/Icon';
import GeneralTab from './settings/GeneralTab';
import PrizesTab from './settings/PrizesTab';
import PeopleTab from './settings/PeopleTab';
import DataTab from './settings/DataTab';
import { state } from '@/helper/store';
import { t } from '@/helper/i18n';

export default {
  name: 'SettingsModal',
  components: { Modal, Icon, GeneralTab, PrizesTab, PeopleTab, DataTab },
  props: { tab: { type: String, default: 'prizes' } },
  data() {
    return {
      cur: this.tab,
      size: 50,
      state
    };
  },
  computed: {
    tabs() {
      return [
        { key: 'prizes', label: t('tabPrizes'), icon: 'gift' },
        { key: 'people', label: t('tabPeople'), icon: 'users' },
        { key: 'general', label: t('tabGeneral'), icon: 'sliders' },
        { key: 'data', label: t('tabData'), icon: 'reset' }
      ];
    }
  },
  methods: {
    fillSample() {
      const n = Math.max(1, Math.min(1000, Math.floor(Number(this.size)) || 50));
      this.size = n;
      this.$refs.people.fill(n);
    }
  }
};
</script>

<style scoped lang="scss">
.fr {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sz {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--muted);
  .input {
    width: 76px;
    height: 38px;
    text-align: center;
    font-weight: 700;
  }
}
.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 22px;
  padding: 5px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--line);
  button {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 40px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--muted);
    font-weight: 700;
    font-size: 13.5px;
    transition: background 0.2s, color 0.2s;
    &:hover:not(.on) {
      color: #fff;
      background: rgba(255, 255, 255, 0.07);
    }
    &.on {
      color: #fff;
      background: var(--grad);
      box-shadow: 0 6px 18px rgba(255, 106, 19, 0.35);
    }
  }
}
.auto {
  margin-right: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--dim);
  svg {
    color: var(--accent-2);
  }
}
@media (max-width: 720px) {
  .tabs button {
    font-size: 12px;
    gap: 4px;
  }
}
</style>
