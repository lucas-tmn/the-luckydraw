<template>
  <aside class="rail" :class="{ closed: !open }">
    <div class="rail-title">
      <template v-if="open">
        <Icon name="users" :size="16" /> {{ $t('participants') }}
        <span class="cnt">{{ rows.length }}</span>
      </template>
      <button class="tg" :title="open ? $t('collapse') : $t('expand')" @click="$emit('toggle')">
        <Icon :name="open ? 'left' : 'right'" :size="16" />
      </button>
    </div>
    <div v-if="!open" class="mini"><Icon name="users" :size="18" /><b>{{ rows.length }}</b></div>

    <p v-if="open && !rows.length" class="empty">{{ $t('noParticipants') }}<br /><span v-html="$t('noParticipantsHint')"></span></p>

    <div v-show="open" ref="scroll" class="scroll">
      <ul class="grid" :class="{ off: off }">
        <li
          v-for="(r, i) in rows"
          :key="r.no"
          ref="row"
          class="row"
          :data-no="r.no"
          :title="r.name || $t('no', { n: r.no })"
          :style="{ '--c': css(r.no), '--d': delay(i) + 'ms' }"
        >
          <i class="b"></i>
          <span class="n">{{ r.name || $t('no', { n: r.no }) }}</span>
        </li>
      </ul>
    </div>
  </aside>
</template>

<script>
import Icon from './ui/Icon';
import { cssColor, GATHER_STAGGER_MS } from '@/helper/dots';

export default {
  name: 'PeopleRail',
  components: { Icon },
  props: {
    rows: { type: Array, default: () => [] }, // [{ no, name }]
    phase: { type: String, default: 'idle' },
    open: { type: Boolean, default: true }
  },
  computed: {
    off() {
      return this.phase !== 'idle'; // dots have left the list
    },
  },
  methods: {
    css: cssColor,
    /** Stagger the dots so they leave the list one after another. */
    delay(i) {
      return this.rows.length < 2 ? 0 : Math.round((i / (this.rows.length - 1)) * GATHER_STAGGER_MS);
    },
    /** Viewport position of a row bullet, clamped to the scroll area so dots always start from a visible spot. */
    rowPoint(no) {
      if (!this.open) {
        // Collapsed: dots start spread along the collapsed bar
        const r = this.$el.getBoundingClientRect();
        const k = ((Math.imul(no, 2654435761) >>> 8) % 1000) / 1000;
        return { x: r.left + r.width / 2, y: r.top + 70 + k * Math.max(40, r.height - 140) };
      }
      const el = this.$el && this.$el.querySelector('[data-no="' + no + '"] .b');
      const host = this.$refs.scroll;
      if (!el || !host) return null;
      const r = el.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      const y = Math.min(h.bottom - 6, Math.max(h.top + 6, r.top + r.height / 2));
      return { x: r.left + r.width / 2, y };
    }
  }
};
</script>

<style scoped lang="scss">
.rail {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 16px 14px 14px 16px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.025));
  border: 1px solid var(--line);
  backdrop-filter: blur(10px);
}
.rail-title {
  flex: none;
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 12px;
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent-2);
  .tg {
    margin-left: auto;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 9px;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.06);
    color: var(--muted);
    transition: background 0.2s, color 0.2s;
    &:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.14);
    }
  }
  .cnt {
    margin-left: 4px;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgba(255, 106, 19, 0.16);
    border: 1px solid rgba(255, 138, 61, 0.45);
    color: #fff;
    letter-spacing: 0;
    i {
      font-style: normal;
      color: var(--dim);
    }
  }
}
.rail.closed {
  padding: 12px 0;
  align-items: center;
  .rail-title {
    margin-bottom: 14px;
    .tg {
      margin: 0;
    }
  }
}
.mini {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--accent-2);
  b {
    font-size: 13px;
    color: #fff;
  }
}
.empty {
  margin: auto;
  text-align: center;
  line-height: 1.7;
  color: var(--muted);
  font-size: 13.5px;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
}
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 30px;
  column-gap: 6px;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 4px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  transition: opacity 0.35s 0.55s, color 0.35s 0.55s;

  .b {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--c);
    box-shadow: 0 0 8px 1px var(--c);
    transition: transform 0.35s 0.55s, opacity 0.35s 0.55s;
  }
  .n {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
// While spinning: names fade row by row and the bullet "flies" away with its dot
.grid.off .row {
  opacity: 0.22;
  transition: opacity 0.4s var(--d), color 0.4s var(--d);
  .b {
    opacity: 0;
    transform: scale(2.2);
    transition: transform 0.4s var(--d), opacity 0.3s var(--d);
  }
}
</style>
