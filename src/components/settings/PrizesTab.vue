<template>
  <div>
    <p class="intro">{{ $t('prizesIntro') }}</p>

    <div class="list">
      <div v-for="(p, i) in prizes" :key="p.id" class="item">
      <div class="row">
        <div class="fields">
          <div class="field name">
            <label>{{ $t('prizeName') }}</label>
            <input v-model="p.name" class="input" maxlength="40" :placeholder="$t('prizeNamePh')" />
          </div>
          <div class="field num">
            <label>{{ $t('prizeQty') }}</label>
            <input v-model.number="p.quantity" class="input" type="number" min="0" max="9999" @change="fixQty(p)" />
          </div>
          <div class="field num">
            <label>{{ $t('prizePer') }}</label>
            <input v-model.number="p.perSpin" class="input" type="number" min="1" max="500" @change="fixPer(p)" />
          </div>
          <div class="field gift">
            <label>{{ $t('prizeGift') }}</label>
            <input v-model="p.gift" class="input" maxlength="120" :placeholder="$t('prizeGiftPh')" />
          </div>
          <label class="switch sp" :title="$t('specialTip')">
            <input type="checkbox" :checked="p.special" @change="setSpecial(p.id, $event.target.checked)" />
            <span class="track"></span>
            <span>{{ $t('special') }}</span>
            <small>{{ $t('specialTip') }}</small>
          </label>
        </div>

        <div class="acts">
          <button class="x" :title="$t('delPrize')" @click="remove(p)"><Icon name="x" :size="14" /></button>
        </div>
      </div>
      <div class="mv">
        <button class="btn btn-icon btn-sm btn-ghost" :disabled="i === 0" :title="$t('moveUp')" @click="move(p, -1)"><Icon name="up" :size="16" /></button>
        <button class="btn btn-icon btn-sm btn-ghost" :disabled="i === prizes.length - 1" :title="$t('moveDown')" @click="move(p, 1)"><Icon name="down" :size="16" /></button>
      </div>
      </div>

      <div v-if="!prizes.length" class="none">{{ $t('noPrizes') }}</div>
    </div>

  </div>
</template>

<script>
import Icon from '../ui/Icon';
import { state, addPrize, removePrize, movePrize, wonCount, setSpecial } from '@/helper/store';
import { confirmDialog } from '@/helper/ui';
import { t } from '@/helper/i18n';

export default {
  name: 'PrizesTab',
  components: { Icon },
  computed: {
    prizes() {
      return state.prizes;
    }
  },
  methods: {
    setSpecial,
    add() {
      addPrize();
      this.$nextTick(() => {
        const el = this.$el.querySelectorAll('.row');
        if (el.length) el[el.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    },
    move(p, dir) {
      movePrize(p.id, dir);
    },
    fixPer(p) {
      p.perSpin = Math.max(1, Math.min(500, Math.floor(Number(p.perSpin)) || 1));
    },
    fixQty(p) {
      p.quantity = Math.max(0, Math.min(9999, Math.floor(Number(p.quantity)) || 0));
    },
    async remove(p) {
      const won = wonCount(p.id);
      const ok = await confirmDialog({
        title: t('delPrizeTitle'),
        message: t('delPrizeMsg', { name: p.name || t('unnamedLower'), extra: won ? t('delPrizeExtra', { n: won }) : '' }),
        okText: t('del'),
        danger: true
      });
      if (ok) removePrize(p.id);
    }
  }
};
</script>

<style scoped lang="scss">
.intro {
  margin-bottom: 18px;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--muted);
}
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.mv {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.row {
  flex: 1;
  min-width: 0;
  position: relative;
  padding: 14px 48px 14px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
}
.fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 124px 176px;
  gap: 12px 22px;
  align-items: end;
  .gift,
  .sp {
    grid-column: 1 / -1;
  }
  .field > label {
    white-space: nowrap;
  }
}
.acts {
  position: absolute;
  top: 10px;
  right: 10px;
}
.x {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid rgba(255, 120, 100, 0.45);
  background: rgba(255, 90, 70, 0.1);
  color: #ff8d7e;
  &:hover {
    background: rgba(255, 90, 70, 0.25);
    color: #fff;
  }
}
.none {
  padding: 26px;
  text-align: center;
  color: var(--dim);
}
@media (max-width: 720px) {
  .fields {
    grid-template-columns: 1fr 1fr;
    .name {
      grid-column: 1 / -1;
    }
  }
}
.sp {
  small {
    margin-left: 6px;
    font-size: 11.5px;
    font-weight: 500;
    color: var(--dim);
  }
}
</style>
