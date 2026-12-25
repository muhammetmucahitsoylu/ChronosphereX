// The sky over a place at a moment, drawn as a round map: 5,000 stars, the constellations' figures, the Milky Way, the Moon
// with its phase, the planets, and the colour of the air at that hour. Shared by "Tonight" and "The sky that night".
// Everything is worked out on the device, from the orbits in js/ephem.js and the tables in data/.
import { planet, moon } from './ephem.js';
import { gmst, precession } from './point.js';
import * as Names from './names.js';

const SHOWN = ['Orion', 'Ursa Major', 'Scorpius', 'Crux', 'Cassiopeia', 'Cygnus', 'Leo', 'Taurus', 'Gemini', 'Sagittarius', 'Pegasus', 'Virgo', 'Lyra', 'Aquila', 'Centaurus', 'Canis Major', 'Ursa Minor', 'Andromeda', 'Perseus', 'Auriga', 'Boötes', 'Aquarius', 'Capricornus', 'Libra', 'Aries', 'Pisces', 'Cancer', 'Ophiuchus', 'Hercules', 'Draco', 'Carina', 'Hydra'];          // in the order in which they get their room
export const PLANETS = [['venus', 'rgb(255,243,214)', 3.6], ['jupiter', 'rgb(255,226,184)', 3.3], ['mars', 'rgb(255,154,107)', 2.7], ['saturn', 'rgb(245,220,154)', 2.6], ['mercury', 'rgb(230,220,203)', 2.2]];

const RAD = Math.PI / 180;
let lang = 'en', T = {};
/** The words on the map: { sun, names: { moon, venus, … }, dirs: "N,E,S,W" }, and the language of the constellations' names. */
export function speak(l, words) { lang = l; T = words; }
const styles = {};
export const css = v => (styles[v] ||= getComputedStyle(document.documentElement).getPropertyValue(v).trim());
export const caps = t => t.toLocaleUpperCase(lang);
export const spaced = (x, v) => { if ('letterSpacing' in x) x.letterSpacing = `${v}px`; };

// ---- the sky's own things, as directions in the frame of 2000
export const vec = (ra, dec) => { const a = ra * RAD, d = dec * RAD, c = Math.cos(d); return [c * Math.cos(a), c * Math.sin(a), Math.sin(d)]; };
export let stars = null, bright = [], figures = [], labels = [], every = [], known = [], way = null, luna = null, helios = null;          // every: the names of all the constellations, labels: of those the round map names; known: the stars that have a name, { name, m, far, v }
/** The nine numbers that turn a direction of the frame of 2000 into (east, north, up) at a place and a moment; `spin` turns the sky on by so many degrees. */
export function frame(ms, lat, lon, spin = 0) {
  const P = precession(ms), th = (gmst(ms) + lon + spin) * RAD, f = lat * RAD, st = Math.sin(th), ct = Math.cos(th), sf = Math.sin(f), cf = Math.cos(f);
  const Q = [-st, ct, 0, -sf * ct, -sf * st, cf, cf * ct, cf * st, sf], M = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(Q[3 * i] * P[j] + Q[3 * i + 1] * P[3 + j] + Q[3 * i + 2] * P[6 + j]);
  return M;
}
export const turn = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
export const seen = (M, o) => { const [e, n, u] = turn(M, vec(o.ra, o.dec)); return { alt: Math.asin(Math.max(-1, Math.min(1, u))) / RAD, az: (Math.atan2(e, n) / RAD + 360) % 360 }; };
/** Everything about a moment that the drawing and the words need. */
export function scene(ms, lat, lon) {
  const M = frame(ms, lat, lon), sun = planet('sun', ms), mo = moon(ms, lat, lon);
  return { ms, lat, lon, M, sun: { ...sun, ...seen(M, sun) }, moon: { ...mo, ...seen(M, mo), growing: moon(ms + 6 * 3600e3).lit > moon(ms).lit }, planets: PLANETS.map(([id, colour, size]) => { const p = planet(id, ms); return { id, colour, size, ...p, ...seen(M, p) }; }) };
}

