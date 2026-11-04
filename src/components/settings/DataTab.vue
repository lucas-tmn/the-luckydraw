<template>
  <div>
    <p class="intro">{{ $t('dataIntro') }}</p>
    <div class="item">
      <div class="txt">
        <b>{{ $t('resetProgram') }}</b>
        <span>{{ $t('resetProgramD') }}</span>
      </div>
      <button class="btn btn-sm btn-danger" @click="run"><Icon name="reset" :size="15" /> {{ $t('resetBtn') }}</button>
    </div>
  </div>
</template>

<script>
import Icon from '../ui/Icon';
import { resetAll } from '@/helper/store';
import { confirmDialog, toast } from '@/helper/ui';
import { t } from '@/helper/i18n';

export default {
  name: 'DataTab',
  components: { Icon },
  methods: {
    async run() {
      const ok = await confirmDialog({
        title: t('resetProgram'),
        message: t('resetProgramD') + ' ' + t('cannotUndo'),
        okText: t('confirmReset'),
        danger: true
      });
      if (!ok) return;
      resetAll();
      toast(t('resetDone'));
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
.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
}
.txt {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  b {
    font-size: 14px;
  }
  span {
    font-size: 12.5px;
    color: var(--muted);
    line-height: 1.5;
  }
}
</style>
