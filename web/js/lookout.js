// The sky while the phone is held up to it (js/app.js, pointStart): over the map lie the horizon with its directions and the
// ground under it, the stars, the constellations' figures and names, the Sun, the Moon in its phase, the planets, and the
// Space Station where it is at this second. Drawn again with every frame, so all of it is worked out from the map's own
// view in one step: the map shows the sky as from far away (orthographic), and there a direction falls on the screen by one
// small table of numbers.
import * as Sky from './nightsky.js';
import * as Station from './station.js';
import { moon, planet, wanderers, comet, COMETS } from './ephem.js';

const RAD = Math.PI / 180, cut = v => Math.max(-1, Math.min(1, v)), back = (M, [e, n, u]) => [M[0] * e + M[3] * n + M[6] * u, M[1] * e + M[4] * n + M[7] * u, M[2] * e + M[5] * n + M[8] * u];
const up = (alt, az) => { const a = alt * RAD, b = az * RAD; return [Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)]; };
const SIZE = { mercury: 6, venus: 9, mars: 7, jupiter: 10, saturn: 11 }, COLOUR = Object.fromEntries(Sky.PLANETS.map(([id, c]) => [id, c]));

// NASA's pictures of the planets (scripts/planets_build.py), drawn far larger than they look, as the Moon and the Sun are
const faces = {}; const faceOf = id => { if (!faces[id]) { faces[id] = new Image(); faces[id].src = `img/planet/${id}.webp`; } return faces[id]; };