// a star's colour from its B-V, a little stronger than the eye sees it
const TINT = [[-0.4, [160, 190, 255]], [0, [205, 220, 255]], [0.4, [248, 248, 255]], [0.8, [255, 240, 214]], [1.2, [255, 214, 165]], [2, [255, 178, 118]]];
function tint(bv) { let i = 1; while (i < TINT.length - 1 && bv > TINT[i][0]) i++; const [a, A] = TINT[i - 1], [b, B] = TINT[i], t = Math.max(0, Math.min(1, (bv - a) / (b - a))); return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join()})`; }

const GREY = [0.3, 0.59, 0.11], COOL = [0.97, 0.98, 1.05];
/** The Milky Way over a place, as a round picture N points wide (js reads the map of the whole sky point by point). */
function wayDisc(M, N) {
  const c = document.createElement('canvas'); c.width = c.height = N; if (!way) return c;
  // kept in memory: in the Android app's browser a picture from the graphics chip, laid through a clip on a canvas kept in memory, wipes all that lies outside the clip
  const x = c.getContext('2d', { willReadFrequently: true }), out = x.createImageData(N, N), D = out.data, { data: S, width: W, height: H } = way, half = N / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (i + 0.5 - half) / half, dy = (j + 0.5 - half) / half, r = Math.hypot(dx, dy); if (r > 1.01) continue;
    const z = r * Math.PI / 2, s = r ? Math.sin(z) / r : 0, e = -dx * s, n = -dy * s, u = Math.cos(z);
    const X = M[0] * e + M[3] * n + M[6] * u, Y = M[1] * e + M[4] * n + M[7] * u, Z = M[2] * e + M[5] * n + M[8] * u;
    // the map has right ascension 0 in the middle, growing to the left
    let px = (0.5 - Math.atan2(Y, X) / (2 * Math.PI)) * W - 0.5, py = (0.5 - Math.asin(Z > 1 ? 1 : Z < -1 ? -1 : Z) / Math.PI) * H - 0.5; if (px < 0) px += W; if (py < 0) py = 0; if (py > H - 1.001) py = H - 1.001;
    const x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, a = 4 * (y0 * W + x0 % W), b = 4 * (y0 * W + (x0 + 1) % W), k = 4 * (j * N + i), w = 4 * W;
    let l = 0; for (let q = 0; q < 3; q++) l += (D[k + q] = (S[a + q] * (1 - fx) + S[b + q] * fx) * (1 - fy) + (S[a + w + q] * (1 - fx) + S[b + w + q] * fx) * fy) * GREY[q];
    const f = 0.35 + 0.65 * Math.min(1, l / 110), top = l > 150 ? (150 + (l - 150) * 0.35) / l : 1;          // the darkest parts a little darker, the brightest held back
    for (let q = 0; q < 3; q++) D[k + q] = (l * COOL[q] * 0.62 + D[k + q] * 0.38) * f * top;
    D[k + 3] = 255;
  }
  x.putImageData(out, 0, 0); return c;
}

/** A soft light round a bright thing. */
export function halo(x, [a, b], r, colour, strength) { const g = x.createRadialGradient(a, b, 0, a, b, r), was = x.globalAlpha; g.addColorStop(0, colour); g.addColorStop(0.35, colour.replace('rgb(', 'rgba(').replace(')', ',.35)')); g.addColorStop(1, colour.replace('rgb(', 'rgba(').replace(')', ',0)')); x.globalAlpha = was * strength; x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 2 * Math.PI); x.fill(); x.globalAlpha = was; }
/** The Sun at `at`, its disc r wide each way, its own north towards `north` (an angle on the screen): NASA's picture in ultraviolet light (scripts/sun_build.py), a plain disc before it has come. */
export function sunFace(x, at, r, north) {
  halo(x, at, r * 4, 'rgb(255,196,110)', 0.6);
  if (!helios) { x.fillStyle = '#ffe9b8'; x.beginPath(); x.arc(...at, r, 0, 2 * Math.PI); x.fill(); return; }
  x.save(); x.translate(...at); x.rotate(north + Math.PI / 2); x.imageSmoothingQuality = 'high'; x.drawImage(helios, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5); x.restore();
}
/** Where the Sun's north pole points. */
export const SUN_POLE = vec(286.13, 63.87);
/** The Moon at `at`, r wide each way, `lit` of its face lit (0 to 1): towards `sunward`, its own north towards `north` (angles on the screen). `day`: how much of the day's light is in the air; K: a thin line's width; `glow`: its light round it. */
export function moonFace(x, at, r, sunward, north, lit, { day = 0, alpha = 1, K = 1, glow: shine = true } = {}) {
  x.save(); x.translate(...at); x.rotate(sunward);
  if (shine) { const glow = x.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.6); glow.addColorStop(0, `rgba(240,232,212,${0.32 * lit})`); glow.addColorStop(1, 'rgba(240,232,212,0)'); x.fillStyle = glow; x.beginPath(); x.arc(0, 0, r * 2.6, 0, 2 * Math.PI); x.fill(); }
  const c = 1 - 2 * lit;
  if (luna) {
    // NASA's picture of the near side, its north towards the pole of the Earth's orbit (the Moon's own axis keeps within 1.5 degrees of it), and the night on it: dark, by day the blue of the air
    x.save(); x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.clip(); x.rotate(north + Math.PI / 2 - sunward); x.imageSmoothingQuality = 'high'; x.drawImage(luna, -r, -r, 2 * r, 2 * r); x.restore();
    x.save(); x.beginPath(); x.arc(0, 0, r * 1.01, 0, 2 * Math.PI); x.clip(); x.fillStyle = day > 0.6 ? 'rgba(62,112,172,.9)' : 'rgba(12,17,34,.9)';
    for (const o of [0.05, 0, -0.05]) { x.globalAlpha = alpha * (o ? 0.5 : 0.75); const q_ = Math.max(-1, Math.min(1, c + o * 2 * Math.min(1, 4 * lit * (1 - lit)))); x.beginPath(); x.arc(0, 0, r * 1.02, Math.PI / 2, -Math.PI / 2); x.ellipse(0, 0, Math.abs(q_) * r * 1.02, r * 1.02, 0, -Math.PI / 2, Math.PI / 2, q_ < 0); x.fill(); }
    x.restore(); x.globalAlpha = alpha;
  } else {
    x.fillStyle = '#39415a'; x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.fill();
    x.fillStyle = '#f4ead4'; x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(c) * r, r, 0, Math.PI / 2, -Math.PI / 2, c > 0); x.fill();
  }
  x.strokeStyle = 'rgba(244,234,212,.22)'; x.lineWidth = 0.35 * K; x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.stroke();
  if (lit > 0.005 && lit < 0.12) { x.strokeStyle = '#f4ead4'; x.lineWidth = 0.6 * K; x.beginPath(); x.arc(0, 0, r, -1.2, 1.2); x.stroke(); }          // a thin crescent still shows which side is lit
  x.restore();
}
/** Draw the sky on `x` around (cx, cy) with radius R. `k`: how large the words are. `words`: 0 to 1, how far the names have come up. `spin`: degrees the sky is still turned by. `dark`: without the light of day.
 *  `art`: for a picture to keep, its colours (see LOOKS): a ring of degrees round the sky, and only the names of the Moon, the planets and a few stars. `bare`: without any words. `trail`: the stars drawn as the arcs they went through in the last so many degrees, as on a long exposure. `thick`: how large the stars are, where not as the sky. `all`: the constellations' names too. `mark`: a direction with a ring round it. `quick`: for a sky that moves: no stars below the fifth magnitude, plainer words. */
export function draw(x, cx, cy, R, k, s, { words = 1, spin = 0, fine = 1100, dark = false, art = null, bare = false, trail = 0, thick = 0, all = false, mark = null, quick = false, sides = null } = {}) {
  const M = spin ? frame(s.ms, s.lat, s.lon, spin) : s.M, K = thick || R / 170, scale = x.getTransform().a || 1;
  const put = ([e, n, u]) => { const z = Math.acos(u > 1 ? 1 : u < -1 ? -1 : u), h = Math.hypot(e, n) || 1e-9, r = z / (Math.PI / 2) * R; return [cx - e / h * r, cy - n / h * r]; };
  const disc = new Path2D(); disc.arc(cx, cy, R, 0, 2 * Math.PI);
  // the colour of the air at this hour: near black in the dark, deep blue in the twilight, blue by day
  const day = Math.max(0, Math.min(1, (s.sun.alt + 16) / 18)) * (spin || dark ? 0 : 1), mix = (a, b, c) => { const [p, q, t] = day < 0.5 ? [a, b, 2 * day] : [b, c, 2 * day - 1]; return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`; };
  const air = x.createRadialGradient(cx, cy, 0, cx, cy, R); air.addColorStop(0, mix([5, 9, 22], [15, 32, 74], [44, 96, 160])); air.addColorStop(0.65, mix([8, 14, 33], [22, 46, 98], [58, 114, 178])); air.addColorStop(1, mix([19, 31, 64], [44, 78, 138], [112, 160, 208]));
  x.save(); x.fillStyle = air; x.fill(disc); x.clip(disc);
  const N = Math.min(fine, Math.round(2 * R * (x.getTransform().a || 1)));
  x.globalAlpha = 0.74 - 0.56 * Math.min(1, 1.3 * day); x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.drawImage(wayDisc(M, N), cx - R, cy - R, 2 * R, 2 * R); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  // the Sun's glow, or the light left in the sky where it went down
  if (day) {
    const [a, b] = put(turn(M, vec(s.sun.ra, s.sun.dec))), up = s.sun.alt > -0.8, l = x.createRadialGradient(a, b, 0, a, b, (up ? 0.75 : 0.95) * R), g = up ? 0.85 : 0.75 * Math.min(1, 1.6 * day);
    l.addColorStop(0, `rgba(255,206,136,${g})`); l.addColorStop(0.2, `rgba(252,178,120,${0.66 * g})`); l.addColorStop(0.5, `rgba(214,160,160,${0.24 * g})`); l.addColorStop(1, 'rgba(150,170,210,0)');
    x.fillStyle = l; x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  }
  // the constellations' figures
  x.globalAlpha = Math.max(0, 1 - Math.abs(trail) / 14); x.strokeStyle = art ? 'rgba(170,196,240,.30)' : 'rgba(150,184,240,.34)'; x.lineWidth = Math.max(0.7, (art ? 0.55 : 0.75) * K); x.lineJoin = 'round'; x.beginPath();
  for (const l of figures) { let was = null; for (const v of l) { const p = turn(M, v); if (p[2] > -0.35) { const at = put(p); if (was) { x.moveTo(...was); x.lineTo(...at); } was = at; } else was = null; } }
  x.stroke(); x.globalAlpha = 1;
  // the sky in motion: each brighter star as a thin arc, fading behind it
  const moving = Math.abs(trail) > 0.8;
  if (moving) {
    const n = 3 * Math.min(14, 2 + Math.ceil(Math.abs(trail) / 3)), path = Array.from({ length: n + 1 }, (_, j) => frame(s.ms, s.lat, s.lon, spin + trail * j / n));
    for (let i = Math.min(stars?.length || 0, 620) - 1; i >= 0; i--) {
      const o = stars[i], at = []; for (let j = 0; j <= n; j += o.m < 2 ? 1 : 3) { const p = turn(path[j], o.v); if (p[2] < -0.02) break; at.push(put(p)); }
      if (at.length < 2) continue; const g = x.createLinearGradient(...at[0], ...at.at(-1)), a = o.m > 3 ? 0.5 : 0.85; for (const [t, f] of [[0, 1], [0.3, 0.62], [0.65, 0.22], [1, 0]]) g.addColorStop(t, o.c.replace('rgb(', 'rgba(').replace(')', `,${a * f})`));
      x.strokeStyle = g; x.lineWidth = Math.max(0.5, 3 * 10 ** (-0.13 * o.m)) * K; x.beginPath(); at.forEach((q_, j) => (j ? x.lineTo(...q_) : x.moveTo(...q_))); x.stroke();
    }
    x.globalAlpha = 1;
  }
  // the stars, the faint ones first
  for (let i = (stars?.length || 0) - 1; i >= 0; i--) {
    const o = stars[i]; if (quick && o.m > 5) continue; const p = turn(M, o.v); if (p[2] < -0.005) continue;
    const [a, b] = put(p), r = Math.max(0.3, 2.35 * 10 ** (-0.155 * o.m)) * K;
    x.fillStyle = o.c;
    if (o.m < 1.8 && !moving) { x.globalAlpha = 1; halo(x, [a, b], r * 4, o.c, 0.5); x.fillStyle = o.c; }
    x.globalAlpha = o.m > 5 ? 0.55 : o.m > 4 ? 0.8 : 1;
    if (r * (x.getTransform().a || 1) < 0.9) x.fillRect(a - r, b - r, 2 * r, 2 * r); else { x.beginPath(); x.arc(a, b, r, 0, 2 * Math.PI); x.fill(); }
  }
  x.globalAlpha = 1;
  const marks = [];          // what has a name: { at, r, name, rank }
  x.restore(); x.save();          // the Moon, the Sun and the planets stand whole, also on the horizon
  if (words > 0) {
    x.globalAlpha = words;
    if (s.sun.alt > -0.8) {
      const v = vec(s.sun.ra, s.sun.dec), at = put(turn(M, v)), r = 8.5 * K, n_ = v.map((c, i) => c + 0.03 * SUN_POLE[i]), m = Math.hypot(...n_), top = put(turn(M, n_.map(c => c / m)));
      sunFace(x, at, r, Math.atan2(top[1] - at[1], top[0] - at[0])); marks.push({ at, r: r * 1.3, name: T.sun, colour: '#ffe9b8' });
    }
    if (s.moon.alt > 0) {
      const v = vec(s.moon.ra, s.moon.dec), at = put(turn(M, v));
      const r = Math.max(2.8 * K, Math.min(9 * K, ...s.planets.filter(p => p.alt > 0).map(p => { const [a, b] = put(turn(M, vec(p.ra, p.dec))); return Math.hypot(a - at[0], b - at[1]) - (p.size + 1.6) * K; })));          // drawn larger than it looks, but never over a planet
      // its lit side looks along the sky towards the Sun: a step that way, and how the step lies on the map
      const w = vec(s.sun.ra, s.sun.dec), step = v.map((c, i) => c + 0.03 * w[i]), l = Math.hypot(...step), to = put(turn(M, step.map(c => c / l))), way_ = Math.atan2(to[1] - at[1], to[0] - at[0]);
      const e = vec(270, 66.56), n_ = v.map((a, i) => a + 0.03 * e[i]), m = Math.hypot(...n_), top = put(turn(M, n_.map(a => a / m)));
      moonFace(x, at, r, way_, Math.atan2(top[1] - at[1], top[0] - at[0]), s.moon.lit, { day: Math.min(1, day * 1.4), alpha: words, K });
      marks.unshift({ at, r: r * 1.15, name: T.names.moon, colour: '#f4ead4' });
    }
    for (const p of s.planets) if (p.alt > 0) { const at = put(turn(M, vec(p.ra, p.dec))), r = p.size * K; halo(x, at, r * 4, p.colour, 0.6); x.fillStyle = p.colour; x.beginPath(); x.arc(...at, r, 0, 2 * Math.PI); x.fill(); marks.push({ at, r: r * 1.5, name: T.names[p.id], colour: '#f2c14e' }); }
  }
  if (mark) { const p = turn(M, mark); if (p[2] > 0) { x.strokeStyle = '#ff7b39'; x.lineWidth = 2 * k; x.beginPath(); x.arc(...put(p), 12 * k, 0, 2 * Math.PI); x.stroke(); } }
  x.restore();
  x.strokeStyle = art ? art.ring : 'rgba(160,186,232,.75)'; x.lineWidth = (art ? 0.7 : 1.1) * K; x.stroke(disc); if (bare) return;
  const d = T.dirs.split(','); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (art) {          // a ring of degrees, as on an old instrument, open where the four directions stand
    x.strokeStyle = art.ring; for (const [each, len, wide] of [[2, 3.2, 0.3], [10, 6, 0.45]]) { x.lineWidth = wide * K; x.beginPath(); for (let a = 0; a < 360; a += each) { if (Math.min(a % 90, 90 - a % 90) < 5) continue; const u = Math.sin(a * RAD), v = -Math.cos(a * RAD), r0 = R + 3.5 * K, r1 = r0 + len * K; x.moveTo(cx + u * r0, cy + v * r0); x.lineTo(cx + u * r1, cy + v * r1); } x.stroke(); }
    x.fillStyle = art.ink; x.font = `400 ${11 * K}px ${css('--serif')}`; for (const [i, dx, dy] of [[0, 0, -1], [1, -1, 0], [2, 0, 1], [3, 1, 0]]) x.fillText(d[i], cx + dx * (R + 7.5 * K), cy + dy * (R + 7.5 * K));
  } else {
    x.fillStyle = '#a8b3c3'; x.font = `500 ${13 * k}px ${css('--mono')}`;
    for (const [i, dx, dy] of [[0, 0, -1], [1, -1, 0], [2, 0, 1], [3, 1, 0]]) x.fillText(d[i], cx + dx * (R + 12 * k), cy + dy * (R + 12 * k));
  }
  if (words <= 0) return;
  // ---- the names. Moon, Sun and planets first, then the brightest stars, then the constellations where there is room.
  x.save(); x.globalAlpha = words;
  const taken = marks.map(m => [m.at[0] - m.r, m.at[1] - m.r, m.at[0] + m.r, m.at[1] + m.r]);
  const free = b => taken.every(t => b[0] > t[2] || b[2] < t[0] || b[1] > t[3] || b[3] < t[1]) && [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([u, v]) => Math.hypot(u - cx, v - cy) < R - 1.5 * k && (!sides || (u > 4 * k && v > 4 * k && u < sides[0] - 4 * k && v < sides[1] - 4 * k)));          // sides: those of a picture smaller than the sky's circle
  const word = (name, a, b, colour, dark = 0.9) => { x.textAlign = 'left'; if (quick) { x.strokeStyle = 'rgba(4,7,18,.6)'; x.lineWidth = 2.5 * k; x.lineJoin = 'round'; x.strokeText(name, a, b); x.fillStyle = colour; x.fillText(name, a, b); return; } x.fillStyle = colour; x.shadowColor = `rgba(4,7,18,${dark})`; x.shadowBlur = 5 * k * scale; for (let i = 0; i < 3; i++) x.fillText(name, a, b); x.shadowBlur = 0; x.shadowColor = 'transparent'; };          // a soft dark behind the letters, no hard edge
  const beside = (m, H, sure) => {
    const w = x.measureText(m.name).width, g_ = m.r + 4 * k, [a, b] = m.at;
    for (const [l, t] of [[a + g_, b - H / 2], [a - g_ - w, b - H / 2], [a - w / 2, b - g_ - H], [a - w / 2, b + g_], [a + g_ * .7, b - g_ * .7 - H], [a + g_ * .7, b + g_ * .7], [a - g_ * .7 - w, b - g_ * .7 - H], [a - g_ * .7 - w, b + g_ * .7]]) { const box = [l - k, t, l + w + k, t + H]; if (free(box)) { taken.push(box); word(m.name, l, t + H / 2, m.colour); return true; } }
    // no room beside it (planets close to the Sun): a line or more higher or lower, joined to its mark by a thin line
    if (sure) for (const strict of [true, false]) for (const n of [0, 1.4, 2.5, 3.6, 4.7]) for (const up of n ? [-1, 1] : [1]) for (const l of n ? [a + g_, a - g_ - w, a - w / 2, a + g_ + 22 * k, a - g_ - w - 22 * k] : [a + g_ + 22 * k, a - g_ - w - 22 * k, a - g_ - w - 48 * k]) {
      const t = b + up * n * H - H / 2, box = [l - k, t, l + w + k, t + H]; if (!free(box)) continue;
      // the thin line runs to the nearest point of the word, and at first only where it crosses nothing that has a name
      const X = Math.max(l, Math.min(l + w, a)), Y = n ? (up > 0 ? t : t + H) : b, far = Math.hypot(X - a, Y - b), c = (X - a) / far, d_ = (Y - b) / far;
      if (strict && marks.some(o => { if (o === m) return false; const u = Math.max(0, Math.min(far, (o.at[0] - a) * c + (o.at[1] - b) * d_)); return Math.hypot(a + u * c - o.at[0], b + u * d_ - o.at[1]) < o.r; })) continue;
      taken.push(box, [Math.min(a, X) - k, Math.min(b, Y) - 2 * k, Math.max(a, X) + k, Math.max(b, Y) + 2 * k]); x.strokeStyle = m.colour; x.lineWidth = 0.8 * k; x.beginPath(); x.moveTo(a + c * m.r, b + d_ * m.r); x.lineTo(X - c * 2 * k, Y - d_ * 2 * k); x.stroke(); word(m.name, l, t + H / 2, m.colour); return true;
    }
    return false;
  };
  const face = (size, weight) => (art ? `italic 400 ${size * 1.28 * k}px ${css('--serif')}` : `${weight} ${size * k}px ${css('--sans')}`);
  x.font = face(13, 600); for (const m of marks) if (!sides || (m.at[0] > 0 && m.at[1] > 0 && m.at[0] < sides[0] && m.at[1] < sides[1])) beside(m, 15 * k, true);
  x.font = face(11.5, 500); let left = art ? (all ? 9 : 5) : 9;
  for (const o of bright) { if (!left) break; const p = turn(M, o.v); if (p[2] < 0.06) continue; if (beside({ at: put(p), r: 3.2 * K, name: o.name, colour: '#dfe8fa' }, 13 * k, false)) left--; }
  x.font = art ? `400 ${(all === true ? 8.6 : all) * k}px ${css('--sans')}` : `400 ${10.5 * k}px ${css('--sans')}`; if (art) spaced(x, 1.6 * k);
  if (!art || all) for (const o of labels) { const p = turn(M, o.v); if (p[2] < 0.2) continue; const t = art ? caps(o.name) : o.name, [a, b] = put(p), w = x.measureText(t).width, box = [a - w / 2 - 3 * k, b - 7 * k, a + w / 2 + 3 * k, b + 7 * k]; if (free(box)) { taken.push(box); word(t, a - w / 2, b, art ? 'rgba(172,196,240,.62)' : 'rgba(150,180,232,.88)', 0.5); } }
  spaced(x, 0);
  x.restore();
}

