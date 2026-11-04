/** Helpers for the participant list: sample-name generator and pasted-text parser. */

const FIRST = ['Emma','Liam','Olivia','Noah','Ava','Ethan','Sophia','Mason','Isabella','Logan','Mia','Lucas','Amelia','Jack','Harper','Henry','Evelyn','Daniel','Abigail','Michael','Emily','Owen','Ella','Jacob','Scarlett','Leo','Grace','Ryan','Chloe','Nathan','Lily','Dylan','Zoe','Caleb','Hannah','Andrew','Nora','Samuel','Layla','Julian'];
const LAST = ['Carter','Bennett','Foster','Hughes','Morgan','Reed','Sullivan','Brooks','Coleman','Diaz','Ellis','Fisher','Grant','Hayes','Irwin','Jensen','Keller','Lawson','Mitchell','Nolan','Ortiz','Parker','Quinn','Rivera','Stone','Turner','Vance','Walker','Young','Zimmer'];

/** Generate `n` unique sample names ("First Last"; a numeric suffix is added beyond the unique combinations). */
export function makeSample(n) {
  const count = Math.max(1, Math.min(1000, Math.floor(Number(n)) || 50));
  const all = [];
  FIRST.forEach(f => LAST.forEach(l => all.push(f + ' ' + l)));
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = all[i];
    all[i] = all[j];
    all[j] = t;
  }
  const out = [];
  for (let i = 0; i < count; i++) out.push(i < all.length ? all[i] : all[i % all.length] + ' ' + (Math.floor(i / all.length) + 1));
  return out;
}

/** Split pasted text into names: one person per line; when pasted from Excel the first non-numeric column is used. */
export function parseNames(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(row => {
      const cols = row.split('\t').map(c => c.trim()).filter(Boolean);
      const pick = cols.find(c => !/^\d+$/.test(c)) || '';
      return pick.replace(/^["']+|["']+$/g, '').trim();
    })
    .filter(Boolean);
}
