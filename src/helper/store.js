import Vue from 'vue';
import { loadState, saveState, clearState } from './storage';
import { toast } from './ui';
import { t } from './i18n';
import defaults from '@/config/defaults';
import { demoCode } from './people';

const VERSION = 4;

const uid = () =>
  Math.random()
    .toString(36)
    .slice(2, 8) +
  Date.now()
    .toString(36)
    .slice(-3);

export function newPrize(name, quantity) {
  return { id: uid(), name: name || t('newPrize'), quantity: quantity || 1, perSpin: 1, gift: '', allowRepeat: false, special: false };
}

function defaultState() {
  return {
    v: VERSION,
    config: {
      title: defaults.title,
      subtitle: defaults.subtitle,
      total: defaults.people.length,
      spinSeconds: 3,
      specialSeconds: 10
    },
    prizes: [newPrize(t('sample1'), 1), newPrize(t('sample2'), 2), newPrize(t('sample3'), 3)],
    people: defaults.people.map((line, i) => {
      const k = line.indexOf(';');
      return { no: i + 1, code: k >= 0 ? line.slice(0, k) : '', name: k >= 0 ? line.slice(k + 1) : line };
    }), // [{ no, code, name }]
    winners: [] // [{ no, prizeId, at }]  (chronological)
  };
}

function normalize(raw) {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const cfg = Object.assign({}, d.config, raw.config || {});
  delete cfg.showLogo;
  delete cfg.prizesOn;
  delete cfg.allowRepeat;
  cfg.total = Math.max(1, Math.floor(Number(cfg.total)) || d.config.total);
  cfg.spinSeconds = Math.min(60, Math.max(0, Number(cfg.spinSeconds) || 0));
  cfg.specialSeconds = Math.min(60, Math.max(0, Number(cfg.specialSeconds) || 0));
  const prizes = (Array.isArray(raw.prizes) ? raw.prizes : d.prizes)
    .filter(p => p && p.id)
    .map(p => ({
      id: String(p.id),
      name: String(p.name || ''),
      quantity: Math.max(0, Math.floor(Number(p.quantity)) || 0),
      perSpin: Math.max(1, Math.min(500, Math.floor(Number(p.perSpin)) || 1)),
      gift: String(p.gift || ''),
      allowRepeat: !!p.allowRepeat,
      special: !!p.special
    }));
  // Only one prize can be the special one: keep the first
  prizes.forEach(p => {
    if (p.special && p !== prizes.find(x => x.special)) p.special = false;
  });
  const people = (Array.isArray(raw.people) ? raw.people.filter(p => p && p.no > 0) : d.people).map(p => ({ no: p.no, name: String(p.name || ''), code: String(p.code || '') }));
  // Lists saved before employee codes existed: fill demo codes so the flip reveal works (replace them in Settings → Participants)
  if (people.length && people.every(p => !p.code)) people.forEach((p, i) => (p.code = demoCode(i)));
  cfg.total = Math.max(cfg.total, people.reduce((m, p) => Math.max(m, p.no), 0));
  return {
    v: VERSION,
    config: cfg,
    prizes,
    people,
    winners: Array.isArray(raw.winners) ? raw.winners.filter(w => w && w.no > 0) : []
  };
}

// ---- reactive state ---------------------------------------------------------
const vm = new Vue({
  data: {
    state: normalize(loadState())
  },
  computed: {
    codeMap() {
      const m = {};
      this.state.people.forEach(p => {
        m[p.no] = p.code;
      });
      return m;
    },
    nameMap() {
      const m = {};
      this.state.people.forEach(p => {
        m[p.no] = p.name;
      });
      return m;
    },
    wonByPrize() {
      const m = {};
      this.state.winners.forEach(w => {
        m[w.prizeId] = (m[w.prizeId] || 0) + 1;
      });
      return m;
    },
    wonSet() {
      const s = new Set();
      this.state.winners.forEach(w => s.add(w.no));
      return s;
    }
  }
});

export const state = vm.state;