/** Fetch what the map is drawn from; `changed` is called as each part comes: 'stars', 'names', 'way', 'moon' or 'sun'. */
export function load(changed, { way: milky = true } = {}) {
  fetch('data/nightstars.json').then(r => r.json()).then(({ stars: f }) => { const all = []; for (let i = 0; i < f.length; i += 4) all.push({ v: vec(f[i] / 100, f[i + 1] / 100), m: f[i + 2] / 10, c: tint(f[i + 3] / 10) }); stars = all; changed('stars'); }).catch(() => null);
  Promise.all([Names.load(), fetch('data/conlines.json').then(r => r.json())]).then(([sky, d]) => {
    bright = sky.stars.slice(0, 30).map(([name, ra, dec]) => ({ name, v: vec(ra, dec) })); known = [...sky.stars.map(([name, ra, dec, m, , far]) => ({ name, m, far, v: vec(ra, dec) })), ...known.filter(k => !sky.stars.some(o => o[0] === k.name))];
    figures = d.lines.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(vec(l[i], l[i + 1])); return o; });
    // a constellation's name stands in the middle of its figure
    const mid = {}, own = {}; d.lines.forEach((l, i) => { const at = figures[i].map((_, j) => Names.latin(l[2 * j], l[2 * j + 1])), c = figures[i].con = at.reduce((a, b) => (at.filter(q => q === b).length > at.filter(q => q === a).length ? b : a)), k = 2 * at.indexOf(c); own[c] = Names.constellation(l[k], l[k + 1], lang);          /* a line belongs where most of its stars lie: two of them begin just over a border */ for (const v of figures[i]) { mid[c] ||= [0, 0, 0]; v.forEach((n, j) => { mid[c][j] += n; }); } });
    const named = c => { const l = Math.hypot(...mid[c]), v = mid[c].map(n => n / l); return { v, name: own[c], key: c }; };
    labels = SHOWN.filter(c => mid[c]).map(named); every = Object.keys(mid).map(named);
    changed('names');
  }).catch(() => null);
  if (milky) { const pic = new Image(); pic.onload = () => { const c = document.createElement('canvas'); c.width = pic.width; c.height = pic.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0); way = x.getImageData(0, 0, c.width, c.height); changed('way'); }; pic.src = 'img/milkyway.webp'; }
  const m = new Image(); m.onload = () => { luna = m; changed('moon'); }; m.src = 'img/moon.webp';
  const h = new Image(); h.onload = () => { helios = h; changed('sun'); }; h.src = 'img/sun.webp';
}
/** More stars with a name, besides those of data/sky.json. */
export function addKnown(list) { known = [...known, ...list.filter(o => !known.some(k => k.name === o.name))]; }
/** The constellation a direction lies in, in the page's language. */
export function conOf(v) { return Names.constellation((Math.atan2(v[1], v[0]) / RAD + 360) % 360, Math.asin(v[2]) / RAD, lang); }
/**
 * What stands where the map was pressed, (X, Y) from its middle, its radius R: { id, name } for the Moon, the Sun and the
 * planets, { name, v, far, con } for a star (no name: one the eye can see that has none), or null.
 * The Moon and the planets come first, then the stars that have a name; the brighter one of two that are close.
 */
export function at(s, X, Y, R) {
  const off = v => { const [e, n, u] = turn(s.M, v); if (u < -0.01) return 1e9; const z = Math.acos(Math.min(1, u)) / (Math.PI / 2) * R, h = Math.hypot(e, n) || 1e-9; return Math.hypot(-e / h * z - X, -n / h * z - Y); }, near = [];
  for (const [id, o] of [['moon', s.moon], ['sun', s.sun], ...s.planets.map(p => [p.id, p])]) if (o.alt > 0) near.push({ d: off(vec(o.ra, o.dec)) - 9, o: { id, name: id === 'sun' ? T.sun : T.names[id], v: vec(o.ra, o.dec) } });
  for (const o of known) near.push({ d: off(o.v) - (o.m < 3 ? 6 : 1), o });
  for (const o of stars || []) { if (o.m > 5) break; near.push({ d: off(o.v) + 2, o: { v: o.v, m: o.m, name: '' } }); }
  near.sort((a, b) => a.d - b.d); if (!near.length || near[0].d > 20) return null;
  const o = near[0].o; if (!o.id) o.con ??= conOf(o.v); return o;
}
