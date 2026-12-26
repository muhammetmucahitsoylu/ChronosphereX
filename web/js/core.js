// Data loading, sky geometry and image maths. No DOM in here.

import { locale } from './lang.js';
export const ARCSEC = 206264.806;
export const EPOCH_COLORS = ['#4cc9f0', '#ff5d8f', '#ffd166', '#06d6a0', '#b388ff', '#ff9f1c', '#9ef01a', '#f4a261'];
export const DET_BANDS = { 1: [0.75, 1.11], 2: [1.11, 1.64], 3: [1.64, 2.42], 4: [2.42, 3.82], 5: [3.82, 4.42], 6: [4.42, 5.0] };

// ---------- binary decoding ----------
const F16 = new Float32Array(65536);
for (let h = 0; h < 65536; h++) {
  const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
  F16[h] = e === 0 ? s * f * 5.960464477539063e-8 : e === 31 ? (f ? NaN : s * Infinity) : s * (1 + f / 1024) * Math.pow(2, e - 15);
}
export function decodeF16(b64) {
  const bin = atob(b64), n = bin.length >> 1, out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = F16[bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)];
  return out;
}

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function toHalf(v) {
  if (v !== v) return 0x7e00;
  f32[0] = v;
  const x = u32[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
  if (e <= 0) return e < -10 ? s : s | (((m | 0x800000) >>> (1 - e)) + 0x1000 >>> 13);
  if (e >= 31) return s | 0x7c00;
  const h = s | (e << 10) | ((m + 0x1000) >>> 13);
  return h;
}
/** Float32Array -> base64 of little-endian float16 (the storage format of image stamps). */
export function encodeF16(arr) {
  let bin = '';
  for (let i = 0; i < arr.length; i++) { const h = toHalf(arr[i]); bin += String.fromCharCode(h & 255, (h >> 8) & 255); }
  return btoa(bin);
}

// ---------- NDJSON stream ----------
export async function loadStream(url, onLine, signal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      if (line.trim()) onLine(JSON.parse(line));
    }
  }
  if (buf.trim()) onLine(JSON.parse(buf));
}

// ---------- time ----------
export const mjdToYear = mjd => 2000 + (mjd - 51544.5) / 365.25;
export const mjdToDate = mjd => new Date((mjd - 40587) * 86400000);
export function fmtDate(mjd, withTime = false) {
  const d = mjdToDate(mjd).toISOString();
  return withTime ? d.slice(0, 16).replace('T', ' ') + ' UTC' : d.slice(0, 10);
}
// Month names in the language of the page. English keeps its own fixed list.
const MONTHS = locale === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  : Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2021, m, 15))));
/** A short date range: "21–30 Aug 2025", "21 Aug – 3 Sep 2025", "21 Dec 2025 – 3 Jan 2026". */
export function fmtRange(mjd0, mjd1) {
  const a = mjdToDate(mjd0), b = mjdToDate(mjd1), M = MONTHS;
  const d = x => x.getUTCDate(), m = x => M[x.getUTCMonth()], y = x => x.getUTCFullYear();
  if (y(a) !== y(b)) return `${d(a)} ${m(a)} ${y(a)} – ${d(b)} ${m(b)} ${y(b)}`;
  if (m(a) !== m(b)) return `${d(a)} ${m(a)} – ${d(b)} ${m(b)} ${y(b)}`;
  return d(a) === d(b) ? `${d(a)} ${m(a)} ${y(a)}` : `${d(a)}–${d(b)} ${m(b)} ${y(b)}`;
}
const MONTH_YEAR = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' });
export function fmtMonth(mjd) {
  return MONTH_YEAR.format(mjdToDate(mjd));
}

// ---------- sky geometry (tangent plane, north up, east left) ----------
const rad = Math.PI / 180;
export function skyToGrid(g, ra, dec) {
  const a0 = g.ra * rad, d0 = g.dec * rad, a = ra * rad, d = dec * rad, da = a - a0;
  const D = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(da);
  const xi = Math.cos(d) * Math.sin(da) / D * ARCSEC;
  const eta = (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(da)) / D * ARCSEC;
  const c = (g.n - 1) / 2;
  return [c - xi / g.scale, c + eta / g.scale];
}
export function gridToSky(g, x, y) {
  const c = (g.n - 1) / 2, xi = -(x - c) * g.scale / ARCSEC, eta = (y - c) * g.scale / ARCSEC;
  const d0 = g.dec * rad, rho = Math.hypot(xi, eta);
  if (rho === 0) return [g.ra, g.dec];
  const cc = Math.atan(rho), dec = Math.asin(Math.cos(cc) * Math.sin(d0) + eta * Math.sin(cc) * Math.cos(d0) / rho);
  const ra = g.ra * rad + Math.atan2(xi * Math.sin(cc), rho * Math.cos(d0) * Math.cos(cc) - eta * Math.sin(d0) * Math.sin(cc));
  return [((ra / rad) % 360 + 360) % 360, dec / rad];
}
/** Position of a catalogue source at a given year (linear proper motion, mas/yr). */
/**
 * "Today", for working out where a moving star is now: the middle of the current month. A position,
 * and with it everything kept on the device for that position, then stays the same all month. The
 * price is under half an arcsecond for the star with the largest proper motion in the sky, a twelfth of a SPHEREx pixel.
 */
export const epochNow = () => { const d = new Date(); return d.getUTCFullYear() + (d.getUTCMonth() + 0.5) / 12; };
export function propagate(src, epoch0, year) {
  const dt = year - epoch0;
  return [src.ra + (src.pmra || 0) * dt / 3.6e6 / Math.max(Math.cos(src.dec * rad), 1e-6), src.dec + (src.pmdec || 0) * dt / 3.6e6];
}
/**
 * Parallax: the yearly wobble of a nearby star caused by the Earth's trip around the Sun.
 * Returns the offset [east, north] in arcseconds at a given date for a parallax in milliarcseconds.
 * The Earth's position comes from the low-precision solar formulae of the Astronomical Almanac,
 * good to about 0.01 degrees: far better than a SPHEREx pixel needs.
 */
