// The next eclipse of the Sun or the Moon that can be seen from a place: when, and how much is covered there. From
// data/eclipses.json (scripts/eclipses.py: where the Moon and the Sun stand during each); the rest is worked out here, on the device.
import { gmst } from './point.js';

const RAD = Math.PI / 180, EARTH = 6378.137, MOON = 1737.4, SUN = 695700, MIN = 60000;
let table = null;
export const load = () => (table ||= fetch('data/eclipses.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => d.eclipses).catch(e => { table = null; throw e; }));

/** A place between those of a list, `x` steps from its first, on the curve through the four nearest. */
function between(list, x) {
  const i = Math.max(0, Math.min(list.length - 4, Math.floor(x) - 1)), t = x - i, w = [0, 1, 2, 3].map(j => [0, 1, 2, 3].reduce((p, k) => (k === j ? p : p * (t - k) / (j - k)), 1));
  return [0, 1, 2].map(c => w.reduce((s, v, j) => s + v * list[i + j][c], 0));
}
/** The part of the Sun's disc (0 to 1) that a disc `m` hides at `d` from it (all in degrees, the Sun's radius `s`). */
export function covered(s, m, d) {
  if (d >= s + m) return 0; if (d <= m - s) return 1; if (d <= s - m) return (m / s) ** 2;
  const a = Math.acos((d * d + s * s - m * m) / (2 * d * s)), b = Math.acos((d * d + m * m - s * s) / (2 * d * m));
  return (s * s * (a - Math.sin(a) * Math.cos(a)) + m * m * (b - Math.sin(b) * Math.cos(b))) / (Math.PI * s * s);
}
/** What an eclipse is from a place: { sun, from, to, top, part, all } (moments; `part` 0 to 1 of the Sun covered; `all`: its longest, or the Moon's, total stretch in moments, or null), or null where it is not seen. */
export function seenFrom(e, lat, lon) {
  const f = lat * RAD, F = 1 / 298.257, C = EARTH / Math.sqrt(1 - (2 * F - F * F) * Math.sin(f) ** 2), here = t => { const L = (gmst(t) + lon) * RAD; return { up: [Math.cos(f) * Math.cos(L), Math.cos(f) * Math.sin(L), Math.sin(f)], at: [C * Math.cos(f) * Math.cos(L), C * Math.cos(f) * Math.sin(L), C * (1 - F) ** 2 * Math.sin(f)] }; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (!e.sun) {          // the Moon: the same moments everywhere it is up
    const high = t => { const { up, at } = here(t), i = (t - e.t) / MIN, m = e.at.map((v, k) => v + e.go[k] * i - at[k]); return Math.asin(dot(m, up) / Math.hypot(...m)) / RAD; };
    let from = 0, to = 0, top = 0; for (let t = e.part[0]; t <= e.part[1]; t += MIN) if (high(t) > 0) { from ||= t; to = t; if (!top || Math.abs(t - e.t) < Math.abs(top - e.t)) top = t; }
    if (!from || to - from < 10 * MIN) return null; const all = e.total && [Math.max(from, e.total[0]), Math.min(to, e.total[1])];
    return { sun: false, from, to, top, part: e.size, all: all && all[1] > all[0] ? all : null };
  }
  const look = t => {
    const { up, at } = here(t), x = (t - e.t) / e.step, m = between(e.moon, x).map((v, i) => v - at[i]), s = between(e.at, x).map((v, i) => v * 100 - at[i]), M = Math.hypot(...m), S = Math.hypot(...s);
    return { high: Math.asin(dot(s, up) / S) / RAD, d: Math.acos(Math.min(1, dot(m, s) / M / S)) / RAD, m: Math.asin(MOON / M) / RAD, s: Math.asin(SUN / S) / RAD };
  };
  let r = null; const end = e.t + (e.moon.length - 1) * e.step;
  for (let t = e.t; t <= end; t += 20000) {
    const l = look(t); if (l.high < -0.8 || l.d >= l.s + l.m) continue; const part = covered(l.s, l.m, l.d);
    r ||= { sun: true, from: t, part: 0, all: null }; r.to = t; if (part > r.part) { r.part = part; r.top = t; } if (part === 1) (r.all ||= [t, t])[1] = t;
  }
  if (r?.all) r.top = (r.all[0] + r.all[1]) / 2;
  return r && r.part >= 0.02 ? r : null;
}
/** The first one after `now` that is seen from the place, or null. */
export async function next(now, lat, lon) { for (const e of await load()) { if ((e.sun ? e.t + (e.moon.length - 1) * e.step : e.part[1]) < now) continue; const o = seenFrom(e, lat, lon); if (o && o.to > now) return o; } return null; }
