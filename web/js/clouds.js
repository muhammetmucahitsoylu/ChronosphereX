// How cloudy the coming night will be over a place ("Tonight"): the forecast of ECMWF, the European weather centre
// (CC BY 4.0), which is put beside the site twice a day in squares of ten degrees (scripts/clouds_build.py). The
// square is taken from the site itself, so nobody else is told anything, and the place is read out of it here.
const HOUR = 3600000, N = 41; let kept = null;

async function square(i, j) {
  const key = `${i}-${j}`; if (kept?.key === key && Date.now() - kept.at < HOUR) return kept.d;
  const r = await fetch(`clouds/${key}.json`, { signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw new Error(`clouds ${r.status}`);
  const d = await r.json(); if (d.v?.length !== d.t?.length * N * N || (d.h && d.h.length !== d.v.length)) throw new Error('clouds: a broken square'); kept = { key, at: Date.now(), d }; return d;
}
/** The whole hours (of the clock in minutes `shift` from UTC) between two moments, [{ t, cloud, thin }], percent of the sky under low and middle clouds and under high, thin ones, between the forecast's three-hour steps and its points 0.25 degree apart. Empty where the forecast does not reach over all of it. */
export async function hours(lat, lon, from, to, shift = 0) {
  const y = Math.min(719.999, Math.max(0, (90 - lat) * 4)), x = (((lon + 180) % 360 + 360) % 360) * 4, i = Math.min(17, Math.floor(y / 40)), j = Math.min(35, Math.floor(x / 40)), d = await square(i, j);
  const r = y - i * 40, c = x - j * 40, a = Math.min(39, Math.floor(r)), b = Math.min(39, Math.floor(c)), p = r - a, q = c - b, at = (v, k, m, n) => (v.charCodeAt((k * N + m) * N + n) - 65) * 5;
  const read = v => d.t.map((_, k) => (at(v, k, a, b) * (1 - q) + at(v, k, a, b + 1) * q) * (1 - p) + (at(v, k, a + 1, b) * (1 - q) + at(v, k, a + 1, b + 1) * q) * p), all = read(d.v), high = d.h ? read(d.h) : null, t = d.t.map(s => s * 1000), end = t.length - 1;
  if (t[0] > from || t[end] < to) return [];
  const off = (shift % 60) * 60000, out = [];
  for (let h = Math.min(Math.ceil((from + off) / HOUR), Math.floor((to + off) / HOUR)) * HOUR - off; h <= to; h += HOUR) { let k = 0; while (k < end - 1 && t[k + 1] <= h) k++; const f = Math.max(0, Math.min(1, (h - t[k]) / (t[k + 1] - t[k]))); out.push({ t: h, cloud: all[k] * (1 - f) + all[k + 1] * f, thin: high ? high[k] * (1 - f) + high[k + 1] * f : 0 }); }
  return out;
}
/** Whether only thin, high cloud stands before the stars in an hour. */
export const veiled = o => o.cloud <= 30 && o.thin >= 50;
/** What the hours come to: { kind, from, to }. clear: all of them; part: clear between the two; thin, veil: the same, but only thin cloud; mixed: never clear, least cloudy at `from`; cloudy. Clear: under three tenths of the sky covered. */
export function sum(list) {
  if (!list.length) return null;
  const run = ok => { let best = null; for (let i = 0; i < list.length; i++) if (ok(list[i])) { let j = i; while (j + 1 < list.length && ok(list[j + 1])) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j; } return best; };
  for (const [ok, whole, some] of [[o => o.cloud <= 30 && !veiled(o), 'clear', 'part'], [o => o.cloud <= 30, 'thin', 'veil']]) { const r = run(ok); if (r && r[1] - r[0] === list.length - 1) return { kind: whole }; if (r && r[1] > r[0]) return { kind: some, from: list[r[0]].t, to: list[r[1]].t }; }
  const low = list.reduce((a, b) => (b.cloud < a.cloud ? b : a)); return low.cloud <= 65 ? { kind: 'mixed', from: low.t } : { kind: 'cloudy' };
}