export function parallaxOffset(raDeg, decDeg, plxMas, mjd) {
  const n = mjd - 51544.5, g = (357.528 + 0.9856003 * n) * rad, q = 280.459 + 0.98564736 * n;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
  const eps = (23.439 - 0.00000036 * n) * rad;
  // Earth's position as seen from the Sun (equatorial axes, astronomical units) is minus the Sun's as seen from Earth.
  const X = -R * Math.cos(L), Y = -R * Math.cos(eps) * Math.sin(L), Z = -R * Math.sin(eps) * Math.sin(L);
  const a = raDeg * rad, d = decDeg * rad, p = plxMas / 1000;
  return [p * (X * Math.sin(a) - Y * Math.cos(a)), p * (X * Math.cos(a) * Math.sin(d) + Y * Math.sin(a) * Math.sin(d) - Z * Math.cos(d))];
}
export function fmtSex(ra, dec) {
  const h = ra / 15, hh = Math.floor(h), mm = Math.floor((h - hh) * 60), ss = ((h - hh) * 60 - mm) * 60;
  const sg = dec < 0 ? '-' : '+', a = Math.abs(dec), dd = Math.floor(a), dm = Math.floor((a - dd) * 60), ds = ((a - dd) * 60 - dm) * 60;
  const p = (v, n = 2) => String(v).padStart(n, '0');
  return `${p(hh)}h${p(mm)}m${p(ss.toFixed(2), 5)}s ${sg}${p(dd)}d${p(dm)}m${p(ds.toFixed(1), 4)}s`;
}
// The words people paste along with coordinates: "Right Ascension 08h55m10.831s, declination -7d14m42.53s", "RA=133.8 Dec=-7.2",
// and the same in the site's other languages.
const COORD_WORDS = /right\s+ascension|declination|ascensi[oó]n\s+recta|declinaci[oó]n|ascension\s+droite|d[eé]clinaison|rektaszension|deklination|rektascensja|deklinacja|sa[ğg]\s+a[çc][ıi]kl[ıi]k|dik\s+a[çc][ıi]kl[ıi]k|\bra\b|\bdecl?\b|[αδ]/gi;
/** Parse "ra dec" in decimal degrees or sexagesimal (RA in hours). Returns null for a name. */
export function parseCoords(text) {
  let t = text.trim().replace(/[−–]/g, '-');          // a typeset minus sign is a minus sign
  if (t.search(COORD_WORDS) >= 0) {
    // labelled coordinates: drop the labels, the equinox and every other word, keep what holds a number
    t = t.replace(COORD_WORDS, ' ').replace(/\(?\b[jb]\d{4}(?:\.\d+)?\b\)?/gi, ' ')
      .split(/[\s,;=()]+/).map(w => w.replace(/^:+|:+$/g, '')).filter(w => /\d/.test(w)).join(' ');
  }
  t = t.replace(/,/g, ' ').trim();
  let m = t.match(/^([+-]?\d+(?:\.\d+)?)\s*(?:°|deg|d)?\s+([+-]?\d+(?:\.\d+)?)\s*(?:°|deg|d)?$/i);
  if (m) { const ra = +m[1], dec = +m[2]; return (ra >= 0 && ra < 360 && Math.abs(dec) <= 90) ? { ra, dec } : null; }
  const num = '(\\d+(?:\\.\\d+)?)', sep = '\\s*[hd:°\\s]\\s*', sep2 = "\\s*[m:'′\\s]\\s*", end = '\\s*(?:s|"|″)?';
  const re = new RegExp(`^${num}${sep}${num}${sep2}${num}${end}\\s*[,\\s]\\s*([+-]?)${num}${sep}${num}${sep2}${num}${end}$`, 'i');
  m = t.match(re);
  if (m) {
    const ra = (+m[1] + m[2] / 60 + m[3] / 3600) * 15, dec = (m[4] === '-' ? -1 : 1) * (+m[5] + m[6] / 60 + m[7] / 3600);
    return (ra < 360 && Math.abs(dec) <= 90) ? { ra, dec } : null;
  }
  return null;
}

// ---------- epochs ----------
/** Split time-sorted frames into observing seasons (gaps longer than gapDays). */
export function splitEpochs(frames, gapDays = 30) {
  const eps = [];
  for (const f of frames) {
    const last = eps[eps.length - 1];
    if (last && f.mjd - last.t1 <= gapDays) { last.frames.push(f); last.t1 = f.mjd; }
    else eps.push({ t0: f.mjd, t1: f.mjd, frames: [f] });
  }
  eps.forEach((e, i) => { e.i = i; e.mid = (e.t0 + e.t1) / 2; e.frames.forEach(f => f.epoch = i); });
  return eps;
}

// ---------- image maths ----------
/** Per-pixel median of many frames, ignoring masked (NaN) pixels. */
export function medianStack(frames, npx) {
  const out = new Float32Array(npx), K = frames.length, buf = new Float32Array(K);
  const need = Math.max(1, Math.min(3, Math.ceil(K * 0.3)));
  const data = frames.map(f => f.data);
  for (let p = 0; p < npx; p++) {
    let m = 0;
    for (let k = 0; k < K; k++) {
      const v = data[k][p];
      if (v !== v) continue;
      let i = m++;                                // insert in order: the list is short, so this beats sorting it afterwards
      while (i > 0 && buf[i - 1] > v) { buf[i] = buf[i - 1]; i--; }
      buf[i] = v;
    }
    if (m < need) { out[p] = NaN; continue; }
    out[p] = m & 1 ? buf[m >> 1] : 0.5 * (buf[m / 2 - 1] + buf[m / 2]);
  }
  return out;
}
/** The k-th smallest value of a typed array, which it reorders in place (Hoare's quickselect): a median without sorting. */
function select(a, k) {
  let lo = 0, hi = a.length - 1;
  while (hi > lo) {
    const piv = a[(lo + hi) >> 1]; let i = lo, j = hi;
    while (i <= j) { while (a[i] < piv) i++; while (a[j] > piv) j--; if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; } }
    if (k <= j) hi = j; else if (k >= i) lo = i; else break;
  }
  return a[k];
}
/** Median, robust spread (1.4826 × the median absolute deviation) and quantiles of the finite values. The median and the
 *  spread are found by selection, the quantiles sort once and only when asked for (28 Nov 2026: the same figures as the
 *  two full sorts before, checked on 400 random arrays, about ten times faster where no quantile is needed). */
export function robustStats(a) {
  let m = 0; const v = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === x) v[m++] = x; }
  if (!m) return { med: 0, sig: 1, p: () => 1 };
  const w = v.subarray(0, m), at = f => Math.min(m - 1, Math.max(0, Math.round(f * (m - 1))));
  const med = select(w, at(0.5)), dev = new Float64Array(m);
  for (let i = 0; i < m; i++) dev[i] = Math.abs(w[i] - med);
  const sig = Math.max(1.4826 * select(dev, m >> 1), 1e-6);
  let sorted = null;
  return { med, sig, p: f => (sorted ||= w.slice().sort())[at(f)] };
}
export function subtract(a, b) {
  const o = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = a[i] - b[i];
  return o;
}

