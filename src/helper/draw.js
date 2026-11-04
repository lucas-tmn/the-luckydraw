/**
 * Random selection.
 * Uses crypto.getRandomValues (unbiased rejection sampling) instead of Math.random when available.
 */
function randInt(max) {
  if (max <= 1) return 0;
  const c = window.crypto || window.msCrypto;
  if (!c || !c.getRandomValues) return Math.floor(Math.random() * max);
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let x;
  do {
    c.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % max;
}

/** Pick `n` distinct items at random (partial Fisher-Yates). Does not mutate `pool`. */
export function pick(pool, n) {
  const a = pool.slice();
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + randInt(a.length - i);
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a.slice(0, k);
}
