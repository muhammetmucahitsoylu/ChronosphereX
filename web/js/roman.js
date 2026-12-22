// Where the Roman Space Telescope has looked, on a map of the sky: the outlines in data/roman.json, which
// scripts/build_roman_places.py renews every week from the archive. Loaded only when a map has come close enough for them.
//   near(al, …)     the main map: a thin outline and a few words, only near such a place
//   choose(al, …)   a map to choose from: the rest of the sky a little darker, the places glowing, a press gives the place
//   load, at, nearest   the places themselves
import { afterDraw } from './aladin.js';

const RAD = Math.PI / 180;
const vec = (ra, dec) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / RAD;
/** A corner on a sheet that touches the sky at (ra, dec), in degrees; null on the far side. */
function sheet(v, ra, dec) {
  const a = ra * RAD, d = dec * RAD, z = dot(v, vec(ra, dec));
  if (z < 0.05) return null;
  return [(-Math.sin(a) * v[0] + Math.cos(a) * v[1]) / z / RAD, (-Math.sin(d) * Math.cos(a) * v[0] - Math.sin(d) * Math.sin(a) * v[1] + Math.cos(d) * v[2]) / z / RAD];
}

// ---------------------------------------------------------------- the places
let asked = null;
/** The places: { rings: [[ra, dec, x, y, z], …] (the outer edge, then holes), turns: [{ mid, reach }] of each ring, mid, reach, filters, from, to }. Fails when the file cannot be read; a later call asks again. */
export function load() {
  asked ??= fetch(new URL('../data/roman.json', import.meta.url)).then(r => (r.ok ? r.json() : Promise.reject(new Error(`roman.json: ${r.status}`)))).then(j => j.places.map(p => {
    const rings = p.o.map(o => { let ra = 0, dec = 0; const out = []; for (let i = 0; i < o.length; i += 2) { ra += o[i]; dec += o[i + 1]; out.push([ra / 1000, dec / 1000, ...vec(ra / 1000, dec / 1000)]); } return out; });
    const turns = rings.map(r => { const s = [0, 1, 2].map(k => r.reduce((n, q) => n + q[2 + k], 0)), l = Math.hypot(...s), mid = s.map(x => x / l); return { mid, reach: Math.max(...r.map(q => angle(mid, q.slice(2)))) }; });
    const day = d => new Date((d - 40587) * 864e5);
    return { rings, turns, ...turns[0], filters: j.filters.filter((_, k) => p.f >> k & 1), from: day(p.d[0]), to: day(p.d[1]) };
  }));
  asked.catch(() => { asked = null; });
  return asked;
}
/** How far (ra, dec) is from a place, in degrees; 0 inside it. */
function away(p, ra, dec) {
  let inside = false, best = Infinity;
  for (const ring of p.rings) {
    let a = sheet(ring[ring.length - 1].slice(2), ra, dec);
    for (const q of ring) {
      const b = sheet(q.slice(2), ra, dec);
      if (a && b) {
        if (a[1] > 0 !== b[1] > 0 && a[0] + (b[0] - a[0]) * a[1] / (a[1] - b[1]) > 0) inside = !inside;
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, Math.hypot(a[0] + t * dx, a[1] + t * dy));
      }
      a = b;
    }
  }
  return inside ? 0 : best;
}
/** The place a point of the sky lies in, or null. */
export const at = (places, ra, dec) => { const v = vec(ra, dec); return places.find(p => angle(v, p.mid) <= p.reach && away(p, ra, dec) === 0) || null; };
/** The nearest place to a point of the sky and how far it is, in degrees: { place, deg }. */
export function nearest(places, ra, dec) {
  const v = vec(ra, dec); let best = { place: null, deg: Infinity };
  for (const [p, d] of places.map(q => [q, angle(v, q.mid) - q.reach]).sort((a, b) => a[1] - b[1])) {
    if (d > best.deg) break;
    const deg = d > 60 ? d : away(p, ra, dec);
    if (deg < best.deg) best = { place: p, deg };
  }
  return best;
}
/** A point well inside a place: its middle, or for a place of a bent shape the spot farthest from its edges. */
export function heart(p) {
  if (p.heart) return p.heart;
  const ra = Math.atan2(p.mid[1], p.mid[0]) / RAD, dec = Math.asin(p.mid[2]) / RAD;
  const pts = p.rings.map(r => r.map(q => sheet(q.slice(2), ra, dec))), n = 24; let best = [ra, dec], far = -1;
  for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) {
    const x = (2 * i / n - 1) * p.reach, y = (2 * k / n - 1) * p.reach; let inside = false, edge = Infinity;
    for (const r of pts) r.forEach((b, j) => {
      const a = r[(j || r.length) - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      if (a[1] > y !== b[1] > y && a[0] + dx * (y - a[1]) / dy > x) inside = !inside;
      edge = Math.min(edge, Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y));
    });
    if (inside && edge > far) { far = edge; const c = Math.atan(Math.hypot(x, y) * RAD), z = Math.atan2(x, y), d = Math.asin(Math.sin(dec * RAD) * Math.cos(c) + Math.cos(dec * RAD) * Math.sin(c) * Math.cos(z)); best = [ra + Math.atan2(Math.sin(z) * Math.sin(c) * Math.cos(dec * RAD), Math.cos(c) - Math.sin(dec * RAD) * Math.sin(d)) / RAD, d / RAD]; }
  }
  return p.heart = [(best[0] + 360) % 360, best[1]];
}