/** Brightness-weighted centroid within `r` pixels (any number, not only a whole one) of a place; null where nothing stands above the ground. */
export function centroid(img, n, x, y, r = 3) {
  // The loops step from pixel to pixel: a radius of 2.5 taken as it stood gave places between the pixels, where the
  // image holds nothing, and so never a centroid (until 22 Dec 2026 a tapped star was measured where the finger fell).
  const x0 = Math.round(x), y0 = Math.round(y), R = Math.ceil(r);
  const vals = [];
  for (let j = y0 - R - 3; j <= y0 + R + 3; j++) for (let i = x0 - R - 3; i <= x0 + R + 3; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    const v = img[j * n + i]; if (v === v) vals.push(v);
  }
  if (vals.length < 10) return null;
  vals.sort((a, b) => a - b);
  const bg = vals[vals.length >> 1];
  let sw = 0, sx = 0, sy = 0, peak = -Infinity;
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    if (Math.hypot(i - x, j - y) > r + 0.5) continue;
    const v = img[j * n + i] - bg; if (!(v > 0)) continue;
    sw += v; sx += v * i; sy += v * j; if (v > peak) peak = v;
  }
  if (!(sw > 0)) return null;
  return { x: sx / sw, y: sy / sw, peak, flux: sw };
}

/** Centroid that re-centres its window on what it finds, so that a source which has moved most of
 *  a window away from the starting point is still located without bias. */
export function locate(img, n, x, y, r = 3) {
  let m = centroid(img, n, x, y, r);
  for (let i = 0; i < 3 && m; i++) {
    const next = centroid(img, n, m.x, m.y, r);
    if (!next || Math.hypot(next.x - m.x, next.y - m.y) < 0.02) break;
    m = next;
  }
  return m;
}
/**
 * The place to measure for a press at (x, y): the middle of the star there, where something clear (five times the
 * image's noise `sig`) stands within `reach` pixels; else the very place pressed.
 */
export function snap(img, n, x, y, sig, reach = 3.5) {
  const m = locate(img, n, x, y, 2.5);
  return m && m.peak > 5 * sig && Math.hypot(m.x - x, m.y - y) <= reach ? { x: m.x, y: m.y } : { x, y };
}

/**
 * The clear stars of a stacked image, and the pixels where one is so bright that its core is missing: { stars: [{ x, y,
 * flux }], sat: [[x, y]] }. `noise`: per-pixel noise of one exposure; `sig`: of the stack; `edge`: pixels left out along the rim.
 */
export function fieldStars(img, n, scale, noise, sig, edge) {
  const stars = [], sat = [];
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const v = img[j * n + i];
    if (v !== v) { if ([img[j * n + i - 1], img[j * n + i + 1], img[(j - 1) * n + i], img[(j + 1) * n + i]].some(u => u > 40 * sig)) sat.push([i, j]); continue; }
    if (!(v > 0) || i < edge || j < edge || i >= n - edge || j >= n - edge) continue;
    let top = true;
    for (let dj = -2; dj <= 2 && top; dj++) for (let di = -2; di <= 2; di++) { const u = img[(j + dj) * n + i + di]; if (u !== u || u > v) { top = false; break; } }
    if (!top) continue;
    const a = aperture(img, n, scale, i, j, noise);
    if (a && a.flux > 6.5 * a.err) stars.push({ x: i, y: j, flux: a.flux });
  }
  return { stars, sat };
}
/**
 * Does the light at `s` ({ x, y, flux }) stand in the glow of a brighter star, so that what that star does would be
 * read as its own? Within 90″ of a saturated star; or fainter than the glow a brighter one still has at that distance.
 */
export function inGlow(s, { stars, sat }, scale) {
  const dist = b => Math.hypot(b.x - s.x, b.y - s.y) * scale;
  return sat.some(([i, j]) => Math.hypot(i - s.x, j - s.y) * scale < 90)
    || stars.some(b => b !== s && b.flux > s.flux && s.flux < b.flux * 0.006 * Math.pow(40 / Math.max(40, dist(b)), 2.2));
}

/** The holes stars leave in a stacked image, where they are too bright for the camera: groups of missing pixels in the
 *  brightest part of the field, [[x, y], …] each. A few flagged pixels, or a strip along the rim no exposure covers, are none. */
function starHoles(img, n, sat) {
  const lit = Float32Array.from(img.filter(v => v === v)).sort(); if (!lit.length) return [];
  const bright = lit[Math.floor(lit.length * 0.8)], seen = new Uint8Array(n * n), sure = new Set(sat.map(([i, j]) => j * n + i)), out = [];
  for (let p0 = 0; p0 < n * n; p0++) {
    if (seen[p0] || img[p0] === img[p0]) continue;
    const group = [p0], around = []; let rim = false, known = false; seen[p0] = 1;
    for (let k = 0; k < group.length; k++) {
      const p = group[k], i = p % n, j = (p - i) / n; if (sure.has(p)) known = true;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) { rim = true; continue; }
        const q = b * n + a; if (img[q] === img[q]) around.push(img[q]); else if (!seen[q]) { seen[q] = 1; group.push(q); }
      }
    }
    around.sort((a, b) => a - b);
    if (known || (!rim && group.length >= 6 && around[around.length >> 1] > bright)) out.push(group.map(p => [p % n, Math.floor(p / n)]));
  }
  return out;
}
/**
 * The star meant by a press at (x, y) aimed no better than `aim` arcseconds, on a stacked image: a star so bright that its
 * core is missing, if the press fell in its glare; else the brightest within reach, where a full `aim` away costs as much
 * as 2.5 magnitudes (the rule info.js has for the catalogues). Null where no clear star stands.
 */
