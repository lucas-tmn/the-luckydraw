<template>
  <div id="root" :class="['phase-' + phase, { collapsed: !peopleOpen }]">
    <div class="bg"></div>
    <Ambient :energy="energy" />

    <header class="top">
      <div class="brand">
        <img class="logo" src="@/assets/logo.png" alt="Ashley" />
        <div class="bt">
          <div v-if="state.config.subtitle" class="sub">{{ state.config.subtitle }}</div>
          <h1>{{ state.config.title || 'Lucky Draw' }}</h1>
        </div>
      </div>

      <div class="actions">
        <button class="btn" :disabled="locked" @click="showResults = true">
          <Icon name="award" :size="17" /><span class="lb">{{ $t('results') }}</span>
          <span v-if="state.winners.length" class="badge">{{ state.winners.length }}</span>
        </button>
        <button class="btn" :disabled="locked" @click="openSettings('prizes')">
          <Icon name="sliders" :size="17" /><span class="lb">{{ $t('settings') }}</span>
        </button>
        <button class="btn btn-icon" :title="$t('guide')" @click="showGuide = true"><Icon name="help" :size="17" /></button>
        <div class="seg lang">
          <button :class="{ on: i18n.lang === 'en' }" @click="setLang('en')">EN</button>
          <button :class="{ on: i18n.lang === 'vi' }" @click="setLang('vi')">VN</button>
        </div>
        <button class="btn btn-icon" :title="soundOn ? $t('soundOff') : $t('soundOn')" @click="toggleSound">
          <Icon :name="soundOn ? 'volume' : 'mute'" :size="17" />
        </button>
        <button class="btn btn-icon" :title="$t('fullscreen')" @click="toggleFull"><Icon name="expand" :size="17" /></button>
      </div>
    </header>

    <main class="main">
      <PeopleRail ref="rail" :rows="rows" :phase="phase" :open="peopleOpen" @toggle="togglePeople" />

      <section class="stage">
        <div class="stage-sphere">
          <DotSphere ref="sphere" :hidden="sphereHidden" :dots="rows" :phase="phase" :winners="heroNos" :special="special" :charge-ms="chargeMs" :get-row-point="rowPoint" />
        </div>
        <Dock
          :phase="phase === 'flip' ? 'slowing' : phase"
          :progress="progress"
          :seconds-left="secondsLeft"
          :spin-seconds="spinMs / 1000"
          :remaining="remaining"
          :has-prize="!!prize"
          :allin.sync="allin"
          @start="start"
          @stop="stop"
        >
          <template #status>
            <div class="stat" :class="{ live: locked }">
              <template v-if="prize">
                <span class="st2" :title="prize.name">{{ prize.name }}<i v-if="special" class="spt"><Icon name="star" :size="10" />{{ $t('specialTag') }}</i></span>
                <span class="st3">{{ $t('left', { n: remaining }) }}</span>
              </template>
              <span v-else class="st3">{{ $t('noPrizeYet') }}</span>
            </div>
          </template>
        </Dock>
      </section>

      <PrizeTabs class="right" :selected-id="selectedId" :locked="locked" @select="selectedId = $event" @settings="openSettings('prizes')" />
    </main>

    <FlipStage :show="flip.show" :items="flip.items" :get-area="flipArea" @burst="sphereHidden = true" @done="flipDone" />
    <RevealOverlay :show="reveal.show" :prize="reveal.prize" :winners="reveal.winners" @close="closeReveal" />
    <GuideModal v-if="showGuide" @close="showGuide = false" />
    <ResultsModal v-if="showResults" @close="showResults = false" />
    <SettingsModal v-if="showSettings" :tab="settingsTab" @close="showSettings = false" />
    <UiHost />
  </div>
</template>

