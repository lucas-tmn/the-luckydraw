/** Helpers for the participant list: sample-name generator and pasted-text parser. */

const FIRST = ['Emma','Liam','Olivia','Noah','Ava','Ethan','Sophia','Mason','Isabella','Logan','Mia','Lucas','Amelia','Jack','Harper','Henry','Evelyn','Daniel','Abigail','Michael','Emily','Owen','Ella','Jacob','Scarlett','Leo','Grace','Ryan','Chloe','Nathan','Lily','Dylan','Zoe','Caleb','Hannah','Andrew','Nora','Samuel','Layla','Julian'];
const LAST = ['Carter','Bennett','Foster','Hughes','Morgan','Reed','Sullivan','Brooks','Coleman','Diaz','Ellis','Fisher','Grant','Hayes','Irwin','Jensen','Keller','Lawson','Mitchell','Nolan','Ortiz','Parker','Quinn','Rivera','Stone','Turner','Vance','Walker','Young','Zimmer'];

const CODE_MIN = 85401;
const CODE_MAX = 85999;

/** Generate `n` unique sample people as "code;Name" lines (codes are random in 85401-85999, unique while possible). */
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
  const codes = [];
  for (let c = CODE_MIN; c <= CODE_MAX; c++) codes.push(c);
  for (let i = codes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = codes[i];
    codes[i] = codes[j];
    codes[j] = t;
  }
  const out = [];
  for (let i = 0; i < count; i++) {
    const name = i < all.length ? all[i] : all[i % all.length] + ' ' + (Math.floor(i / all.length) + 1);
    out.push(codes[i % codes.length] + ';' + name);
  }
  return out;
}

/** Deterministic demo code (85401-85999) for the n-th person: used to fill people saved before codes existed. */
export function demoCode(i) {
  return String(CODE_MIN + ((i * 37) % (CODE_MAX - CODE_MIN + 1)));
}

/**
 * Split pasted text into people, one per line.
 * Format: "code;name" (code = employee id, e.g. 85432;Nguyen Van An). A line without ";" is just a name.
 * When pasted from Excel (tab separated) without ";", the first non-numeric column is the name.
 * @returns {{code:string,name:string}[]}
 */
export function parseNames(text) {
  const clean = v => String(v || '').replace(/^["']+|["']+$/g, '').trim();
  return String(text || '')
    .split(/\r?\n/)
    .map(row => {
      const semi = row.indexOf(';');
      if (semi >= 0) {
        const code = clean(row.slice(0, semi));
        const name = clean(row.slice(semi + 1));
        if (name || code) return { code, name: name || code };
      }
      const cols = row.split('\t').map(c => c.trim()).filter(Boolean);
      const pick = cols.find(c => !/^\d+$/.test(c)) || '';
      return { code: '', name: clean(pick) };
    })
    .filter(p => p.name);
}