export function pressed(img, n, scale, noise, sig, x, y, aim) {
  const { stars, sat } = fieldStars(img, n, scale, noise, sig, 3), away = (i, j) => Math.hypot(i - x, j - y) * scale;
  const hole = starHoles(img, n, sat).map(h => ({ h, d: Math.min(...h.map(p => away(...p))) })).filter(o => o.d <= Math.min(45, 1.5 * aim)).sort((a, b) => a.d - b.d)[0];
  if (hole) {
    const { h, d } = hole, mid = k => h.reduce((s, p) => s + p[k], 0) / h.length, cx = mid(0), cy = mid(1);
    const m = f => h.reduce((s, p) => s + f(p[0] - cx, p[1] - cy), 0) / h.length, xx = m(x => x * x), yy = m((x, y) => y * y), xy = m((x, y) => x * y);
    const lean = Math.hypot((xx - yy) / 2, xy), mean = (xx + yy) / 2, long = h.length > 12 && mean + lean > 1.45 * (mean - lean);          // 1.2 times as long as wide
    // two bright stars in one hole (Albireo): its middle is neither, or the brighter one, and a well aimed finger knows better
    return d < scale && (long || (aim < 12 && away(cx, cy) > 1.5 * aim)) ? { x, y } : { x: cx, y: cy };
  }
  const cost = s => 2.5 * away(s.x, s.y) / aim - 2.5 * Math.log10(s.flux);
  const best = stars.filter(s => away(s.x, s.y) <= aim).sort((a, b) => cost(a) - cost(b))[0];
  return best ? snap(img, n, best.x, best.y, sig, 2.5) : null;
}

/** Aperture photometry in mJy. Returns null when the aperture touches masked pixels. */
export function aperture(img, n, scale, x, y, sigma, rApArcsec = 9.2, rIn = 18, rOut = 30) {
  const ra = rApArcsec / scale, ri = rIn / scale, ro = rOut / scale, R = Math.ceil(ro);
  const x0 = Math.round(x), y0 = Math.round(y);
  if (x0 - R < 0 || y0 - R < 0 || x0 + R >= n || y0 + R >= n) {
    if (x0 - ra < 0 || y0 - ra < 0 || x0 + ra >= n || y0 + ra >= n) return null;
  }
  let sum = 0, nap = 0, bad = 0; const sky = [];
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    const d = Math.hypot(i - x, j - y), v = img[j * n + i];
    if (d <= ra) { if (v === v) { sum += v; nap++; } else bad++; }
    else if (d >= ri && d <= ro && v === v) sky.push(v);
  }
  if (bad > 0 || nap < 3 || sky.length < 8) return null;
  sky.sort((a, b) => a - b);
  const bg = sky[sky.length >> 1];
  const omega = (scale / ARCSEC) ** 2 * 1e9;      // MJy/sr per pixel -> mJy
  // Uncertainty, calibrated on how much real stars scatter from one exposure to the next:
  // the pixels of a resampled stamp are not independent, which makes the plain sum of variances
  // too small by a factor of about 2.4 (faint stars); and no star repeats better than about 3.5%,
  // because SPHEREx images are undersampled (bright stars).
  const flux = (sum - bg * nap) * omega, noise = 2.4 * sigma * Math.sqrt(nap + nap * nap / sky.length) * omega;
  return { flux, err: Math.hypot(noise, 0.035 * flux) };
}

/**
 * Measurements that stand alone: further out than all of their four neighbours in wavelength (within 3 %), by a third
 * of the level there and five times their own uncertainty. For the line of a spectrum whose exposures' own marks
 * (Archive.faultAt) are not known: a peak the star really has is carried by its neighbours too, a single bad exposure is not.
 */
