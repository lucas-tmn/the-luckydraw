<template>
  <div class="wrap">
    <section>
      <div class="head">
        <h3>{{ $t('peopleTitle') }}</h3>
        <span class="chip">{{ $t('peopleCount', { n: names.length }) }}</span>
      </div>
      <div class="hint">{{ $t('peopleFormat') }}</div>
      <textarea v-model="text" class="input" rows="11" :placeholder="$t('peoplePh')" spellcheck="false"></textarea>
    </section>
  </div>
</template>

<script>
import { state, applyNames } from '@/helper/store';
import { parseNames, makeSample } from '@/helper/people';
import { toast } from '@/helper/ui';
import { t } from '@/helper/i18n';

export default {
  name: 'PeopleTab',
  data() {
    return { text: state.people.map(p => (p.code ? p.code + ';' : '') + p.name).join('\n') };
  },
  computed: {
    names() {
      return parseNames(this.text);
    }
  },
  // The list is applied when leaving the tab or closing Settings ("Done").
  beforeDestroy() {
    const r = applyNames(this.names);
    if (!r.changed) return;
    toast(t('peopleApplied', { n: r.count }));
    if (r.removedWinners) toast(t('peopleRemovedWinners', { n: r.removedWinners }));
  },
  methods: {
    fill(n) {
      this.text = makeSample(n).join('\n');
    }
  }
};
</script>

<style scoped lang="scss">
.wrap {
  display: flex;
  flex-direction: column;
}
section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  h3 {
    font-size: 15px;
    font-weight: 800;
  }
}
.chip {
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 106, 19, 0.16);
  border: 1px solid rgba(255, 138, 61, 0.45);
  color: var(--accent-3);
  font-size: 12px;
  font-weight: 700;
}
</style>
