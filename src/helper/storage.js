const NS = 'luckydraw';
const STATE_KEY = NS + ':state';
const PREF_PREFIX = NS + ':pref:';

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/** @returns {boolean} true when saved successfully */
export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STATE_KEY);
  } catch (e) {
    /* ignore */
  }
}

export function getPref(key, fallback) {
  try {
    const v = localStorage.getItem(PREF_PREFIX + key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}

export function setPref(key, value) {
  try {
    localStorage.setItem(PREF_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    /* ignore */
  }
}