export function lonePoints(pts) {
  const s = [...pts].sort((a, b) => a.lam - b.lam), out = new Set();
  s.forEach((p, i) => {
    const near = [s[i - 2], s[i - 1], s[i + 1], s[i + 2]].filter(q => q && Math.abs(q.lam / p.lam - 1) < 0.03).map(q => q.flux);
    if (near.length < 3) return;
    const gap = Math.max(5 * p.err, 0.3 * Math.abs(middle(near)));
    if (p.flux > Math.max(...near) + gap || p.flux < Math.min(...near) - gap) out.add(p);
  });
  return out;
}
/** The middle of some numbers; of an even count, half way between the two in the middle. */
function middle(v) { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
/**
 * Take out visit-to-visit brightness changes, detector by detector, so that a variable star's spectrum from different
 * visits lines up before absorption bands are measured in it. Only a change that stands out of the scatter of the
 * measurements (three times what their middle can stray, and 5 %: no star repeats better than about 3.5): evening out the noise itself moved a steady brown dwarf's
 * carbon dioxide dip from 17 to 20 % (26 Dec 2026). `visit(p)`: which visit a measurement belongs to.
 */
export function steadied(pts, visit) {
  const out = [];
  for (let d = 1; d <= 6; d++) {
    const v = pts.filter(p => p.det === d);
    if (v.length < 8) { out.push(...v); continue; }
    const ref = referenceSpectrum(v), by = new Map();
    for (const p of v) { const r = ref(p.lam); if (!(r > 0)) continue; const k = visit(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p.flux / r); }
    const fac = new Map([...by].map(([k, a]) => { const m = middle(a), e = 1.25 * 1.4826 * middle(a.map(x => Math.abs(x - m))) / Math.sqrt(a.length); return [k, a.length >= 3 && Math.abs(m - 1) > Math.max(3 * e, 0.05) ? m : 1]; }));
    for (const p of v) { const f = fac.get(visit(p)); out.push(f !== 1 && f > 0.2 && f < 5 ? { ...p, flux: p.flux / f, err: p.err / f } : p); }
  }
  return out;
}
/**
 * Is this the spectrum of a brown dwarf, told by its own light? Water vapour in air that cold takes away half and more of
 * the light at 1.4 and 1.9 microns; neither an ordinary star nor ice in the dust before one does. For when no catalogue
 * says what the object is (SIMBAD did not answer on 26 Dec 2026, and a brown dwarf was said to stand behind icy dust).
 */
export function coldAir(pts) {
  const deep = m => m && m.depth !== null && m.depth > 0.45 && m.depth > 6 * m.err, r = bandDepths(pts);
  return deep(r.find(m => m.band[0] === 1.34)) && deep(r.find(m => m.band[0] === 1.8));
}
/**
 * Which marked measurements of one detector (`faulty`: the archive's own mark, true or false) are not to be trusted. In
 * a faint object the mark picks out exposures that went wrong. On a bright star it stands on most of them (Barnard's
 * Star: 110 of 117) while they agree with one another to 2 or 3 %: there it tells of the star's brightness, not of a
 * failure, and they count (`common`). Told apart by its share: up to 17 % in the faint objects tried, 30 to 97 % in the bright ones.
 */
export function weighMarks(pts) {
  const known = pts.filter(p => p.faulty !== undefined), bad = known.filter(p => p.faulty);
  if (bad.length >= 8 && bad.length > 0.25 * known.length) for (const p of bad) { p.faulty = false; p.common = true; }
}
/**
 * A spectrum in a few dozen numbers, for its line: the middle of the measurements in steps of 2 % in wavelength (two
 * at least), over their own middle. Exposures the archive marks as faulty (`faulty`) are left out; one whose marks are
 * not known yet is left out only when it stands alone. Each step is then drawn towards the middle of itself and its two
 * neighbours as far as the scatter of the measurements around it allows: noise is smoothed, a peak that the measurements
 * agree on keeps its height. (Until 26 Dec 2026 the steps were 3 % and each was replaced by that middle outright, which
 * cut a brown dwarf's peak at 1.57 microns by 37 %.)
 */
export function specShape(pts) {
  const good = pts.filter(p => !p.spoiled && !p.faulty && p.flux === p.flux), lone = lonePoints(good);
  const v = good.filter(p => !((p.faulty === undefined || p.common) && lone.has(p))).sort((a, b) => a.lam - b.lam), step = [];
  // a window 2 % wide, moved on by half its width; where exposures are few, a wider one rather than a gap
  for (let k = v.length ? Math.floor(Math.log(v[0].lam) * 100) : 0; v.length && k <= Math.log(v[v.length - 1].lam) * 100 + 1; k++) {
    const within = w => v.filter(p => Math.abs(Math.log(p.lam) - k / 100) <= w); let g = within(0.01); if (g.length < 2) g = within(0.022); if (g.length < 2) continue;
    const x = g.reduce((t, p) => t + p.lam, 0) / g.length, last = step[step.length - 1];
    if (!last || x > last.x * 1.002) step.push({ g, x, y: middle(g.map(p => p.flux)) });
  }
  // how far the measurements of a step lie from the line through the steps: their scatter, without the slope inside the step
  step.forEach((q, i) => {
    q.s = 1.4826 * middle(q.g.map(p => { const o = step[p.lam < q.x ? i - 2 : i + 2] || step[p.lam < q.x ? i - 1 : i + 1], t = o ? (p.lam - q.x) / (o.x - q.x) : 0; return Math.abs(p.flux - (o ? q.y + t * (o.y - q.y) : q.y)); }));
  });
  const n = step.length, near = (i, d) => step[Math.min(n - 1, Math.max(0, i + d))];
  // e: how far the middle of so few, so scattered measurements can stray. Only what stands out of that is kept.
  for (const q of step) q.e = 1.25 * Math.max(q.s, middle([-3, -2, -1, 0, 1, 2, 3].map(d => near(step.indexOf(q), d).s))) / Math.sqrt(q.g.length);
  const calm = (i, m) => { const q = step[i], off = Math.abs(q.y - m); return off > 0 ? m + (q.y - m) * Math.max(0, 1 - (q.e / off) ** 2) : q.y; };
  // at either end nothing lies beyond to confirm a rise: there, the middle of the five last
  const end = i => (i < 2 ? step.slice(0, 5) : i > n - 3 ? step.slice(-5) : null);
  let ys = step.map((q, i) => (n >= 9 && end(i) ? middle(end(i).map(o => o.y)) : calm(i, middle([near(i, -2).y, q.y, near(i, 2).y])))); step.forEach((q, i) => { q.y = ys[i]; });          // against the windows that share no measurement with it
  ys = step.map((q, i) => calm(i, (near(i, -1).y + 2 * q.y + near(i, 1).y) / 4)); step.forEach((q, i) => { q.y = ys[i]; });          // and the small steps from one to the next
  const fine = step.map(q => [q.x, q.y]);
  const pos = fine.map(p => p[1]).filter(y => y > 0).sort((a, b) => a - b), mid = pos.length ? pos[Math.round(0.5 * (pos.length - 1))] : 0;
  return { xy: mid > 0 ? fine.map(([x, y]) => [+x.toFixed(4), +(y / mid).toPrecision(4)]) : [], mid, n: v.length, checked: pts.filter(p => p.faulty !== undefined).length };
}

/**
 * A star whose brightness differs from visit to visit has no one spectrum: a line through all of them steps from one
 * visit's level to another's wherever the telescope happened to look at a colour, and the steps look like bands (RW
 * Aurigae's line had a dip at 3.3 microns, right where methane is written; 26 Dec 2026). Evening the visits out by one
 * factor per detector does not mend it: they are alike at one end of a detector and a third apart at the other.
 * → null where the visits agree, else [{ k, xy (brightness itself; NaN: a stretch it did not look at), shape, n, mjd }], one line per visit.
 * They differ when, in some detector, two of them with eight measurements or more lie over 15 % apart and five times what their middles can stray.
 */
export function visitLines(pts, visit) {
  const good = pts.filter(p => !p.spoiled && !p.faulty && p.flux === p.flux); let apart = false;
  for (let d = 1; d <= 6 && !apart; d++) {
    const v = good.filter(p => p.det === d && !p.halo); if (v.length < 16) continue;
    const ref = referenceSpectrum(v), by = new Map();
    for (const p of v) { const r = ref(p.lam), k = visit(p); if (!(r > 0)) continue; if (!by.has(k)) by.set(k, []); by.get(k).push(p.flux / r); }
    const m = [...by.values()].filter(a => a.length >= 8).map(a => { const y = middle(a); return { y, e: 1.25 * 1.4826 * middle(a.map(x => Math.abs(x - y))) / Math.sqrt(a.length) }; });
    apart = m.some((a, i) => m.slice(i + 1).some(b => Math.abs(a.y - b.y) > Math.max(0.15, 5 * Math.hypot(a.e, b.e))));
  }
  if (!apart) return null;
  const by = new Map(); for (const p of good) { const k = visit(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
  const out = [...by].sort((a, b) => a[0] - b[0]).map(([k, v]) => {
    const shape = specShape(v), xy = []; if (shape.xy.length < 4) return null;
    for (const [x, y] of shape.xy) { const last = xy[xy.length - 1]; if (last && x > last[0] * 1.1) xy.push([(x + last[0]) / 2, NaN]); xy.push([x, y * shape.mid]); }
    return { k, xy, shape, n: v.length, mjd: middle(v.map(p => p.mjd)) };
  }).filter(Boolean);
  return out.length > 1 ? out : null;
}

/** Median spectrum on a log-wavelength grid; used as the reference for variability. */
export function referenceSpectrum(pts, step = 0.012) {
  const bins = new Map();
  for (const p of pts) {
    const k = Math.round(Math.log(p.lam) / step);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(p.flux);
  }
  const xs = [], ys = [];
  [...bins.keys()].sort((a, b) => a - b).forEach(k => {
    const v = bins.get(k).sort((a, b) => a - b);
    xs.push(Math.exp(k * step)); ys.push(v[v.length >> 1]);
  });
  return lam => {
    if (!xs.length) return NaN;
    if (lam <= xs[0]) return ys[0];
    if (lam >= xs[xs.length - 1]) return ys[ys.length - 1];
    let i = 1; while (xs[i] < lam) i++;
    const t = (lam - xs[i - 1]) / (xs[i] - xs[i - 1]);
    return ys[i - 1] * (1 - t) + ys[i] * t;
  };
}

/** Masked pixels that sit inside a very bright star are saturation, not missing sky.
 *  Returns a mask (1 = saturated core) grown outward from bright neighbours. */
export function saturatedMask(img, n, thresh) {
  const m = new Uint8Array(n * n);
  let changed = true, pass = 0;
  while (changed && pass++ < 12) {
    changed = false;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = j * n + i;
      if (m[p] || img[p] === img[p]) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const q = y * n + x;
        if (m[q] || img[q] > thresh) { m[p] = 1; changed = true; break; }
      }
    }
  }
  // The brightest stars of all (Betelgeuse) leave a hole so wide that the light at its rim is under that threshold:
  // a closed hole whose rim is the brightest light of the picture is such a star too.
  const seen = Uint8Array.from(m), lit = img.filter(v => v === v).sort();
  const bright = lit.length ? lit[Math.floor(0.9 * (lit.length - 1))] : Infinity;
  for (let s = 0; s < n * n; s++) {
    if (seen[s] || img[s] === img[s]) continue;
    const hole = [s], rim = []; let open = false; seen[s] = 1;
    for (let k = 0; k < hole.length; k++) {
      const p = hole[k], i = p % n, j = (p / n) | 0;
      if (!i || !j || i === n - 1 || j === n - 1) { open = true; continue; }
      for (const q of [p - 1, p + 1, p - n, p + n]) { if (img[q] === img[q]) rim.push(img[q]); else if (!seen[q]) { seen[q] = 1; hole.push(q); } }
    }
    if (!open && hole.length > 20 && rim.sort((x, y) => x - y)[rim.length >> 1] > bright) for (const p of hole) m[p] = 1;
  }
  return m;
}

/** Number of masked pixels inside the measurement aperture (saturated cores are masked). */
export function coreMasked(img, n, scale, x, y, rApArcsec = 9.2) {
  const ra = rApArcsec / scale, R = Math.ceil(ra), x0 = Math.round(x), y0 = Math.round(y);
  let bad = 0;
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    if (Math.hypot(i - x, j - y) <= ra && img[j * n + i] !== img[j * n + i]) bad++;
  }
  return bad;
}