// NASA's own pictures from Roman, as released so far: the page's name, the middle and half the width in degrees
const PICTURES = [['galactic-center', 266.4, -29.0, 1.4], ['orion-nebula', 83.8, -5.4, 0.7]];
/** Degrees between two places given as { ra, dec }. */
export const apart = (a, b) => angle(vec(a.ra, a.dec), vec(b.ra, b.dec));
/** The address of NASA's picture that shows (ra, dec), or null. */
export const picture = p => { const hit = PICTURES.find(([, ra, dec, r]) => apart(p, { ra, dec }) < r); return hit ? `https://science.nasa.gov/asset/roman/${hit[0]}/` : null; };

// ---------------------------------------------------------------- drawing on the map
/** A sheet over the map, under everything the page itself lays there; it takes no presses. `paint(g, w, h, view)` runs when the view has changed and says whether anything is on it. */
function layer(al, paint) {
  const under = al.view.catalogCanvas, cv = document.createElement('canvas'), box = under.parentNode;
  cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  under.after(cv);
  let last = '', busy = false, at = 0, end = () => {};
  const look = () => {
    const t = performance.now(); if (!busy && t - at < 250) return;          // nothing on it: look now and then
    at = t;
    const w = box.clientWidth, h = box.clientHeight, [ra, dec] = al.getRaDec(), fov = al.getFov()[0], turn = al.getRotation?.() ?? 0, dpr = Math.min(2, devicePixelRatio || 1);
    const key = [ra.toFixed(5), dec.toFixed(5), fov.toFixed(5), turn, w, h, extra()].join();
    if (key !== last && w && h) {
      last = key;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      busy = paint(g, w, h, { ra, dec, fov, v: vec(ra, dec), far: Math.min(89, fov * Math.hypot(1, h / w) / 2) });
    }
  };
  let extra = () => '';
  return { cv, box, start: (more = extra) => { extra = more; look(); end(); end = afterDraw(al, look); }, stop: () => { end(); cv.remove(); } };
}
/** A place on the screen: `edge`, its outer edge; `path`, that with its gaps; and the box it fills. Null when it is out of view. */
function trace(al, p, view, w, h) {
  if (angle(p.mid, view.v) > p.reach + view.far) return null;
  const path = new Path2D(); let edge = path, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [i, ring] of p.rings.entries()) {
    if (i === 1) edge = new Path2D(path);
    if (i && angle(p.turns[i].mid, view.v) > p.turns[i].reach + view.far) continue;          // a gap out of view: a large survey has hundreds
    let pen = false;
    for (const q of ring) {
      const s = dot(q.slice(2), view.v) > 0.05 ? al.world2pix(q[0], q[1]) : null;
      if (!s || !Number.isFinite(s[0] + s[1])) { pen = false; continue; }
      if (pen) path.lineTo(s[0], s[1]); else path.moveTo(s[0], s[1]);
      pen = true;
      if (!i) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    }
    if (pen) path.closePath();
  }
  return x1 < 0 || y1 < 0 || x0 > w || y0 > h || x0 === Infinity ? null : { p, path, edge, x0, y0, x1, y1 };
}

/**
 * The main map. Nothing on a wide view; close to a place, its outline and `words` beside it. Only the words can be
 * pressed: they sit outside the outline where there is room, and a press on a star inside it is the map's own.
 *   words    what to write
 *   hush     called when the words are pressed or a drag begins on them: the map's own click after it is no press
 *   press    (place, view) => …, a press on the words; what it returns is called when the view has left that place
 *   quiet    () => true while the page wants the map to itself
 *   clear    [top, right, bottom, left]: pixels at the map's edges that are taken
 *   drawn    (places) => …, called when the outlines on the map have changed: these are there now
 */