<script>
import Icon from './components/ui/Icon';
import UiHost from './components/ui/UiHost';
import Ambient from './components/Ambient';
import DotSphere from './components/DotSphere';
import PeopleRail from './components/PeopleRail';
import PrizeTabs from './components/PrizeTabs';
import Dock from './components/Dock';
import RevealOverlay from './components/RevealOverlay';
import FlipStage from './components/FlipStage';
import ResultsModal from './components/ResultsModal';
import GuideModal from './components/GuideModal';
import SettingsModal from './components/SettingsModal';
import { state, nameOf, codeOf, wonSet, remainingOf, prizeById, commitWinners, flush } from './helper/store';
import { i18n, setLang, t } from './helper/i18n';
import { getPref, setPref } from './helper/storage';
import { pick } from './helper/draw';
import { GATHER_TOTAL, SLOW_TOTAL } from './helper/dots';
import { sound } from './helper/sound';
import { toast, ui } from './helper/ui';

export default {
  name: 'App',
  components: { Icon, UiHost, Ambient, DotSphere, PeopleRail, PrizeTabs, Dock, RevealOverlay, FlipStage, ResultsModal, GuideModal, SettingsModal },
  data() {
    return {
      state,
      phase: 'idle', // idle | spinning | slowing | flip (special prize) | reveal
      selectedId: '',
      progress: 0,
      secondsLeft: 0,
      reveal: { show: false, prize: null, winners: [] },
      flip: { show: false, items: [] },
      sphereHidden: false,
      heroNos: [],
      showSettings: false,
      settingsTab: 'people',
      showResults: false,
      showGuide: false,
      soundOn: sound.enabled,
      peopleOpen: getPref('peopleOpen', true),
      i18n
    };
  },
  computed: {
    prize() {
      return prizeById(this.selectedId);
    },
    prizeRemaining() {
      return this.prize ? remainingOf(this.prize) : 0;
    },
    /**
     * "Allow repeat winners" is a per-prize exception. By default nobody can win twice
     * in the whole program: anyone who already won any prize is excluded from every draw.
     */
    allin: {
      get() {
        return !!(this.prize && this.prize.allowRepeat);
      },
      set(v) {
        if (this.prize) this.prize.allowRepeat = !!v;
      }
    },
    /** Rows of the participant list. The list always shows everyone, even people who already won. */
    rows() {
      const people = state.people.length
        ? state.people
        : Array.from({ length: Math.min(state.config.total, 300) }, (_, i) => ({ no: i + 1, name: '' }));
      return people.map(p => ({ no: p.no, name: p.name, code: p.code }));
    },
    /** Numbers that can win in the current draw. */
    poolNos() {
      const out = this.allin ? new Set() : wonSet();
      return this.rows.filter(r => !out.has(r.no)).map(r => r.no);
    },
    remaining() {
      return this.prizeRemaining;
    },
    locked() {
      return this.phase !== 'idle' && this.phase !== 'reveal';
    },
    /** The prize being drawn is the (single) special prize. */
    special() {
      return !!(this.prize && this.prize.special);
    },
    /** Spin time in ms (the special prize has its own setting). 0 = manual stop. */
    spinMs() {
      return (this.special ? state.config.specialSeconds : state.config.spinSeconds) * 1000;
    },
    /** Length of the special build-up (10 s when the spin is stopped manually); 0 for normal prizes. */
    chargeMs() {
      return this.special ? this.spinMs || 10000 : 0;
    },
    energy() {
      return this.phase === 'spinning' ? 1 : this.phase === 'slowing' ? 0.5 : 0;
    },
    modalOpen() {
      return this.showSettings || this.showResults || this.showGuide || !!ui.dialog;
    },
    prizeSig() {
      return state.prizes.map(p => p.id + ':' + p.quantity).join(',') + '#' + state.winners.length;
    }
  },
  watch: {
    prizeSig: {
      immediate: true,
      handler() {
        this.ensureSelection();
      }
    }
  },
  mounted() {
    window.addEventListener('keydown', this.onKey);
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      if (this.phase === 'idle') sound.playBgm(); // browsers only allow audio after the first user gesture
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('beforeunload', flush);
    sound.playBgm();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKey);
    clearInterval(this.tick);
    clearTimeout(this.tickStart);
    clearTimeout(this.slowT);
  },
  methods: {
    setLang,
    togglePeople() {
      this.peopleOpen = !this.peopleOpen;
      setPref('peopleOpen', this.peopleOpen);
    },
    openSettings(tab) {
      this.settingsTab = tab;
      this.showSettings = true;
    },
    ensureSelection() {
      // Only pick a default when there is no valid selection; never auto-advance to the next prize
      if (prizeById(this.selectedId)) return;
      const next = state.prizes.find(p => remainingOf(p) > 0);
      this.selectedId = next ? next.id : state.prizes[0] ? state.prizes[0].id : '';
    },
    rowPoint(no) {
      return this.$refs.rail ? this.$refs.rail.rowPoint(no) : null;
    },

    // ---- lifecycle of one draw -----------------------------------------------
    start() {
      if (this.phase !== 'idle') return;
      const prize = this.prize;
      if (!prize) return toast(t('noPrizeToast'), 'error');
      const remain = remainingOf(prize);
      if (remain <= 0) return toast(t('prizeOut'), 'error', 4500);

      const pool = this.poolNos;
      if (!pool.length) return toast(t('noOne'), 'error', 5500);
      const n = Math.max(1, Math.min(prize.perSpin || 1, remain, pool.length));
      // Winners are picked now but only recorded when announced (a reload mid-spin loses nothing).
      const nos = pick(pool, n);
      this.pending = { prizeId: prize.id, nos };
      this.heroNos = nos.slice();

      this.phase = 'spinning';
      this.progress = 0;
      sound.stopBgm();
      sound.playSpin();
      if (this.special) sound.charge(this.chargeMs);

      const dur = this.spinMs;
      this.secondsLeft = Math.ceil(dur / 1000);
      if (dur > 0) {
        // The countdown starts once all dots have been pulled into the sphere
        this.tickStart = setTimeout(() => {
          const t0 = performance.now();
          this.tick = setInterval(() => {
            const el = performance.now() - t0;
            this.progress = Math.min(1, el / dur);
            this.secondsLeft = Math.max(0, Math.ceil((dur - el) / 1000));
            if (el >= dur) this.stop();
          }, 100);
        }, GATHER_TOTAL);
      }
    },
    stop() {
      if (this.phase !== 'spinning') return;
      clearTimeout(this.tickStart);
      clearInterval(this.tick);
      if (this.special) {
        // The big bang: the sphere shoots out the code's sparks and fades away at once
        sound.boom();
        this.beginFlip();
        return;
      }
      this.phase = 'slowing';
      sound.slowSpin();
      // The winners' dots fly to the centre, then the result opens automatically
      this.slowT = setTimeout(this.doReveal, SLOW_TOTAL);
    },
    /** Special prize: instead of showing the result at once, the sphere shoots out one spark per character of the code. */
    beginFlip() {
      const items = this.pending.nos.map(no => ({ no, code: codeOf(no), name: nameOf(no) }));
      if (!items.every(i => i.code)) return this.doReveal(); // no employee codes: nothing to flip
      sound.stopSpin();
      if (this.$refs.sphere) this.$refs.sphere.hideWinners();
      this.flip = { show: true, items };
      this.phase = 'flip';
    },
    flipArea() {
      return this.$refs.sphere ? this.$refs.sphere.getArea() : null;
    },
    flipDone() {
      this.flip = { show: false, items: [] };
      this.doReveal();
    },
    doReveal() {
      const { prizeId, nos } = this.pending;
      commitWinners(prizeId, nos);
      flush();
      sound.stopSpin();
      sound.fanfare();
      this.reveal = {
        show: true,
        prize: prizeById(prizeId),
        winners: nos.map(no => ({ no, code: codeOf(no), name: nameOf(no) }))
      };
      this.pending = null;
      this.phase = 'reveal';
    },
    closeReveal() {
      if (this.phase !== 'reveal') return;
      this.reveal.show = false;
      this.sphereHidden = false;
      this.phase = 'idle';
      sound.playBgm();
    },

    // ---- UI ------------------------------------------------------------------
    toggleSound() {
      sound.setEnabled(!sound.enabled);
      this.soundOn = sound.enabled;
      if (this.soundOn && this.phase === 'idle') sound.playBgm();
    },
    toggleFull() {
      const el = document.documentElement;
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    },
    onKey(e) {
      if (this.modalOpen) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag)) return; // let buttons and inputs handle their own keys
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (this.phase === 'idle') this.start();
        else if (this.phase === 'spinning') this.stop();
        else if (this.phase === 'reveal') this.closeReveal();
      } else if (e.key === 'Escape' && this.phase === 'reveal') {
        this.closeReveal();
      }
    }
  }
};
</script>