// The constellations' pictures (scripts/figures_build.py), each fetched when the phone first comes to rest on its constellation
let plates = null; const drawn = {};
const plate = k => {
  if (!plates) { plates = {}; fetch('data/figures.json').then(r => r.json()).then(d => { plates = d; }).catch(() => null); }
  const f = plates[k]; if (!f) return null;
  return drawn[f[0]] ||= Object.assign(new Image(), { fetchPriority: 'high', src: `img/figure/${f[0]}.webp`, frame: f.slice(3), mid: Sky.vec(f[1], f[2]), up: 0 });
};
/** All the pictures (1.8 MB), one after another, for a night without a connection: the worker keeps each (sw.js). Not where data is to be saved. */
let kept = false;
export async function keep(on) {
  if (kept || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return; kept = true;
  try { for (const f of new Set(Object.values(await (await fetch('data/figures.json')).json()).map(o => o[0]))) { if (!on()) { kept = false; return; } await (await fetch(`img/figure/${f}.webp`, { priority: 'low' })).arrayBuffer(); } } catch { kept = false; }
}
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** A picture as far as the light has come: it starts at the constellation's stars and has reached all of it after a second and a half. */
function spread(pic, con, E, N) {
  pic.since ||= performance.now(); const k = (performance.now() - pic.since) / 1500; if (k >= 1 || still.matches) return pic;
  const w = pic.naturalWidth, h = pic.naturalHeight, [l, t, r, b] = pic.frame, c = pic.sheet ||= blank(w, h), x = c.getContext('2d'), R = 12 + 0.75 * Math.max(w, h) * k * k * (3 - 2 * k);
  pic.from ||= Sky.figures.filter(f => f.con === con).flat().filter((v, i, all) => all.findIndex(o => o.every((q, j) => Math.abs(q - v[j]) < 1e-4)) === i).map(v => [(-(v[0] * E[0] + v[1] * E[1]) - l) / (r - l) * w, (v[0] * N[0] + v[1] * N[1] + v[2] * N[2] - t) / (b - t) * h]);
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
  for (const [a, d] of pic.from.length ? pic.from : [[w / 2, h / 2]]) { const f = x.createRadialGradient(a, d, 0, a, d, R); f.addColorStop(0, '#000'); f.addColorStop(0.6, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(a - R, d - R, 2 * R, 2 * R); }
  x.globalCompositeOperation = 'source-in'; x.drawImage(pic, 0, 0); return c;
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
/** The straight map (six numbers) that comes nearest to `pairs`, [x, y, X, Y, weight] each: what canvas's setTransform takes. */
function nearest(pairs) {
  let W = 0, x = 0, y = 0, X = 0, Y = 0, xx = 0, xy = 0, yy = 0, xX = 0, yX = 0, xY = 0, yY = 0;
  for (const [a, b, A, B, w] of pairs) { W += w; x += w * a; y += w * b; X += w * A; Y += w * B; }
  if (!W) return null; x /= W; y /= W; X /= W; Y /= W;
  for (const [a, b, A, B, w] of pairs) { const p = a - x, q = b - y, P = A - X, Q = B - Y; xx += w * p * p; xy += w * p * q; yy += w * q * q; xX += w * p * P; yX += w * q * P; xY += w * p * Q; yY += w * q * Q; }
  const d = xx * yy - xy * xy; if (!(d > 1e-9 * xx * yy)) return null;
  const m = (u, v) => [(u * yy - v * xy) / d, (v * xx - u * xy) / d], [a, c] = m(xX, yX), [b, e] = m(xY, yY);
  return [a, b, c, e, X - a * x - c * y, Y - b * x - e * y];
}

/** `here`: { lat, lon }; `screenOf(ra, dec)`: where a place falls on the map; `lang`, and the eight directions' names from the north on. */
export function make(here, screenOf, lang, sides) {
  Sky.speak(lang, { names: {}, dirs: '' });
  if (!Sky.stars) Sky.load(() => {}, { way: false });
  plate('');          // the list of the constellations' pictures, so that the first one comes at once
  let M = null, madeAt = -1e9, words = []; const faded = new Map(), risen = {};          // words: the constellations' names as they stand now; risen: how far each figure has lit up
  const craft = {};          // the stations and the telescope whose orbits have come: { look, path, at } by their names in Station.CRAFT
  const come = id => Station.orbit(id).then(o => { if (o) craft[id] = { look: Station.over(o, here.lat, here.lon), path: [], at: 0 }; }).catch(() => null);
  const ready = come('iss').then(() => { for (const id of Object.keys(Station.CRAFT)) if (id !== 'iss') come(id); });          // the Station first
  /** A direction { alt, az } over this place, as a direction in the frame of 2000 with its right ascension and declination. */
  const place = (alt, az) => { const v = back(M, up(alt, az)); return { v, ra: (Math.atan2(v[1], v[0]) / RAD + 360) % 360, dec: Math.asin(cut(v[2])) / RAD }; };
  const turnTo = ms => { if (Math.abs(ms - madeAt) > 1000) { M = Sky.frame(ms, here.lat, here.lon); madeAt = ms; } };

  return {
    ready,          // once the Station's orbit has come, or cannot be had
    /** The direction straight up, in the frame of 2000. */
    zenith(ms) { turnTo(ms); return back(M, [0, 0, 1]); },
    /** One of the stations, or the telescope, now: { alt, far (km), seen (by the eye), v, ra, dec }, or null before its orbit has come. */
    station(ms, id = 'iss') { const c = craft[id]; if (!c) return null; turnTo(ms); const l = c.look(ms); return { alt: l.alt, far: l.far, seen: l.alt > 5 && c.look.lit(ms), ...place(l.alt, l.az) }; },
    /** Whether the camera's picture lies behind: then the ground is the real one. */
    bare: false,
    /** Put the Sun, the Moon and the planets among `all` where they stand at a moment. */
    move(all, ms) { for (const b of wanderers(ms, here.lat, here.lon)) { const o = all.find(t => t.id === b.id); if (o) Object.assign(o, b, { v: Sky.vec(b.ra, b.dec) }); } for (const o of all) if (o.comet || o.dim) { Object.assign(o, o.dim ? planet(o.id, ms) : comet(o.comet, ms)); o.v = Sky.vec(o.ra, o.dec); } },
    /** When one of them next crosses the horizon after a moment: { t, up } (up: it rises), or null where it does not within a day. */
    crosses(id, ms) {
      const flying = COMETS.find(c => c.id === id);
      const high = t => Sky.seen(Sky.frame(t, here.lat, here.lon), id === 'moon' ? moon(t, here.lat, here.lon) : flying ? comet(flying, t) : planet(id, t)).alt + (id === 'sun' || id === 'moon' ? 0.833 : 0.567), STEP = 600000;
      for (let t = ms, a = high(t); t < ms + 25 * 3600000; t += STEP) {
        const b = high(t + STEP); if ((a > 0) === (b > 0)) { a = b; continue; }
        let lo = t, hi = t + STEP; while (hi - lo > 15000) { const m = (lo + hi) / 2; if ((high(m) > 0) === (a > 0)) lo = m; else hi = m; }
        return { t: hi, up: b > 0 };
      }
      return null;
    },
    /** The light of the sky over the next day as a CSS gradient, from the moment given: blue by day, dark by night. */
    light(ms) {
      const at = i => { const t = ms + i * 1800000, h = Sky.seen(Sky.frame(t, here.lat, here.lon), planet('sun', t)).alt, k = Math.max(0, Math.min(1, (h + 14) / 18)); return `rgb(${[[16, 22, 48], [96, 158, 220]].reduce((a, b) => a.map((v, j) => Math.round(v + (b[j] - v) * k))).join()}) ${(i / 48 * 100).toFixed(1)}%`; };
      return `linear-gradient(90deg, ${Array.from({ length: 49 }, (_, i) => at(i)).join(', ')})`;
    },
    /** The constellation whose name stands at (x, y) on the screen, or null: { key, name, v }. */
    nameAt: (x, y) => words.find(b => x > b[0] && x < b[2] && y > b[1] && y < b[3])?.[4] || null,
    height(v, ms) { turnTo(ms); return Math.asin(cut(Sky.turn(M, v)[2])) / RAD; },
    /** Draw on `g`, W by H pixels. `sky`: where the phone looks; `bodies`: { id, v, lit }; `boxes`: where names and buttons stand already; `logo`: a box to leave clear; `con`: the constellation to bring out (its name in the list); `fov`: how wide the map is, degrees. */
    draw(g, W, H, sky, ms, fov, bodies, boxes, logo = null, con = '') {
      turnTo(ms); g.clearRect(0, 0, W, H);
      if (!navigator.onLine && !this.bare) { g.fillStyle = 'rgba(6,10,24,.86)'; g.fillRect(0, 0, W, H); }          // no connection: the map's pictures are missing, and the library paints that grey
      // the table: from three places close to the middle of the map
      const c = Sky.vec(sky.ra, sky.dec), l = Math.hypot(c[0], c[1]) || 1e-9, e = [-c[1] / l, c[0] / l, 0], n = [-c[2] * e[1], c[2] * e[0], c[0] * e[1] - c[1] * e[0]];
      const s = Math.min(0.05, fov * RAD / 4), k = Math.sqrt(1 - s * s), of = v => screenOf((Math.atan2(v[1], v[0]) / RAD + 360) % 360, Math.asin(cut(v[2])) / RAD);
      const p0 = of(c), p1 = of(c.map((v, i) => k * v + s * e[i])), p2 = of(c.map((v, i) => k * v + s * n[i])); if (!p0 || !p1 || !p2) return;
      const X = [0, 1, 2].map(i => ((p1[0] - p0[0]) * e[i] + (p2[0] - p0[0]) * n[i]) / s), Y = [0, 1, 2].map(i => ((p1[1] - p0[1]) * e[i] + (p2[1] - p0[1]) * n[i]) / s);
      const front = v => v[0] * c[0] + v[1] * c[1] + v[2] * c[2], put = v => [p0[0] + v[0] * X[0] + v[1] * X[1] + v[2] * X[2], p0[1] + v[0] * Y[0] + v[1] * Y[1] + v[2] * Y[2]];
      const px = Math.hypot(X[0], X[1], X[2]) * RAD;          // a degree in the middle of the map
      const inside = ([a, b], m) => a > -m && a < W + m && b > -m && b < H + m, close = Math.min(1, Math.max(0, (fov - 8) / 16));          // close: 0 where the map itself is near enough to show the stars, 1 in a wide view

      // ---- the picture of the constellation the phone is held on, behind everything, drawn by a light that spreads from its stars; not where the map itself is near enough to show the stars
      const mine = con ? plate(con) : null;
      for (const pic of new Set([mine, ...Object.values(drawn)])) {
        if (!pic?.naturalWidth) continue; pic.up += ((pic === mine ? 1 : 0) - pic.up) * 0.1; if (pic.up < 0.02) { if (pic !== mine) { pic.up = 0; pic.since = 0; } continue; } if (!close) continue;
        // The sky is round and the picture flat: it is laid so that it fits best in the middle of the screen.
        const [l, t, r, b] = pic.frame, w = pic.naturalWidth, h = pic.naturalHeight, q = pic.mid, m = Math.hypot(q[0], q[1]), E = [-q[1] / m, q[0] / m, 0], N = [-q[2] * E[1], q[2] * E[0], q[0] * E[1] - q[1] * E[0]], pairs = [];
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
          const x = -(l + (r - l) * i / 8), y = t + (b - t) * j / 8, z = 1 - x * x - y * y; if (z <= 0) continue;
          const v = q.map((o, k) => o * Math.sqrt(z) + E[k] * x + N[k] * y); if (front(v) < 0.05) continue;
          const p = put(v); pairs.push([w * i / 8, h * j / 8, p[0], p[1], 0.002 + Math.exp(-((p[0] - W / 2) ** 2 + (p[1] - H / 2) ** 2) / (0.09 * (W * W + H * H)))]);
        }
        const T = nearest(pairs); if (!T) continue;
        g.save(); g.transform(...T); g.globalAlpha = 0.72 * pic.up * close; g.imageSmoothingQuality = 'high'; g.drawImage(spread(pic, con, E, N), 0, 0); g.restore();
      }

      // ---- the figures and the stars
      g.lineWidth = 1.2; g.strokeStyle = 'rgba(150,185,255,.42)'; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      for (const f of Sky.figures) { let was = null; for (const v of f) { const p = front(v) > 0.02 ? put(v) : null; if (p && was && (inside(p, 400) || inside(was, 400))) { g.moveTo(was[0], was[1]); g.lineTo(p[0], p[1]); } was = p; } }
      g.stroke();
      // the one the phone is held on, brighter
      for (const k of new Set([con, ...Object.keys(risen)])) {
        if (!k) continue; const a = risen[k] = (risen[k] || 0) + ((k === con ? 1 : 0) - (risen[k] || 0)) * 0.14; if (a < 0.02 && k !== con) { delete risen[k]; continue; }
        g.beginPath(); for (const f of Sky.figures) if (f.con === k) { let was = null; for (const v of f) { const p = front(v) > 0.02 ? put(v) : null; if (p && was) { g.moveTo(was[0], was[1]); g.lineTo(p[0], p[1]); } was = p; } }
        g.lineWidth = 7; g.strokeStyle = `rgba(255,150,90,${0.16 * a})`; g.stroke(); g.lineWidth = 2; g.strokeStyle = `rgba(255,190,150,${0.92 * a})`; g.stroke();
      }
      if (Sky.stars && close > 0) for (let i = Sky.stars.length - 1; i >= 0; i--) {
        const o = Sky.stars[i]; if (o.m > 5.2 || front(o.v) < 0.02) continue;
        const p = put(o.v); if (!inside(p, 8)) continue;
        const r = Math.max(0.55, 3.1 * 10 ** (-0.155 * o.m)); g.globalAlpha = close * (o.m > 4 ? 0.7 : 1);
        if (o.m < 2) Sky.halo(g, p, r * 3.6, o.c, 0.5);
        g.fillStyle = o.c; g.beginPath(); g.arc(p[0], p[1], r, 0, 2 * Math.PI); g.fill();
      }
      g.globalAlpha = 1;
      // the constellations' names, in the middle of their figures, giving way softly to the names of the stars and to the directions along the horizon
      g.font = `500 11.5px ${Sky.css('--sans')}`; g.textAlign = 'center'; g.textBaseline = 'middle'; Sky.spaced(g, 1.2);
      words = [];
      for (const o of Sky.every) {
        let a = faded.get(o) || 0; const p = front(o.v) > 0.05 ? put(o.v) : null, mine = o.key === con;
        if (!p || !inside(p, 60)) { if (a) faded.set(o, 0); continue; }
        const t = o.caps ??= Sky.caps(o.name), w = (o.wide ??= g.measureText(t).width) / 2 + 6, over = Math.asin(cut(o.v[0] * M[6] + o.v[1] * M[7] + o.v[2] * M[8])) / RAD * px;
        const room = d => (over - d > 12 || over - d < -38) && !boxes.some(b => p[0] - w < b[2] && p[0] + w > b[0] && p[1] + d - 9 < b[3] && p[1] + d + 9 > b[1]) && (!mine || Math.hypot(Math.max(0, Math.abs(p[0] - W / 2) - w), p[1] + d - H / 2) > 38);
        // the one brought out keeps its name: above or below its middle where that is taken
        if (!mine) o.off = 0; else { p[0] = Math.min(Math.max(p[0], w + 2), W - w - 2); if (!room(o.off || 0)) o.off = [0, -30, 30, -60, 60, -90, 90, -120, 120, -150, 150].find(room) ?? 0; }
        const free = room(o.off || 0); p[1] += o.off || 0;
        a += ((free ? 1 : 0) - a) * 0.12; faded.set(o, a); if (a < 0.03) continue;
        g.globalAlpha = a; g.lineWidth = 3; g.strokeStyle = 'rgba(4,7,18,.55)'; g.strokeText(t, p[0], p[1]); g.fillStyle = o.key === con ? '#ffc9a8' : 'rgba(158,186,238,.92)'; g.fillText(t, p[0], p[1]); if (a > 0.5) words.push([p[0] - w - 6, p[1] - 20, p[0] + w + 6, p[1] + 20, o]);
      }
      g.globalAlpha = 1; Sky.spaced(g, 0);

      // ---- the Sun, the Moon and the planets, the Moon in front
      const sun = bodies.find(b => b.id === 'sun');
      for (const b of [...bodies].sort((p, q) => (p.id === 'moon') - (q.id === 'moon'))) {
        if (front(b.v) < 0.02) continue; const p = put(b.v); if (!inside(p, Math.max(90, px))) continue;
        const on = w => { const q = b.v.map((v, i) => v + 0.03 * w[i]), m = Math.hypot(...q), to = put(q.map(v => v / m)); return Math.atan2(to[1] - p[1], to[0] - p[0]); };          // which way a direction lies from it on the screen
        if (b.id === 'sun') Sky.sunFace(g, p, Math.max(19, 0.265 * px), on(Sky.SUN_POLE));
        else if (b.id === 'moon') Sky.moonFace(g, p, Math.max(16, 0.26 * px), sun ? on(sun.v) : 0, on(Sky.vec(270, 66.56)), b.lit);          // lit from where the Sun is, the north of its face up along the sky
        else if (b.comet) {          // a soft head, its tail away from the Sun
          const a = sun ? on(sun.v) + Math.PI : 0, x = Math.cos(a), y = Math.sin(a), tail = g.createLinearGradient(p[0], p[1], p[0] + 34 * x, p[1] + 34 * y); tail.addColorStop(0, 'rgba(191,242,228,.5)'); tail.addColorStop(1, 'rgba(127,224,208,0)');
          g.fillStyle = tail; g.beginPath(); g.moveTo(p[0] - 3 * y, p[1] + 3 * x); g.lineTo(p[0] + 34 * x - 9 * y, p[1] + 34 * y + 9 * x); g.lineTo(p[0] + 34 * x + 9 * y, p[1] + 34 * y - 9 * x); g.lineTo(p[0] + 3 * y, p[1] - 3 * x); g.fill(); Sky.halo(g, p, 15, 'rgb(191,242,228)', 0.8);
        }
        else if (b.dim) { Sky.halo(g, p, 12, 'rgb(178,226,236)', 0.7); g.fillStyle = 'rgb(206,238,244)'; g.beginPath(); g.arc(p[0], p[1], 2.4, 0, 2 * Math.PI); g.fill(); }          // Uranus or Neptune, asked for: a small dot, as binoculars show it
        else if (SIZE[b.id]) {
          const r = SIZE[b.id], pic = faceOf(b.id); Sky.halo(g, p, r * 2.6, COLOUR[b.id], 0.6);
          if (pic.complete && pic.naturalWidth) { const w = r * (b.id === 'saturn' ? 3.4 : 2.76), h = w * 0.75; g.save(); g.translate(p[0], p[1]); g.rotate(on(Sky.vec(270, 66.56)) + Math.PI / 2); g.imageSmoothingQuality = 'high'; g.drawImage(pic, -w / 2, -h / 2, w, h); g.restore(); }
          else { g.fillStyle = COLOUR[b.id]; g.beginPath(); g.arc(p[0], p[1], r * 0.6, 0, 2 * Math.PI); g.fill(); }
        }
      }

      // ---- the Space Station, the Chinese station and Hubble: the way of each from two minutes ago to eight minutes ahead, and itself
      for (const [id, c] of Object.entries(craft)) {
        const at = c.look(ms); if (at.alt < -25) continue;
        if (Math.abs(ms - c.at) > 15000) { c.at = ms; c.path = []; for (let t = ms - 120000; t <= ms + 480000; t += 10000) { const q = c.look(t); if (q.alt > -1) c.path.push({ t, v: back(M, up(q.alt, q.az)) }); } }
        for (const o of c.path) { if (front(o.v) < 0.02) continue; const p = put(o.v); if (!inside(p, 4)) continue; g.fillStyle = o.t < ms ? 'rgba(127,224,208,.35)' : 'rgba(127,224,208,.8)'; g.beginPath(); g.arc(p[0], p[1], 1.4, 0, 2 * Math.PI); g.fill(); }
        const v = place(at.alt, at.az).v; if (front(v) > 0.02) { const p = put(v); if (inside(p, 30)) (id === 'hst' ? telescope : station)(g, p); }
      }

      // ---- the ground: what lies under the horizon, darker, and everything there seen through it
      const dip = sky.alt * RAD, az = sky.az * RAD, ahead = back(M, [Math.sin(az), Math.cos(az), 0]), right = back(M, [Math.cos(az), -Math.sin(az), 0]), zen = back(M, [0, 0, 1]), edge = Math.cos(89 * RAD);
      const wide = Math.cos(dip) > edge * 1.0001 ? Math.acos(cut(edge / Math.cos(dip))) : 0, along = d => [0, 1, 2].map(i => Math.cos(d) * ahead[i] + Math.sin(d) * right[i]);
      let line = null;
      if (wide) {
        line = []; for (let i = 0; i <= 60; i++) line.push(put(along(wide * (i / 30 - 1))));
        // round the rim of the visible half of the sky, on the side of the ground, back to where the line began
        const tilt = [0, 1, 2].map(i => zen[i] * Math.cos(dip) - ahead[i] * Math.sin(dip)), rim = [], a0 = Math.atan2(...((v => [v.reduce((x, q, i) => x + q * tilt[i], 0), v.reduce((x, q, i) => x + q * right[i], 0)])(along(wide))));
        for (let i = 0; i <= 40; i++) { const a = a0 + (-Math.PI - 2 * a0) * i / 40, r = Math.sin(89 * RAD); rim.push(put([0, 1, 2].map(j => edge * c[j] + r * (Math.cos(a) * right[j] + Math.sin(a) * tilt[j])))); }
        g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (const p of rim) g.lineTo(p[0], p[1]); g.closePath();
        if (!this.bare) { g.fillStyle = 'rgba(17,15,15,.76)'; g.fill(); }
        const run = () => { g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
        g.strokeStyle = 'rgba(255,176,120,.016)'; for (let w = 3; w < 44; w += 2.5) { g.lineWidth = w; run(); }          // a soft light along it
        g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,196,150,.8)'; run();
        // the directions stand on the ground, just under the line, turned with it
        for (let i = 0; i < 24; i++) {
          const v = back(M, up(0, 15 * i)); if (front(v) < 0.2) continue; const p = put(v); if (!inside(p, 110)) continue;
          const q = put(back(M, up(0, 15 * i + 1))), t = Math.atan2(q[1] - p[1], q[0] - p[0]), main = i % 3 === 0;
          g.save(); g.translate(p[0], p[1]); g.rotate(t); g.strokeStyle = 'rgba(255,196,150,.8)'; g.lineWidth = main ? 2 : 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, main ? 7 : 4); g.stroke();
          if (main) { g.font = `600 ${i % 6 ? 12.5 : 14.5}px ${Sky.css('--sans')}`; g.fillStyle = i % 6 ? '#d9c3b4' : '#ffe3d0'; const w = g.measureText(sides[i / 3]).width / 2 + 10, x = Math.min(Math.max(p[0], w), W - w); if (Math.abs(x - p[0]) < w + 14) g.fillText(sides[i / 3], (x - p[0]) / Math.max(0.5, Math.cos(t)), 19); }          // whole on the screen as long as its mark is near
          g.restore();
        }
      } else if (sky.alt < 0 && !this.bare) { g.fillStyle = 'rgba(17,15,15,.76)'; g.fillRect(0, 0, W, H); }
      if (logo) g.clearRect(...logo);
    },
  };
}

/** The Station's mark: its long frame with the four pairs of sunlit wings, a few pixels wide, in a soft light. */
function station(g, [a, b]) {
  Sky.halo(g, [a, b], 20, 'rgb(127,224,208)', 0.5);
  g.save(); g.translate(a, b); g.rotate(-0.5); g.fillStyle = '#eafffb'; g.fillRect(-9, -0.8, 18, 1.6); g.fillRect(-1.8, -3, 3.6, 6); g.fillStyle = '#7fe0d0';
  for (const x of [-9, -5.6, 3.6, 7]) { g.fillRect(x, -6.4, 2, 5); g.fillRect(x, 1.4, 2, 5); }
  g.restore();
}

/** Hubble's mark: a tube with a wing on either side. */
function telescope(g, [a, b]) {
  Sky.halo(g, [a, b], 18, 'rgb(127,224,208)', 0.45);
  g.save(); g.translate(a, b); g.rotate(-0.6); g.fillStyle = '#eafffb'; g.fillRect(-7, -2.2, 14, 4.4); g.fillStyle = '#7fe0d0'; g.fillRect(-3, -7.4, 6, 4); g.fillRect(-3, 3.4, 6, 4); g.restore();
}
