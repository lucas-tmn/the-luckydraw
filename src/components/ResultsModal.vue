<template>
  <Modal :title="$t('resultsTitle')" icon="award" :width="900" @close="$emit('close')">
    <div v-if="!total" class="none">
      <Icon name="award" :size="34" />
      <p>{{ $t('noResults') }}</p>
    </div>

    <section v-for="g in groups" :key="g.prize.id" class="grp" :class="{ empty: !g.items.length }">
      <header>
        <div class="th"><Icon name="gift" :size="20" /></div>
        <div class="gt">
          <b>{{ g.prize.name || $t('unnamedPrize') }}</b>
          <span v-if="g.prize.gift">{{ g.prize.gift }}</span>
        </div>
        <span class="cnt">{{ g.items.length }}/{{ g.prize.quantity }}</span>
      </header>

      <div v-if="g.items.length" class="chips">
        <button v-for="it in g.items" :key="it.no" class="chip" :title="$t('clickRemove')" @click="remove(it, g.prize)">
          <span class="av">{{ it.no }}</span>
          <span class="nm">{{ it.name || $t('no', { n: it.no }) }}</span>
          <span class="x"><Icon name="x" :size="13" /></span>
        </button>
      </div>
      <p v-else class="none-line">{{ $t('notDrawn') }}</p>
    </section>

    <template #footer>
      <span class="tip">{{ $t('resultsTip') }}</span>
      <button class="btn" :disabled="!total" @click="exportCsv"><Icon name="download" :size="16" /> {{ $t('exportCsv') }}</button>
      <button class="btn btn-primary" @click="$emit('close')">{{ $t('close') }}</button>
    </template>
  </Modal>
</template>


<script>
import Modal from './ui/Modal';
import Icon from './ui/Icon';
import { state, nameOf, codeOf, removeWinner } from '@/helper/store';
import { t } from '@/helper/i18n';
import { confirmDialog, toast } from '@/helper/ui';
import { downloadCsv } from '@/helper/csv';

export default {
  name: 'ResultsModal',
  components: { Modal, Icon },
  computed: {
    total() {
      return state.winners.length;
    },
    groups() {
      return state.prizes.map(prize => ({
        prize,
        items: state.winners.filter(w => w.prizeId === prize.id).map(w => ({ no: w.no, at: w.at, code: codeOf(w.no), name: nameOf(w.no) }))
      }));
    }
  },
  methods: {
    async remove(it, prize) {
      const ok = await confirmDialog({
        title: t('removeTitle'),
        message: t('removeMsg', { who: it.name || t('no', { n: it.no }), prize: prize.name }),
        okText: t('remove'),
        danger: true
      });
      if (ok) {
        removeWinner(it.no, prize.id);
        toast(t('removed'));
      }
    },
    exportCsv() {
      const rows = [t('csvHead').split(',')];
      this.groups.forEach(g =>
        g.items.forEach(it =>
          rows.push([g.prize.name, g.prize.gift, it.no, it.code, it.name, new Date(it.at).toLocaleString()])
        )
      );
      downloadCsv('lucky-draw-results.csv', rows);
    }
  }
};
</script>

<style scoped lang="scss">
.none {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px 0 34px;
  color: var(--muted);
}
.grp {
  margin-bottom: 14px;
  padding: 14px 16px 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  &.empty {
    opacity: 0.6;
  }
  header {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 12px;
  }
}
.th {
  flex: none;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  overflow: hidden;
  background: radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04));
  color: var(--accent-3);
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}
.gt {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  b {
    font-size: 16px;
    font-weight: 800;
  }
  span {
    font-size: 12.5px;
    color: var(--muted);
  }
}
.cnt {
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 106, 19, 0.16);
  border: 1px solid rgba(255, 138, 61, 0.45);
  color: var(--accent-3);
  font-size: 12.5px;
  font-weight: 800;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 14px 5px 5px;
  border-radius: 999px;
  border: 1px solid var(--line-2);
  background: rgba(255, 255, 255, 0.07);
  font-weight: 700;
  font-size: 13.5px;
  transition: background 0.2s, border-color 0.2s;
  .av {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--grad);
    font-size: 12px;
    font-weight: 800;
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
  .no {
    color: var(--dim);
    font-size: 12px;
  }
  .x {
    display: none;
    place-items: center;
    width: 20px;
    height: 20px;
    margin-left: 2px;
    border-radius: 50%;
    background: #d62e1f;
  }
  &:hover {
    border-color: rgba(255, 120, 100, 0.7);
    background: rgba(255, 90, 70, 0.12);
    .x {
      display: grid;
    }
  }
}
.none-line {
  font-size: 13px;
  color: var(--dim);
}
.tip {
  margin-right: auto;
  font-size: 12.5px;
  color: var(--dim);
}
</style>
