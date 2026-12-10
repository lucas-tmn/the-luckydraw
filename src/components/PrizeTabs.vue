<template>
  <div class="pt">
    <!-- Vertical tabs attached to the left edge of the frame; the last "+" tab adds a prize -->
    <nav class="tabs" role="tablist">
      <button
        v-for="p in prizes"
        :key="p.id"
        class="tab"
        role="tab"
        :class="{ on: p.id === selectedId }"
        :aria-selected="p.id === selectedId"
        :disabled="locked"
        :title="$t('renameTip')"
        @click="$emit('select', p.id)"
        @dblclick="startEdit(p)"
      >
        <input
          v-if="editing === p.id"
          ref="edit"
          v-model="p.name"
          class="ed"
          maxlength="40"
          @click.stop
          @keyup.enter="editing = ''"
          @keyup.esc="editing = ''"
          @blur="editing = ''"
        />
        <template v-else>
          <span class="nm"><Icon v-if="p.special" name="star" :size="10" class="sx" /> {{ p.name || $t('unnamedPrize') }}</span>
          <span class="bd">{{ won(p) }}/{{ p.quantity }}</span>
        </template>
      </button>
      <button class="tab add" :disabled="locked" :title="$t('newPrize')" @click="addNew">
        <Icon name="plus" :size="16" /> <span class="nm">{{ $t('newPrize') }}</span>
      </button>
    </nav>

    <aside class="panel">
      <div v-if="!cur" class="empty">{{ $t('noPrizes') }}</div>

      <template v-else>
        <div v-if="cur.gift" class="gift"><small>{{ $t('gift') }}</small>{{ cur.gift }}</div>

        <div class="title"><Icon name="award" :size="16" /> {{ $t('winners') }}</div>
        <div class="scroll">
          <p v-if="!items.length" class="empty sm">
            {{ $t('noWinnersFor', { name: cur.name }) }}<br /><span v-html="$t('pressStart')"></span>
          </p>
          <transition-group v-else name="w" tag="ul" class="list">
            <li v-for="it in items" :key="it.key" class="row">
              <div class="av">{{ it.no }}</div>
              <div class="nm">{{ it.name || $t('no', { n: it.no }) }}</div>
            </li>
          </transition-group>
        </div>

        <div class="foot">
          <button class="btn btn-sm rst" :disabled="locked || !won(cur)" @click="doReset"><Icon name="reset" :size="14" /> {{ $t('reset') }}</button>
          <button class="btn btn-sm btn-icon" :disabled="locked" :title="$t('addOne')" @click="doAdd"><Icon name="plus" :size="15" /></button>
        </div>
      </template>
    </aside>
  </div>
</template>

<script>
import Icon from './ui/Icon';
import { state, nameOf, prizeById, wonCount, addPrize, resetPrize, addExtra } from '@/helper/store';
import { confirmDialog, toast } from '@/helper/ui';
import { t } from '@/helper/i18n';

export default {
  name: 'PrizeTabs',
  components: { Icon },
  props: { selectedId: String, locked: Boolean },
  data() {
    return { editing: '' };
  },
  computed: {
    prizes() {
      return state.prizes;
    },
    cur() {
      return prizeById(this.selectedId);
    },
    pct() {
      return this.cur && this.cur.quantity ? Math.min(100, (wonCount(this.cur.id) / this.cur.quantity) * 100) : 0;
    },
    items() {
      if (!this.cur) return [];
      return state.winners
        .filter(w => w.prizeId === this.cur.id)
        .map(w => ({ key: w.at + '-' + w.no, no: w.no, name: nameOf(w.no) }))
        .reverse();
    }
  },
  methods: {
    won: p => wonCount(p.id),
    focusEdit() {
      this.$nextTick(() => {
        const el = this.$refs.edit && (this.$refs.edit[0] || this.$refs.edit);
        if (el && el.focus) {
          el.focus();
          el.select();
        }
      });
    },
    startEdit(p) {
      if (this.locked) return;
      this.editing = p.id;
      this.focusEdit();
    },
    addNew() {
      const p = addPrize();
      this.$emit('select', p.id);
      this.editing = p.id;
      this.focusEdit();
    },
    async doReset() {
      const n = wonCount(this.cur.id);
      const ok = await confirmDialog({
        title: t('resetTitle'),
        message: t('resetMsg', { n, name: this.cur.name }),
        okText: t('resetOk'),
        danger: true
      });
      if (ok) {
        resetPrize(this.cur.id);
        toast(t('resetDone'));
      }
    },
    doAdd() {
      addExtra(this.cur.id);
      toast(t('extraDone', { name: this.cur.name }));
    }
  }
};
</script>

<style scoped lang="scss">
@media (max-width: 1439px) {
  .tabs {
    width: 156px !important;
  }
}

.pt {
  display: flex;
  align-items: stretch;
  min-height: 0;
  min-width: 0;
}
.tabs {
  flex: none;
  width: clamp(168px, 11vw, 200px);
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 0;
  overflow-y: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
}
.tab {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 46px;
  margin-right: 0;
  padding: 0 10px 0 14px;
  border-radius: 14px 0 0 14px;
  border: 1px solid var(--line);
  border-right: 0;
  background: rgba(255, 255, 255, 0.05);
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  transition: background 0.2s, color 0.2s, transform 0.2s;
  .nm {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bd {
    flex: none;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
    font-size: 11px;
    color: var(--accent-3);
  }
  &:hover:not([disabled]):not(.on) {
    color: #fff;
    background: rgba(255, 255, 255, 0.11);
  }
  &.on {
    position: relative;
    z-index: 2;
    margin-right: -1px; // only the selected tab overlaps the frame border, so it looks continuous
    color: #fff;
    background: var(--grad);
    border-color: transparent;
    box-shadow: -6px 6px 20px rgba(255, 106, 19, 0.28);
    .bd {
      background: rgba(0, 0, 0, 0.25);
      color: #fff;
    }
  }
  &.add {
    justify-content: flex-start;
    gap: 8px;
    border-style: dashed;
    color: var(--accent-3);
  }
  &[disabled] {
    cursor: not-allowed;
    opacity: 0.7;
  }
}
.ed {
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  outline: 0;
  background: rgba(0, 0, 0, 0.35);
  color: #fff;
  font: inherit;
}
.panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 16px;
  border-radius: 0 22px 22px 22px; // square top-left corner so the first tab joins the frame
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.025));
  border: 1px solid var(--line);
  backdrop-filter: blur(10px);
}
.gift {
  flex: none;
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--line);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.4;
  small {
    display: block;
    margin-bottom: 2px;
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--accent-2);
  }
}
.title {
  flex: none;
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 10px;
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent-2);
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.empty {
  margin: auto;
  padding: 10px;
  text-align: center;
  line-height: 1.7;
  color: var(--muted);
  font-size: 13.5px;
  &.sm {
    margin: 0;
    padding: 4px 0;
    text-align: left;
    font-size: 13px;
    color: var(--dim);
  }
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 12px 8px 8px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--line);
}
.av {
  flex: none;
  display: grid;
  place-items: center;
  min-width: 38px;
  height: 38px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--grad);
  font-weight: 800;
  font-size: 14px;
}
.row .nm {
  min-width: 0;
  font-weight: 800;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.foot {
  flex: none;
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  .rst {
    flex: 1;
    justify-content: center;
  }
}
.w-enter-active {
  transition: all 0.5s;
}
.w-enter {
  opacity: 0;
  transform: translateX(24px);
}
.sx {
  color: #ffd27a;
  vertical-align: 1px;
}
</style>