<style scoped lang="scss">
#root {
  --c1: clamp(240px, 22vw, 400px);
  --c3: clamp(370px, 28vw, 500px);
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: radial-gradient(1100px 650px at 88% -8%, rgba(255, 106, 19, 0.26), transparent 62%),
    radial-gradient(900px 620px at -8% 108%, rgba(255, 106, 19, 0.2), transparent 62%),
    radial-gradient(700px 500px at 50% 55%, rgba(255, 106, 19, 0.07), transparent 70%), linear-gradient(180deg, #0b0a09, #060608);
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
    background-size: 56px 56px;
    -webkit-mask: radial-gradient(ellipse at 50% 45%, #000 0%, transparent 72%);
    mask: radial-gradient(ellipse at 50% 45%, #000 0%, transparent 72%);
  }
}

// ----- header -----
.top {
  position: relative;
  z-index: 5;
  flex: none;
  display: grid;
  grid-template-columns: var(--c1) minmax(0, 1fr) var(--c3);
  transition: grid-template-columns 0.3s;
  align-items: center;
  gap: 22px;
  padding: 18px 28px 12px;
}
.brand {
  grid-column: 1 / 3;
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}
.logo {
  height: clamp(40px, 5.4vw, 66px);
  width: auto;
  flex: none;
  filter: drop-shadow(0 4px 18px rgba(255, 106, 19, 0.35));
}
.bt {
  min-width: 0;
}
.sub {
  margin-bottom: 3px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: var(--accent-2);
}
h1 {
  font-size: clamp(22px, 3.1vw, 40px);
  line-height: 1.05;
  font-weight: 900;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: linear-gradient(180deg, #ffffff 30%, #ffd9bd 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lang button {
  height: 30px;
  min-width: 38px;
  padding: 0 10px;
  font-size: 12px;
}
.actions {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: space-between; // left edge aligns with the tab column below, right edge with the frame
  gap: 8px;
}
.badge {
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: var(--grad);
  font-size: 12px;
  font-weight: 800;
}

// ----- layout -----
.main {
  position: relative;
  z-index: 4;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: var(--c1) minmax(0, 1fr) var(--c3);
  transition: grid-template-columns 0.3s;
  gap: 22px;
  padding: 6px 28px 60px; // leave room for the hosting badge in the bottom corner
  // Both side panels and the dock share one bottom line
  > :not(.stage) {
    margin-bottom: -34px;
  }
}
.stage {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  gap: 8px;
}
.stat {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-width: 0;
  max-width: 100%;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  line-height: 1.25;
  .st1 {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
  }
  .st2 {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 800;
    color: #fff;
  }
  .st3 {
    font-size: 11px;
    font-weight: 700;
    color: var(--dim);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #6bd36b;
    box-shadow: 0 0 8px #6bd36b;
  }
  &.live .dot {
    background: var(--accent);
    box-shadow: 0 0 10px var(--accent);
    animation: blink 0.7s ease-in-out infinite;
  }
}
.stage-sphere {
  flex: 1;
  min-height: 0;
  position: relative;
}

// Small laptop screens: hide the "Recent winners" column to give the sphere and dock more room
@media (max-width: 1439px) {
  #root {
    --c1: clamp(230px, 20vw, 400px);
    --c3: clamp(360px, 28vw, 500px);
  }
}
#root.collapsed {
  --c1: 64px;
}
@media (max-width: 1499px) {
  .lb {
    display: none;
  }
}
@media (max-width: 820px) {
  .lb {
    display: none;
  }
  .main {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
  .main > aside:first-child {
    display: none;
  }
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0) rotate(0);
  }
  50% {
    transform: translateY(-3px) rotate(4deg);
  }
}
@keyframes blink {
  50% {
    opacity: 0.25;
  }
}

.spt {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 8px;
  padding: 2px 7px;
  border-radius: 999px;
  font-style: normal;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #fff;
  background: var(--grad);
  vertical-align: 2px;
}
</style>
