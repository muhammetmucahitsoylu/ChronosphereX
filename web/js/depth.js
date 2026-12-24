// A constellation in depth (opened from the phone held up to the sky, js/app.js pointStart): its stars stand at their measured
// distances (data/depths.json, scripts/depths_build.py), first as they are seen from the Earth, then from the side, with the
// Earth at one end and a line from it to every star. All of it is to one scale. A finger turns it, a button goes back and forth.
import * as Sky from './nightsky.js';

const RAD = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const m = Math.hypot(...v); return v.map(o => o / m); };
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
let table = null;
const load = () => table ||= fetch('data/depths.json').then(r => r.json()).then(({ stars: s }) => { const m = new Map(); for (let i = 0; i < s.length; i += 4) m.set(`${s[i]},${s[i + 1]}`, { v: Sky.vec(s[i], s[i + 1]), far: s[i + 2], off: s[i + 3] }); return [...m.values()]; }).catch(e => { table = null; throw e; });

/** The stars of a constellation's figure, { v, far, off, name, m, c }, and the figure's lines between them. */
export async function stars(con) {
  const all = await load(), own = [], lines = [];
  const find = v => { let i = own.findIndex(o => dot(o.v, v) > 0.9999999); if (i < 0) { const d = all.reduce((a, b) => (dot(b.v, v) > dot(a.v, v) ? b : a)), near = (list, lim) => { let best = null, at = lim; for (const o of list || []) { const q = dot(o.v, v); if (q > at) { at = q; best = o; } } return best; }; i = own.push({ ...d, name: near(Sky.known, Math.cos(0.12 * RAD))?.name || '', ...(({ m, c }) => ({ m, c }))(near(Sky.stars, Math.cos(0.1 * RAD)) || { m: 4.5, c: '#fff' }) }) - 1; } return i; };
  for (const f of Sky.figures) if (f.con === con) lines.push(f.map(find));
  return { own, lines };
}
/** A distance as it may be said: rounded to what the measurement bears, and marked where it is unsure (`about`) or only a least one (`least`). */
export const said = (o, locale) => { const k = 10 ** (Math.floor(Math.log10(o.far)) - (o.off < 5 ? 2 : 1)), n = o.far < 10 ? Math.round(o.far * 10) / 10 : Math.round(o.far / Math.max(1, k)) * Math.max(1, k); return { n: n.toLocaleString(locale), how: o.off >= 100 ? 'least' : o.off >= 10 ? 'about' : '' }; };