export const nameOf = no => vm.nameMap[no] || '';
export const codeOf = no => vm.codeMap[no] || '';
export const wonSet = () => vm.wonSet;
export const wonCount = prizeId => vm.wonByPrize[prizeId] || 0;
export const remainingOf = prize => Math.max(0, prize.quantity - wonCount(prize.id));
export const prizeById = id => state.prizes.find(p => p.id === id) || null;

// ---- persistence ------------------------------------------------------------
let timer = null;
let warned = false;
export function flush() {
  clearTimeout(timer);
  timer = null;
  if (!saveState(state) && !warned) {
    warned = true;
    toast(t('storageFull'), 'error', 6000);
  }
}
vm.$watch(
  'state',
  () => {
    clearTimeout(timer);
    timer = setTimeout(flush, 250);
  },
  { deep: true }
);
window.addEventListener('pagehide', () => timer && flush());

// ---- actions ----------------------------------------------------------------
export function addPrize() {
  const p = newPrize(t('prizeN', { n: state.prizes.length + 1 }), 1);
  state.prizes.push(p);
  return p;
}

/** Mark one prize as the special prize (only one at a time); pass `false` to clear it. */
export function setSpecial(id, on) {
  state.prizes.forEach(p => {
    p.special = !!on && p.id === id;
  });
}

export function removePrize(id) {
  state.prizes = state.prizes.filter(p => p.id !== id);
  state.winners = state.winners.filter(w => w.prizeId !== id);
}

export function movePrize(id, dir) {
  const i = state.prizes.findIndex(p => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= state.prizes.length) return;
  const arr = state.prizes.slice();
  const tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
  state.prizes = arr;
}

/** Clear the results of one prize (those people return to the pool). */
export function resetPrize(id) {
  state.winners = state.winners.filter(w => w.prizeId !== id);
}

/** Add one more slot to a prize (e.g. 2/2 -> 2/3). */
export function addExtra(id) {
  const p = prizeById(id);
  if (p) p.quantity += 1;
}

const DEFAULT_TOTAL = 50;

/**
 * Replace the participant list (one person per line); numbers are assigned automatically.
 * `entries` are {code,name} (or plain names). People whose name already exists keep their number (so recorded winners stay valid);
 * winners whose person was removed are dropped.
 * @returns {{changed:boolean,count:number,removedWinners:number}}
 */
export function applyNames(entries) {
  const list = entries.map(e => (typeof e === 'string' ? { code: '', name: e } : e));
  const old = state.people;
  if (old.length === list.length && old.every((p, i) => p.name === list[i].name && (p.code || '') === (list[i].code || ''))) return { changed: false, count: list.length, removedWinners: 0 };
  const byName = {};
  old.forEach(p => (byName[p.name] = byName[p.name] || []).push(p.no));
  const used = new Set();
  const nos = list.map(e => {
    const q = byName[e.name];
    if (q && q.length) {
      const no = q.shift();
      used.add(no);
      return no;
    }
    return 0;
  });
  const kept = new Set(used);
  let next = 1;
  const people = list.map((e, i) => {
    let no = nos[i];
    if (!no) {
      while (used.has(next)) next++;
      no = next;
      used.add(no);
    }
    return { no, code: e.code || '', name: e.name };
  });
  const before = state.winners.length;
  state.winners = state.winners.filter(w => kept.has(w.no));
  state.people = people;
  state.config.total = people.length ? people.reduce((m, p) => Math.max(m, p.no), 0) : DEFAULT_TOTAL;
  return { changed: true, count: people.length, removedWinners: before - state.winners.length };
}

export function commitWinners(prizeId, nos) {
  const at = Date.now();
  nos.forEach(no => state.winners.push({ no, prizeId, at }));
}

export function removeWinner(no, prizeId) {
  state.winners = state.winners.filter(w => !(w.no === no && w.prizeId === prizeId));
}

export function resetAll() {
  const d = defaultState();
  state.config = d.config;
  state.prizes = d.prizes;
  state.people = d.people;
  state.winners = [];
  clearState();
}