/** Photometry for saturated stars: median surface brightness in a ring of the outer halo,
 *  which scales with the star's brightness even when the core is saturated. Masked pixels
 *  and neighbouring stars are tolerated by the median. Relative units. */
export function halo(img, n, scale, x, y, sigma, r1 = 21, width = 15) {
  const a = r1 / scale, b = (r1 + width) / scale, c = b + 30 / scale, d = c + 20 / scale, R = Math.ceil(d);
  const x0 = Math.round(x), y0 = Math.round(y);
  const ring = [], sky = []; let nr = 0;
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) {
    const dist = Math.hypot(i - x, j - y);
    if (dist < a || dist > d || (dist > b && dist < c)) continue;
    const v = (i >= 0 && j >= 0 && i < n && j < n) ? img[j * n + i] : NaN;
    if (dist <= b) { nr++; if (v === v) ring.push(v); }
    else if (v === v) sky.push(v);
  }
  const valid = nr ? ring.length / nr : 0;
  if (ring.length < 20 || sky.length < 30) return { valid, flux: NaN };
  ring.sort((p, q) => p - q); sky.sort((p, q) => p - q);
  const bg = sky[Math.floor(sky.length * 0.3)];      // lower quantile: the halo still reaches the sky ring
  const omega = (scale / ARCSEC) ** 2 * 1e9;
  // Halo measurements of one star scatter by 5 to 35% between exposures, whatever the photon noise says.
  const flux = (ring[ring.length >> 1] - bg) * nr * omega;
  return { valid, flux, err: Math.hypot(2.4 * sigma * 1.25 * Math.sqrt(nr) * omega, 0.15 * flux), halo: true };
}

/**
 * A saturated star is measured from its outer halo. That follows the shape of its spectrum within
 * one detector, but not its level: the halo of an overloaded star does not scale simply with its
 * brightness. So each such detector is scaled to join the neighbouring detector where their
 * wavelength ranges meet, working outward from the detectors that were measured normally.
 * Returns { det: factor } for the halo detectors. If every detector is saturated the chain starts
 * from the one with the most measurements, and the overall level stays arbitrary.
 */
export function stitchScales(pts) {
  const dets = [...new Set(pts.map(p => p.det))].sort((a, b) => a - b);
  const haloDets = new Set(pts.filter(p => p.halo).map(p => p.det));
  const scale = {};
  if (!haloDets.size) return scale;
  const med = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  // Level of one detector's spectrum at a boundary wavelength: a straight line in log-log through
  // the third of its points nearest that boundary.
  const edge = (det, lamB) => {
    const v = pts.filter(p => p.det === det && p.flux > 0).sort((a, b) => Math.abs(a.lam - lamB) - Math.abs(b.lam - lamB));
    const near = v.slice(0, Math.max(8, Math.ceil(v.length * 0.33)));
    if (near.length < 6) return NaN;
    const a = near.slice(0, near.length >> 1), b = near.slice(near.length >> 1);
    const xa = med(a.map(p => Math.log(p.lam))), ya = med(a.map(p => Math.log(p.flux)));
    const xb = med(b.map(p => Math.log(p.lam))), yb = med(b.map(p => Math.log(p.flux)));
    if (Math.abs(xb - xa) < 1e-4) return Math.exp(ya);
    const slope = Math.max(-6, Math.min(6, (yb - ya) / (xb - xa)));
    return Math.exp(ya + slope * (Math.log(lamB) - xa));
  };
  const done = new Set(dets.filter(d => !haloDets.has(d)));
  if (!done.size) {                                      // nothing to anchor on: keep the best-sampled detector as it is
    const start = dets.reduce((best, d) => (pts.filter(p => p.det === d).length > pts.filter(p => p.det === best).length ? d : best), dets[0]);
    scale[start] = 1; done.add(start);
  }
  for (let pass = 0; pass < 6; pass++) {
    for (const d of dets) {
      if (done.has(d)) continue;
      const est = [];
      for (const nb of [d - 1, d + 1]) {
        if (!done.has(nb)) continue;
        const lamB = nb < d ? DET_BANDS[d][0] : DET_BANDS[d][1];
        const mine = edge(d, lamB), theirs = edge(nb, lamB) * (scale[nb] ?? 1);
        if (mine > 0 && theirs > 0) est.push(theirs / mine);
      }
      if (!est.length) continue;
      scale[d] = Math.exp(est.reduce((s, x) => s + Math.log(x), 0) / est.length);
      done.add(d);
    }
  }
  return scale;
}

