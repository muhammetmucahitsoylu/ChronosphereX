// The International Space Station: when it can be seen crossing the sky over a place, worked out on the device.
// Asked for: only the Station's orbit, one small file from CelesTrak (Dr. T. S. Kelso), at most twice a day, or, where it does
// not answer (it was out of reach on 24 December 2026), from ARISS, the radio amateurs who talk with the Station; the place is
// told to nobody. The way along the orbit follows SGP4, the model these orbits are made for (Hoots and Roehrich, Spacetrack
// Report 3; Vallado and others, 2006), without its finer terms of air drag; checked against the sgp4 library (see scripts).
import { gmst } from './point.js';
import { planet } from './ephem.js';

const RAD = Math.PI / 180, TAU = 2 * Math.PI, DAY = 86400000, RE = 6378.137, J2 = 0.00108262998905, J3 = -0.00000253215306, KE = 0.0743669161331734;          // KE: per minute, for Earth radii (WGS 72's own value for SGP4)
const KEY = 'chrono-station';
/** What crosses the sky here: the Station, the Chinese station and the Hubble telescope, by their numbers in the catalogue of satellites. */
export const CRAFT = { iss: 25544, css: 48274, hst: 20580 };

/** An orbit written as two lines (TLE), as the record that CelesTrak gives in JSON; null for anything else. */
export function fromLines(text) {
  const [a, b] = ['1', '2'].map(k => String(text).split(/\r?\n/).find(l => l.startsWith(`${k} `) && l.length >= 69)); if (!a || !b) return null;
  const y = +a.slice(18, 20), ms = Date.UTC(y < 57 ? 2000 + y : 1900 + y, 0, 1) + (+a.slice(20, 32) - 1) * DAY, n = (s, i, j) => parseFloat(s.slice(i, j).replace(/ /g, ''));
  const o = { EPOCH: Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, -1) : '', MEAN_MOTION: n(b, 52, 63), ECCENTRICITY: +`0.${b.slice(26, 33)}`, INCLINATION: n(b, 8, 16), RA_OF_ASC_NODE: n(b, 17, 25), ARG_OF_PERICENTER: n(b, 34, 42), MEAN_ANOMALY: n(b, 43, 51), MEAN_MOTION_DOT: n(a, 33, 43) };
  return o.EPOCH && Object.values(o).slice(1).every(Number.isFinite) ? o : null;
}
const brief = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
/** The present orbit of the Station, or of another of CRAFT, from this device if it is younger than twelve hours, or, without a connection, than a week. Null where there is none. */
export async function orbit(id = 'iss') {
  const key = id === 'iss' ? KEY : `${KEY}-${id}`; let kept = null; try { kept = JSON.parse(localStorage.getItem(key)); } catch { /* private mode */ }
  if (kept && Date.now() - kept.at < DAY / 2) return kept.o;
  try {
    let o = null;
    try { const r = await fetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${CRAFT[id]}&FORMAT=json`, { signal: brief(6000) }); [o] = await r.json(); }
    catch (e) { if (id !== 'iss') throw e; const r = await fetch('https://live.ariss.org/iss.txt', { signal: brief(6000) }); o = fromLines(await r.text()); }
    if (!o || !Number.isFinite(o.MEAN_MOTION) || !Number.isFinite(Date.parse(`${o.EPOCH}Z`))) throw new Error('no orbit');
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), o })); } catch { /* private mode */ }
    return o;
  } catch { return kept && Date.now() - kept.at < 7 * DAY ? kept.o : null; }
}

/** From an orbit, the function that gives the Station's place at a moment: [x, y, z] in km from the Earth's centre, along the equator of the date. */
export function follow(o) {
  const t0 = Date.parse(`${o.EPOCH}Z`), n = o.MEAN_MOTION * TAU / 1440, e = o.ECCENTRICITY, i = o.INCLINATION * RAD, c = Math.cos(i), s = Math.sin(i), c2 = c * c, b2 = 1 - e * e, b = Math.sqrt(b2);
  const a1 = (KE / n) ** (2 / 3), d = 0.75 * J2 * (3 * c2 - 1) / (b * b2), d1 = d / (a1 * a1), a2 = a1 * (1 - d1 * (1 / 3 + d1 * (1 + 134 / 81 * d1))), m = n / (1 + d / (a2 * a2)), a = (KE / m) ** (2 / 3);
  const q = 1.5 * J2 * m / (a * b2) ** 2, dM = m + 0.5 * q * b * (3 * c2 - 1), dw = 0.5 * q * (5 * c2 - 1), dN = -q * c, drag = o.MEAN_MOTION_DOT * TAU / 1440 ** 2;
  return ms => {
    const t = (ms - t0) / 60000, w = o.ARG_OF_PERICENTER * RAD + dw * t, N = o.RA_OF_ASC_NODE * RAD + dN * t, M = o.MEAN_ANOMALY * RAD + dM * t + drag * t * t;
    // Kepler's equation, for an orbit almost round, with the pull of the Earth's pear shape
    const ax = e * Math.cos(w), ay = e * Math.sin(w) - 0.5 * (J3 / J2) * s / (a * b2), u0 = M + w; let E = u0;
    for (let k = 0; k < 6; k++) E -= (E - ax * Math.sin(E) + ay * Math.cos(E) - u0) / (1 - ax * Math.cos(E) - ay * Math.sin(E));
    const ec = ax * Math.cos(E) + ay * Math.sin(E), es = ax * Math.sin(E) - ay * Math.cos(E), l2 = ax * ax + ay * ay, p = a * (1 - l2), r = a * (1 - ec), h = Math.sqrt(1 - l2), f = es / (1 + h);
    const su = a / r * (Math.sin(E) - ay - ax * f), cu = a / r * (Math.cos(E) - ax + ay * f), S2 = 2 * su * cu, C2 = 1 - 2 * su * su, g1 = 0.5 * J2 / p, g2 = g1 / p;
    const R = r * (1 - 1.5 * g2 * h * (3 * c2 - 1)) + 0.5 * g1 * (1 - c2) * C2, u = Math.atan2(su, cu) - 0.25 * g2 * (7 * c2 - 1) * S2, K = N + 1.5 * g2 * c * S2, I = i + 1.5 * g2 * c * s * C2;
    const U = Math.sin(u), V = Math.cos(u), k = Math.cos(K), l = Math.sin(K); return [V * k - U * l * Math.cos(I), V * l + U * k * Math.cos(I), U * Math.sin(I)].map(v => v * R * RE);
  };
}

/** From an orbit and a place, the function that says where the Station stands there at a moment: { alt, az } in degrees, `far` in km, p as from follow(). Its `lit(ms)`: whether the eye can see it then, the Station in the Sun's light and the sky here dark. */
export function over(o, lat, lon) {
  const at = follow(o), f = lat * RAD, F = 1 / 298.257, C = RE / Math.sqrt(1 - (2 * F - F * F) * Math.sin(f) ** 2);
  const look = t => {
    const L = (gmst(t) + lon) * RAD, sL = Math.sin(L), cL = Math.cos(L), p = at(t), x = p[0] - C * Math.cos(f) * cL, y = p[1] - C * Math.cos(f) * sL, z = p[2] - C * (1 - F) ** 2 * Math.sin(f);
    const E = -sL * x + cL * y, N = -Math.sin(f) * (cL * x + sL * y) + Math.cos(f) * z, U = Math.cos(f) * (cL * x + sL * y) + Math.sin(f) * z; return { p, alt: Math.atan2(U, Math.hypot(E, N)) / RAD, az: (Math.atan2(E, N) / RAD + 360) % 360, far: Math.hypot(E, N, U) };
  };
  look.lit = (t, l = look(t)) => {
    const s = planet('sun', t), d = s.dec * RAD, a = s.ra * RAD, S = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], L = (gmst(t) + lon) * RAD;
    if (Math.sin(f) * S[2] + Math.cos(f) * (Math.cos(L) * S[0] + Math.sin(L) * S[1]) > Math.sin(-6 * RAD)) return false;          // not dark here
    const k = l.p[0] * S[0] + l.p[1] * S[1] + l.p[2] * S[2]; return k > 0 || Math.hypot(...l.p.map((v, i) => v - k * S[i])) > RE;          // outside the Earth's shadow
  };
  return look;
}

/** The passes that can be seen from a place in the next `days`: the Station lit by the Sun, the sky dark, 10 degrees up or more, and at some moment 25: [{ from, to, top, alt, az0, az1 }]. */
export function passes(o, now, days, lat, lon) {
  const look = over(o, lat, lon), out = []; let run = null;
  for (let t = Math.ceil(now / 1000) * 1000, step = 30000; t < now + days * DAY; t += step) {
    const l = look(t); step = run || l.alt > 7 ? 1000 : l.alt > 0 ? 5000 : l.alt > -20 ? 30000 : 120000;          // every whole second while it is up, so that the same pass always comes out the same
    if (l.alt >= 10 && look.lit(t, l)) { run ||= { from: t, az0: l.az, alt: 0 }; run.to = t; run.az1 = l.az; if (l.alt > run.alt) { run.alt = l.alt; run.top = t; } }
    else if (run) { if (run.alt >= 25 && run.to - run.from > 45000) out.push(run); run = null; }
  }
  return out;
}