/** Draw on `canvas` until stop() is called. `up`: which way is up on the screen now, as a direction in the sky; `label(star)`: its distance in words; `earth`: the Earth's name; `turned(side)`: called when it stands as from the Earth (false) or from the side (true). */
export function show(canvas, { own, lines }, { up, label, earth, turned }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = canvas.getContext('2d');
  const good = own.filter(o => o.off < 100).map(o => o.far).sort((a, b) => a - b), mid = good[good.length >> 1] || own[0].far;
  const c = unit(own.reduce((s, o) => s.map((q, i) => q + o.v[i]), [0, 0, 0])), right = unit(cross(c, up)), top = cross(right, c);          // the view from the Earth: right, top and c, away from us
  const at = own.map(o => { const d = o.far; return [dot(o.v, right) * d, dot(o.v, top) * d, dot(o.v, c) * d - mid]; }), home = [0, 0, -mid];          // around a middle that lies as far as the middle star
  const within = own.map(o => o.far <= 5 * mid), long = Math.max(mid, ...at.filter((_, i) => within[i]).map(p => p[2]));          // a few stars lie many times farther than the rest: they may leave the picture
  let goal = 0, from = 0, began = 0, side = 0, yaw = 0, pitch = 0, raf = 0, W = 0, H = 0, drag = null, box = null; const start = performance.now();
  const go = to => { from = side; goal = to; began = performance.now(); yaw = 0; pitch = 0; turned(!!to); };
  const frame = now => {
    raf = requestAnimationFrame(frame);
    const dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    if (began) side = still ? goal : from + (goal - from) * ease((now - began) / 3600);
    const tall = H > W, a = side * 90 * RAD + pitch, b = yaw, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    // turned about the axis across the screen (upright screens: the far stars go up), or about the upright one (wide screens: they go right)
    const swing = ([x, y, z]) => { let q = [cb * x + sb * z, y, cb * z - sb * x]; if (!tall) q = [cb * x, y, z].map((_, i) => [x, cb * y + sb * z, cb * z - sb * y][i]); return tall ? [q[0], ca * q[1] + sa * q[2], ca * q[2] - sa * q[1]] : [ca * q[0] + sa * q[2], q[1], ca * q[2] - sa * q[0]]; };
    const away = mid + 6 * long * (1 - ca * cb), flat = p => { const [x, y, z] = swing(p), k = away / Math.max(away * 0.05, away + z); return [x * k, y * k, z]; };          // from the Earth's own distance to a long way off
    const P = at.map(flat), E = flat(home), seen = Math.min(1, (1 - ca * cb) * 2.2), pads = tall ? [58, 40, 74, 46] : [70, 44, 110, 34];          // left, top, right, bottom
    const S = P.filter((_, i) => within[i]); let x0 = Math.min(...S.map(p => p[0])), x1 = Math.max(...S.map(p => p[0])), y0 = Math.min(...S.map(p => p[1])), y1 = Math.max(...S.map(p => p[1]));
    x0 = Math.min(x0, x0 + (E[0] - x0) * seen); x1 = Math.max(x1, x1 + (E[0] - x1) * seen); y0 = Math.min(y0, y0 + (E[1] - y0) * seen); y1 = Math.max(y1, y1 + (E[1] - y1) * seen);
    const s = Math.min((W - pads[0] - pads[2]) / (x1 - x0), (H - pads[1] - pads[3]) / (y1 - y0)), mx = (pads[0] + W - pads[2]) / 2, my = (pads[1] + H - pads[3]) / 2, put = p => [mx + (p[0] - (x0 + x1) / 2) * s, my - (p[1] - (y0 + y1) / 2) * s];
    box = { s };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, (now - start) / 500);
    const Q = P.map(put), e = put(E); g.lineCap = g.lineJoin = 'round';
    // the lines of sight, once the Earth is in view
    if (seen > 0.05) { Q.forEach(q => { const l = g.createLinearGradient(e[0], e[1], q[0], q[1]); l.addColorStop(0, `rgba(150,185,255,${0.42 * seen})`); l.addColorStop(1, `rgba(150,185,255,${0.1 * seen})`); g.strokeStyle = l; g.lineWidth = 1; g.beginPath(); g.moveTo(...e); g.lineTo(...q); g.stroke(); }); }
    g.beginPath(); for (const l of lines) l.forEach((i, n) => (n ? g.lineTo(...Q[i]) : g.moveTo(...Q[i]))); g.lineWidth = 7; g.strokeStyle = 'rgba(255,150,90,.13)'; g.stroke(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,190,150,.85)'; g.stroke();
    const order = own.map((_, i) => i).sort((i, j) => own[j].m - own[i].m);
    for (const i of order) { const o = own[i], r = Math.max(1.5, 4.6 * 10 ** (-0.11 * o.m)); Sky.halo(g, Q[i], r * 3.4, o.c, 0.5); g.fillStyle = o.c; g.beginPath(); g.arc(Q[i][0], Q[i][1], r, 0, 2 * Math.PI); g.fill(); }
    if (seen > 0.05) { const A = g.globalAlpha; g.globalAlpha = A * seen; Sky.halo(g, e, 17, 'rgb(96,158,240)', 0.7); g.fillStyle = '#7fb4ff'; g.beginPath(); g.arc(e[0], e[1], 5, 0, 2 * Math.PI); g.fill(); g.font = `600 13px ${Sky.css('--sans')}`; g.textBaseline = 'middle'; g.textAlign = tall ? 'left' : 'center'; g.fillStyle = '#dce9ff'; g.fillText(earth, e[0] + (tall ? 13 : 0), e[1] + (tall ? 0 : 20)); g.globalAlpha = A; }
    // names with their distances, the brightest first, each where nothing stands yet
    const taken = [...Q.map(q => [q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3]), ...(seen > 0.05 ? [[e[0] - 10, e[1] - 12, e[0] + 70, e[1] + 26]] : [])]; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let n = 0;
    for (const i of order.reverse()) {
      const o = own[i], q = Q[i]; if (!o.name || n >= 9 || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue; const far = label(o);
      g.font = `600 13px ${Sky.css('--sans')}`; const w1 = g.measureText(o.name).width; g.font = `400 12px ${Sky.css('--sans')}`; const w = Math.max(w1, g.measureText(far).width);
      const spot = [[11, -13], [-11 - w, -13], [-w / 2, 12], [-w / 2, -40], [12, 4], [-12 - w, 4], [12, -30], [-12 - w, -30], [22, -13], [-22 - w, -13]].map(([u, v]) => [q[0] + u, q[1] + v, q[0] + u + w, q[1] + v + 29]).find(b => b[0] > 4 && b[2] < W - 4 && b[1] > 4 && b[3] < H - 4 && !taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])); if (!spot) continue;
      taken.push(spot); n++; g.lineWidth = 3.5; g.strokeStyle = 'rgba(6,9,20,.8)'; g.font = `600 13px ${Sky.css('--sans')}`; g.strokeText(o.name, spot[0], spot[1] + 12); g.fillStyle = '#fff'; g.fillText(o.name, spot[0], spot[1] + 12); g.font = `400 12px ${Sky.css('--sans')}`; g.strokeText(far, spot[0], spot[1] + 27); g.fillStyle = '#ffc9a8'; g.fillText(far, spot[0], spot[1] + 27);
    }
    g.globalAlpha = 1;
  };
  const down = ev => { drag = [ev.clientX, ev.clientY, yaw, pitch]; canvas.setPointerCapture?.(ev.pointerId); }, up2 = () => { drag = null; };
  const move = ev => { if (!drag) return; const dx = (ev.clientX - drag[0]) * 0.008, dy = (ev.clientY - drag[1]) * 0.008; if (H > W) { yaw = drag[2] + dx; pitch = drag[3] + dy; } else { yaw = drag[2] + dy; pitch = drag[3] + dx; } };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up2); canvas.addEventListener('pointercancel', up2);
  raf = requestAnimationFrame(frame); const first = setTimeout(() => go(1), still ? 0 : 1300);
  return { flip() { clearTimeout(first); go(goal ? 0 : 1); }, stop() { clearTimeout(first); cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up2); canvas.removeEventListener('pointercancel', up2); } };
}