/** Split long, continuously observed seasons into roughly monthly pieces. */
export function refineEpochs(eps, maxDays = 60, chunkDays = 40) {
  const out = [];
  for (const [t0, t1] of eps) {
    const span = t1 - t0;
    if (span <= maxDays) { out.push([t0, t1]); continue; }
    const k = Math.ceil(span / chunkDays), step = span / k;
    for (let i = 0; i < k; i++) out.push([t0 + i * step, i === k - 1 ? t1 : t0 + (i + 1) * step - 1e-6]);
  }
  return out;
}

// ---------- molecular absorption bands ----------
/** Wavelength ranges where common molecules absorb, with comparison windows on either side. */
export const MOLECULES = [
  // Comparison windows stay clear of detector edges, where sensitivity drops and
  // measurements scatter; each band is compared with clean spectrum on both sides.
  { name: 'Water vapour', f: 'H₂O', band: [1.34, 1.48], side: [[1.22, 1.31], [1.55, 1.62]] },
  { name: 'Water vapour', f: 'H₂O', band: [1.80, 1.98], side: [[1.68, 1.75], [2.05, 2.15]], glow: 'Hydrogen gas (Paschen α)' },
  { name: 'Carbon monoxide, methane', f: 'CO, CH₄', band: [2.28, 2.38], side: [[2.05, 2.18], null] },
  // Beyond 3.5 microns a cold object's spectrum climbs steeply towards its 4-micron peak, so the
  // long-wavelength comparison window sits on that peak, where the spectrum is level again.
  { name: 'Water vapour', f: 'H₂O', band: [2.55, 2.85], side: [[2.05, 2.18], [3.90, 4.10]] },
  // In a cold atmosphere this dip is methane gas; towards a young star inside a cloud it is water ice.
  { name: 'Methane, or water ice', f: 'CH₄', band: [3.15, 3.50], side: [[2.05, 2.18], [3.90, 4.10]], glow: 'Carbon-rich dust (PAH)' },
  { name: 'Carbon dioxide, gas or ice', f: 'CO₂', band: [4.20, 4.33], side: [[4.05, 4.15], [4.46, 4.54]] },
  { name: 'Carbon monoxide', f: 'CO', band: [4.56, 4.80], side: [[4.46, 4.54], [4.90, 4.98]], glow: 'Hydrogen gas (Pfund β)' },
];

/**
 * Where ices on the surface of a cold body of the solar system absorb sunlight, with comparison windows on either
 * side. Methane ice covers Pluto, Eris and Makemake; its bands are the ones seen in Pluto's spectrum since the 1970s.
 */
/**
 * Ices in the cold dust between a star and us: water ice near 3.05 microns, carbon dioxide ice at 4.27 and carbon
 * monoxide ice at 4.67, the three that the SPHEREx ices investigation maps. The carbon dioxide and carbon monoxide
 * bands are narrow, a few hundredths of a micron, so their windows are narrow too and three measurements will do
 * (`min`); the comparison windows sit just clear of the bands' wings. Tamura 8, behind the Taurus cloud, shows all
 * three (about 72, 71 and 29 % deep, 24 Nov 2026). A brown dwarf's water and methane also darken 3 microns, so these
 * rows are shown only where the narrow carbon dioxide ice dip is beyond doubt (see renderMolecules).
 */
export const LINE_ICES = [
  { name: 'Water ice', f: 'H₂O', band: [2.95, 3.10], side: [[2.55, 2.75], [3.70, 3.85]] },
  { name: 'Carbon dioxide ice', f: 'CO₂', band: [4.25, 4.285], side: [[4.14, 4.215], [4.31, 4.38]], min: 3 },
  { name: 'Carbon monoxide ice', f: 'CO', band: [4.66, 4.68], side: [[4.59, 4.645], [4.70, 4.76]], min: 3 },
];

export const ICES = [
  { name: 'Methane ice', f: 'CH₄', band: [1.30, 1.43], side: [[1.22, 1.29], [1.50, 1.60]] },
  { name: 'Methane ice', f: 'CH₄', band: [1.62, 1.83], side: [[1.50, 1.60], [1.92, 2.08]] },
  { name: 'Methane ice', f: 'CH₄', band: [2.15, 2.45], side: [[1.92, 2.08], [2.55, 2.80]] },
  // Beyond 3 microns methane ice leaves no bright stretch to compare with on the long side: the band is set against the short side alone.
  { name: 'Methane ice', f: 'CH₄', band: [3.15, 3.60], side: [[2.55, 2.80], null] },
];
/**
 * Where the gases around an active comet glow: each takes up sunlight and gives it back at its own wavelengths.
 * With a stretch of plain spectrum on either side to compare with. These are the four that the SPHEREx team reports
 * around comet 3I/ATLAS (Lisse et al. 2026, arXiv:2512.07318 and arXiv:2601.06759); "organic molecules" are the ones
 * with carbon-hydrogen bonds, which all glow near 3.4 microns. `said` is the name inside a sentence.
 */
