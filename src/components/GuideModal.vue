<template>
  <Modal :title="g.title" icon="help" :width="780" @close="$emit('close')">
    <section v-for="s in g.sections" :key="s.h">
      <h3>{{ s.h }}</h3>
      <ul>
        <li v-for="(it, i) in s.items" :key="i" v-html="it"></li>
      </ul>
    </section>
    <template #footer>
      <button class="btn btn-primary" @click="$emit('close')">{{ $t('done') }}</button>
    </template>
  </Modal>
</template>

<script>
import Modal from './ui/Modal';
import { GUIDE } from '@/helper/guide';
import { i18n } from '@/helper/i18n';

export default {
  name: 'GuideModal',
  components: { Modal },
  computed: {
    g() {
      return GUIDE[i18n.lang] || GUIDE.en;
    }
  }
};
</script>

<style scoped lang="scss">
.intro {
  margin-bottom: 18px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--muted);
}
section {
  margin-bottom: 20px;
  h3 {
    margin-bottom: 8px;
    font-size: 14.5px;
    font-weight: 800;
    color: var(--accent-2);
  }
  ul {
    margin: 0;
    padding-left: 20px;
  }
  li {
    margin-bottom: 6px;
    font-size: 13.5px;
    line-height: 1.65;
    color: rgba(255, 255, 255, 0.86);
  }
}
kbd {
  padding: 1px 7px;
  border-radius: 6px;
  border: 1px solid var(--line-2);
  background: rgba(255, 255, 255, 0.08);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
}
</style>
