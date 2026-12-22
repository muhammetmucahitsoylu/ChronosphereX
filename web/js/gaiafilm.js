// What Gaia measured of two objects, drawn as it moves (data/gaiafilm.json, scripts/build_gaia.py): the star that
// circles a black hole (Gaia BH3) and the two brown dwarfs that circle each other (Luhman 16). A drawing without axes, in
// the object's own answer ("What happened?", app.js filmKey): the years run, and a dot lights up on the date of each of
// Gaia's measurements. Gaia measures along one line at each pass: a dot is the orbit's own place, moved along that line by
// what was measured (build_gaia.py), which is why the key says that they stand on the computed orbit.
import { t as T, fx } from './lang.js';

const HAS = new Set(['bh3', 'luhman16']);
let data = null, asked = null;
export const has = key => HAS.has(key);
export const ready = key => !!data?.[key];
/** Asked for when an object with a film is opened, never before. */
export function load() {
  asked ??= fetch('data/gaiafilm.json').then(r => { if (!r.ok) throw new Error('no film'); return r.json(); }).then(d => { data = d; });
  asked.catch(() => { asked = null; });
  return asked;
}

const W = 360, TRAIL = 26;
const f1 = v => v.toFixed(1), today = () => 1970 + Date.now() / 31557600000;
/** East and north on an orbit at a time (years), in au. */
export function onOrbit(o, t) {
  const m = 2 * Math.PI * (t - o.peri) / o.period; let x = m;
  for (let i = 0; i < 60; i++) { const d = (x - o.ecc * Math.sin(x) - m) / (1 - o.ecc * Math.cos(x)); x -= d; if (Math.abs(d) < 1e-9) break; }
  const X = Math.cos(x) - o.ecc, Y = Math.sqrt(1 - o.ecc * o.ecc) * Math.sin(x), [A, B, F, H] = o.abfg;
  return [B * X + H * Y, A * X + F * Y];
}
const STAR = { bh3: [['#ffe2b0', 5.2]], luhman16: [['#ffb266', 6], ['#ff6f4d', 5.2]] };
const glow = (id, c) => `<radialGradient id="gf${id}"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${c}"/><stop offset=".4" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/** The two bodies of an orbit: each one's share of the way between them, the measured places, and what is dark. */
const bodies = (key, o) => (key === 'bh3' ? [{ share: 1, dots: o.dots[0] }] : o.share.map((share, i) => ({ share, dots: o.dots[i] })));

function orbitScene(key, o) {
  const B = bodies(key, o), ring = B.map(b => Array.from({ length: 181 }, (_, i) => onOrbit(o, o.peri + o.period * i / 180).map(v => v * b.share)));
  const all = ring.flat(), xs = all.map(p => -p[0]), ys = all.map(p => -p[1]);          // north up, east to the left, as in the pictures
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 24;
  const k = Math.min((W - 2 * pad - 40) / (x1 - x0), 236 / (y1 - y0)), H = Math.round((y1 - y0) * k + 2 * pad);
  const at = ([e, n]) => [W / 2 + (-e - (x0 + x1) / 2) * k, H / 2 + (-n - (y0 + y1) / 2) * k];
  const line = r => 'M' + r.map(p => at(p).map(f1).join(' ')).join('L');
  const [hx, hy] = at([0, 0]), start = key === 'bh3' ? Math.min(...o.dots.flat().map(d => d[0])) : today() - o.period, end = Math.max(today(), start + o.period);          // the star's from Gaia's first look on, so that every dot lights up in its turn
  const svg = `<defs>${STAR[key].map(([c], i) => glow(key + i, c)).join('')}</defs>`
    + ring.map(r => `<path class="way" d="${line(r)}"/>`).join('')
    + B.map((b, i) => b.dots.map(([t, e, n]) => { const [x, y] = at([e, n]); return `<circle class="saw" data-t="${t}" cx="${f1(x)}" cy="${f1(y)}" r="2"/>`; }).join('')).join('')
    + STAR[key].map(([c], i) => Array.from({ length: TRAIL }, (_, j) => `<line class="tail" data-b="${i}" stroke="${c}" stroke-opacity="${(0.75 * ((j + 1) / TRAIL) ** 1.6).toFixed(2)}"/>`).join('')).join('')
    + (key === 'bh3' ? `<circle class="hole" cx="${f1(hx)}" cy="${f1(hy)}" r="8.5"/><text class="name" x="${f1(hx + 15)}" y="${f1(hy + 4)}">${T('film.hole')}</text>` : '')
    + STAR[key].map(([, r], i) => `<circle class="star" data-b="${i}" r="${(r * 3.4).toFixed(1)}" fill="url(#gf${key + i})"/>`).join('')
    + `<g class="far" transform="translate(${W - 14 - k} ${H - 28})"><path d="M0 0H${f1(k)}"/><circle r="4.2" fill="#ffd45e"/><circle cx="${f1(k)}" r="2.6" fill="#6db3ff"/><text x="${f1(k)}" y="18" text-anchor="end">${T('film.scale')}</text></g>`;
  return {
    H, svg, start, end, secs: key === 'bh3' ? 13 : 14,
    wire(el) {
      const stars = [...el.querySelectorAll('.star')], tails = B.map((_, i) => [...el.querySelectorAll(`.tail[data-b="${i}"]`)]), hole = el.querySelector('.hole'), saw = [...el.querySelectorAll('.saw')];
      const step = o.period * 0.16 / TRAIL;
      return t => {
        B.forEach((b, i) => {
          const p = Array.from({ length: TRAIL + 1 }, (_, j) => at(onOrbit(o, t - (TRAIL - j) * step).map(v => v * b.share)));
          tails[i].forEach((l, j) => { l.setAttribute('x1', f1(p[j][0])); l.setAttribute('y1', f1(p[j][1])); l.setAttribute('x2', f1(p[j + 1][0])); l.setAttribute('y2', f1(p[j + 1][1])); });
          stars[i].setAttribute('cx', p[TRAIL][0].toFixed(2)); stars[i].setAttribute('cy', p[TRAIL][1].toFixed(2));
        });
        if (hole) { const [x, y] = at(onOrbit(o, t).map(v => v * o.other)); hole.setAttribute('cx', x.toFixed(2)); hole.setAttribute('cy', y.toFixed(2)); }          // the dark one swings too, on the far side of the common centre, 38 times less
        for (const s of saw) s.classList.toggle('on', +s.dataset.t <= t);
      };
    },
  };
}

const scene = key => orbitScene(key, data[key]);

/** What the drawing stands for: how many measurements, from when to when, and that it is a drawing. */
function count(key) {
  const t = data[key].dots.flat().map(p => p[0]);
  return { n: t.length, a: Math.floor(Math.min(...t)), b: Math.floor(Math.max(...t)) };
}
/** The answer: what happened in one line, and the film. */
export function html(key) {
  const s = scene(key);
  return `<div class="leadtxt"><h3>${T(`film.${key}.h`)}</h3><p>${T(`film.${key}.p`)}</p></div>`
    + `<div class="film" data-film="${key}"><svg viewBox="0 0 ${W} ${s.H}" aria-hidden="true">${s.svg}<text class="year" x="14" y="30"></text></svg>`
    + `<button type="button" class="filmbtn"></button></div>`
    + `<p class="filmkey"><i aria-hidden="true"></i><span>${T('film.key', count(key))}. ${T('film.drawn')} <a href="https://www.cosmos.esa.int/web/gaia-users/credits" target="_blank" rel="noopener">ESA/Gaia/DPAC</a></span></p>`;
}
/** Sets the film in `box` going. It rests while it is out of sight, and where the device asks for less motion it stands still until its button is pressed. */
export function run(box) {
  const el = box.querySelector('.film'), key = el?.dataset.film; if (!key) return;
  const s = scene(key), draw = s.wire(el), year = el.querySelector('.year'), btn = el.querySelector('.filmbtn');
  let u = 1, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true, last = 0, waiting = false;
  if (on) u = 0;
  const show = () => { const t = s.start + (s.end - s.start) * Math.min(1, u); draw(t); year.textContent = Math.floor(t); };
  const words = () => { btn.textContent = on ? '❚❚' : '▶'; btn.setAttribute('aria-label', T(on ? 'film.stop' : 'film.play')); };
  const tick = now => {
    waiting = false;
    if (!el.isConnected || !on || !seen) { last = 0; return; }
    if (last) u += Math.min(100, now - last) / 1000 / s.secs;
    last = now;
    if (u >= 1) u %= 1;
    show(); next();
  };
  const next = () => { if (!waiting) { waiting = true; requestAnimationFrame(tick); } };
  btn.onclick = e => { e.stopPropagation(); on = !on; if (on && u >= 1) u = 0; words(); if (on) { last = 0; next(); } };
  const eye = new IntersectionObserver(es => { if (!el.isConnected) return eye.disconnect(); seen = es[es.length - 1].isIntersecting; if (seen && on) next(); });
  eye.observe(el);
  show(); words(); if (on) next();
}

/** The same as numbers, for the Data layer: [the answer, [name, value] …]. */
export function numbers(key) {
  const o = data[key]; if (!o) return null;
  const c = count(key), n1 = v => fx(v, 1), who = [T('film.d.passes'), `${c.n} · ${c.a}–${c.b}`];
  const lap = [T('film.d.lap'), T('film.d.years', { v: key === 'bh3' ? `${n1(o.period)} ± ${n1(o.perr)}` : `${n1(o.period)} (${n1(o.range[0])}–${n1(o.range[1])})` })];
  const apart = [`${T('film.d.apart')} (${T('film.scale')} = 1)`, `${n1(o.near)}–${n1(o.far)}`];
  return key === 'bh3' ? [T('film.bh3.h'), [lap, [T('film.d.star'), T('film.d.suns', { v: fx(o.mass[0], 1) })], [T('film.d.dark'), T('film.d.suns', { v: `${n1(o.mass[1])} (${n1(o.mass[2])}–${n1(o.mass[3])})` })], apart, who]]
    : [T('film.luhman16.h'), [lap, [T('film.d.masses'), T('film.d.jup', { v: o.mass.map(m => Math.round(m * 1047.57)).join(' + ') })], apart, who]];
}