export const GASES = [
  { name: 'Water vapour', said: 'water vapour', f: 'H₂O', band: [2.60, 2.76], side: [[2.28, 2.52], [2.84, 3.06]] },
  { name: 'Organic molecules', said: 'organic molecules', f: 'C–H', band: [3.25, 3.55], side: [[3.00, 3.20], [3.62, 3.96]] },
  { name: 'Carbon dioxide', said: 'carbon dioxide', f: 'CO₂', band: [4.20, 4.33], side: [[4.00, 4.16], [4.40, 4.54]] },
  { name: 'Carbon monoxide', said: 'carbon monoxide', f: 'CO', band: [4.58, 4.80], side: [[4.40, 4.54], [4.84, 5.00]] },
];
/**
 * Which of those bands glow in a set of measurements [{ lam, flux, err }]. The yardstick is the plain spectrum beside
 * the band, and of its two sides the brighter one: a spectrum that merely falls away on one side (the edge of an ice
 * band) is then not read as a glow. A band glows when two or more of its measurements stand above the yardstick by
 * five times their uncertainty and by three tenths at least: one stray measurement is not enough.
 * For each band: { glows, times } with `times` how many times as bright the brightest of those measurements is as
 * the yardstick; `times` is null when there are too few measurements in or beside the band to say.
 */
export function glowBands(pts, table = GASES) {
  const mid = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  return table.map(m => {
    const inside = pts.filter(p => p.lam >= m.band[0] && p.lam <= m.band[1]);
    const sides = m.side.map(r => pts.filter(p => p.lam >= r[0] && p.lam <= r[1])).filter(v => v.length >= 3)
      .map(v => { const x = medMad(v.map(p => p.flux)); return { med: x.med, err: Math.max(x.err, mid(v.map(p => p.err)) / Math.sqrt(v.length)) }; });
    if (inside.length < 2 || !sides.length) return { ...m, glows: false, times: null };
    const base = sides.reduce((a, b) => (b.med > a.med ? b : a));
    const level = Math.max(base.med, 2 * base.err, 1e-6);          // a level too faint to tell from nothing still sets a floor: twice its uncertainty
    const up = inside.filter(p => p.flux - level > 5 * Math.hypot(p.err, base.err) && p.flux > 1.3 * level);
    return { ...m, level, glows: up.length >= 2, times: up.length >= 2 ? Math.max(...up.map(p => p.flux)) / level : 0 };
  });
}
/** How bright sunlight is at a wavelength (microns), up to a constant: a black body at the Sun's 5772 K, in the units the measurements use. */
const sunlight = lam => 1 / (lam ** 3 * (Math.exp(14387.77 / (lam * 5772)) - 1));

function medMad(v) {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b), med = s[s.length >> 1];
  const dev = s.map(x => Math.abs(x - med)).sort((a, b) => a - b);
  return { med, err: 1.4826 * dev[dev.length >> 1] / Math.sqrt(v.length), n: v.length };
}
/** Depth of each band relative to the spectrum on either side (1 = fully absorbed, 0 = flat). */
export function bandDepths(pts, table = MOLECULES, body = false) {
  // A body of the solar system is seen during one visit only, at a few stops of the telescope: fewer measurements
  // have to do, and each median is trusted no further than the measurements it is made of.
  // It shines by sunlight thrown back, which itself fades towards longer wavelengths: its measurements are divided
  // by the Sun's own spectrum first, so that a surface which reflects all colours alike comes out level.
  const needCore = body ? 3 : 5, needSide = body ? 3 : 4;
  const inRange = r => pts.filter(p => !p.halo && p.lam >= r[0] && p.lam <= r[1]).map(p => (body ? { flux: p.flux / sunlight(p.lam), err: p.err / sunlight(p.lam) } : p));
  const stat = v => {
    const m = medMad(v.map(p => p.flux));
    if (m && body) { const e = v.map(p => p.err).sort((a, b) => a - b); m.err = Math.max(m.err, e[e.length >> 1] / Math.sqrt(v.length)); }
    return m;
  };
  // Starlight fades towards longer wavelengths, at most as fast as a very hot body does: with the square of the wavelength.
  const hot = (from, to) => (from / to) ** 2;
  return table.map(m => {
    if (pts.some(p => p.halo && p.lam >= m.band[0] && p.lam <= m.band[1])) return { ...m, depth: null, why: 'star too bright to tell' };
    const core = stat(inRange(m.band));
    const sides = m.side.map(r => (r ? { c: (r[0] + r[1]) / 2, ...(stat(inRange(r)) || { n: 0 }) } : { n: 0 })).filter(x => x.n >= needSide);
    if (!core || core.n < (m.min || needCore) || sides.length < m.side.filter(Boolean).length) return { ...m, depth: null };
    const mid = (m.band[0] + m.band[1]) / 2;
    let cont, cerr;
    if (sides.length === 2 && sides[0].med > 0 && sides[1].med > 0) {
      // Interpolate the surroundings as a power law (straight line in log-log), so the
      // smooth downward slope of an ordinary star's spectrum is not mistaken for a dip.
      const t = Math.log(mid / sides[0].c) / Math.log(sides[1].c / sides[0].c);
      cont = Math.exp(Math.log(sides[0].med) * (1 - t) + Math.log(sides[1].med) * t);
      cerr = cont * Math.hypot(sides[0].err / sides[0].med * (1 - t), sides[1].err / sides[1].med * t);
    } else { const sd = sides.find(x => x.med > 0); if (!sd) return { ...m, depth: null }; cont = sd.med; cerr = sd.err; }
    if (!(cont > 0) || cont < 12 * cerr) {
      // Not clear enough: either the spot is faint, or it is bright but its measurements disagree.
      const near = pts.filter(p => !p.halo && p.err > 0 && p.lam >= m.band[0] - 0.3 && p.lam <= m.band[1] + 0.3).map(p => p.flux / p.err).sort((a, b) => a - b);
      return { ...m, depth: null, why: near.length && near[near.length >> 1] > 10 ? 'too uneven to tell' : 'too faint to tell' };
    }
    // A star's band with a comparison window on its short side only (carbon monoxide at 2.3 microns: beyond it the detector
    // ends): the level under it is somewhere between flat and the steepest fall starlight can have. Only what lies below
    // the one is a dip, and only what lies above the other a glow. Against a flat level alone, the plain fall of light
    // read as a dip of 12 to 16 % (until 22 Dec 2026: 8 of 25 ordinary field stars were said to show "traces of carbon monoxide or methane").
    if (!body && m.side.includes(null)) {
      const low = cont * hot(sides[0].c, mid);
      if (core.med < low) { cont = low; cerr *= hot(sides[0].c, mid); }
      else if (core.med <= cont) return { ...m, depth: 0, err: Math.hypot(core.err, cerr) / cont };
    }
    return { ...m, depth: 1 - core.med / cont, err: Math.hypot(core.err, cerr * core.med / cont) / cont };
  });
}