export async function near(al, { words, press, hush = () => {}, quiet = () => false, clear = [12, 12, 12, 12], drawn = () => {} }) {
  const places = await load();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'romanhere'; b.textContent = words; b.hidden = true;
  let on = null, view = null, size = null, said = null;
  let shown = '';
  const paint = (g, w, h, v) => {
    b.hidden = true; on = null; view = v;
    const seen = v.fov > 9 || h < 380 || quiet() ? [] : places.map(p => trace(al, p, v, w, h)).filter(o => o && Math.max(o.x1 - o.x0, o.y1 - o.y0) > 40);
    const now = seen.map(o => places.indexOf(o.p)).join(); if (now !== shown) { shown = now; drawn(seen.map(o => o.p)); }
    if (!seen.length) return false;
    g.lineJoin = 'round';
    for (const o of seen) {
      // a place with gaps in it: what was covered gets a breath of colour, and only the outer edge a line (the Kepler field has 45 gaps)
      if (o.p.rings.length > 1) { g.fillStyle = 'rgba(255, 150, 90, .09)'; g.fill(o.path, 'evenodd'); }
      g.lineWidth = 3.2; g.strokeStyle = 'rgba(0, 0, 0, .5)'; g.stroke(o.edge); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255, 176, 128, .85)'; g.stroke(o.edge);
    }
    // one line of words, for the place nearest to the middle of the view
    const { place, deg } = nearest(seen.map(o => o.p), v.ra, v.dec), o = seen.find(q => q.p === place);
    if (!o || deg > v.fov / 2) return true;
    size ??= (b.hidden = false, [b.offsetWidth, b.offsetHeight]);
    const [bw, bh] = size, [t, r, d, l] = clear, mid = (Math.max(o.x0, l) + Math.min(o.x1, w - r)) / 2;
    const x = Math.max(l, Math.min(w - r - bw, mid - bw / 2)), top = o.y0 - bh - 4, low = o.y1 + 4;
    const y = top >= t && top + bh <= h - d ? top : low + bh <= h - d && low >= t ? low : h - d - bh;          // above it, below it, or at the map's foot when it fills the view
    b.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`; b.hidden = false; on = place;
    return true;
  };
  const sheet1 = layer(al, (...a) => { const any = paint(...a); if (said && said.of !== on) { said.end(); said = null; } return any; });
  sheet1.cv.after(b);
  const go = async () => { const of = on, end = of && await press(of, view); if (typeof end === 'function') said = { of, end }; };
  // The words let every pointer through to the map, so a drag or a zoom that begins on them is the map's; a still press
  // where they stand is theirs. The keys press the button itself.
  b.onclick = go;
  const box = sheet1.box, over = e => { const r = b.getBoundingClientRect(); return !b.hidden && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  let down = null;
  const press1 = e => { down = e.isPrimary && !e.button && over(e) ? { x: e.clientX, y: e.clientY } : null; };
  const lift = e => { const d = down; down = null; if (!d || !e.isPrimary) return; hush(); if (Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 8 && over(e)) go(); };
  const move = e => { if (e.pointerType === 'mouse') box.classList.toggle('romanover', !e.buttons && over(e)); };
  const acts = [['pointerdown', press1], ['pointerup', lift], ['pointermove', move]];
  for (const [ev, f] of acts) box.addEventListener(ev, f, { capture: true, passive: true });
  sheet1.start(quiet);
  return { places, stop: () => { sheet1.stop(); b.remove(); for (const [ev, f] of acts) box.removeEventListener(ev, f, true); } };
}

/**
 * A map to choose a place from: the rest of the sky a little darker, the places glowing. A press on one (or beside one
 * that is small on the screen) calls pick(place, ra, dec): the point pressed, or the place's heart where the press fell
 * beside it. Dragging and zooming stay the map's. In one line:
 *     const roman = await choose(al, (place, ra, dec) => al.gotoRaDec(ra, dec));  …  roman.stop();
 */
export async function choose(al, pick) {
  const places = await load();
  let seen = [];
  const sheet1 = layer(al, (g, w, h, v) => {
    seen = places.map(p => trace(al, p, v, w, h)).filter(Boolean).map(o => ({ ...o, small: Math.max(o.x1 - o.x0, o.y1 - o.y0) < 14, x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2 }));
    g.fillStyle = 'rgba(3, 5, 10, .45)'; g.fillRect(0, 0, w, h);
    const spot = o => { const s = new Path2D(); s.arc(o.x, o.y, 4, 0, 7); return s; };
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const o of seen) g.fill(o.small ? spot(o) : o.path, 'evenodd');
    g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round';
    for (const o of seen) {
      const s = o.small ? spot(o) : o.path, line = o.small ? s : o.edge;
      g.fillStyle = o.small ? 'rgba(255, 190, 140, .9)' : 'rgba(255, 150, 90, .12)'; g.fill(s, 'evenodd');
      g.shadowColor = 'rgba(255, 123, 57, .95)'; g.shadowBlur = 14; g.strokeStyle = 'rgba(255, 196, 150, .95)'; g.lineWidth = 1.4; g.stroke(line); g.shadowBlur = 0;
    }
    return true;
  });
  let down = null;
  const press = e => { down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; };
  const lift = e => {
    const d = down; down = null;
    if (!d || !e.isPrimary || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 700) return;
    const r = sheet1.box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = al.pix2world(x, y), hit = w && at(places, w[0], w[1]);
    if (hit) return pick(hit, w[0], w[1]);
    const gap = o => Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1));
    const o = seen.filter(q => Math.max(q.x1 - q.x0, q.y1 - q.y0) < 44).sort((a, c) => gap(a) - gap(c))[0];
    if (o && gap(o) < 20) pick(o.p, ...heart(o.p));
  };
  sheet1.box.addEventListener('pointerdown', press, true); sheet1.box.addEventListener('pointerup', lift, true);
  sheet1.start();
  return { places, stop: () => { sheet1.stop(); sheet1.box.removeEventListener('pointerdown', press, true); sheet1.box.removeEventListener('pointerup', lift, true); } };
}
