import * as C from './core.js';
import { Plot, dateTicks } from './plot.js';
import * as Sky from './sky.js';
import * as Info from './info.js';
import { buildTour } from './tour.js';
import { makeGuide } from './guide.js';
import { makeGlossary } from './glossary.js';
import { SHEETS, NAV } from './pages.js';
import * as Archive from './archive.js';
import * as Movers from './movers.js';
import * as Bodies from './bodies.js';
import * as Lang from './lang.js';
import * as Years from './years.js';
import * as Film from './gaiafilm.js';
import * as Point from './point.js';
import * as Names from './names.js';
import { COMETS } from './ephem.js';
import * as Lookout from './lookout.js';
import * as Depth from './depth.js';
import * as Camera from './camera.js';
import * as Steer from './steer.js';
import * as Topics from './topics.js';
import { declination } from './magnet.js';

const T = Lang.t, G = Lang.G, fx = Lang.fx, dn = Lang.dn;          // the words of the front page, the tour and the walk through the panel, in the language in use
const PAGE_FILES = { planetx: 'planet-x.html', spherex: 'what-is-spherex.html', how: 'how-it-works.html', about: 'about.html' };
const OBJECT_FILES = { barnard: 'barnards-star.html', epsindib: 'epsilon-indi-b.html', wise0855: 'wise-0855.html', rwaur: 'rw-aurigae.html', rdra: 'r-draconis.html', pluto: 'pluto.html', '3i-atlas': '3i-atlas.html' };
/**
 * A showcase body that is followed, when a typed text names it: one of its names (`aka` in the list of objects) as the
 * whole text or at its start ("3I", "3I/ATLAS (C/2025 N1)"), also after a word or two that say what it is ("comet 3I").
 */
const followedNamed = text => {
  const fold = v => String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const said = fold(text), tries = [said, said.replace(/^\S+ /, ''), said.replace(/^\S+ \S+ /, '')];
  return S.targets.find(t => t.follow && [t.label, ...(t.aka || [])].some(n => { const a = fold(n); return tries.some(v => v === a || (v.startsWith(a) && !/[a-z0-9]/.test(v[a.length]))); })) || null;
};

const API = (window.CHRONO_API || '').replace(/\/$/, '');
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// The three layouts of the style sheet (the same conditions as there): a phone held upright is one scrolling column
// (narrow); a phone held sideways has the desk's two columns, fitted to a low screen (side); the rest is a desk.
const isNarrow = () => window.matchMedia('(max-width: 599px), (max-width: 900px) and (orientation: portrait), (max-width: 900px) and (min-height: 501px)').matches;
const isSide = () => window.matchMedia('(orientation: landscape) and (max-height: 500px) and (min-width: 600px) and (max-width: 1100px)').matches;
/** The height the top bar takes from the page: none on a phone, where the name and its buttons float on the map. */
const topH = () => (getComputedStyle($('top')).position === 'absolute' ? 0 : $('top').offsetHeight);
const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const yearNow = C.epochNow;
const NUM = new Intl.NumberFormat(Lang.locale), NUM2 = new Intl.NumberFormat(Lang.locale, { maximumFractionDigits: 2 });      // made once: making one per number is slow
const nExp = n => Lang.N(n, 'exposure');
// The showcase objects that have a name of their own in other languages (the tour's ladder of brightness names them).
const NAMED = { barnard: 'ladder.r3', pluto: 'ladder.r4' };
const nameOf = t => (NAMED[t.slug] && Lang.lang !== 'en' ? T(NAMED[t.slug]) : t.label);
// SPHEREx's survey began at the end of April 2025: the path of a body of the solar system is asked for from then until today.
const SURVEY0 = 60785, surveyDays = () => Math.ceil(Date.now() / 864e5 + 40587 - SURVEY0) + 1;

const MODES = {
  epochs: G`One stacked image per SPHEREx visit to this spot, played in a loop. Anything that moved between visits jumps.`,
  years: G`The same patch of sky over a quarter of a century: 2MASS (1997 to 2001), WISE in 2010 and every half year from 2014 to 2024 (NEOWISE), then each SPHEREx visit, every telescope in its band nearest to this detector. A star that moves walks across the field; one too cold for the shorter wavelengths shows only at the longer ones.`,
  frames: G`Every single exposure in time order. Each one sees the sky at a slightly different wavelength, so stars flicker naturally.`,
  color: G`Time shown as colour: first visit in red, last in blue. Stars that stayed put look white; anything that moved or changed splits into colours.`,
  diff: G`A later visit minus an earlier one. Steady stars mostly cancel, leaving at most a faint smudge; a moving object leaves a strong dark-and-bright pair.`,
  deep: G`All exposures of this detector added together: the deepest, cleanest image.`,
  bands: G`The same patch of sky in each of the six detectors, from 0.75 to 5 microns, then all six as one colour picture (short wavelengths blue, long red). Cold objects only appear at the long end.`,
  trail: G`One image for every stop of the telescope that caught this body, in time order. The stars stay where they are; the body moves on.`,
};

/** The first and the last year of the Years view: the images built for a showcase object, else the sky maps' (2MASS about 2000). */
function yearsSpan() {
  const Y = S.target && S.yearsIdx?.[S.target.slug];
  return Y?.span ? [Math.floor(C.mjdToYear(Y.span[0])), Math.floor(C.mjdToYear(Y.span[1]))] : [2000, Math.floor(yearNow())];
}
// The Years view of a place that has no images built for it: the sky maps of the older telescopes.
const YEARS_MAPS = G`This place as 2MASS saw it (1997 to 2001) and as WISE saw it (2010), from the sky maps that NASA/IPAC serves, then each SPHEREx visit: every telescope in its band nearest to this detector. The older pictures are shown as their makers stretched them: where a star’s light lies is measured on them, not how bright it is.`;

// The same views of a body that is followed (every exposure cut out around the body itself): what each one shows then.
const FOLLOWED = {
  epochs: G`One stacked image for each visit of SPHEREx to the comet, on one scale of brightness. Every exposure is cut out around the comet, so the stars behind it differ from one exposure to the next and drop out of the stack.`,
  frames: G`Every single exposure in time order, each cut out around the comet and each at a slightly different wavelength. The comet stays in the middle; the stars behind it change.`,
  bands: G`The comet in each of the six detectors, from 0.75 to 5 microns, then all six as one colour picture (short wavelengths blue, long red): the exposures of its last visit, stacked.`,
  trail: G`One image for every stop of the telescope that caught the comet, each cut out around it: the comet stays in the middle, the stars behind it change from stop to stop.`,
};

const S = {
  targets: [], target: null, track: null, ra: 0, dec: 0, size: 5,
  head: null, grid: null, det: 2, dets: {}, mode: 'epochs',
  seq: [], idx: 0, playing: false, fps: 2, timer: null,
  sel: null, view: { z: 1, cx: 0, cy: 0 }, white: 0, invert: false, smooth: false, mask: false,
  showGaia: true, marks: true, busyUntil: 0, gaia: null, off: new Set(), abort: null, deep: null, hi: 1, gen: 0,
  info: null, infoState: 'idle', wiki: null, openTok: 0, showBands: true, embed: false, find: {}, years: null, yearsIdx: {},
};

const cv = $('sky'), ctx = cv.getContext('2d');
const off = document.createElement('canvas'), octx = off.getContext('2d');
const specPlot = new Plot($('spec'), $('spec').nextElementSibling);
const lcPlot = new Plot($('lc'), $('lc').nextElementSibling);

// ------------------------------------------------------------ loading
const isPreset = () => !!(S.target && S.size === S.target.size);
/** A showcase body whose every exposure is cut out around the body itself (scripts/build_body.mjs): it stays in the middle, the stars behind it change. */
const followed = () => !!S.target?.follow && isPreset();
/** The objects of the guided tour: the showcase objects without the ones that stand beside it (`extra`: named on a phone's opening too; `aside`: not). */
const tourTargets = () => S.targets.filter(t => !t.extra && !t.aside);
/** The size of field for the next object: the one chosen in the menu, or the one that was chosen before a followed body set its own. */
const fovPick = () => +(S.fovKept ?? $('fov').value);
/** Where the sky is taken for a measurement: a ring 18″ to 30″ from the spot; around a followed comet, whose glow reaches far, 100″ to 140″. */
const skyRing = () => (followed() ? [100, 140] : [18, 30]);
/** The Years view: for a showcase star with images built for it, and for any other place (sky maps); not for bodies of the solar system. */
const yearsOk = () => !!S.grid && !followed() && !S.track?.eph && (isPreset() ? !!S.yearsIdx?.[S.target.slug] : true);
/** The grid the images on show are laid on: in the Years view of a showcase star, a wider one of its own (the star walks across it). */
const vg = () => (S.mode === 'years' && S.years?.grid) || S.grid;
/**
 * A measurement of a followed body in which something else has a part: catalogued stars behind it that add a quarter
 * or more of the light measured ('star'), or pixels that the pipeline marks as faulty over a quarter of the circle
 * ('fault'). Both come with the exposure, worked out when the object was built (scripts/build_body.mjs).
 */
const spoiledBy = (f, a) => (f.fault ? 'fault' : f.star >= 0.25 * Math.max(a.flux, 3 * a.err) ? 'star' : null);
/** Address of a showcase file. It carries the build date, so a rebuilt showcase is fetched afresh. */
const dataUrl = (t, file) => `data/${t.slug}/${file}?v=${encodeURIComponent(t.built || '')}`;

// Finished live queries are kept on this device, so a repeat visit is instant and works offline.
const liveKey = (ra, dec, size, det) => `${ra.toFixed(5)}_${dec.toFixed(5)}_${size}_${det}`;
const KEPT = 'chrono-keep-v1';          // a cache that holds nothing: that it exists says the visitor asked for things to be kept on this device (sw.js)
const Store = {
  name: 'chrono-live-v1', max: 140,
  async has(key) { try { return !!(await (await caches.open(this.name)).match(`./__live/${key}`)); } catch { return false; } },
  async get(key) {
    try {
      const c = await caches.open(this.name), r = await c.match(`./__live/${key}`);
      return r ? (await r.text()).split('\n').filter(Boolean).map(l => JSON.parse(l)) : null;
    } catch { return null; }
  },
  async put(key, lines) {
    try {
      const text = lines.filter(l => l.t !== 'skip').map(l => {
        if (l.t !== 'frame') return JSON.stringify(l);
        const { data, ...rest } = l;
        return JSON.stringify({ ...rest, b64: C.encodeF16(data) });
      }).join('\n');
      const c = await caches.open(this.name);
      await c.put(`./__live/${key}`, new Response(text, { headers: { 'content-type': 'application/x-ndjson' } }));
      const keys = await c.keys();
      const max = (await caches.has(KEPT)) ? this.max : 35;          // a device that asked for nothing keeps the last five places (six detectors each, and their marks)
      for (const k of keys.slice(0, Math.max(0, keys.length - max))) await c.delete(k);
    } catch { /* storage full or unavailable: nothing to do */ }
  },
};

/**
 * One line for the visit counter (GoatCounter: totals only, see privacy.html), which counts it once a visit. The
 * counter's script comes after the page: what an address opens at once waits for it.
 */
function tally(path, title) {
  if (!window.goatcounter?.count && document.readyState !== 'complete') { window.addEventListener('load', () => tally(path, title), { once: true }); return; }
  try { window.goatcounter?.count?.({ path, title, event: true }); } catch { /* blocked: fine */ }
}
let openedOne = false;
/** That an object was opened, never which one: by the visitor's own press or search, by the address they came with, or by the guide. */
function tallyOpened() {
  const byAddress = !openedOne && /[?&](target|ra|sso)=/.test(location.search);
  openedOne = true;
  if (byAddress) tally('object-by-link', 'An object opened by a link');
  else if (rguide.on || document.body.classList.contains('touring')) tally('object-by-guide', 'An object opened by the guide');
  else tally('object-opened', 'An object opened by the visitor');
}

async function go({ ra, dec, size, target = null, track = null, det, mode, info = null, fly = true, keepZoom = false, called = '', mapFov = 0, press = null, same = false }) {
  coachEnd();
  // Another object opens as the simple card; the same one (widened, re-centred, another detector) keeps what was chosen.
  const away = Math.abs(dec - S.dec) > 1 / 60 || Math.abs(((ra - S.ra + 540) % 360) - 180) * Math.cos(dec * Math.PI / 180) > 1 / 60;
  if (!same && (away || target !== S.target)) { panelFull = fullFromLink || wantsData(); fullFromLink = false; tallyOpened(); }
  S.abort?.abort(); S.abort = new AbortController();
  const gen = ++S.gen;
  stop();
  Object.assign(S, { ra, dec, size: size || 5, target, track: track || (target && (target.eph ? { name: target.label, eph: target.eph } : target.resolved)) || null,
    called, head: null, grid: null, dets: {}, seq: [], idx: 0, sel: null, gaia: null, catwise: null, deep: null, off: new Set(), stacks: null, epochs: null, pts: [], bandCache: {}, stackCache: {}, haloDets: [], years: null });
  S.info = info; S.infoState = info ? 'done' : 'loading'; S.wiki = null; S.found = null; S.moved = null; S.find = {};
  S.movers = null; S.bodyMemo = null; S.scMemo = null;
  // pressed on the map, and no catalogue has said yet which star it was: { ra, dec, r, aim, asked } (openAt), how well it was aimed in arcseconds
  S.press = press; S.aim = press ? clamp(press.aim, 9.2, 40) : 0; S.autoSel = null; S.ringSet = 0;
  S.detPicked = !!det; S.autoNote = ''; S.rest = null; S.perExposure = 0;
  S.again = () => go({ ra, dec, size: S.size, target, track, det: S.det, mode: S.mode, info, fly: false, press: S.press });
  S.wantPlay = !calmMotion();          // the sequence starts playing by itself once it has loaded
  S.busyUntil = performance.now() + 9000;
  if (det) S.det = det;
  if (mode && MODES[mode]) S.mode = mode;
  if (Sky.isReady()) {
    // The panel opens (which changes the size of the map) and the map goes to the object, as one move.
    const opening = $('app').dataset.panel !== 'open';
    // A visitor who has zoomed in closer than the usual view of an object and clicks a star stays that close.
    // A star picked by its name on the sky above is shown from farther off (mapFov, degrees): see pointOpen.
    const zoomNow = Sky.fov(), width = w => mapFov || (!keepZoom && Names.brightAt(ra, dec) ? 2.2 : 0) || (keepZoom ? clamp(zoomNow, 0.12, Sky.objectFov(S.size, w)) : Sky.objectFov(S.size, w));
    // Which card this object opens as decides the height of a phone's map: settled within the same move.
    const layout = opening ? () => { syncCard(); openPanel(); } : cardFlips() && !isSide() ? syncCard : null;
    if (fly) Sky.flyTo(ra, dec, width, { layout, z: waveFor(ra, dec) });
    else if (layout) Sky.reshape(layout);
    markHere(target ? nameOf(target) : info ? info.name : called || track?.name || '');
  }
  syncCard(); openPanel();
  const mapFirst = Sky.isReady() ? Promise.race([Sky.onItsWay(), nap(450)]) : null;
  loadInfo(gen);
  // A followed body has one size of field, its own: the size the visitor had chosen comes back with the next object.
  if (followed()) S.fovKept ??= $('fov').value; else S.fovKept = null;
  $('fov').value = String(S.size);
  $('notice').hidden = true; S.failed = null; $('reportask').hidden = true;
  syncUrl(); renderChips(); renderAbout(); renderModes(); renderDets(); show(); refreshPlots(); renderMovers();
  setStatus(G`Finding the exposures that cover this spot…`, -1);
  if (!target) setTimeout(() => { if (gen === S.gen) { S.long = gen; show(); renderFindings(); } }, LONG_WAIT);
  if (!followed()) loadCatalog(gen);          // a followed body has different stars behind it in every exposure: none are marked
  try {
    if (S.showWise && !followed()) setTimeout(loadCatwise, 1500);
    // The map and the images want the same processor: the map goes first (it needs a fraction of a second).
    if (mapFirst) { await mapFirst; if (gen !== S.gen) return; }
    const read0 = Archive.bytesRead();
    await loadDet(S.det, gen);
    if (gen !== S.gen) return;
    if (!S.head || !S.head.total) return;
    if (restWaits() && !(await restKept())) {
      if (gen !== S.gen) return;
      // what an exposure of this field costs, for the card's line on the rest: by the exposures asked for, as the
      // other detectors are counted (one that turns out not to cover the spot costs as much as one that does)
      const n = Math.min(+S.head.avail[S.det] || 0, Archive.MAX_PER_DET), spent = Archive.bytesRead() - read0;
      S.perExposure = n && spent ? spent / n : 0;
      await lookFar(gen); if (gen !== S.gen) return;
      // (asked again: "All measurements" may have been pressed while those were being read)
      if (restWaits()) { S.rest = 'later'; setStatus(''); renderMotion(); maybeAutoplay(); renderFindings(); restSay(); return; }
    }
    if (gen !== S.gen) return;
    await loadRest(gen);
  } catch (e) { loadFailed(e, gen); }
}
/**
 * Where the detector on show cannot show the target, the longest wavelengths are read as well, and the pictures move
 * there if they show it (autoDetector, of what is here): a star whose core is saturated is faintest there, and a
 * catalogued object too faint to see at short wavelengths (a cold brown dwarf) is brightest there. A spot where no
 * catalogue has anything is left as it is: nothing says there is more to find.
 */
async function lookFar(gen) {
  const far = [6, 5, 4].find(d => d !== S.det && !S.dets[d] && +S.head.avail[d] > 0), why = far && restWaits() ? shownBadly() : null;
  if (why === 'saturated' || (why === 'faint' && S.info)) { await loadDet(far, gen); if (gen === S.gen) autoDetector(); }
}
window.addEventListener('online', () => { if (S.failed) S.failed(); });

// ------------------------------------------------------------ the simple card reads what it shows
// A place read live costs about 0.4 MB an exposure, and the six detectors of an ordinary star some 250 MB (Vega's
// field, 26 November 2026: 55 MB for the detector on show, 200 MB for the other five; 130 to 370 MB across the sky).
// The simple card shows the pictures of one detector and what they say. So the other five wait until they are asked
// for ("All measurements", or a press on one of the answers), and the card says what they will cost: on a phone, where
// data is counted, and on a desk, where the page is quicker for it and NASA's archive is asked for a fifth as much. A
// showcase object comes as six small files and is read whole, as is a place this device already keeps.
const restWaits = () => simpleCard() && !isPreset() && tourIdx < 0 && !S.embed;
async function restKept() {
  for (let d = 1; d <= 6; d++) if (!S.dets[d] && +S.head.avail[d] > 0 && !(await Store.has(liveKey(S.ra, S.dec, S.size, d)))) return false;
  return true;
}
/**
 * Can the detector on show show the target? 'saturated' where the star's core is saturated in it, 'faint' where the
 * spot is too faint to see there, null where it shows well (the two things autoDetector asks, of what has arrived).
 */
function shownBadly() {
  if (S.detPicked || !S.grid || !S.sel) return null;
  const sn = measureAll().filter(p => p.det === S.det && !p.halo).map(p => p.flux / p.err).sort((a, b) => a - b);
  if ((S.haloDets || []).includes(S.det)) return 'saturated';
  return (sn.length >= 5 ? sn[sn.length >> 1] : 0) < 5 ? 'faint' : null;
}
/** The detectors not read yet, one after the other, and then what waits for all of them. */
async function loadRest(gen) {
  S.rest = 'loading'; restSay();
  for (let d = 1; d <= 6; d++) {
    if (gen !== S.gen) return;
    if (!S.dets[d] && +S.head.avail[d] > 0) await loadDet(d, gen);
  }
  if (gen !== S.gen) return;
  S.rest = 'done';
  setStatus(''); autoDetector(); renderMotion(); maybeAutoplay(); if (!followed()) findBodies(gen);
}
/** The detectors that waited are asked for now. */
function loadTheRest() {
  if (S.rest !== 'later') return;
  const gen = S.gen;
  loadRest(gen).catch(e => loadFailed(e, gen));
}
/** Under "All measurements", while the other detectors wait: what reading them will cost, in megabytes. */
function restSay() {
  const el = $('fullcost');
  let n = 0;
  if (S.rest === 'later' && S.head) for (let d = 1; d <= 6; d++) if (!S.dets[d]) n += Math.min(+S.head.avail[d] || 0, Archive.MAX_PER_DET);
  const mb = n * (S.perExposure || 77000 * S.size) / 1e6;          // without a count of its own (the pictures came from this device): 0.4 MB an exposure at 5 arcminutes
  el.hidden = mb < 1;
  if (mb >= 1) el.textContent = T('panel.fullCost', { n: mb >= 20 ? Math.round(mb / 10) * 10 : Math.round(mb) });
  const tab = $('tabcost'); if (tab) { tab.hidden = mb < 1; tab.textContent = mb >= 1 ? `${mb >= 20 ? Math.round(mb / 10) * 10 : Math.round(mb)} MB` : ''; }
}
/** Reading failed: say what happened and offer to try again; a returning connection retries by itself. */
function loadFailed(e, gen) {
  if (e.name === 'AbortError' || gen !== S.gen) return;
  console.error(e);
  const retry = S.again;
  S.failed = retry;
  setStatus('');
  const el = $('notice');
  el.innerHTML = G`${S.head ? G`The connection dropped while the images were loading.` : G`NASA’s open archive could not be reached just now.`} Objects you have already opened still work offline.<br><button type="button">Try again</button>`;
  el.hidden = false;
  el.querySelector('button').onclick = retry;
  refreshPlots();
}

async function loadDet(det, gen) {
  const D = S.dets[det] = { frames: [], total: 0, done: false, loading: true };
  renderDets();
  let last = 0;
  const handle = line => {
    if (gen !== S.gen) return;
    if (line.t === 'head') {
      D.found = line.found; D.total = line.use ?? Math.min(line.found ?? line.total, 160);   // exposures coming for this detector
      if (!S.head) {
        const raw = line.epochs || [];
        line.epochs = C.refineEpochs(raw); line.split = line.epochs.length > raw.length;     // a long continuous visit, cut into months
        S.head = line; S.grid = line.grid;
        resetView();
        renderReleases(); renderAbout();
        if (!line.total && !+line.avail[det]) {
          const other = [1, 2, 3, 4, 5, 6].find(d => +line.avail[d] > 0);
          if (!other) setStatus(G`SPHEREx has no public exposures at this position yet.`);
        }
      }
      renderDets();
    } else if (line.t === 'frame') {
      if (line.b64) { line.data = C.decodeF16(line.b64); delete line.b64; }
      D.frames.push(line);
      const now = performance.now();
      if (now - last > 600) { last = now; onData(det); }
    } else if (line.t === 'skip') {
      D.total = Math.max(D.frames.length, D.total - 1);     // an exposure that turned out not to cover the spot
    } else if (line.t === 'done') {
      D.done = true; D.loading = false; onData(det);
    }
  };
  if (isPreset()) {
    await C.loadStream(dataUrl(S.target, `d${det}.ndjson`), handle, S.abort.signal);
  } else {
    const key = liveKey(S.ra, S.dec, S.size, det);
    const cached = await Store.get(key);
    if (cached && Archive.wholeEnough(cached)) cached.forEach(handle);          // one kept while reads were failing (possible until 22 Dec 2026) is read anew
    else {
      try {
        // Straight from NASA's open data, in this browser: no server of ours is involved.
        S.found ??= Archive.findFrames(S.ra, S.dec, S.abort.signal);
        const lines = [];
        await Archive.stream(S.ra, S.dec, S.size, det, line => { lines.push(line); handle(line); }, S.abort.signal, await S.found, S.track?.body);
        if (gen === S.gen && Archive.wholeEnough(lines)) Store.put(key, lines);          // a read with holes in it is shown, not kept
      } catch (e) {
        if (e.name === 'AbortError' || !API) throw e;
        await C.loadStream(`${API}/api/stream?ra=${S.ra.toFixed(6)}&dec=${S.dec.toFixed(6)}&size=${S.size}&det=${det}`, handle, S.abort.signal);
      }
    }
  }
  D.loading = false; D.frames.sort((a, b) => a.mjd - b.mjd);
  // Empty detector: fall forward to one that has data.
  if (gen === S.gen && det === S.det && !D.frames.length && S.head) {
    const other = [1, 2, 3, 4, 5, 6].find(d => +S.head.avail[d] > 0 && d !== det);
    if (other) { S.det = other; syncUrl(); }
  }
  renderDets();
}

function onData(det) {
  const D = S.dets[det];
  D.frames.sort((a, b) => a.mjd - b.mjd);
  if (det === S.det) {
    setStatus(D.done ? '' : simpleCard() || S.track?.body ? G`Loading the pictures (${D.frames.length} of ${D.total})` : G`Loading detector ${det}: ${D.frames.length} of ${D.total} exposures`, D.done ? 0 : D.frames.length / Math.max(1, D.total));
    rebuild();
  } else if ((S.mode === 'bands' || S.mode === 'trail') && D.done) { rebuild();
  } else if (!S.dets[S.det]?.loading) {
    setStatus(D.done ? '' : simpleCard() || S.track?.body ? G`Loading the rest of the measurements (${D.frames.length} of ${D.total})` : G`Loading detector ${det} for the spectrum: ${D.frames.length} of ${D.total}`, D.done ? 0 : D.frames.length / Math.max(1, D.total));
  }
  renderDets();
  refreshPlots();
  if (D.done) maybeAutoplay();
}

/**
 * Once everything has arrived: if the detector in use cannot show the target (its core is saturated
 * there, or it is too faint to see), move to the one that shows it best. Never after the visitor
 * has chosen a detector, and never for the showcase objects, whose view is chosen by hand.
 */
function autoDetector() {
  if (S.detPicked || isPreset() || !S.grid || !S.sel) return;
  const pts = measureAll(), med = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  const score = d => {                       // typical signal-to-noise of the target in a detector; saturated ones do not count
    const v = pts.filter(p => p.det === d && !p.halo);
    return v.length >= 5 ? med(v.map(p => p.flux / p.err)) : 0;
  };
  const here = score(S.det), sat = (S.haloDets || []).includes(S.det);
  if (!sat && here >= 5) return;
  const others = [1, 2, 3, 4, 5, 6].filter(d => d !== S.det), flux = d => med(pts.filter(p => p.det === d).map(p => p.flux));
  const good = others.filter(d => score(d) >= 15).sort((a, b) => flux(a) - flux(b));
  const best = good[0] || others.sort((a, b) => score(b) - score(a))[0];
  if (!best || score(best) < 8) return;
  S.autoNote = sat ? G`Showing D${best}: in D${S.det} the star's core is saturated.` : G`Showing D${best}: the spot is too faint to see in D${S.det}.`;
  S.det = best; S.seq = []; S.idx = 0;
  renderDets(); rebuild(); refreshPlots(); syncUrl();
}

/** Start the sequence by itself, once, when everything it needs has arrived. */
function maybeAutoplay() {
  if (!S.wantPlay || !S.head || S.playing) return;
  const ready = S.mode === 'bands' || S.mode === 'trail'
    ? [1, 2, 3, 4, 5, 6].every(d => !+S.head.avail[d] || S.dets[d]?.done)
    : S.mode === 'years' ? !!S.dets[S.det]?.done && !!S.years?.frames && !S.years.busy          // the Years view waits for its older images too
    : !!S.dets[S.det]?.done;
  if (!ready) return;
  S.wantPlay = false;
  if (S.seq.length > 1) play();
}

async function loadCatalog(gen) {
  try {
    let js;
    if (isPreset()) js = await (await fetch(dataUrl(S.target, 'gaia.json'), { signal: S.abort.signal })).json();
    else if (API) js = await (await fetch(`${API}/api/catalog?ra=${S.ra.toFixed(5)}&dec=${S.dec.toFixed(5)}&size=${S.size}&cat=gaia`, { signal: S.abort.signal })).json();
    else {                                                                  // Gaia DR3 from VizieR; if that fails, stars with known motion from SIMBAD
      const r = S.size * 0.75 + 0.5;
      js = await Info.gaiaStars(S.ra, S.dec, r).catch(() => null);
      if (!js || !js.sources.length) js = await Info.fieldStars(S.ra, S.dec, r);
    }
    if (gen === S.gen && js) { S.gaia = js; paint(); }
  } catch { /* overlay is optional */ }
}
async function loadCatwise() {
  if (S.catwise || !S.grid || followed()) return;
  const gen = S.gen;
  try {
    setStatus(G`Loading WISE sources…`);
    let js;
    if (isPreset()) js = await (await fetch(dataUrl(S.target, 'catwise.json'), { signal: S.abort.signal })).json();
    else if (API) js = await (await fetch(`${API}/api/catalog?ra=${S.ra.toFixed(5)}&dec=${S.dec.toFixed(5)}&size=${S.size}&cat=catwise`, { signal: S.abort.signal })).json();
    else js = await Info.wiseSources(S.ra, S.dec, S.size * 0.75 + 0.5);
    if (gen === S.gen) { S.catwise = js; setStatus(''); paint(); }
  } catch { setStatus(G`The WISE catalogue could not be reached just now.`); }
}

// ------------------------------------------------------------ sequence
const usable = det => (S.dets[det]?.frames || []).filter(f => !S.off.has(f.coll) && f.cov >= 0.5);
function gEpoch(mjd) {
  const eps = S.head?.epochs || [];
  for (let i = 0; i < eps.length; i++) if (mjd >= eps[i][0] && mjd <= eps[i][1]) return i;
  let best = 0, bd = Infinity;
  for (let i = 0; i < eps.length; i++) { const d = Math.min(Math.abs(mjd - eps[i][0]), Math.abs(mjd - eps[i][1])); if (d < bd) { bd = d; best = i; } }
  return best;
}
const epochColor = mjd => C.EPOCH_COLORS[gEpoch(mjd) % C.EPOCH_COLORS.length];

function rebuild() {
  if (!S.grid) return;
  if (S.mode === 'trail' && S.sel && !bodyStops()) S.mode = 'epochs';          // nothing is being followed any more
  const own = followed();
  if (own && ['color', 'diff', 'deep'].includes(S.mode)) S.mode = 'epochs';    // views that set one patch of sky against itself: a followed body has no such patch
  if (S.mode === 'years' && !yearsOk()) S.mode = 'epochs';
  const fresh = S.mode !== S.builtMode; S.builtMode = S.mode;
  const n = S.grid.n, npx = n * n, frames = usable(S.det);
  const keepMjd = S.seq[S.idx]?.mjd, keepDet = S.seq[S.idx]?.det;
  // Group by the archive-wide observing seasons so every detector agrees on what "season 2" is.
  const byEp = new Map();
  for (const f of frames) { const k = gEpoch(f.mjd); if (!byEp.has(k)) byEp.set(k, []); byEp.get(k).push(f); }
  S.epochs = [...byEp.keys()].sort((a, b) => a - b).map(k => {
    const fr = byEp.get(k); return { i: k, frames: fr, t0: fr[0].mjd, t1: fr[fr.length - 1].mjd, mid: (fr[0].mjd + fr[fr.length - 1].mjd) / 2 };
  });
  const stacks = S.epochs.map(e => {
    const img = C.medianStack(e.frames, npx), st = C.robustStats(img);
    return { kind: 'stack', img, sig: st.sig, top: Math.max(st.p(0.997), 25 * st.sig), mjd: e.mid, n: e.frames.length, ep: e,
      title: `${S.head?.split ? '' : G`Visit ${gEpoch(e.mid) + 1} · `}${C.fmtMonth(e.mid)}`, sub: `${nExp(e.frames.length)} · ${C.fmtRange(e.t0, e.t1)}` };
  });
  // A followed body: its visits are shown on one scale of brightness, the brightest visit's, so that a visit in which it was faint looks faint.
  if (own && stacks.length) { const top = Math.max(...stacks.map(st => st.top)); for (const st of stacks) st.hi = top; }
  S.stacks = stacks;
  const deepFrames = frames.length > 80 ? frames.filter((_, i) => i % Math.ceil(frames.length / 80) === 0) : frames;
  S.deep = frames.length ? C.medianStack(deepFrames, npx) : null;
  if (S.deep) {
    const st = C.robustStats(S.deep);
    S.deepSig = st.sig; S.hi = Math.max(st.p(0.997), 25 * st.sig);
  }
  let seq = [];
  if (S.mode === 'frames') {
    seq = frames.map(f => ({ kind: 'frame', img: f.data, sig: f.sig, mjd: f.mjd, frame: f,
      ...(own ? { hi: stacks.find(st => st.ep.i === gEpoch(f.mjd))?.top } : {}),          // each exposure of a followed body on the scale of its own visit
      title: C.fmtDate(f.mjd, true), sub: `${fx(lamAt(f), 3)} µm · ${f.id}` }));
  } else if (S.mode === 'epochs') seq = stacks;
  else if (S.mode === 'years') seq = yearsSeq(stacks);
  else if (S.mode === 'deep') {
    if (S.deep) seq = [{ kind: 'stack', img: S.deep, sig: S.deepSig, mjd: frames[frames.length >> 1].mjd, n: frames.length,
      title: G`Deep sum`, sub: G`${nExp(frames.length)}, all visits` }];
  } else if (S.mode === 'bands') {
    S.bandCache = S.bandCache || {};
    const per = {};
    for (let d = 1; d <= 6; d++) {
      // a followed body is bright at one visit and faint at another: its last visit is shown, not a mix of the two
      const all = usable(d), lastEp = own && all.length ? gEpoch(all[all.length - 1].mjd) : -1, fr = own ? all.filter(f => gEpoch(f.mjd) === lastEp) : all; if (!fr.length) continue;
      const key = `${S.gen}:${fr.length}:${S.off.size}`;
      if (S.bandCache[d]?.key !== key) {
        const sub = fr.length > 80 ? fr.filter((_, i) => i % Math.ceil(fr.length / 80) === 0) : fr;
        const img = C.medianStack(sub, npx), st = C.robustStats(img);
        S.bandCache[d] = { key, kind: 'stack', det: d, img, sig: st.sig, hi: Math.max(st.p(0.997), 25 * st.sig), mjd: fr[fr.length >> 1].mjd,
          n: fr.length, title: G`${dn(C.DET_BANDS[d][0])} to ${dn(C.DET_BANDS[d][1])} µm`, sub: own ? `${nExp(fr.length)} · ${C.fmtRange(fr[0].mjd, fr[fr.length - 1].mjd)}` : G`${nExp(fr.length)}, all visits` };
      }
      per[d] = S.bandCache[d]; seq.push(per[d]);
    }
    const R = per[6] || per[5], Gn = per[4] || per[3], B = per[2] || per[1];
    if (R && Gn && B && R !== Gn && Gn !== B) seq.push({ kind: 'rgb', rgb: [R, Gn, B], mjd: Gn.mjd, det: 0, title: G`Infrared colour`,
      sub: G`blue D${B.det} · green D${Gn.det} · red D${R.det}` });
  } else if (S.mode === 'color') {
    if (stacks.length >= 2) {
      const a = stacks[0], b = stacks[stacks.length - 1], m = stacks.length > 2 ? stacks[stacks.length >> 1] : null;
      seq = [{ kind: 'rgb', rgb: [a, m, b], mjd: b.mjd, title: G`Time as colour`,
        sub: m ? G`red ${C.fmtMonth(a.mjd)} · green ${C.fmtMonth(m.mjd)} · blue ${C.fmtMonth(b.mjd)}` : G`red ${C.fmtMonth(a.mjd)} · cyan ${C.fmtMonth(b.mjd)}` }];
    }
  } else if (S.mode === 'trail') {
    // One image per stop of the telescope that caught the body: the exposures of that stop in one detector, combined.
    // The detector in use decides which half of the camera is shown (D1 to D3, or D4 to D6).
    for (const q of bodyStops() || []) {
      const d = q.dets.find(x => (x <= 3) === (S.det <= 3)) ?? q.dets[0], fr = usable(d).filter(f => Movers.stopOf(f.id) === q.stop);
      if (!fr.length) continue;
      const img = fr.length >= 3 ? C.medianStack(fr, npx) : fr.length === 2 ? Float32Array.from(fr[0].data, (v, p) => (fr[1].data[p] < v ? fr[1].data[p] : v)) : fr[0].data;
      const st = C.robustStats(img);
      seq.push({ kind: 'stack', det: d, img, sig: st.sig, hi: Math.max(st.p(0.997), 25 * st.sig), mjd: q.mjd, n: fr.length, at: q,
        title: C.fmtDate(q.mjd, true), sub: `${nExp(fr.length)} · ${lamRange(fr)}` });
    }
  } else if (S.mode === 'diff') {
    const pair = (a, b) => {
      const img = C.subtract(b.img, a.img);
      return { kind: 'diff', img, sig: C.robustStats(img).sig, mjd: b.mjd, title: G`${C.fmtMonth(b.mjd)} minus ${C.fmtMonth(a.mjd)}`, sub: G`white = brighter later, black = brighter earlier` };
    };
    for (let i = 1; i < stacks.length; i++) seq.push(pair(stacks[i - 1], stacks[i]));
    if (stacks.length > 2) seq.push(pair(stacks[0], stacks[stacks.length - 1]));
  }
  S.seq = seq;
  if (S.viewOf !== vg()) { S.viewOf = vg(); resetView(); }          // the Years view of a showcase star has a grid of its own
  let idx = 0;
  if (keepMjd !== undefined && seq.length && !(fresh && S.mode === 'years')) {          // the Years view starts at its oldest image
    let bd = Infinity;
    seq.forEach((it, i) => { const d = Math.abs(it.mjd - keepMjd); if (d < bd) { bd = d; idx = i; } });
  }
  if (S.mode === 'bands' && seq.length) {     // stay on the same detector; start on the colour picture
    const want = keepDet !== undefined ? keepDet : 0;
    let i = seq.findIndex(it => it.det === want);
    if (i < 0) i = seq.findIndex(it => it.det === S.det);
    idx = i < 0 ? seq.length - 1 : i;
  }
  S.idx = clamp(idx, 0, Math.max(0, seq.length - 1));
  // the star pressed is chosen again while its first pictures
  // come in, and then stays the one measured, whatever detector is looked at
  if ((!S.sel || (S.aim && (!S.ringSet || S.ringSet === S.det) && S.sel === S.autoSel && !S.sel.follow))) defaultSelection();
  if (S.dets[S.det]?.done) S.ringSet = 'done'; else if (S.deep) S.ringSet ||= S.det;          // the detector it is chosen in
  $('seek').max = Math.max(0, seq.length - 1);
  renderModes(); renderMotion(); renderScan(); renderYears();
  show();
}

// ------------------------------------------------------------ the Years view
/** The images of the Years view for the detector in use: 2MASS and WISE in their bands nearest to it, then SPHEREx. */
function yearsSeq(stacks) {
  const Y = S.years, [b2, bw] = Years.NEAR[S.det];
  if (!Y || Y.need !== S.det) loadYears();
  if (!S.years?.frames) return [];
  const Z = S.years;
  const old = Z.frames.filter(f => f.survey !== 'SPHEREx' && (f.band === b2 || f.band === bw));
  const now = Z.src === 'built' ? Z.frames.filter(f => f.survey === 'SPHEREx' && f.det === S.det && f.n >= 5)          // a visit of fewer exposures is too noisy to set beside the others
    : stacks.map(st => ({ survey: 'SPHEREx', det: S.det, mjd: st.mjd, t0: st.ep.t0, t1: st.ep.t1, n: st.n, img: st.img, sig: st.sig, hi: st.top }));
  return [...old, ...now].sort((a, b) => a.mjd - b.mjd).map(f => {
    if (f.pic && f.lo === undefined) { const st = C.robustStats(f.img); f.lo = st.med; f.top = Math.max(st.p(0.999), st.med + 40); f.sig = st.sig; }          // a picture is drawn from its sky to its brightest stars
    const { title, sub } = Years.caption(f);
    return { kind: f.pic ? 'pic' : 'stack', img: f.img, sig: f.sig, hi: f.hi, lo: f.lo, top: f.top, mjd: f.mjd, det: 0, years: f, color: Years.COLOR[f.survey], title, sub };
  });
}
/**
 * What the Years view needs: for a showcase star, the built images for the detector in use (2MASS, the nearer band of
 * WISE, SPHEREx); for any other place, the 2MASS and AllWISE sky maps, read once for all detectors.
 */
async function loadYears() {
  if (!S.grid) return;
  const gen = S.gen, det = S.det, Y = S.years ||= { frames: null, files: new Set() }, gone = () => gen !== S.gen || Y !== S.years;          // gone: the name came meanwhile, and with it better pictures (takeStar)
  Y.need = det;
  if (Y.busy) return;
  const entry = isPreset() ? S.yearsIdx?.[S.target.slug] : builtNear();
  // on sky maps, the two bands this detector shows (2MASS and WISE), unless they are here already or did not come
  // (those are asked again when the visitor says so)
  const bands = entry ? [] : Years.NEAR[det].filter(b => !Y.frames?.some(f => f.band === b) && !Y.missing?.includes(b));
  const want = entry ? Years.filesFor(det).filter(f => !Y.files.has(f)) : bands;
  if (!want.length) return;
  Y.busy = true; setStatus(G`Loading the images of 2MASS and WISE…`);
  try {
    if (entry) {
      Y.src = 'built'; Y.grid = entry.grid; Y.entry = entry;
      const dir = entry.dir || (isPreset() ? S.target.slug : Object.keys(S.yearsIdx).find(k => S.yearsIdx[k] === entry));
      const got = await Promise.all(want.map(f => Years.loadBuilt(`data/${dir}/${f}?v=${encodeURIComponent(entry.built)}`, S.abort.signal)));
      if (gone()) return;
      Y.frames = [...(Y.frames || []), ...got.flat()]; want.forEach(f => Y.files.add(f));
    } else {
      Y.src = 'maps'; Y.grid = null;
      // The night 2MASS looked, from its catalogue, asked while the maps come (once more after a pause: the service is
      // at times slow to answer). The pictures do not wait for it more than 15 seconds; they are dated when it comes.
      if (!Y.night) {
        Y.night = Info.twomassNight(S.grid.ra, S.grid.dec).catch(() => nap(1500).then(() => Info.twomassNight(S.grid.ra, S.grid.dec)).catch(() => null));
        Y.night.then(v => {
          Y.mjd2 = v;
          if (v == null || gone() || !Y.frames?.some(f => f.guessed)) return;
          dateTwomass(Y);
          if (S.mode === 'years' && !Y.busy) rebuild();
        });
      }
      const [got] = await Promise.all([Years.loadMaps(S.grid, bands, S.abort.signal), Promise.race([Y.night, nap(15000)])]);
      if (gone()) return;
      Y.frames = [...(Y.frames || []), ...got.frames];
      Y.missing = [...(Y.missing || []), ...got.missing];
      dateTwomass(Y);
    }
  } catch (e) {
    if (e.name === 'AbortError' || gone()) return;
    Y.failed = true; Y.frames ||= [];
  } finally { if (gen === S.gen) Y.busy = false; }
  setStatus('');
  if (S.mode === 'years') { rebuild(); maybeAutoplay(); }
  if (Y.need !== det && S.mode === 'years') loadYears();          // the detector changed while these were on their way
}
/** Dates the 2MASS sky maps by the night 2MASS looked at the place, once its catalogue has given it. */
function dateTwomass(Y) {
  if (Y.mjd2 == null) return;
  for (const f of Y.frames || []) if (f.pic && f.survey === '2MASS') { f.mjd = Y.mjd2; f.guessed = false; }
}
/** The name of a star whose Years view was built: a test object's as the page gives it, another's from the index. */
function builtName(k) {
  const t = S.targets.find(x => x.slug === k);
  if (t) return nameOf(t);
  return { teegarden: T('name.teegarden'), kapteyn: T('name.kapteyn') }[k] || S.yearsIdx[k].name || k;
}
$('years')?.addEventListener('click', e => {
  // pictures that did not come are asked again when the visitor says so
  if (e.target.closest('[data-retry]') && S.years && !S.years.busy) {
    Object.assign(S.years, { missing: [], failed: false });
    if (S.years.mjd2 === null) S.years.night = null;          // the night 2MASS looked, which its catalogue did not give, is asked again too
    loadYears();
    return;
  }
  // a star whose Years view was built, opened in it
  const k = e.target.closest('[data-built]')?.dataset.built, Y = k && S.yearsIdx?.[k];
  if (!Y) return;
  const t = S.targets.find(x => x.slug === k);
  if (t) return go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, det: t.view?.det || 5, mode: 'years' });
  const [ra2000, dec2000, pmra, pmdec, plx] = Y.track, r = placeNow({ name: Y.name, ra2000, dec2000, pmra, pmdec, plx });
  $('q').value = Y.name;
  go({ ra: r.ra, dec: r.dec, size: TRY_SIZE, track: r, mode: 'years' });
});
/**
 * Where a star's light is centred near a place, also when it is so bright that the core of its image is missing (the
 * detector was saturated there): the missing pixels count as the brightest light around them, and the centre is taken
 * over a window of six pixels. On Barnard's Star, saturated in every WISE image, this puts its light 0.6″ (r.m.s.) from
 * the catalogue's place in 27 images over 26 years; windows of 2.5 or 4 pixels without the filling stray by 7 to 8″.
 */
function starAt(img, n, x, y, flat = Infinity) {
  const x0 = Math.round(x), y0 = Math.round(y);
  let holes = 0, full = 0;
  for (let j = y0 - 2; j <= y0 + 2; j++) for (let i = x0 - 2; i <= x0 + 2; i++) { const v = img[j * n + i]; if (v !== v) holes++; else if (v >= flat) full++; }
  // a sky map's picture is cut off at its brightest grey: a star that fills it there is saturated too, and is centred the same way
  if (!holes && full >= 3) { const m = C.locate(img, n, x, y, 6); return m && { ...m, sat: true }; }
  if (!holes) { const m = C.locate(img, n, x, y, 3); return m && { ...m, sat: false }; }
  const out = Float32Array.from(img), R = 8;
  let top = -Infinity;
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) { const v = img[j * n + i]; if (v > top) top = v; }
  for (let j = y0 - R; j <= y0 + R; j++) for (let i = x0 - R; i <= x0 + R; i++) {
    const k = j * n + i; if (out[k] !== out[k] && Math.hypot(i - x, j - y) <= R) out[k] = top;
  }
  const m = C.locate(out, n, x, y, 6);
  return m && { ...m, sat: true };
}
/**
 * A star opened by name or from the tour, not a showcase object, for which the Years view was built all the same
 * (the stars the tour's last step offers): its entry, when the star in the ring is the one built, within 90″.
 */
function builtNear() {
  if (!S.track || S.track.eph || !S.grid) return null;
  return Object.values(S.yearsIdx || {}).find(e => e.at && sepArcsec(e.at[0], e.at[1], S.ra, S.dec) < 90) || null;
}
/** Where the ring goes in the Years view: on a catalogued star, where it was on that date; on a spot, the same place in the sky. */
function yearsSel(mjd) {
  const g = vg();
  if (!S.sel || !g) return null;
  if (S.sel.follow && S.track && !S.track.eph) { const p = trackPos(mjd, g); return p[0] === p[0] ? p : null; }
  if (S.sel.x !== undefined) return C.skyToGrid(g, ...C.gridToSky(S.grid, S.sel.x, S.sel.y));
  return null;
}
/**
 * Under the images in the Years view: for a catalogued star in built images, where its light lies in each image
 * against the place the catalogue gives for that date, and the motion that the images themselves show; for sky maps,
 * what they are, and whether the star stood inside the field when 2MASS looked.
 */
function renderYears() {
  const el = $('years');
  if (!el) return;
  const Y = S.years;
  if (S.mode !== 'years' || !Y?.frames || Y.busy) { el.innerHTML = ''; return; }
  const name = S.target ? nameOf(S.target) : S.info?.name || S.track?.name || G`The star`;
  const rows = [];
  if (Y.failed && !Y.frames.length) { el.innerHTML = `<p class="hint">${G`The images of 2MASS and WISE could not be fetched just now. <button type="button" data-retry>Try again</button>`}</p>`; return; }
  let notes = '';
  if (Y.src === 'maps') {
    const old = Y.frames.find(f => f.survey === '2MASS'), lost = Years.NEAR[S.det].filter(b => Y.missing?.includes(b));
    let out = lost.length ? `<p class="yearsnote">${G`Some of the older pictures did not arrive (${lost.map(Years.bandName).join(', ')}): the connection may be slow, or the server busy. <button type="button" data-retry>Try again</button>`}</p>` : '', outside = false;
    if (S.track && !S.track.eph && old) {
      const p = trackPos(old.mjd), n = S.grid.n;
      if (!(p[0] > 2 && p[1] > 2 && p[0] < n - 3 && p[1] < n - 3)) {
        outside = true;
        const far = Math.hypot(p[0] - (n - 1) / 2, p[1] - (n - 1) / 2) * S.grid.scale / 60, need = [10, 20, 40].find(v => v / 2 > far + 0.7);
        out += `<p class="yearsnote">${G`When 2MASS looked, in ${C.fmtMonth(old.mjd)}, ${esc(name)} stood ${fx(far, 1)}′ from where it is now: outside this field.`}${need ? ` <button type="button" data-wider="${need}">${G`Open a field of ${need}′`}</button>` : ''}</p>`;
      }
    }
    if (old?.guessed) out += `<p class="hint">${G`The night 2MASS looked at this place could not be looked up: its images are dated 1997 to 2001.`}</p>`;
    // WISE went on looking until 2024: the stars for which its images every half year were built, to open from here
    const built = Object.keys(S.yearsIdx || {}).map(k => `<button type="button" data-built="${k}">${esc(builtName(k))}</button>`).join('');
    if (built && !lost.some(b => b[0] === 'W')) out += `<p class="hint yearsmore">${G`Here WISE shows its map of 2010. It went on looking until 2024: its images every half year are ready for these stars:`} ${built}</p>`;
    // a catalogued star inside the field, on dated pictures, is measured as in the images built for the test objects
    if (outside || !S.track || S.track.eph) {
      el.innerHTML = out;
      el.querySelector('[data-wider]')?.addEventListener('click', e => {
        const size = +e.currentTarget.dataset.wider;
        const [ra, dec] = middle();
        go({ ra, dec, size, target: S.target, track: S.track, info: S.info, det: S.det, mode: 'years', fly: true, press: S.press, same: true });
      });
      return;
    }
    notes = `${out}<p class="hint">${old?.guessed ? G`The AllWISE picture is dated by the middle of 2010 (AllWISE adds up WISE’s passes over this place in 2010 and early 2011).`
      : G`The pictures of 2MASS and AllWISE are dated by the night 2MASS looked at this place and by the middle of 2010 (AllWISE adds up WISE’s passes over it in 2010 and early 2011).`}</p>`;
  }
  if (!S.track || S.track.eph || !S.seq.length) { el.innerHTML = ''; return; }
  const g = vg(), seen = [], missed = [];
  for (const it of S.seq) {
    if (it.years?.guessed) continue;          // a 2MASS picture whose night could not be looked up has no date to measure against
    const p = trackPos(it.mjd, g);
    if (!(p[0] > 9 && p[1] > 9 && p[0] < g.n - 10 && p[1] < g.n - 10)) continue;
    // a saturated star is centred from its wings, which a neighbour can pull a little: it may lie up to 8″ off; any other within 4″
    const pic = it.kind === 'pic', m = starAt(it.img, g.n, p[0], p[1], pic ? 250 : Infinity);
    // the brightest light where the star should be, against the sky of the image: a sky map's picture is stretched
    // by its makers (bright stars squeezed together, a crowded sky lifted), so it is judged on that, not on the centroid's peak
    let top = -Infinity; const x0 = Math.round(p[0]), y0 = Math.round(p[1]);
    for (let j = y0 - 2; j <= y0 + 2; j++) for (let i = x0 - 2; i <= x0 + 2; i++) { const v = it.img[j * g.n + i]; if (v !== v) top = Infinity; else if (v > top) top = v; }          // a missing core is a saturated, bright one
    const lift = top - (it.sky ??= C.robustStats(it.img).med);
    const there = pic ? lift > 3 * it.sig : !!m && m.peak > 10 * it.sig;
    if (!m || !there || Math.hypot(m.x - p[0], m.y - p[1]) * g.scale > (m.sat ? 8 : 4)) {
      // not measured: was there no light at all where the star should be, or light that could not be centred (a crowded field)?
      missed.push({ it, dark: lift < (pic ? 1.5 : 5) * it.sig });
      continue;
    }
    seen.push({ it, dE: -(m.x - p[0]) * g.scale, dN: (m.y - p[1]) * g.scale, t: C.mjdToYear(it.mjd) });
  }
  if (seen.length < 2) { el.innerHTML = notes; return; }
  // The motion the images show: the catalogue's, corrected by the straight line through the offsets of the light from it.
  const fit = key => {
    const tm = seen.reduce((a, q) => a + q.t, 0) / seen.length, vm = seen.reduce((a, q) => a + q[key], 0) / seen.length;
    const num = seen.reduce((a, q) => a + (q.t - tm) * (q[key] - vm), 0), den = seen.reduce((a, q) => a + (q.t - tm) ** 2, 0);
    return den > 0 ? num / den : 0;
  };
  const pmE = (S.track.pmra || 0) / 1000 + fit('dE'), pmN = (S.track.pmdec || 0) / 1000 + fit('dN');
  const cat = Math.hypot(S.track.pmra || 0, S.track.pmdec || 0) / 1000, mine = Math.hypot(pmE, pmN);
  const a = seen[0], b = seen[seen.length - 1], years = b.t - a.t;
  const rms = Math.sqrt(seen.reduce((s2, q) => s2 + q.dE ** 2 + q.dN ** 2, 0) / seen.length);
  const by = new Map();
  for (const q of seen) { const k = q.it.years.survey; if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  for (const [k, v] of by) {
    const r = Math.sqrt(v.reduce((s2, q) => s2 + q.dE ** 2 + q.dN ** 2, 0) / v.length), y0 = Math.floor(v[0].t), y1 = Math.floor(v[v.length - 1].t);
    rows.push(`<tr><td class="tel"><b>${k}</b><small>${esc(T(`tel.${k === 'AllWISE' ? 'WISE' : k}`))}</small></td><td>${v.length}</td><td>${y0 === y1 ? y0 : `${y0}–${y1}`}</td><td>${fx(r, 1)}″</td></tr>`);
  }
  const moved = cat * years;
  // How far off may the rate measured here be? As far as the straight line through the offsets is uncertain (its
  // standard error, from how the images scatter about it), and never less than the scatter of one image spread over
  // the whole span: the telescopes' own grids differ by that much. With two images there is no scatter to go by.
  const lineErr = key => {
    if (seen.length < 3) return null;
    const tm = seen.reduce((s2, q) => s2 + q.t, 0) / seen.length, vm = seen.reduce((s2, q) => s2 + q[key], 0) / seen.length, k = fit(key);
    const den = seen.reduce((s2, q) => s2 + (q.t - tm) ** 2, 0), left = seen.reduce((s2, q) => s2 + ((q[key] - vm) - k * (q.t - tm)) ** 2, 0);
    return den > 0 ? Math.sqrt(left / (seen.length - 2) / den) : null;
  };
  const eE = lineErr('dE'), eN = lineErr('dN');
  const off = eE == null || eN == null || !(mine > 0) || !(years > 0) ? null : Math.max(Math.hypot(pmE * eE, pmN * eN) / mine, rms / years);
  // Whose figure is whose is said in the same words everywhere: "this page's estimate" with its margin, "the astronomers'
  // value (catalogue)", which is the one to rely on.
  const margin = off != null ? fx(Math.max(0.01, Math.ceil(off * 100) / 100), 2) : '';
  let say = '', whose = '';
  if (moved >= 2 * g.scale) {
    say = G`From ${a.it.years.survey} in ${C.fmtMonth(a.it.mjd)} to ${b.it.years.survey} in ${C.fmtMonth(b.it.mjd)}, ${esc(name)} moved ${arc(mine * years)} towards the ${compass(pmE, pmN)}.`;
    whose = ` ${margin ? G`This page’s estimate from these ${seen.length} images: ${fx(mine, 2)}″ ± ${margin}″ a year. The astronomers’ value (catalogue) is ${fx(cat, 2)}″, and it is the one to rely on.` : G`This page’s estimate from these ${seen.length} images: ${fx(mine, 2)}″ a year. The astronomers’ value (catalogue) is ${fx(cat, 2)}″, and it is the one to rely on.`}`;
  } else {
    say = G`In ${fx(years, 0)} years, from ${a.it.years.survey} to ${b.it.years.survey}, ${esc(name)} moved less than this view can show (${fx((cat * years), 1)}″ by the catalogue).`;
  }
  // a telescope in whose images it does not show at all: too faint, or too cold, at that wavelength (WISE 0855 in 2MASS)
  // only where there was no light at all: a bright star that could not be centred is not "too faint"
  const unseen = [...new Set(missed.filter(q => q.dark).map(q => q.it.years.survey))].filter(k => !by.has(k)).map(k => missed.find(q => q.dark && q.it.years.survey === k).it.years);
  const none = unseen.map(f => G`It does not show in the ${f.survey} image (${f.band}, ${fx(Years.LAM[f.band], 2)} µm, ${f.guessed ? '1997–2001' : C.fmtMonth(f.mjd)}): at that wavelength it is too faint for ${f.survey}.`).join(' ');
  // The simple card says it in two short lines under a heading: this page's estimate (the word the editors of Evrim Ağacı
  // used: "eğitsel tahmin"; "measurement" sounded firmer than it is) with its margin, the astronomers'
  // value under it; then the way to the method page (and, where a telescope's image does not show the object, the line
  // that says so). Each figure carries whose it is. The sentences are for the full panel (style.css shows one or the other).
  const brief = !whose ? '' : `<div class="yearsline"><b>${G`Its yearly motion across the sky`}</b><span>${margin ? G`This page’s estimate: ${fx(mine, 2)}″ ± ${margin}″` : G`This page’s estimate: ${fx(mine, 2)}″`}</span><span>${G`Astronomers’ value (catalogue): ${fx(cat, 2)}″`}</span></div>
    <p class="yearsway">${none ? `${none} ` : ''}${methodLink()}</p>`;
  const [ya, yz] = [Math.floor(a.t), Math.floor(b.t)], moon = Math.round(mine * years / 18);          // the full Moon is 1,800″ wide
  const big = whose ? `<div class="yearssay long yearsbox"><span class="yrs">${ya} → ${yz}</span><b class="went">${esc(T('years.went', { d: arc(mine * years), dir: compass(pmE, pmN) }))}</b>${moon >= 1 ? `<small>${esc(T('years.moon', { p: moon }))}</small>` : ''}`
    + `<dl class="yearsfacts"><div><dt>${esc(T('years.mine', { n: seen.length }))}</dt><dd>${esc(T('years.rate', { v: margin ? `${fx(mine, 2)}″ ± ${margin}″` : `${fx(mine, 2)}″` }))}</dd></div>`
    + `<div><dt>${esc(T('years.cat'))}</dt><dd>${esc(T('years.rate', { v: `${fx(cat, 2)}″` }))}</dd></div>`
    + `<div><dt>${esc(T('years.off'))}</dt><dd title="r.m.s.">${fx(rms, 1)}″</dd></div></dl>`
    + `<p class="yearsnote2">${none ? `${none} ` : ''}${methodLink()}</p></div>`
    : `<p class="yearssay"><span class="yrs">${ya} → ${yz}</span> ${say} <span class="fine">${G`Its light lies ${fx(rms, 1)}″ (r.m.s.) from where the catalogue puts it on each date.`}</span>${none ? ` ${none}` : ''}</p>`;
  el.innerHTML = `${brief}${big}${notes}
    <table class="t"><thead><tr><th>${G`Telescope`}</th><th>${G`Images`}</th><th>${G`Years`}</th><th>${G`Off the catalogue`}</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  yearsHunt(el, name);
  yearsBrightness(el, name);
}
/**
 * Without being told where to look: anything that moves in a straight line through the WISE and NEOWISE visits of a
 * built field. Each visit minus the median of all visits leaves what was not always in one place; its bright dots
 * (7σ, after a light smoothing) are linked from the first third of the years to the last, and a line counts when a dot
 * lies on it in 90% of the visits it crosses, at 1″ a year or faster, away from the field's edge. Lines with the same
 * motion are one star and the reflections and glare that move with it: the strongest stands for them. A line that moves
 * like the object in the ring but passes elsewhere is its reflection in WISE's optics, and is not reported.
 * Checked on the ten bands of the five test fields (spike/years_blind.py): WISE 0855 in W2 (8.10″ a year, 23 of 23
 * visits; catalogue 8.15) and Epsilon Indi B in W1 and W2 (4.69; 4.68), and nothing else.
 */
function yearsHunt(el, name) {
  if (S.years?.src !== 'built') return;
  const band = Years.NEAR[S.det][1], g = vg(), n = g.n;
  const fr = S.seq.filter(it => it.years && it.years.band === band && (it.years.survey === 'WISE' || it.years.survey === 'NEOWISE'));
  if (fr.length < 10) return;
  const key = `${S.gen}:${band}`;
  if (S.huntMemo?.key !== key) S.huntMemo = { key, tracks: findMovers(fr, n, g.scale) };
  const mine = [];
  for (const t of S.huntMemo.tracks) {
    // the object in the ring, where the catalogue puts it at the line's own date
    const p = S.track && !S.track.eph ? trackPos(51544.5 + (t.t - 2000) * 365.25, g) : null;
    const pmx = S.track ? -(S.track.pmra || 0) / 1000 / g.scale : 0, pmy = S.track ? (S.track.pmdec || 0) / 1000 / g.scale : 0;
    // moving the way the object in the ring does (within 10° and 30%) but elsewhere: its reflection in WISE's optics, or the
    // glare of a companion moving with it (Epsilon Indi A, just outside its field): not reported
    const v = Math.hypot(t.fvx, t.fvy), w = Math.hypot(pmx, pmy), turn = Math.abs(((Math.atan2(t.fvy, t.fvx) - Math.atan2(pmy, pmx)) * 180 / Math.PI + 540) % 360 - 180);
    const same = !!S.track && w > 0 && turn < 10 && v > 0.7 * w && v < 1.3 * w;
    const at = !!p && Math.hypot(t.x - p[0], t.y - p[1]) < 3;
    if (same && !at) continue;
    mine.push({ ...t, it: at });
  }
  if (!mine.length) return;
  const lam = fx(Years.LAM[band], 1);
  const lines = mine.map(t => {
    const speed = Math.hypot(t.fvx, t.fvy) * g.scale, dir = compass(-t.fvx, t.fvy);
    return t.it ? G`moving ${fx(speed, 2)}″ a year towards the ${dir}, in ${t.hits} of the ${t.inside} visits: it is ${esc(name)}${S.track ? G` (${fx((Math.hypot(S.track.pmra || 0, S.track.pmdec || 0) / 1000), 2)}″ a year by the catalogue)` : ''}`
      : G`moving ${fx(speed, 2)}″ a year towards the ${dir}, in ${t.hits} of the ${t.inside} visits: not the object in the ring. Check it in the other tools before believing it`;
  });
  const cold = mine.some(t => t.it) && (S.target?.resolved?.otype || S.info?.otype) === 'BD*';          // a brown dwarf: the kind of world this is how one finds
  el.insertAdjacentHTML('beforeend', `<p class="yearssay huntsay"><b>${G`Found without being told where to look.`}</b> ${G`In the ${fr.length} visits of WISE and NEOWISE at ${lam} µm, the page looked for anything that moves in a straight line. It found:`} ${lines.join('; ')}.${cold ? ` ${G`This is how cold, faint worlds near the Sun are found: by their motion, in infrared images years apart.`}` : ''}</p>`);
}
/** Lines of moving dots through a set of images on one grid (the visits of one band of WISE), as described above. */
function findMovers(fr, n, scale) {
  const K = fr.length, npx = n * n, med = new Float32Array(npx), buf = new Float32Array(K);
  for (let p = 0; p < npx; p++) {
    let m = 0;
    for (let k = 0; k < K; k++) { const v = fr[k].img[p]; if (v === v) buf[m++] = v; }
    if (!m) { med[p] = NaN; continue; }
    const a = buf.subarray(0, m).sort(); med[p] = m & 1 ? a[m >> 1] : 0.5 * (a[m / 2 - 1] + a[m / 2]);
  }
  const W = [0.25, 0.5, 0.25], dets = [];
  fr.forEach((it, k) => {
    const d = new Float32Array(npx), sm = new Float32Array(npx), out = new Float32Array(npx);
    for (let p = 0; p < npx; p++) { const v = it.img[p] - med[p]; d[p] = v === v ? v : 0; }
    for (let j = 0; j < n; j++) for (let i = 1; i < n - 1; i++) { const p = j * n + i; sm[p] = W[0] * d[p - 1] + W[1] * d[p] + W[2] * d[p + 1]; }
    for (let j = 1; j < n - 1; j++) for (let i = 0; i < n; i++) { const p = j * n + i; out[p] = W[0] * sm[p - n] + W[1] * sm[p] + W[2] * sm[p + n]; }
    const sig = C.robustStats(out).sig;
    // a saturated star: its core is missing in this visit while the median has it, next to very bright light. The
    // centre of that patch counts as the star's dot, and the dots of its wings around it are left out (Barnard's Star,
    // Proxima Centauri, Kapteyn's Star and Wolf 359 are found this way; spike/years_blind2.py)
    const sat = new Uint8Array(npx), cores = [];
    for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
      const p = j * n + i;
      if (it.img[p] === it.img[p] || med[p] !== med[p]) continue;
      let top = -Infinity;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = p + b * n + a, w = it.img[q] - med[q]; if (w > top) top = w; }
      if (top > 30 * it.sig) sat[p] = 1;
    }
    const seen = new Uint8Array(npx);
    for (let p0 = 0; p0 < npx; p0++) {
      if (!sat[p0] || seen[p0]) continue;
      const stack = [p0]; seen[p0] = 1; let sx = 0, sy = 0, m = 0;
      while (stack.length) {
        const p = stack.pop(), x = p % n, y = (p / n) | 0; sx += x; sy += y; m++;
        for (const q of [x > 0 ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p - n, p + n]) if (q >= 0 && q < npx && sat[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
      }
      const cx = sx / m, cy = sy / m;
      if (m >= 3 && cx > 6 && cy > 6 && cx < n - 6 && cy < n - 6) cores.push({ x: cx, y: cy });
    }
    for (let j = 6; j < n - 6; j++) for (let i = 6; i < n - 6; i++) {
      const v = out[j * n + i]; if (!(v > 7 * sig)) continue;
      let top = true;
      for (let b = -2; b <= 2 && top; b++) for (let a = -2; a <= 2; a++) if ((a || b) && out[(j + b) * n + i + a] > v) { top = false; break; }
      if (top && !cores.some(c => Math.hypot(c.x - i, c.y - j) <= 4)) dets.push({ k, x: i, y: j, snr: v / sig, t: C.mjdToYear(it.mjd) });
    }
    for (const c of cores) dets.push({ k, x: c.x, y: c.y, snr: 1000, t: C.mjdToYear(it.mjd) });
  });
  const t0 = C.mjdToYear(fr[0].mjd), t1 = C.mjdToYear(fr[K - 1].mjd), years = fr.map(it => C.mjdToYear(it.mjd));
  // the dots of each visit in cells of 2 pixels, so that a dot near a place is found at once
  const cell = (x, y) => `${Math.floor(x / 2)},${Math.floor(y / 2)}`, byK = Array.from({ length: K }, () => new Map());
  for (const d of dets) { const m = byK[d.k], c = cell(d.x, d.y); if (!m.has(c)) m.set(c, []); m.get(c).push(d); }
  const near = (k, px, py) => {
    const cx = Math.floor(px / 2), cy = Math.floor(py / 2);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const d of byK[k].get(`${cx + a},${cy + b}`) || []) if (Math.hypot(d.x - px, d.y - py) < 1.6) return d;
    return null;
  };
  const early = dets.filter(d => d.t < t0 + 0.35 * (t1 - t0)), late = dets.filter(d => d.t > t0 + 0.65 * (t1 - t0)), tracks = [];
  for (const a of early) for (const b of late) {
    const dt = b.t - a.t, vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, speed = Math.hypot(vx, vy) * scale;
    // at 1.5″ a year or more: WISE's image of a bright star turns with the direction of each scan, so what is left of
    // a star that stays put wanders a pixel or two about it, and such dots can line up at 1″ a year (near Luhman 16)
    if (speed < 1.5 || speed > 15) continue;
    let hits = 0, inside = 0, snr = 0, sx = 0, sy = 0;
    const on = [];
    for (let k = 0; k < K; k++) {
      const px = a.x + vx * (years[k] - a.t), py = a.y + vy * (years[k] - a.t);
      if (!(px > 2 && py > 2 && px < n - 3 && py < n - 3)) continue;
      inside++; sx += px; sy += py;
      const q = near(k, px, py);
      if (q) { hits++; snr += q.snr; on.push(q); } else if (inside - hits > 0.1 * K + 1) break;          // it can no longer be in 90% of the visits
    }
    const mx = sx / Math.max(1, inside), my = sy / Math.max(1, inside);
    if (inside >= 8 && hits >= 0.9 * inside && mx > 12 && my > 12 && mx < n - 13 && my < n - 13) {
      // its speed: the straight line through all its dots, not only the two it was found from
      const tm = on.reduce((s2, q) => s2 + q.t, 0) / on.length, xm = on.reduce((s2, q) => s2 + q.x, 0) / on.length, ym = on.reduce((s2, q) => s2 + q.y, 0) / on.length;
      const den = on.reduce((s2, q) => s2 + (q.t - tm) ** 2, 0) || 1;
      const fvx = on.reduce((s2, q) => s2 + (q.t - tm) * (q.x - xm), 0) / den, fvy = on.reduce((s2, q) => s2 + (q.t - tm) * (q.y - ym), 0) / den;
      tracks.push({ hits, inside, vx, vy, fvx, fvy, x: a.x, y: a.y, t: a.t, snr });
    }
  }
  // one line per thing: the strongest of those with one motion (a star and what moves with it), and of those that
  // pass the same place at the same time (one object linked from different dots)
  tracks.sort((p, q) => q.snr - p.snr);
  const kept = [], tm = (t0 + t1) / 2, at = t => [t.x + t.vx * (tm - t.t), t.y + t.vy * (tm - t.t)];
  for (const t of tracks) {
    const [x, y] = at(t);
    if (!kept.some(k => Math.hypot(t.vx - k.vx, t.vy - k.vy) < 0.15 * Math.hypot(k.vx, k.vy) || Math.hypot(x - at(k)[0], y - at(k)[1]) < 3)) kept.push(t);
  }
  return kept;
}
/**
 * How bright a star that changes was, visit by visit of WISE and NEOWISE, in the band of WISE in view: as measured in
 * these images (the light of a ring 15″ to 30″ around the star, a saturated core left out), and by WISE's own
 * catalogues (profile fits, stored with the images by scripts/build_years.py). Shown only when the two agree that the
 * star changed (correlation 0.8 or more over eight visits or more, and a third or more between its faintest and
 * brightest visit in the images): the catalogues' fits of a heavily saturated star scatter widely on their own
 * (Barnard's Star, which is steady, by a factor of five), and a faint star's ring holds only noise. RW Aurigae passes
 * (correlation 0.96 in W1, 0.97 in W2); the ring shows large changes smaller than the catalogue does, and both ranges are given.
 */
function yearsBrightness(el, name) {
  const band = Years.NEAR[S.det][1], cat = (S.years?.entry?.cat || {})[band] || [];
  if (cat.length < 8) return;
  const med = v => { const s2 = [...v].sort((a, b) => a - b); return s2[s2.length >> 1]; };
  const cf = cat.map(r => 10 ** (-0.4 * r[1])), cm = med(cf), rel = cf.map(v => v / cm);
  const g = vg(), n = g.n, ring = [];
  for (const it of S.seq) {
    const f = it.years;
    if (!f || f.band !== band || !(f.survey === 'WISE' || f.survey === 'NEOWISE')) continue;
    const [x, y] = trackPos(it.mjd, g); let sum = 0, k = 0; const sky = [];
    for (let j = Math.max(0, Math.floor(y - 30 / g.scale)); j <= Math.min(n - 1, Math.ceil(y + 30 / g.scale)); j++) for (let i = Math.max(0, Math.floor(x - 30 / g.scale)); i <= Math.min(n - 1, Math.ceil(x + 30 / g.scale)); i++) {
      const r = Math.hypot(i - x, j - y) * g.scale, v = it.img[j * n + i];
      if (r >= 15 && r < 30 && v === v) { sum += v; k++; }
    }
    for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const r = Math.hypot(i - x, j - y) * g.scale, v = it.img[j * n + i]; if (r >= 60 && r < 90 && v === v) sky.push(v); }
    ring.push({ mjd: it.mjd, v: sum - med(sky.length ? sky : [0]) * k });
  }
  const rm = med(ring.map(r => r.v));
  if (!(rm > 0)) return;
  const mine = ring.map(r => ({ mjd: r.mjd, rel: r.v / rm }));
  // the visits both have, and how closely the two agree on them
  const pairs = mine.map(m => { const k = cat.findIndex(r => Math.abs(r[0] - m.mjd) < 12); return k >= 0 ? [m.rel, rel[k]] : null; }).filter(Boolean);
  if (pairs.length < 8) return;
  const ax = pairs.reduce((a, p) => a + p[0], 0) / pairs.length, ay = pairs.reduce((a, p) => a + p[1], 0) / pairs.length;
  const corr = pairs.reduce((a, p) => a + (p[0] - ax) * (p[1] - ay), 0) / Math.sqrt(pairs.reduce((a, p) => a + (p[0] - ax) ** 2, 0) * pairs.reduce((a, p) => a + (p[1] - ay) ** 2, 0));
  const hi = mine.reduce((a, m) => (m.rel > a.rel ? m : a)), lo = mine.reduce((a, m) => (m.rel < a.rel ? m : a));
  if (!(corr >= 0.8) || hi.rel / lo.rel < 4 / 3) return;
  const lam = fx(Years.LAM[band], 1);
  const say = G`At ${lam} µm (${band}), ${esc(name)} changed from visit to visit. In these images, in the light of a ring around its saturated core, it was brightest in ${C.fmtMonth(hi.mjd)}, ${fx(hi.rel, 1)} times its usual brightness, and faintest in ${C.fmtMonth(lo.mjd)}, ${fx(lo.rel, 2)} times.`;
  const theirs = G`The catalogue of WISE and NEOWISE, which fits the saturated star itself, follows the same ups and downs (correlation ${fx(corr, 2)}), over a wider range: ${fx(Math.min(...rel), 2)} to ${fx(Math.max(...rel), 1)} times.`;
  el.insertAdjacentHTML('beforeend', `<p class="yearssay lcsay">${say} ${theirs}</p><div class="plotwrap"><canvas id="yearslc" aria-label="${esc(G`Brightness over the years`)}"></canvas><div class="tip" hidden></div></div>
    <div class="legend"><span><i style="background:#06d6a0"></i>${esc(G`these images (ring around the core)`)}</span><span><i style="background:#f2c14e"></i>${esc(G`catalogue of WISE and NEOWISE`)}</span></div>`);
  const cv2 = $('yearslc'), plot = new Plot(cv2, cv2.nextElementSibling);
  // a catalogue point's bar: how much its single measurements in that visit scatter
  const pts = [...cat.map((r, k) => ({ x: r[0], y: rel[k], err: rel[k] * 0.921 * r[2], color: '#f2c14e', what: G`catalogue` })), ...mine.map(m => ({ x: m.mjd, y: m.rel, color: '#06d6a0', what: G`these images` }))];
  const top = Math.max(...pts.map(p => p.y)) * 1.15;
  plot.set(pts, { ylim: [0, top], hline: 1, ylabel: G`× usual brightness`, xTicks: (a, b) => { const out = []; for (let y = Math.ceil(C.mjdToYear(a)); y <= C.mjdToYear(b); y++) if (y % 2 === 0) out.push({ v: 51544.5 + (y - 2000) * 365.25, label: String(y) }); return out; },
    tipText: p => `${C.fmtMonth(p.x)} · ${p.what} · ×${fx(p.y, 2)}` });
}
const lamRange = fr => { const v = fr.map(f => f.lam).sort((a, b) => a - b); return v.length > 1 ? `${fx(v[0], 2)}–${fx(v[v.length - 1], 2)} µm` : `${fx(v[0], 2)} µm`; };

function defaultSelection() {
  const was = pressedStar();
  S.sel = ringPlace(); S.autoSel = S.sel;          // the page's own choice, until the visitor picks another star
  const now = pressedStar();
  if (now && !(was && sepArcsec(...was, ...now) < 3)) { if (Sky.isReady()) markHere(S.info?.name || S.called || ''); syncUrl(); }          // the map and the address mean the star too
}
function ringPlace() {
  if (S.track) return { follow: true };
  // The place asked for is the middle of the field. The ring settles on a star that stands there to within 1.5 pixels
  // (4.6″ in a field of 5′), never on a brighter one farther off, which would be measured under this one's name.
  const n = S.grid.n, c = (n - 1) / 2;
  if (!S.deep) return { x: c, y: c };
  // Pressed on the map, where a finger is wider than a star, and no catalogue has said yet which star it was: the one
  // the pictures show there. A place asked for by its coordinates has no `aim`.
  const meant = S.aim && C.pressed(S.deep, n, S.grid.scale, pct(usable(S.det).map(f => f.sig), 0.5), S.deepSig, c, c, S.aim);
  return meant ? { ...meant, meant: true } : C.snap(S.deep, n, c, c, S.deepSig, 1.5);
}
/** The star the pictures show where the map was pressed, [ra, dec], while the page's own ring is on it; else null. */
const pressedStar = () => (S.grid && S.autoSel?.meant && S.sel === S.autoSel ? C.gridToSky(S.grid, S.sel.x, S.sel.y) : null);
/** Where the catalogued target should be on a date: its year-2000 position, moved by its proper
 *  motion and, for nearby stars, by its parallax. Returned in grid pixels. */
function trackPos(mjd, g = S.grid) {
  if (followed()) { const c = (g.n - 1) / 2; return [c, c]; }          // every exposure is cut out around it
  if (S.track.eph) {          // a body of the solar system: its path is given for the centre of the Earth, the spacecraft sees it a little to the side
    const p = ephAt(S.track.eph, mjd);
    return p ? C.skyToGrid(g, ...Bodies.fromSpacecraft(p[0], p[1], p[2], scAt(mjd))) : [NaN, NaN];
  }
  let [ra, dec] = C.propagate({ ra: S.track.ra2000, dec: S.track.dec2000, pmra: S.track.pmra, pmdec: S.track.pmdec }, 2000, C.mjdToYear(mjd));
  const plx = S.target?.dist?.plx ?? S.track.plx;
  if (plx > 20) {
    const [dE, dN] = C.parallaxOffset(ra, dec, plx, mjd);
    ra += dE / 3600 / Math.max(Math.cos(dec * Math.PI / 180), 1e-6); dec += dN / 3600;
  }
  return C.skyToGrid(g, ra, dec);
}
function selPos(mjd) {
  if (!S.sel) return null;
  if (S.sel.trail) { const t = S.sel.trail; return mjd >= t.t0 - 0.05 && mjd <= t.t1 + 0.05 ? Movers.trackAt(t, mjd) : null; }      // a body is somewhere else on other days
  if (S.sel.follow && S.track) { const p = trackPos(mjd); return p[0] === p[0] ? p : null; }
  return [S.sel.x, S.sel.y];
}
/**
 * Where a body of the solar system was at a moment, seen from the centre of the Earth, from its path
 * [[mjd, ra, dec, au from Earth], …]: [ra, dec, au] (0 au when the path does not say), null outside the days the path covers.
 */
function ephAt(eph, mjd) {
  if (!eph.length || mjd < eph[0][0] || mjd > eph[eph.length - 1][0]) return null;
  let lo = 0, hi = eph.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (eph[m][0] <= mjd) lo = m; else hi = m; }
  const a = eph[lo], b = eph[hi], t = (mjd - a[0]) / Math.max(b[0] - a[0], 1e-9);
  let dra = b[1] - a[1]; if (dra > 180) dra -= 360; else if (dra < -180) dra += 360;
  return [a[1] + t * dra, a[2] + t * (b[2] - a[2]), a[3] > 0 ? a[3] + t * (b[3] - a[3]) : 0];
}
/**
 * Where the spacecraft was at a moment ([x, y, z] in km from the centre of the Earth), from the exposures loaded,
 * which say so in their headers: between two of them taken minutes apart, in a straight line. Null when none was
 * taken within a few minutes, and for the showcase objects, whose stored exposures do not carry it.
 */
function scAt(mjd) {
  const key = `${S.gen}:${[1, 2, 3, 4, 5, 6].map(d => S.dets[d]?.frames.length || 0).join()}`;
  if (S.scMemo?.key !== key) {
    const v = [];
    for (let d = 1; d <= 6; d++) for (const f of S.dets[d]?.frames || []) if (f.sc) v.push([f.mjd, f.sc[0], f.sc[1], f.sc[2]]);
    S.scMemo = { key, v: v.sort((a, b) => a[0] - b[0]) };
  }
  const v = S.scMemo.v;
  if (!v.length) return null;
  let lo = 0, hi = v.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (v[m][0] <= mjd) lo = m; else hi = m; }
  const a = v[lo], b = v[hi];
  if (mjd >= a[0] && mjd <= b[0] && b[0] > a[0] && b[0] - a[0] < 0.01) { const t = (mjd - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(k => a[k] + t * (b[k] - a[k])); }
  const near = Math.abs(a[0] - mjd) <= Math.abs(b[0] - mjd) ? a : b;
  return Math.abs(near[0] - mjd) < 0.003 ? near.slice(1) : null;
}
/**
 * The body of the solar system being followed, if any: the stops of the telescope that caught it, in time order,
 * each with the place of the body on the grid and the detectors that looked: [{ stop, mjd, x, y, dets }].
 * Either a track found in these images (S.sel.trail), or a body whose path is known (S.track.eph).
 */
/** Whether a missing pixel lies in the hole a very bright body leaves (a planet, Vesta): the exposure did see it. */
function inHole(f, p) { f.hole ??= C.saturatedMask(f.data, S.grid.n, Infinity); return !!f.hole[p]; }
function bodyStops() {
  const trail = S.sel?.trail, known = !trail && S.sel?.follow && S.track?.eph;
  if (!S.grid || (!trail && !known)) return null;
  const key = `${S.gen}:${trail ? 'found' : 'known'}:${[1, 2, 3, 4, 5, 6].map(d => S.dets[d]?.frames.length || 0).join()}:${[...S.off].join()}`;
  if (S.bodyMemo?.key === key && S.bodyMemo.trail === trail) return S.bodyMemo.stops;
  const n = S.grid.n, by = new Map();
  for (let d = 1; d <= 6; d++) for (const f of usable(d)) {
    const p = selPos(f.mjd);
    if (!p || !(p[0] > 4 && p[1] > 4 && p[0] < n - 5 && p[1] < n - 5)) continue;
    const v = f.data[Math.round(p[1]) * n + Math.round(p[0])];
    if (v !== v && !inHole(f, Math.round(p[1]) * n + Math.round(p[0]))) continue;          // this exposure did not look at that place
    const k = Movers.stopOf(f.id);
    if (trail && !trail.sightings.some(q => q.stop === k)) continue;      // a found track counts where it was found
    if (!by.has(k)) by.set(k, { stop: k, mjd: 0, x: 0, y: 0, k: 0, dets: new Set() });
    const o = by.get(k); o.mjd += f.mjd; o.x += p[0]; o.y += p[1]; o.k++; o.dets.add(d);
  }
  const stops = [...by.values()].map(o => ({ stop: o.stop, mjd: o.mjd / o.k, x: o.x / o.k, y: o.y / o.k, dets: [...o.dets].sort() })).sort((a, b) => a.mjd - b.mjd);
  S.bodyMemo = { key, trail, stops };
  return stops;
}
function lamAt(f) {
  const p = selPos(f.mjd), c = (S.grid.n - 1) / 2;
  return p ? f.lam + f.lgx * (p[0] - c) + f.lgy * (p[1] - c) : f.lam;
}

// ------------------------------------------------------------ drawing
function stretch(v, lo, soft, norm) {
  const t = Math.asinh((v - lo) / soft) / norm;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}
function paint() {
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const it = S.seq[S.idx];
  if (!it || !S.grid) return;
  const n = vg().n, npx = n * n;
  if (off.width !== n) { off.width = off.height = n; }
  const im = octx.createImageData(n, n), px = im.data;
  const hi = S.hi * Math.pow(10, -S.white);
  const gain = Math.pow(10, -S.white);
  const chan = (img, sig, own) => {
    const top = own ? own * gain : hi;
    const lo = -2 * sig, soft = 3 * sig, norm = Math.asinh((Math.max(top, 10 * sig) - lo) / soft);
    return v => stretch(v, lo, soft, norm);
  };
  if (it.kind === 'rgb') {
    const [a, m, b] = it.rgb, fa = chan(a.img, a.sig, a.hi), fb = chan(b.img, b.sig, b.hi), fm = m ? chan(m.img, m.sig, m.hi) : null;
    for (let p = 0; p < npx; p++) {
      const o = ((n - 1 - ((p / n) | 0)) * n + (p % n)) * 4;
      const r = a.img[p], bl = b.img[p], g = m ? m.img[p] : bl;
      if (r !== r || bl !== bl || g !== g) { px[o] = S.mask ? 90 : 0; px[o + 1] = 0; px[o + 2] = 0; px[o + 3] = 255; continue; }
      px[o] = 255 * fa(r); px[o + 1] = 255 * (fm ? fm(g) : fb(g)); px[o + 2] = 255 * fb(bl); px[o + 3] = 255;
    }
  } else if (it.kind === 'pic') {
    // a sky map's picture: grey levels as its makers stretched them, made lighter or darker by the brightness slider
    const gain = Math.pow(10, -0.6 * S.white), span = Math.max(1, it.top - it.lo);
    for (let p = 0; p < npx; p++) {
      const o = ((n - 1 - ((p / n) | 0)) * n + (p % n)) * 4, v = it.img[p];
      let t = v === v ? clamp(0.06 + 0.94 * (v - it.lo) / span * gain, 0, 1) : 0;
      if (S.invert) t = 1 - t;
      px[o] = px[o + 1] = px[o + 2] = 255 * t; px[o + 3] = 255;
    }
  } else {
    const diff = it.kind === 'diff', f = chan(it.img, it.sig, it.hi), k = 8 * it.sig * Math.pow(10, -S.white);
    if (!diff && it.sat === undefined) it.sat = C.saturatedMask(it.img, n, Math.max((it.hi || S.hi) * 0.5, 40 * it.sig));
    const sat = diff ? null : it.sat;
    for (let p = 0; p < npx; p++) {
      const o = ((n - 1 - ((p / n) | 0)) * n + (p % n)) * 4, v = it.img[p];
      if (v !== v) {
        const satur = sat && sat[p] && !S.mask, c0 = satur ? (S.invert ? 0 : 255) : 0;
        px[o] = S.mask ? 150 : c0; px[o + 1] = c0; px[o + 2] = S.mask ? 40 : c0; px[o + 3] = 255; continue;
      }
      let t = diff ? clamp(0.5 + 0.5 * v / k, 0, 1) : f(v);
      if (S.invert) t = 1 - t;
      px[o] = px[o + 1] = px[o + 2] = 255 * t; px[o + 3] = 255;
    }
  }
  octx.putImageData(im, 0, 0);
  const s = W / n * S.view.z;
  ctx.save();
  ctx.imageSmoothingEnabled = S.smooth || simpleCard(); ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W / 2 - (S.view.cx + 0.5) * s), dpr * (H / 2 - (n - 0.5 - S.view.cy) * s));
  ctx.drawImage(off, 0, 0);
  const marked = flagLayer(it, n);
  if (marked) { ctx.imageSmoothingEnabled = false; ctx.drawImage(marked, 0, 0); }
  ctx.restore();
  overlays(it, W, H, s);
}
const g2c = (x, y, W, H, s) => [(x - S.view.cx) * s + W / 2, (S.view.cy - y) * s + H / 2];
function c2g(X, Y) {
  const W = cv.clientWidth, H = cv.clientHeight, s = W / vg().n * S.view.z;
  return [S.view.cx + (X - W / 2) / s, S.view.cy - (Y - H / 2) / s];
}

function overlays(it, W, H, s) {
  const g = vg(), year = C.mjdToYear(it.mjd), own = followed(), yrs = S.mode === 'years';          // a followed body: nothing in its images is fixed to the sky, so no star is marked and no path drawn
  ctx.lineWidth = 1.2; ctx.font = '12px system-ui, sans-serif';
  // The circled spot. Everything else is drawn so that the inside of this ring stays clear:
  // a faint object must never be hidden by the marks that point at it.
  const sel = S.marks ? (yrs ? yearsSel(it.mjd) : selPos(it.mjd)) : null;
  const [PX, PY] = sel ? g2c(sel[0], sel[1], W, H, s) : [-1e6, -1e6], rAp = 9.2 / g.scale * s, clear = rAp + 3;
  if (S.marks) {
    // Gaia: circle at each star's catalogue position for this date; arrows for fast movers.
    if (S.showGaia && S.gaia && !own) {
      for (const src of S.gaia.sources) {
        if (src.g > (S.view.z < 2 ? 16.5 : S.view.z < 4 ? 18.5 : 99)) continue;
        const [ra, dec] = C.propagate(src, S.gaia.epoch, year), [x, y] = C.skyToGrid(g, ra, dec);
        const [X, Y] = g2c(x, y, W, H, s);
        if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
        const pm = Math.hypot(src.pmra || 0, src.pmdec || 0), own = Math.hypot(X - PX, Y - PY) < rAp * 0.7;
        ctx.strokeStyle = pm > 150 ? '#ffd166' : '#4cc9f066';
        if (!own) { ctx.beginPath(); ctx.arc(X, Y, Math.max(3.5, 4 / g.scale * s), 0, 7); ctx.stroke(); }
        if (pm > 150) {   // arrow: motion over the next 5 years, starting outside the ring
          const [ra2, dec2] = C.propagate(src, S.gaia.epoch, year + 5), [x2, y2] = C.skyToGrid(g, ra2, dec2), [X2, Y2] = g2c(x2, y2, W, H, s);
          const len = Math.hypot(X2 - X, Y2 - Y), off = own ? clear : Math.max(3.5, 4 / g.scale * s) + 2;
          if (len > off + 8) arrow(X + (X2 - X) * off / len, Y + (Y2 - Y) * off / len, X2, Y2, '#ffd166');
          ctx.fillStyle = '#ffd166'; ctx.fillText(G`Gaia: ${fx((pm / 1000), 1)}″/yr`, X2 + 6, Y2 - 6);          // the catalogue's figure, and said to be
        }
      }
    }
    // WISE: squares, so they read differently from Gaia circles.
    if (S.showWise && S.catwise && !own) {
      ctx.strokeStyle = '#ff9f1c99';
      for (const src of S.catwise.sources) {
        if (src.w2 > (S.view.z < 2 ? 15.5 : 99)) continue;
        const [ra, dec] = C.propagate(src, S.catwise.epoch, year), [x, y] = C.skyToGrid(g, ra, dec), [X, Y] = g2c(x, y, W, H, s);
        if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
        if (Math.hypot(X - PX, Y - PY) < rAp * 0.7) continue;                      // the ring already marks this one
        const r = Math.max(4, 4.5 / g.scale * s);
        ctx.strokeRect(X - r, Y - r, 2 * r, 2 * r);
      }
    }
    // Predicted path of the catalogued target: a dotted line with one tick per visit. The line stops
    // short of the ring and the ticks sit beside the path, so the object itself stays in view.
    if (S.track && S.head?.epochs?.length && !own) {
      // in the Years view the path runs from the oldest image to the newest, without the ticks of the SPHEREx visits
      const eps = yrs ? [[S.seq[0].mjd, S.seq[0].mjd], [S.seq[S.seq.length - 1].mjd, S.seq[S.seq.length - 1].mjd]] : S.head.epochs;
      const a = trackPos(eps[0][0] - 200, g), b = trackPos(eps[eps.length - 1][1] + 200, g);
      const [AX, AY] = g2c(a[0], a[1], W, H, s), [BX, BY] = g2c(b[0], b[1], W, H, s), L = Math.hypot(BX - AX, BY - AY);
      if (L > 10) {
        const ux = (BX - AX) / L, uy = (BY - AY) / L, nx = -uy, ny = ux;
        const t0 = (PX - AX) * ux + (PY - AY) * uy, perp = Math.abs((PX - AX) * nx + (PY - AY) * ny);
        const gap = perp < clear ? Math.sqrt(clear * clear - perp * perp) : 0;
        ctx.strokeStyle = '#ffffff66'; ctx.setLineDash([3, 3]); ctx.beginPath();
        if (gap > 0) {
          if (t0 - gap > 0) { ctx.moveTo(AX, AY); ctx.lineTo(AX + ux * (t0 - gap), AY + uy * (t0 - gap)); }
          if (t0 + gap < L) { ctx.moveTo(AX + ux * (t0 + gap), AY + uy * (t0 + gap)); ctx.lineTo(BX, BY); }
        } else { ctx.moveTo(AX, AY); ctx.lineTo(BX, BY); }
        ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = 2;
        if (!yrs) eps.forEach((e, i) => {
          const q = trackPos((e[0] + e[1]) / 2), [QX, QY] = g2c(q[0], q[1], W, H, s);
          ctx.strokeStyle = C.EPOCH_COLORS[i % C.EPOCH_COLORS.length];
          for (const sgn of [-1, 1]) {
            ctx.beginPath(); ctx.moveTo(QX + nx * sgn * (clear + 1), QY + ny * sgn * (clear + 1));
            ctx.lineTo(QX + nx * sgn * (clear + 7), QY + ny * sgn * (clear + 7)); ctx.stroke();
          }
        });
        ctx.lineWidth = 1.2;
      }
    }
    // A body of the solar system that is being followed: its path from stop to stop, with a dot at each stop. Kept out of the ring.
    const path = own || yrs ? null : bodyStops();
    if (path && path.length > 1) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(PX, PY, clear, 0, 7); ctx.clip('evenodd');
      ctx.strokeStyle = '#ffffff77'; ctx.setLineDash([3, 3]); ctx.beginPath();
      path.forEach((q, i) => { const [X, Y] = g2c(q.x, q.y, W, H, s); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#ffffffcc';
      for (const q of path) { const [X, Y] = g2c(q.x, q.y, W, H, s); ctx.beginPath(); ctx.arc(X, Y, 1.8, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    // The other bodies that the search found in the exposures of this very stop: a gold corner mark and a name.
    const here = it.frame ? Movers.stopOf(it.frame.id) : it.at?.stop;
    if (here && S.movers?.tracks && !yrs) for (const t of S.movers.tracks) {
      if (t === S.sel?.trail || (t.body?.own && S.sel?.follow)) continue;
      const q = t.sightings.find(x => x.stop === here); if (!q) continue;
      const [X, Y] = g2c(q.x, q.y, W, H, s), r = rAp + 4, k = 6;
      ctx.strokeStyle = ctx.fillStyle = '#f2c14e'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(X + sx * r, Y + sy * (r - k)); ctx.lineTo(X + sx * r, Y + sy * r); ctx.lineTo(X + sx * (r - k), Y + sy * r); }
      ctx.stroke(); ctx.fillText(bodyLabel(t), X + r + 5, Y + 4);
    }
    // Stars that the field check flagged: a diamond, wide enough to leave the star in view.
    if (scanResult?.flags?.length && scanKey.startsWith(`${S.gen}:${S.det}:`) && !yrs) {
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 1.4;
      for (const f of scanResult.flags) {
        if (f.own) continue;
        const [X, Y] = g2c(f.s.x, f.s.y, W, H, s), r = rAp + 5;
        if (Math.hypot(X - PX, Y - PY) < rAp) continue;
        ctx.beginPath(); ctx.moveTo(X, Y - r); ctx.lineTo(X + r, Y); ctx.lineTo(X, Y + r); ctx.lineTo(X - r, Y); ctx.closePath(); ctx.stroke();
      }
    }
    // Measurement aperture.
    if (sel) {
      ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(PX, PY, rAp, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#06d6a055'; ctx.lineWidth = 1;
      for (const r of skyRing()) { ctx.beginPath(); ctx.arc(PX, PY, r / g.scale * s, 0, 7); ctx.stroke(); }
    }
  }
  // Compass and scale bar.
  const bar = niceBar(W * 0.25 * g.scale / s), bl = bar / g.scale * s, by = H - 34;
  ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W - 14 - bl, by); ctx.lineTo(W - 14, by); ctx.stroke();
  ctx.textAlign = 'right'; ctx.fillText(bar >= 60 ? `${bar / 60}′` : `${bar}″`, W - 14, by - 6);
  ctx.lineWidth = 1.2; ctx.textAlign = 'center';
  const ox = W - 16, oy = H - 62;                 // with the scale bar, out of the caption's way
  arrow(ox, oy, ox, oy - 20, '#fff'); ctx.fillText('N', ox, oy - 24);
  arrow(ox, oy, ox - 20, oy, '#fff'); ctx.fillText('E', ox - 27, oy + 4);
  ctx.textAlign = 'left';
}
function niceBar(arcsec) { return [600, 300, 120, 60, 30, 20, 10, 5, 2, 1].find(v => v <= arcsec) || 1; }
function arrow(x0, y0, x1, y1, color) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - 6 * Math.cos(a - 0.4), y1 - 6 * Math.sin(a - 0.4));
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - 6 * Math.cos(a + 0.4), y1 - 6 * Math.sin(a + 0.4)); ctx.stroke();
}

function show() {
  const it = S.seq[S.idx];
  $('seek').value = S.idx;
  $('count').textContent = S.seq.length ? `${S.idx + 1} / ${S.seq.length}` : '';
  $('caption').innerHTML = it ? `<b><i style="background:${it.color || epochColor(it.mjd)}"></i>${it.title}</b><span>${it.det === 0 ? '' : `D${it.det || S.det} · `}${it.sub}</span>` : '';
  const single = S.seq.length < 2;
  $('play').disabled = $('prev').disabled = $('next').disabled = single;
  if (single) stop();
  // Barnard's Star over 26 years: the opening's own small film of it, which is here already, until the real pictures are (37 s on a slow phone, 22 Dec 2026)
  const coming = S.mode === 'years' && (!S.years?.frames || S.years.busy), soon = $('soon');
  soon.hidden = !(coming && !S.seq.length && !S.failed && isPreset() && S.target.slug === 'barnard' && yearsOk());
  if (!soon.hidden && !soon.src) soon.src = calmMotion() ? 'hero-barnard.jpg' : 'hero-barnard.webp';
  const mw = $('meanwhile'), wait = S.seq.length || S.dets[S.det]?.done || !simpleCard() ? '' : storyWait();
  if (mw.hidden === !!wait) { mw.innerHTML = wait; mw.hidden = !wait; }
  if (!S.seq.length && S.head && S.dets[S.det]?.done && !coming) {
    // Pictures were taken here but none could be used: a star too bright for the detector is masked in every one
    // (Betelgeuse pressed in a close view, 5 December 2026: 83 pictures, the middle of each one masked). Not "no data".
    const D = S.dets[S.det], masked = !D.frames.length && D.found > 0;
    $('caption').innerHTML = S.mode === 'color' || S.mode === 'diff'
      ? G`<b>Needs two visits</b><span>SPHEREx has visited this spot only once with this detector so far.</span>`
      : masked ? G`<b>No usable pictures here</b><span class="why">Pictures SPHEREx took of this spot: ${D.found}. In every one it is marked unusable, as happens where a star is too bright for the detector.</span>`
      : G`<b>No exposures</b><span>Detector ${S.det} has no data at this position.</span>`;
  }
  paint(); renderMeta(); markCurrent();
}
function step(d) { if (S.seq.length) { S.idx = (S.idx + d + S.seq.length) % S.seq.length; show(); } }
function play() {
  if (S.seq.length < 2) return;
  S.playing = true; $('play').textContent = G`❚❚ Pause`;
  $('caption').setAttribute('aria-live', 'off');          // a screen reader hears the caption on a step or a pause, not at every frame of a loop
  clearInterval(S.timer); S.timer = setInterval(() => step(1), 1000 / S.fps);
}
function stop() { S.playing = false; $('play').textContent = G`▶ Play`; clearInterval(S.timer); $('caption').setAttribute('aria-live', 'polite'); }

// ------------------------------------------------------------ photometry & plots
let plotTimer = 0, plotDue = 0;
/** Redraw the plots soon. While detectors are still arriving one after another, wait for a pause (but never long). */
function refreshPlots() {
  const now = performance.now(), busy = !!S.head && [1, 2, 3, 4, 5, 6].some(d => S.dets[d]?.loading);
  if (!plotDue) plotDue = now + 900;
  clearTimeout(plotTimer);
  plotTimer = setTimeout(() => { plotDue = 0; drawPlots(); }, Math.max(0, Math.min(busy ? 320 : 120, plotDue - now)));
}
function measureAll() {
  if (!S.grid || !S.sel) return [];
  const n = S.grid.n, c = (n - 1) / 2, sc = S.grid.scale, pts = [], own = followed(), [rin, rout] = skyRing();
  S.haloDets = [];
  const body = bodyStops(), stopsOf = body && new Set(body.map(q => q.stop));
  for (let det = 1; det <= 6; det++) {
    const fr = usable(det).filter(f => (body ? stopsOf.has(Movers.stopOf(f.id)) : true) && selPos(f.mjd)); if (!fr.length) continue;
    const pos = fr.map(f => selPos(f.mjd));
    // What is measured in an exposure depends only on the spot and the method, so it is worked out once
    // and remembered on the exposure: the plots are redrawn many times while detectors arrive.
    const memo = (f, key, work) => { const m = (f.memo ||= {}); if (!(key in m)) m[key] = work(); return m[key]; };
    const at = p => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
    // Saturated star? Then the core is masked in most exposures: measure the halo instead, for all of them.
    const nSat = fr.reduce((k, f, i) => k + (memo(f, `core:${at(pos[i])}`, () => C.coreMasked(f.data, n, sc, pos[i][0], pos[i][1])) > 0 ? 1 : 0), 0);
    const useHalo = nSat > 0.3 * fr.length;
    let ring = 21;
    if (useHalo) {
      S.haloDets.push(det);
      // Smallest ring that clears the saturated core in nearly every exposure of this detector.
      const stride = Math.ceil(fr.length / 30);
      for (const r of [15, 21, 30, 42, 54]) {
        ring = r;
        let ok = 0, all = 0;
        fr.forEach((f, i) => { if (i % stride) return; all++; if (memo(f, `halo${r}:${at(pos[i])}`, () => C.halo(f.data, n, sc, pos[i][0], pos[i][1], f.sig, r)).valid >= 0.9) ok++; });
        if (ok >= 0.8 * all) break;
      }
    }
    fr.forEach((f, i) => {
      const p = pos[i];
      let a = useHalo ? memo(f, `halo${ring}:${at(p)}`, () => C.halo(f.data, n, sc, p[0], p[1], f.sig, ring)) : memo(f, `ap:${at(p)}:${rin}`, () => C.aperture(f.data, n, sc, p[0], p[1], f.sig, 9.2, rin, rout));
      if (a && a.halo && !(a.valid >= 0.7 && a.flux === a.flux)) a = null;
      if (!a) return;
      pts.push({ lam: f.lam + f.lgx * (p[0] - c) + f.lgy * (p[1] - c), flux: a.flux, err: a.err, mjd: f.mjd, det, frame: f, halo: useHalo, ...(own ? { spoiled: spoiledBy(f, a) } : {}), ...(own || useHalo ? {} : { faulty: faultKnown(f, p) }) });
    });
    if (!own && !useHalo) C.weighMarks(pts.filter(p => p.det === det));
  }
  // Saturated detectors follow the shape of the spectrum but not its level: join each to its neighbour.
  S.haloAnchored = pts.some(p => !p.halo);
  if (S.haloDets.length) {
    const sc = C.stitchScales(pts);
    let norm = 1;
    if (!S.haloAnchored) {              // every detector saturated: no absolute level at all, show it relative to its own median
      const v = pts.map(p => p.flux * (sc[p.det] ?? 1)).filter(x => x > 0).sort((a, b) => a - b);
      if (v.length) norm = 1 / v[v.length >> 1];
    }
    for (const p of pts) if (p.halo) { const k = (sc[p.det] ?? 1) * norm; p.flux *= k; p.err *= k; }
  }
  return pts;
}
function pct(v, f) { const s = [...v].sort((a, b) => a - b); return s[clamp(Math.round(f * (s.length - 1)), 0, s.length - 1)]; }

// ------------------------------------------------------------ comparing spectra
// "Add to the comparison" keeps the spectrum on show in a few dozen numbers; any other object opened after it draws the
// kept ones as lines over its own points, each scaled to its middle brightness, so that shapes are compared (a brown
// dwarf's water and methane dips beside a star's smooth fall, a young star's glowing dust). At most three, kept for the
// visit in this tab. The showcase objects' spectra are ready in data/spectra.json, for the search's ready-made comparisons.
const CMP_KEY = 'chrono-compare', CMP_MAX = 3, CMP_STYLE = [{ color: '#ff7b39', dash: [7, 4] }, { color: '#7fd1ff', dash: [2, 3] }, { color: '#9be564', dash: [10, 3, 2, 3] }], SELF_LINE = '#f2ede4';
let cmp = [];
try { cmp = JSON.parse(sessionStorage.getItem(CMP_KEY) || '[]').filter(x => x && x.key && Array.isArray(x.xy)).slice(0, CMP_MAX); } catch { cmp = []; }
const cmpSave = () => { try { sessionStorage.setItem(CMP_KEY, JSON.stringify(cmp)); } catch { /* private mode: kept for this page only */ } };
/** What the object on show is: a showcase object, the body followed, or a place to a few arcseconds. */
const cmpKey = () => (S.target ? `t:${S.target.slug}` : S.track?.body ? `b:${S.track.body.query || S.track.name}` : `p:${(+S.ra).toFixed(3)},${(+S.dec).toFixed(3)}`);
const cmpName = x => { const t = x.key.startsWith('t:') && S.targets.find(y => y.slug === x.key.slice(2)); return (t ? nameOf(t) : x.name) + (x.when ? ` · ${C.fmtMonth(x.when)}` : ''); };          // of a star that changes: which visit
const specShape = C.specShape;
/** One line per visit where the visits differ in brightness (core.js), else null. */
const visitMemo = new WeakMap();
const visitLines = pts => { if (!visitMemo.has(pts)) visitMemo.set(pts, C.visitLines(pts, p => gEpoch(p.mjd))); return visitMemo.get(pts); };
/** The shape kept for a comparison: of a star that changed, its best measured visit alone, not a mixture of them all. */
function cmpShape(pts) {
  const v = visitLines(pts)?.reduce((a, b) => (b.n > a.n ? b : a));
  return v ? { ...v.shape, n: pts.length, checked: pts.filter(p => p.faulty !== undefined).length, when: v.mjd } : specShape(pts);
}
/** The kept spectra as lines for the plot of the object on show (not its own: that is the points). */
function cmpLines(pts, u) {
  const key = cmpKey(), here = cmpShape(pts), mine = cmp.find(x => x.key === key);
  if (mine && here.xy.length >= 8 && (here.n > (mine.n || 0) || here.checked > (mine.checked || 0))) { mine.xy = here.xy; mine.when = here.when; mine.n = here.n; mine.checked = here.checked; cmpSave(); }          // added while still loading: it follows the measurements in, and then their marks
  if (!pts.length || !(here.mid > 0)) return { lines: [], lo: Infinity, hi: -Infinity, here };
  const k = here.mid * u, lines = [];
  cmp.forEach((x, i) => { if (x.key !== key) lines.push({ xy: x.xy.map(([a, b]) => [a, b * k]), color: CMP_STYLE[i].color, dash: CMP_STYLE[i].dash, width: 2.2 }); });
  const ys = lines.flatMap(l => l.xy.map(p => p[1])).filter(v => v === v);
  return { lines, lo: ys.length ? Math.min(...ys) : Infinity, hi: ys.length ? Math.max(...ys) : -Infinity, here };
}
/** `own`: the colours of this object's lines, one per visit; null: one line. */
function renderCmp(own = null) {
  const el = $('speccmp'); if (!el) return;
  const key = cmpKey(), mine = cmp.some(x => x.key === key), others = cmp.filter(x => x.key !== key).length, full = !mine && cmp.length >= CMP_MAX, out = G`Take it out of the comparison`;
  const sw = i => `<svg width="24" height="8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4" stroke="${CMP_STYLE[i].color}" stroke-width="2.4" stroke-dasharray="${CMP_STYLE[i].dash.join(' ')}"/></svg>`;
  const self = others ? `<span class="cmpchip self"><svg width="24" height="8" aria-hidden="true">${(own || [SELF_LINE]).map((c, i, a) => `<line x1="${1 + 22 * i / a.length}" y1="4" x2="${1 + 22 * (i + 1) / a.length}" y2="4" stroke="${c}" stroke-width="2.8"/>`).join('')}</svg>${esc(G`this object`)}</span>` : '';
  el.innerHTML = self + `<button type="button" class="ghost cmpadd" aria-pressed="${mine}"${full ? ' disabled' : ''} title="${esc(mine ? out : full ? G`At most three: take one out first.` : G`To compare spectra, add this one and open another object.`)}">${esc(mine ? G`✓ In the comparison` : G`Add to the comparison`)}</button>`
    + cmp.map((x, i) => (x.key === key ? '' : `<span class="cmpchip">${sw(i)}<button type="button" class="open" data-i="${i}">${esc(cmpName(x))}</button><button type="button" class="x" data-i="${i}" aria-label="${esc(out)}" title="${esc(out)}">×</button></span>`)).join('')
    + (cmpTip?.key === key && others ? `<p class="cmptip">${esc(cmpTip.text)}</p>` : '')
    + `<p class="hint">${esc(others ? G`Lines: the spectra added for comparison, each scaled to this object's middle brightness, so that their shapes can be compared. Press a name to open it.` : mine ? G`Now open another object: this spectrum will be drawn over its own.` : full ? G`At most three: take one out first.` : '')}</p>`.replace('<p class="hint"></p>', '');
  const b = $('cmpopen');
  if (b) { b.hidden = !others; b.textContent = G`Compare spectra (${others})`; }
}
$('speccmp').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('cmpadd')) {
    const key = cmpKey(), at = cmp.findIndex(x => x.key === key);
    if (at >= 0) cmp.splice(at, 1);
    else if (cmp.length < CMP_MAX) { const sh = cmpShape(S.pts || []); cmp.push({ key, name: S.target ? nameOf(S.target) : S.info?.name || S.track?.name || `${(+S.ra).toFixed(4)}° ${S.dec >= 0 ? '+' : ''}${(+S.dec).toFixed(4)}°`, link: location.search, xy: sh.xy, when: sh.when, n: sh.n, checked: sh.checked }); }
    cmpSave(); drawPlots(); return;
  }
  const x = cmp[+b.dataset.i]; if (!x) return;
  if (b.classList.contains('x')) { cmp.splice(+b.dataset.i, 1); cmpSave(); drawPlots(); return; }
  if (b.classList.contains('open')) openLink(x.link);
});
$('cmpopen').onclick = () => { setPanelFull(true); requestAnimationFrame(() => $('spec').closest('section').scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'start' })); };
/** Open what an address of this page shows (a showcase object, a body followed, a place), without loading the page again. */
function openLink(search) {
  const q = new URLSearchParams(search), det = +q.get('det') || undefined, mode = q.get('mode') || undefined;
  fullFromLink = true;          // a kept spectrum is compared in the whole panel
  const t = S.targets.find(x => x.slug === q.get('target'));
  if (t) return go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, ...(t.view || {}), ...(det ? { det } : {}), ...(mode ? { mode } : {}) });
  if (q.get('sso')) return openBody(q.get('sso'), +q.get('at') || null, { det, mode, size: +q.get('fov') || 0 });
  if (q.has('ra') && q.has('dec')) {
    const st = (q.get('star') || '').split(',').map(Number), track = st.length === 5 && st.every(v => v === v)
      ? { ra2000: st[0], dec2000: st[1], pmra: st[2], pmdec: st[3], plx: st[4] || null, name: q.get('name') || '' } : null;
    return go({ ra: +q.get('ra'), dec: +q.get('dec'), size: +(q.get('fov') || q.get('size') || 5), det, mode, ...(track ? { track } : { press: pressOf(q) }) });
  }
}
let cmpLib = null;
/** A ready-made comparison from the search: the first showcase object's spectrum is kept (from data/spectra.json), the second opens. */
let cmpTip = null;          // a ready-made comparison's sentence on what to look at, for as long as its second object is on show
async function compareReady([a, b], tell = '') {
  const ta = S.targets.find(t => t.slug === a), tb = S.targets.find(t => t.slug === b); if (!ta || !tb) return;
  try { cmpLib ??= await (await fetch('data/spectra.json')).json(); } catch { cmpLib = null; }
  const xy = cmpLib?.[a];
  if (xy && !cmp.some(x => x.key === `t:${a}`)) { while (cmp.length >= CMP_MAX) cmp.shift(); cmp.push({ key: `t:${a}`, name: ta.label, link: `?target=${a}`, xy: xy.xy || xy, when: xy.when, n: 0 }); cmpSave(); }
  cmpTip = tell ? { key: `t:${b}`, text: tell } : null;
  fullFromLink = true; openTarget(tb);
  setTimeout(() => $('spec').closest('section').scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'start' }), 900);
}
function drawPlots() {
  const pts = S.pts = measureAll(), cur = S.seq[S.idx]?.frame, own = followed();
  const good = pts.filter(p => !p.faulty), fl = good.map(p => p.flux);          // what NASA marks as faulty is shown, and counts nowhere
  // A followed comet is a hundred times as bright in a gas band as beside it, and at one visit as at another: its
  // brightness is drawn in powers of ten, from a floor that the measurements of its faint visit still clear.
  const floor = 0.03, peak = own ? Math.max(1, ...pts.filter(p => !p.spoiled).map(p => p.flux)) : 0;
  const relative = S.haloDets?.length > 0 && !S.haloAnchored;
  const inJy = !relative && fl.length > 0 && pct(fl, 0.9) >= 2000, u = inJy ? 0.001 : 1, unit = inJy ? 'Jy' : 'mJy';
  const line = !own && !S.showPts;          // the spectrum as one line, its points faint behind it; a followed comet keeps its points
  const sp = pts.map(p => ({ x: p.lam, y: p.flux * u, err: p.err * u, color: epochColor(p.mjd), src: p, big: p.frame === cur, hollow: p.halo || !!p.spoiled || !!p.faulty, dim: own ? p.flux <= floor : !!p.faulty, faint: line }));
  const ymax = fl.length ? pct(fl, 0.98) * 1.25 * u : 1, ymin = fl.length ? Math.min(0, pct(fl, 0.02)) * u : 0;
  const byVisit = own ? null : visitLines(pts), W = line ? 2.8 : 1.8;
  const cl = cmpLines(pts, u), yH = Math.max(ymax, Math.min(cl.hi * 1.08, ymax * 3)), yL = Math.min(ymin, cl.lo);          // room for the lines laid over, not past three times this one's own range
  specPlot.set(sp, {
    xlabel: G`wavelength (µm)`, ylabel: relative ? G`relative brightness` : G`brightness (${unit})`,
    ...(own ? { logY: true, ylim: [floor, 2 * peak] } : { ylim: [yL - (yH - yL) * 0.04, yH > yL ? yH : yL + 1] }),
    lines: [...cl.lines, ...(byVisit ? byVisit.map(v => ({ xy: v.xy.map(([a, b]) => [a, b * u]), color: epochColor(v.mjd), width: W })) : !own && cl.here.xy.length >= 4 ? [{ xy: cl.here.xy.map(([a, b]) => [a, b * cl.here.mid * u]), color: SELF_LINE, width: W }] : [])],
    xlim: [0.7, 5.1], empty: S.failed ? G`No images to measure` : !S.grid ? G`Waiting for the images…` : S.sel ? G`Measuring…` : G`Click or tap a star in the image`,
    shade: [...(S.grid ? [{ x0: C.DET_BANDS[S.det][0], x1: C.DET_BANDS[S.det][1], color: '#ff7b3916' }] : []),
      ...(S.showBands ? (own ? C.GASES : bodyStops() ? C.ICES : C.MOLECULES).map((m, i) => ({ x0: m.band[0], x1: m.band[1], color: '#ffffff12', label: m.f, row: i % 2 })) : [])],
    tipText: p => `${fx(p.x, 3)} µm · ${relative ? `×${fx(p.y, 2)}` : `${p.src.halo ? '≈ ' : ''}${fx(p.y, p.y >= 100 ? 0 : 2)}${p.src.halo ? '' : ` ± ${fx(p.err, 2)}`} ${unit}`} · ${C.fmtDate(p.src.mjd)} · D${p.src.det}${p.src.spoiled === 'star' ? G` · a star behind it adds to this one` : p.src.spoiled === 'fault' ? G` · faulty pixels in the circle` : p.src.faulty ? G` · marked as faulty by NASA` : ''}`,
    onPress: p => openBig(p?.src),
  });
  // Variability: each point relative to the spot's own median spectrum.
  const medErr = pts.length ? pct(pts.map(p => p.err), 0.5) : 0;
  const ref = C.referenceSpectrum(good);
  const lc = [];
  for (const p of good) {
    if (p.det !== S.det) continue;
    // a followed comet: its brightness itself, visit by visit, in powers of ten
    if (own) { if (!p.spoiled) lc.push({ x: p.mjd, y: p.flux * u, err: p.err * u, color: epochColor(p.mjd), src: p, big: p.frame === cur, dim: p.flux <= floor }); continue; }
    const r = ref(p.lam);
    if (!(r > 5 * medErr)) continue;
    lc.push({ x: p.mjd, y: p.flux / r, err: p.err / r, color: epochColor(p.mjd), src: p, big: p.frame === cur });
  }
  const ly = lc.map(p => p.y), lo = ly.length ? Math.min(0.5, pct(ly, 0.02)) : 0, hi = ly.length ? Math.max(1.5, pct(ly, 0.98)) : 2;
  const check = own ? followedChange(pts) : realityCheck(lc);
  // the note under this plot is written in the page for a star (its brightness against its own spectrum); for a followed comet it says what is drawn instead
  const lcnote = $('lcnote');
  if (lcnote) { lcnote.dataset.usual ??= lcnote.textContent; lcnote.textContent = own ? G`Each measurement of the comet in the selected detector, on a scale in powers of ten: its visits lie far apart in brightness. Hollow points of the spectrum are left out.` : lcnote.dataset.usual; }
  lcPlot.set(lc, own ? {
    xlabel: G`date`, ylabel: G`brightness (${unit})`, logY: true, ylim: [floor, 2 * peak], xTicks: dateTicks,
    empty: S.failed ? G`No images to measure` : G`Waiting for the images…`,
    tipText: p => `${C.fmtDate(p.x)} · ${fx(p.y, p.y >= 100 ? 0 : 2)} ${unit} · ${fx(p.src.lam, 2)} µm`,
    onPick: p => jumpTo(p.src),
  } : {
    xlabel: G`date`, ylabel: G`relative brightness`, ylim: [lo - 0.1, hi + 0.1], hline: 1, errors: lc.length < 400,
    band: check?.steady != null ? { y0: 1 - check.steady, y1: 1 + check.steady } : null,
    xTicks: dateTicks, empty: pts.length ? G`Too faint (or saturated) in D${S.det} to measure changes` : S.failed ? G`No images to measure` : !S.grid ? G`Waiting for the images…` : G`Click or tap a star in the image`,
    tipText: p => `${C.fmtDate(p.x)} · ×${fx(p.y, 2)} · ${fx(p.src.lam, 2)} µm`,
    onPick: p => jumpTo(p.src),
  });
  renderMolecules(own ? pts : steadied(good));
  $('lctitle').textContent = G`Brightness over time · D${S.det} (${C.DET_BANDS[S.det].map(dn).join('–')} µm)`;
  $('speclegend').innerHTML = (S.head?.epochs || []).map((e, i) => `<span><i style="background:${C.EPOCH_COLORS[i % C.EPOCH_COLORS.length]}"></i>${C.fmtMonth((e[0] + e[1]) / 2)}</span>`).join('') + (own ? '' : faultLegend(pts));
  renderCmp(byVisit?.map(v => epochColor(v.mjd)));
  const loadingMore = !!S.head && [1, 2, 3, 4, 5, 6].some(d => +S.head.avail[d] > 0 && !S.dets[d]?.done);
  const haloNote = !S.haloDets?.length ? ''
    : relative ? G`<b>Too bright for the camera in ${loadingMore ? G`the detectors loaded so far` : G`every detector`}.</b> The star's core is saturated, so it is measured from its faint outer glow instead (hollow points). The scale is relative${loadingMore ? G` until the other detectors arrive` : ''}; the changes over time are real. `
      : G`<b>Too bright for the camera in ${S.haloDets.map(d => 'D' + d).join(', ')}.</b> There the star's core is saturated, so it is measured from its faint outer glow and each detector is scaled to join its neighbour (hollow points). The overall shape is right; the level and the fine detail are approximate. `;
  const hollow = !S.haloDets?.length ? '' : relative ? G` The star is too bright for the camera, so the scale is relative (hollow points).` : G` Hollow points (${S.haloDets.map(d => 'D' + d).join(', ')}): the star is too bright for the camera there, so they are approximate.`;
  $('specnote').innerHTML = !pts.length ? '' : own ? G`<p class="hint">Each point is one exposure, coloured by visit: ${pts.length} so far. Click a point to see that exposure. Hollow points: a star behind the comet, or faulty pixels, add to that exposure.</p>
    <details><summary>How this is measured</summary><p class="hint">Every exposure is cut out around the comet and sees it at a different wavelength, so stepping through them builds a spectrum. Measured in a circle of 9″ radius around its centre, with the sky taken from a ring 100″ to 140″ away, clear of most of its glow. A comet's glow has no edge: this is the part of it nearest the nucleus. The scale runs in powers of ten, so that the faint visit and the bright one both show; a measurement at or below the floor of the plot sits on its bottom line. Hollow points are exposures in which catalogued stars behind the comet add a quarter or more of the light measured (Gaia, 2MASS and WISE say where they are and how bright), or in which the pipeline marks a quarter of the circle as faulty.</p></details>`
    : specUsual(pts.length, hollow, G`<p class="hint">Each point is one exposure, coloured by visit: ${pts.length} so far. Click a point to see that exposure.${hollow}</p>
    <details><summary>How this is measured</summary><p class="hint">${haloNote}Every exposure sees the spot at a different wavelength, so stepping through time builds a spectrum. Measured in a circle of 9″ radius, which reads roughly 10 to 15% low because some starlight falls outside it.${pts.some(p => p.faulty) ? G` Now and then the telescope fails to process a pixel, and NASA marks it in the exposure's own file. Measurements that carry the mark stay in view, hollow, and are left out of the line and the results.` : ''}</p></details>`, byVisit);
  bigSpec?.refresh();
  readFaults(pts);
}
// ------------------------------------------------------------ exposures the archive itself marks as faulty
// The processing on board now and then fails on a pixel (SUR_ERROR in the exposure's own FLAGS layer), and the
// brightness it leaves there can be anything: of 408 measurements of a brown dwarf 30 carried the mark, among them the
// wildest (26 Dec 2026). Once every detector is in, the mark is read for each exposure at the spot being measured, in
// the background: a twentieth of what the exposures themselves took. Marked ones stay in view, hollow, and in the table,
// but count neither for the line, nor for the molecules, nor for the brightness over time.
const FAULTS_KEPT = new Set(['barnard', 'epsindib', 'wise0855', 'rwaur', 'bh3', 'pluto']);          // the showcase objects whose marks come with the site
const FAULT = 'SUR_ERROR', FAULT_NEAR = 0.35;          // pixels of the grid: the spot settles by less than this while exposures come in
/** true or false once known for this exposure at this place; undefined until then (or when it could not be read). */
const faultKnown = (f, p) => f.flt?.find(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < FAULT_NEAR)?.[2] ?? undefined;
const faultTried = (f, p) => !!f.flt?.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < FAULT_NEAR);
const faultSet = (f, p, v) => { (f.flt ||= []).push([+p[0].toFixed(2), +p[1].toFixed(2), v]); };
let faultRun = null, faultGave = -1;          // the reading under way: { gen, sel, stop }; the object for which the archive did not answer
/** Beside the colours of the visits, not as a warning of its own: a few failed exposures are the ordinary course of things. */
function faultLegend(pts) {
  const bad = pts.filter(p => p.faulty).length;
  return bad ? `<span><i class="hollow"></i>${G`${bad} faulty measurements, left out`}</span>` : '';
}
async function readFaults(pts) {
  if (faultRun && (faultRun.gen !== S.gen || faultRun.sel !== S.sel)) { faultRun.stop.abort(); faultRun = null; }
  if (faultRun || faultGave === S.gen || !S.head || followed() || ![1, 2, 3, 4, 5, 6].every(d => !(+S.head.avail[d] > 0) || S.dets[d]?.done)) return;
  const todo = pts.filter(p => !p.halo && p.faulty === undefined && !faultTried(p.frame, selPos(p.mjd))).map(p => ({ f: p.frame, at: selPos(p.mjd) }));
  if (!todo.length) return;
  const run = faultRun = { gen: S.gen, sel: S.sel, stop: new AbortController() }, own = !!S.sel?.follow || (S.sel && Math.hypot(S.sel.x - (S.grid.n - 1) / 2, S.sel.y - (S.grid.n - 1) / 2) < 1);
  const mine = () => faultRun === run && S.gen === run.gen, keep = isPreset() || !own ? null : liveKey(S.ra, S.dec, S.size, 'f');
  const drop = () => run.stop.abort(); S.abort?.signal.addEventListener('abort', drop, { once: true });
  const nameOfFrame = f => `${f.id}|${f.det}`;
  try {
    // a showcase object's marks come with the site; those of a place looked at before are kept with its exposures
    if (isPreset() && S.sel?.follow && FAULTS_KEPT.has(S.target.slug)) {
      const r = await fetch(dataUrl(S.target, 'faults.json'), { signal: run.stop.signal }).then(r => (r.ok ? r.json() : null)).catch(() => null);
      if (r) { const bad = new Set(r.bad); for (const { f, at } of todo) if (f.mjd < r.upto + 0.01) faultSet(f, at, bad.has(nameOfFrame(f))); }          // exposures added since are read below
    }
    const had = keep && await Store.get(keep);
    if (had) { const by = new Map(had.filter(l => l.t === 'fault').map(l => [l.id, l])); for (const { f, at } of todo) { const l = by.get(nameOfFrame(f)); if (l && Math.hypot(l.at[0] - at[0], l.at[1] - at[1]) < FAULT_NEAR) faultSet(f, at, l.bad); } }
    if (navigator.onLine === false) { faultGave = run.gen; return; }
    const left = todo.filter(({ f, at }) => !faultTried(f, at));
    let next = 0, lost = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (next < left.length && mine() && !run.stop.signal.aborted && lost < 6) {
        const { f, at } = left[next++], grid = f.c ? { ...S.grid, ra: f.c[0], dec: f.c[1] } : S.grid;
        try { const v = !!(await Archive.faultAt(f, grid, at[0], at[1], 9.2, FAULT, run.stop.signal)); faultSet(f, at, v); lost = 0; }
        catch { if (run.stop.signal.aborted) return; lost++; faultSet(f, at, null); }          // could not be read: the line leaves out what stands alone, as before
      }
    }));
    if (lost >= 6) faultGave = run.gen;
    if (mine() && keep && lost < 6 && left.length) Store.put(keep, todo.map(({ f, at }) => ({ t: 'fault', id: nameOfFrame(f), at: at.map(v => +v.toFixed(2)), bad: faultKnown(f, at) })).filter(l => l.bad !== undefined));
  } finally {
    S.abort?.signal.removeEventListener('abort', drop);
    if (faultRun === run) { faultRun = null; if (S.gen === run.gen) refreshPlots(); }
  }
}
// ------------------------------------------------------------ the spectrum on the whole screen (js/bigspec.js)
let bigSpec = null;
async function openBig(src = null) {
  if (!S.pts?.length || bigSpec) return;
  let m; try { m = await import('./bigspec.js'); } catch { if (src) jumpTo(src); return; }
  if (bigSpec) return;
  bigSpec = m.open(Lang.lang, {
    now: () => ({ pts: specPlot.pts, opt: specPlot.opt, name: S.target ? nameOf(S.target) : S.info?.name || S.track?.name || `${S.ra.toFixed(4)}°, ${S.dec >= 0 ? '+' : ''}${S.dec.toFixed(4)}°`, grid: S.grid, pos: selPos, legend: $('speclegend').innerHTML, own: followed(), waiting: p => faultGave !== S.gen && !faultTried(p.frame, selPos(p.mjd)) }),
    fx, date: C.fmtDate, csv: () => $('savecsv').onclick(), save: b => download(b, `chronospherex_${slugOf()}_spectrum.png`), closed: () => { bigSpec = null; document.body.classList.remove('bigspec'); },
  }, src);
  document.body.classList.add('bigspec');
}
$('specbig').onclick = () => openBig();
/** Under the spectrum drawn as a line: what the line is, then the usual words without their first part (about the points). */
const specUsual = (n, hollow, usual, apart) => (S.showPts && !apart ? usual : (apart ? G`<p class="hint">The brightness measured here differs from visit to visit, so each visit has its own line in its own colour (${n} measurements so far, one per exposure).${hollow}</p>` : G`<p class="hint">The line is the middle of the measurements at each wavelength (${n} so far, one per exposure).${hollow}</p>`) + usual.replace(/^\s*<p class="hint">[\s\S]*?<\/p>/, ''));
const steadied = pts => C.steadied(pts, p => gEpoch(p.mjd));
/**
 * A followed comet has brightened or faded from one visit to the next: said in the detector on show, from the middle
 * value of each visit's measurements. No star is there to compare with, and none is needed for a change this large.
 */
function followedChange(pts) {
  const el = $('lccheck'), by = new Map(), mid = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  for (const p of pts) if (p.det === S.det && !p.spoiled) { const k = gEpoch(p.mjd); if (!by.has(k)) by.set(k, []); by.get(k).push(p.flux); }
  const v = [...by].filter(([, a]) => a.length >= 5).sort((a, b) => a[0] - b[0]).map(([k, a]) => ({ k, n: a.length, mid: mid(a) }));
  const a = v[0], z = v[v.length - 1];
  if (v.length < 2 || !(a.mid > 0) || !(z.mid > 0)) { el.innerHTML = ''; S.find.change = null; renderFindings(); return null; }
  const eps = S.head.epochs, when = x => C.fmtMonth((eps[x.k][0] + eps[x.k][1]) / 2), up = z.mid >= a.mid, times = up ? z.mid / a.mid : a.mid / z.mid;
  const shown = times >= 10 ? String(Math.round(times)) : fx(times, 1), vis = S.target.body?.visits || [], far = vis[a.k], near = vis[z.k];
  const au = x => x.sun.map(d => fx(d, 2)).join('–');
  const where = far && near ? G` It was ${au(far)} au from the Sun at the first of those visits and ${au(near)} au at the last: 1 au is the distance from the Earth to the Sun.` : '';
  el.innerHTML = up
    ? G`<p class="hint verdict"><b>${shown} times as bright in ${when(z)} as in ${when(a)}</b>, in D${S.det}: the middle value of ${z.n} exposures against that of ${a.n}, each the light within 9″ of the comet's centre.${where}</p>`
    : G`<p class="hint verdict"><b>${shown} times fainter in ${when(z)} than in ${when(a)}</b>, in D${S.det}: the middle value of ${z.n} exposures against that of ${a.n}, each the light within 9″ of the comet's centre.${where}</p>`;
  S.find.change = { cls: 'found', html: up ? G`<b>${shown} times as bright in ${when(z)} as in ${when(a)}</b>, in D${S.det}.` : G`<b>${shown} times fainter in ${when(z)} than in ${when(a)}</b>, in D${S.det}.` };
  renderFindings();
  return null;
}
/** A followed comet: which gases glow around it, visit by visit. What counts as a glow is said in core.js (glowBands). */
function renderGlow(pts) {
  const el = $('molecules'), eps = S.head?.epochs || [], good = pts.filter(p => !p.spoiled && !p.halo);
  const visits = eps.map((e, k) => ({ when: C.fmtMonth((e[0] + e[1]) / 2), rows: C.glowBands(good.filter(p => gEpoch(p.mjd) === k)) })).filter(v => v.rows.some(m => m.times !== null));
  if (!S.showBands || !visits.length) { el.innerHTML = ''; S.find.bands = null; renderFindings(); return; }
  const and = a => (a.length > 1 ? G`${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
  const lit = visits.map(v => ({ when: v.when, names: v.rows.filter(m => m.glows).map(m => G(m.said)) })).filter(v => v.names.length);
  S.find.bands = lit.length ? { cls: 'found', html: G`<b>Gas glowing around it:</b> ${lit.map(v => `${and(v.names)} (${v.when})`).join('; ')}.` } : null;
  renderFindings();
  const cell = m => (m.times === null ? '–' : !m.glows ? G`no clear glow` : m.times > 100 ? G`more than ×100` : `×${m.times >= 10 ? Math.round(m.times) : fx(m.times, 1)}`);
  const rows = C.GASES.map((g, i) => `<tr><td>${G(g.name)} <span class="none">${g.f}</span></td><td>${fx(g.band[0], 2)}–${fx(g.band[1], 2)}</td>${visits.map(v => `<td class="${v.rows[i].glows ? 'peak' : 'none'}">${cell(v.rows[i])}</td>`).join('')}</tr>`).join('');
  el.innerHTML = G`<table class="t mol"><thead><tr><th>Gas</th><th>Band <span class="asis">(µm)</span></th>${visits.map(v => `<th>${v.when}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">×49 means: inside the band the comet is, at its brightest measurement there, 49 times as bright as in the plain spectrum beside the band. A gas around a comet takes up sunlight and gives it back at its own wavelengths: that is the glow. It counts when two or more measurements in the band stand clear of the spectrum beside it; hollow points are left out. The SPHEREx team reports these gases from the same exposures: <a href="https://irsa.ipac.caltech.edu/data/SPHEREx/docs/comet3iatlas/index.html" target="_blank" rel="noopener">its papers, listed at IRSA</a>.</p>`;
}
function renderMolecules(pts) {
  if (followed()) return renderGlow(pts);
  const el = $('molecules');
  if (!S.showBands || pts.length < 30) { el.innerHTML = ''; S.find.bands = null; renderFindings(); return; }
  // A star or a brown dwarf is checked for the gases of its atmosphere; a body of the solar system, which shines by
  // reflected sunlight, for the ices on its surface, and only what is found is said: most asteroids carry none.
  const body = !!bodyStops();
  // Ice in the dust between a star and us is listed only where its narrow carbon dioxide dip at 4.27 microns is beyond
  // doubt: elsewhere a brown dwarf's own water and methane, which also darken 3 microns, would be called water ice.
  // Not for a brown dwarf: its own air holds carbon dioxide gas, which darkens 4.3 microns just as the ice does (2MASS
  // 0415-0935, 19 light-years away, was said to shine through icy dust, its water and methane rows hidden; 28 Nov 2026).
  const sp = (S.target?.sp || S.info?.sptype || '').trim(), dwarf = /^BD/.test(S.info?.otype || '') || /^[LTY]\d/.test(sp) || /brown dwarf/i.test(S.target?.type || S.info?.type || '') || (!body && C.coldAir(pts));
  const ices = body || dwarf ? [] : C.bandDepths(pts, C.LINE_ICES), co2Ice = ices.find(m => m.name === 'Carbon dioxide ice');
  const iced = !!co2Ice && co2Ice.depth !== null && co2Ice.depth > 0.15 && co2Ice.depth > 6 * co2Ice.err;
  // Behind icy dust the star is reddened too, which tilts its spectrum: the wide gas bands would then read the tilt
  // as dips or glows (Tamura 8 showed two false "glows"). There only the ice bands are measured.
  const rowsData = body ? C.bandDepths(pts, C.ICES, true) : iced ? ices : C.bandDepths(pts);
  S.molRows = { rows: rowsData.map(m => ({ name: m.name, f: m.f, band: m.band, depth: m.depth, err: m.err, why: m.why || '' })), iced, dwarf, body };          // every band as measured, flat ones too (the game's pool is built from these: spike/fp_harvest.py)
  if (body && !rowsData.some(m => m.depth !== null && m.depth > 0.12 && m.depth > 4 * m.err)) { el.innerHTML = ''; S.find.bands = null; renderFindings(); return; }
  {
    // The table below, said in one line. Only what is beyond doubt makes the headline: a band has to
    // stand out by six times its uncertainty here, against four in the table. What passes the table's
    // test but not this one is called possible.
    const seen = m => m.depth !== null && Math.abs(m.depth) > 0.12 && Math.abs(m.depth) > 4 * m.err;
    const sure = m => seen(m) && Math.abs(m.depth) > 0.15 && Math.abs(m.depth) > 6 * m.err;
    const short = { 'Water vapour': G`water`, 'Carbon monoxide, methane': G`carbon monoxide or methane`, 'Methane, or water ice': G`methane or water ice`, 'Carbon dioxide, gas or ice': G`carbon dioxide`, 'Carbon monoxide': G`carbon monoxide`, 'Methane ice': G`methane ice`, 'Water ice': G`water ice`, 'Carbon dioxide ice': G`carbon dioxide ice`, 'Carbon monoxide ice': G`carbon monoxide ice` };
    const and = a => (a.length > 1 ? G`${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
    const names = rows => [...new Set(rows.map(m => short[m.name] || G(m.name).toLowerCase()))];
    const dips = names(rowsData.filter(m => sure(m) && m.depth > 0)), maybe = names(rowsData.filter(m => seen(m) && !sure(m) && m.depth > 0)).filter(x => !dips.includes(x));
    const glows = [...new Set(rowsData.filter(m => sure(m) && m.depth < 0).map(m => G(m.glow || 'Something').replace(/^./, c => c.toLowerCase())))];
    const measured = rowsData.filter(m => m.depth !== null).length;
    S.find.bands = dips.length || glows.length
      ? { cls: 'found', html: `${dips.length ? G`<b>Dips in its spectrum</b> where these absorb: ${dips.join('; ')}` : ''}${dips.length && glows.length ? '. ' : ''}${glows.length ? G`<b>Glow</b> from ${and(glows)}` : ''}.`,
        plain: [dips.length > 1 ? G`<b>Its light shows traces of ${dips[0]} and other molecules.</b>` : dips.length ? G`<b>Its light shows traces of ${dips[0]}.</b>` : '', glows.length ? G`<b>Glowing gas around it</b> (${and(glows)}).` : ''].filter(Boolean).join(' ') }          // the first name only: a list of 'or's reads as a riddle
      : maybe.length ? { cls: 'unsure', html: G`<b>A possible dip</b> in its spectrum where ${maybe.join('; ')} absorb${maybe.length > 1 ? '' : 's'}.`, plain: '' }
        : measured >= 4 && !rowsData.some(seen) ? { cls: 'none', html: G`<b>Smooth spectrum:</b> no dips at the molecule bands checked.`, plain: '' } : null;
    if (S.find.bands) S.find.bands.num = { n: measured, dips: rowsData.filter(m => seen(m)).map(m => ({ name: m.depth < 0 ? G(m.glow || 'Something') : G(m.name), f: m.depth < 0 ? G`emission` : m.f, d: m.depth, e: m.err, b: m.band })) };
    if (S.find.bands && S.find.bands.cls === 'found') S.find.bands.viz = { chips: [...new Set(rowsData.filter(sure).map(m => (m.depth < 0 ? G(m.glow || 'Something') : m.f)))] };
    renderFindings();
  }
  let glow = false;
  const whyNot = m => (m.why === 'star too bright to tell' ? G`the star is too bright for the camera` : m.why === 'too faint to tell' ? G`the spot is too faint` : m.why === 'too uneven to tell' ? G`the measurements scatter too much` : G`there are not enough measurements yet`);
  const unmeasured = rowsData.filter(m => m.depth === null);
  const rows = rowsData.filter(m => m.depth !== null).map(m => {
    let cls = 'none', txt = G`flat`;
    {
      const pc = Math.round(Math.abs(m.depth) * 100), sure = Math.abs(m.depth) > 4 * m.err;
      if (m.depth > 0.12 && sure) { cls = 'dip'; txt = G`${pc}% dip`; }
      else if (m.depth < -0.12 && sure) { cls = 'peak'; txt = G`${pc}% brighter`; glow = true; }
    }
    // Brighter inside the band than beside it: nothing absorbs there, something glows.
    const label = cls === 'peak' ? `${G(m.glow || 'Something glowing')} <span class="none">${G`emission`}</span>` : `${G(m.name)} <span class="none">${m.f}</span>`;
    return `<li class="${cls}" title="${esc(`${G(m.name)} · ${fx(m.band[0], 2)}–${fx(m.band[1], 2)} µm`)}"><b>${cls === 'peak' ? esc(G(m.glow || 'Something glowing')) : m.f}</b><small>${cls === 'peak' ? G`emission` : esc(G(m.name))}</small><em>${txt}</em><span class="band">${fx(m.band[0], 2)}–${fx(m.band[1], 2)} µm</span></li>`;
  }).join('');
  if (rowsData.every(m => m.depth === null)) {
    el.innerHTML = G`<p class="hint">Molecule bands cannot be measured here: ${whyNot(rowsData.find(m => m.why === 'star too bright to tell') || rowsData.find(m => m.why === 'too faint to tell') || rowsData.find(m => m.why === 'too uneven to tell') || {})}.</p>`;
    return;
  }
  el.innerHTML = `<ul class="molchips">${rows}</ul>` + G`<p class="hint">How much fainter the spot is inside each band than just outside it. A dip is a hint that the molecule is there, not proof.${(iced ? G` The narrow carbon dioxide ice dip at 4.27 µm is clear: on its way to us this light passes through icy dust, which also reddens it. So the ice bands are measured here, not the gases of the star's own atmosphere.` : '') + (glow ? G` Where a band is brighter instead, hot gas or dust is glowing at that wavelength.` : '') + (!unmeasured.length ? '' : S.haloDets?.length && unmeasured.every(m => m.why === 'star too bright to tell') ? G` Bands that could not be measured: ${unmeasured.length}.` : G` Bands that could not be measured: ${unmeasured.length} (${[...new Set(unmeasured.map(whyNot))].join('; ')}).`)}</p>`;
}
function markCurrent() {
  const cur = S.seq[S.idx]?.frame;
  for (const pl of [specPlot, lcPlot]) { for (const p of pl.pts) p.big = !!cur && p.src.frame === cur; pl.draw(); }
}
function jumpTo(src) {
  S.wantPlay = false; stop();
  S.det = src.det; S.mode = 'frames';
  renderModes(); renderDets(); rebuild();
  const i = S.seq.findIndex(it => it.frame === src.frame);
  if (i >= 0) { S.idx = i; show(); }
  syncUrl();
}

// ------------------------------------------------------------ the answers as cards
// Each answer at the top as a card (27 Nov 2026, the user: word after word, people find it hard to follow): the question
// it answers, the answer in large letters with a small picture of its own (the dot's path, the brightness of each visit
// as bars, the molecules found), the measurement's own sentence in full, and the way to its numbers below.
const ANSWERS = [{ to: 'motion', key: 'quiz.motion', ic: 'path' }, { to: 'lccheck', key: 'quiz.change', ic: 'sun' }, { to: 'molecules', key: 'quiz.bands', ic: 'flask' }, { to: 'movers', key: 'quiz.movers', ic: 'meteor' }];
// the tour, embeds, the hunt and bodies of the solar system keep the plain list (the tour's cards speak of its lines)
const cardsOn = () => !S.embed && tourIdx < 0 && !(S.target?.body || S.track?.body) && !followed() && !S.sel?.trail;
/** The measurement's words split into the answer in bold and what follows it. */
function answerSplit(h) {
  const m = /^\s*<b>([\s\S]*?)<\/b>\s*[:;,.]?\s*([\s\S]*)$/.exec(h || '');
  if (m) return [m[1].replace(/[\s:;,.]+$/, ''), m[2].trim()];
  const b = /<b>([\s\S]*?)<\/b>/.exec(h || '');          // a language that puts the answer mid-sentence: the answer, and the sentence whole
  return b ? [b[1].replace(/[\s:;,.]+$/, ''), h.replace(/<\/?b>/g, '')] : ['', h || ''];
}
/** Bars for the brightness of each visit against the first; the dashed line is the first visit's level. */
function visitBars(bars, cls = 'vbars') {
  const top = Math.max(1, ...bars.map(b => b.v));
  return `<div class="${cls}${bars.length > 3 ? ' many' : ''}" style="--ref:${(100 / top).toFixed(1)}%" aria-hidden="true">${bars.map((b, i) =>
    `<span style="--h:${Math.max(3, b.v / top * 100).toFixed(1)}%;--c:${b.c}"><em>${i ? `×${fx(b.v, 2)}` : '1'}</em><small>${esc(b.m)}</small></span>`).join('')}</div>`;
}
/** The measurement's own picture. */
function answerViz(to, r) {
  const v = r.viz;
  if (to === 'motion') {
    // the ring and the dot, north up and east to the left as in the pictures: where it was (hollow) and where it went
    let dots = '<circle r="4.6" class="now"/>';
    if (r.cls === 'found' && v && Math.hypot(v.e, v.n) > 0) {
      const k = 13 / Math.hypot(v.e, v.n), x = -v.e * k, y = -v.n * k, ux = x / 13, uy = y / 13;
      const hx = x - ux * 6, hy = y - uy * 6, px = -uy * 4, py = ux * 4;
      dots = `<circle cx="${(-x).toFixed(1)}" cy="${(-y).toFixed(1)}" r="4.2" class="was"/><path d="M${(-x + ux * 6).toFixed(1)} ${(-y + uy * 6).toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}" class="way"/>`
        + `<path d="M${(hx + px).toFixed(1)} ${(hy + py).toFixed(1)}L${(x - ux * 1.5).toFixed(1)} ${(y - uy * 1.5).toFixed(1)}L${(hx - px).toFixed(1)} ${(hy - py).toFixed(1)}Z" class="head"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" class="now"/>`;
    }
    return `<svg class="qviz qmove" viewBox="-26 -26 52 52" aria-hidden="true"><circle r="22" class="ring"/>${dots}</svg>`;
  }
  if (to === 'lccheck' && v?.bars?.length > 1) return visitBars(v.bars, 'vbars qbars');
  if (v?.chips?.length) return `<span class="qchips">${v.chips.map(x => `<i>${esc(x)}</i>`).join('')}</span>`;
  return '';
}
/**
 * The Story layer (the simple card): the finding that matters for this object leads, said and drawn; the other checks
 * follow as a line each with a one-word answer, the proof a press away. What leads: the first thing found, in this
 * order: motion, a change of brightness, molecules, a body passing through.
 */
/**
 * When nothing leads the story, it still answers: the measurements could not be made (too bright, too faint), or they
 * were made and nothing changed. Each answer offers an object that does change, so the visit goes on.
 */
// The star with the black hole comes first (22 Dec 2026), after a star of the visitor's own and after Barnard's Star, the
// opening's first card: it looks like a dot that does nothing, and the button can say in plain words what is to be seen.
const STORY_NEXT = ['barnard', 'bh3', 'rwaur', 'wise0855', 'rdra', 'epsindib'];
function storyNextOf() {
  const i = STORY_NEXT.indexOf(S.target?.slug), slug = i < 0 ? 'bh3' : STORY_NEXT[(i + 1) % STORY_NEXT.length];
  return (S.targets || []).find(t => t.slug === slug) || null;
}
const nextButton = next => (next ? `<button type="button" class="nextobj" data-next="${esc(next.slug)}">${esc(next.slug === 'bh3' ? T('story.seeHole') : T('story.seeChange', { name: nameOf(next) }))}</button>` : '');
/** A pressed star whose pictures and answer take long (the archive needed 45 to 90 seconds on 22 Dec 2026): what can be
 *  watched meanwhile, as it needs no pictures. In the empty box first; once pictures are there, where the answer will be. */
const LONG_WAIT = 12000;          // ms
const storyWait = () => (S.long === S.gen && !S.target && !S.embed && !S.failed && tourIdx < 0 && !rguide.on ? `<p class="kick">${esc(T('story.wait'))}</p>${nextButton(storyNextOf())}` : '');
function storyQuiet(rows, say) {
  const f = S.find || {}, calm = to => rows.some(([t, r]) => t === to && r.cls === 'none');
  const still = calm('motion'), steady = calm('lccheck');
  const kind = f.why === 'bright' ? 'bright' : f.why === 'faint' && !f.motion ? 'faint' : still && steady ? 'calm' : still ? 'calmMove' : steady ? 'calmLight' : '';          // only what was measured is said
  const go = nextButton(storyNextOf());
  if (!kind) {          // nothing is sure: that is what is said (until 22 Dec 2026 the story had no first line then)
    const r = rows.find(([t, x]) => ANSWERS.some(q => q.to === t) && x.cls === 'unsure')?.[1]; if (!r) return '';
    const [big, sub] = answerSplit(say(r) || r.html);
    return `<p class="kick">${esc(T('story.what'))}</p><div class="leadtxt">${big ? `<h3>${big}</h3>` : ''}${sub ? `<p>${sub}</p>` : ''}</div>${go}`;
  }
  return `<p class="kick">${esc(T('story.what'))}</p><div class="leadtxt"><h3>${esc(T(`story.${kind.startsWith('calm') ? 'calm' : kind}.h`))}</h3><p>${esc(T(`story.${kind}.p`))}</p></div>${go}`;
}
const STORY_ORDER = ['motion', 'lccheck', 'molecules', 'movers'];
function storyLeadOf(rows) {
  for (const to of STORY_ORDER) { const r = rows.find(x => x[0] === to && x[1].cls === 'found'); if (r) return r; }
  return rows.find(x => x[0] === 'lccheck' && x[1].cls === 'unsure' && !x[1].mixed) || null;          // a change that could not be checked against neighbours still leads
}
/**
 * Where Gaia measured what happened, that leads the story, drawn as it moves (gaiafilm.js): for the star the object is
 * about, not for another one pressed in its field. The key of its film, or '' where there is none (yet).
 */
function filmKey() {
  if (!cardsOn() || (S.sel && !S.sel.follow)) return '';
  const near = !S.target && builtNear(), key = S.target?.slug || (near && sepArcsec(near.at[0], near.at[1], S.ra, S.dec) < 20 && Object.keys(S.yearsIdx).find(k => S.yearsIdx[k] === near)) || '';
  if (!Film.has(key)) return '';
  if (Film.ready(key)) return key;
  Film.load().then(renderFindings, () => {});          // not to be had: the story is told without it
  return '';
}
/** The brightness of each visit as a circle (its area the brightness), beside the same for the ordinary stars around it. */
function storyCircles(v) {
  const top = Math.max(1, ...v.bars.map(b => b.v)), n = v.bars.length, W = 236, x = i => (n < 2 ? W / 2 : 26 + i * (W - 52) / (n - 1));
  const rad = b => 23 * Math.sqrt(Math.max(0.02, b.v / top));
  const row = (fill, r) => v.bars.map((b, i) => `<circle cx="${x(i).toFixed(1)}" cy="26" r="${r(b).toFixed(1)}" fill="${fill(b)}"></circle>`).join('');
  // The first visit's brightness as a dashed ring around every later visit, and the change from it under each circle:
  // a fainter visit sits inside its ring, a brighter one spills over it. The circles alone did not show a change of a few
  // per cent (5 Dec 2026, R Draconis: 1.00, 0.985, 0.944, 1.063 looked like four equal discs); the areas stay true.
  const first = v.bars[0], r0 = rad(first), H = n > 1 ? 70 : 52;
  const rings = v.bars.slice(1).map((b, k) => `<circle cx="${x(k + 1).toFixed(1)}" cy="26" r="${r0.toFixed(1)}" class="was"></circle>`).join('');
  const since = v.bars.map((b, i) => {
    const d = b.v / first.v - 1, p = Math.round(Math.abs(d) * 100);
    return i && p ? `<text x="${x(i).toFixed(1)}" y="66" class="${d < 0 ? 'down' : 'up'}">${d < 0 ? '−' : '+'}${esc(G`${p}%`)}</text>` : '';
  }).join('');
  const mine = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="26" y1="26" x2="${W - 26}" y2="26" stroke="var(--line-2)" stroke-width="1.5"></line>${row(b => b.c, rad)}${rings}${since}</svg>`;
  const theirs = v.comps >= 2 ? `<svg width="${W}" height="40" viewBox="0 6 ${W} 40" aria-hidden="true"><line x1="26" y1="26" x2="${W - 26}" y2="26" stroke="var(--line-2)" stroke-width="1.5"></line>${row(() => 'var(--ink-3)', () => 23 * Math.sqrt(1 / top) * 0.75)}</svg>` : '';
  return `<div class="circles"><div class="crow"><span>${esc(T('story.ring'))}</span>${mine}</div>${theirs ? `<div class="crow"><span>${esc(Lang.N(v.comps, 'ordinary star'))}</span>${theirs}</div>` : ''}<div class="cmonths">${v.bars.map(b => `<small>${esc(b.m)}</small>`).join('')}</div>`
    + (n > 1 ? `<p class="ckey"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"></circle></svg>${esc(T('story.firstRing'))}</p>` : '') + `</div>`
    + (v.real ? `<p class="realchip">${esc(T('story.real'))}</p>` : '');
}
function storyLeadHtml([to, r], say) {
  const [big, sub] = answerSplit(say(r)), v = r.viz;
  const pic = to === 'lccheck' && v?.bars?.length > 1 ? storyCircles(v) : answerViz(to, r);
  const side = to !== 'lccheck';
  return `<p class="kick">${esc(T('story.what'))}</p>`
    + `<div class="leadrow${side ? ' side' : ''}">${side ? pic : ''}<div class="leadtxt">${big ? `<h3>${big}</h3>` : ''}${sub ? `<p>${sub}</p>` : ''}</div></div>`
    + (side ? '' : pic)
    + `<button type="button" class="qproof ic ic-proof" data-to="${to}">${esc(T('quiz.proof'))}</button>`;
}
function storyRowsHtml(rows, say, lead, offered) {
  const qs = rows.filter(([to, r]) => ANSWERS.some(q => q.to === to) && r.cls !== 'wait' && !(lead && lead[0] === to));
  const rest = rows.filter(x => !ANSWERS.some(q => q.to === x[0]) || x[1].cls === 'wait');
  const word = r => T(r.viz?.small ? 'ans.small' : r.cls === 'found' ? 'ans.yes' : r.cls === 'none' ? 'ans.no' : 'ans.maybe');
  const row = ([to, r]) => {
    const q = ANSWERS.find(x => x.to === to), [big, sub] = answerSplit(say(r) || r.html);
    return `<details class="chk ${r.cls}" data-q="${to}"><summary><span class="ic ic-${q.ic}" aria-hidden="true"></span><span class="q">${esc(T(q.key))}</span><b class="pill">${esc(word(r))}</b></summary>`
      + `<div class="chkbody">${answerViz(to, r)}<p>${big ? `<b>${big}.</b> ` : ''}${sub}</p></div>`
      + `<button type="button" class="qproof ic ic-proof" data-to="${to}">${esc(T('quiz.proof'))}</button></details>`;
  };
  return (qs.length ? `<p class="kick">${esc(T(lead ? 'story.else' : 'story.checked'))}</p><div class="chks">${qs.map(row).join('')}</div>` : '')
    + (rest.length ? `<ul class="qextra">${rest.map(([to, r]) => G`<li class="${r.cls}"><button type="button" data-to="${to}" title="Show how this was measured">${say(r)}</button></li>`).join('')}</ul>` : '')
    + storyNextCard(offered);
}
/** The story's last word: the next object worth a look, with what makes it so. */
function storyNextCard(offered) {
  const t = offered || S.embed ? null : storyNextOf(); if (!t) return '';
  return `<button type="button" class="storynext" data-next="${esc(t.slug)}"><span class="kick">${esc(T('story.next'))}</span><b>${esc(nameOf(t))} →</b><small>${esc(T(`rg.hook.${t.slug}`))}</small></button>`;
}

/**
 * The Data layer's table of results, for people who research: per question its answer in large letters, then every
 * figure on a line of its own with its name beside it, so that nothing has to be guessed; the units are said under the
 * table. Built from the same numbers as the sections below; each block leads to its section.
 */
function resultBlock(to, r) {
  const v = r.viz || {}, n = r.num || {}, pc = x => G`${Math.round(x * 100)}%`;
  const dl = pairs => `<dl class="rfacts">${pairs.filter(p => p && p[1] != null && p[1] !== '').map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`).join('')}</dl>`;
  const det = d => `D${d} · ${fx(C.DET_BANDS[d][0], 2)}–${fx(C.DET_BANDS[d][1], 2)} µm`;
  let head = answerSplit(r.html)[0], body = '';
  if (to === 'motion') {
    if (v.pair) body = dl([[T('res.place', { a: v.t0, b: v.t1 }), `${fx(v.d, 1)}″`]]);
    else if (v.rate != null && (r.cls === 'found' || v.small)) body = dl([
      [T('res.est'), esc(T('years.rate', { v: v.margin ? `${fx(v.rate, 2)}″ ± ${v.margin}″` : `${fx(v.rate, 2)}″` }))],          // the figure and its margin never split
      v.small ? null : [T('res.dir'), esc(compass(v.e, v.n))],          // smaller than its margin, it has no direction either
      v.cat ? [T('res.catv'), esc(T('years.rate', { v: `${fx(v.cat, 2)}″` }))] : null,
      v.dets?.length ? [T('res.dets'), v.dets.map(d => 'D' + d).join(', ')] : null,
    ]) + `<p class="rway">${methodLink()}</p>`;
    else if (v.d != null) body = dl([
      [T('res.place', { a: v.t0, b: v.t1 }), esc(T('res.within', { v: `${fx(v.d, 1)}″` }))],
      v.align != null ? [T('res.compStars'), esc(T('res.within', { v: `${fx(v.align, 1)}″` }))] : null,
      v.limit ? [T('res.minMove'), esc(T('years.rate', { v: `${fx(v.limit, 1)}″` }))] : null,
      [T('res.det'), det(S.det)],
    ]);
  } else if (to === 'lccheck' && v.bars) {
    const top = Math.max(1, ...v.bars.map(b => b.v)), ref = (100 / top).toFixed(1);
    body = `<p class="rlabel">${esc(T('res.vs1'))}</p><div class="rbars" style="--ref:${ref}%">${v.bars.map(b => `<div class="rb"><span class="m">${esc(b.m)}</span>`
      + `<span class="bar"><i style="width:${(b.v / top * 100).toFixed(1)}%;background:${b.c}"></i></span><b>${pc(b.v)}</b></div>`).join('')}</div>` + dl([
      v.comps >= 2 && v.steady != null ? [Lang.N(v.comps, 'ordinary star'), esc(T('res.varied', { v: pc(v.steady) }))] : null,
      v.sig > 0 ? [T('res.sig'), v.sig >= 100 ? '> 100σ' : `${fx(v.sig, v.sig < 10 ? 1 : 0)}σ`] : null,
      [T('res.det'), det(v.det)],
    ]);
  } else if (to === 'molecules') {
    const dips = (n.dips || []).filter(m => m.d > 0), glows = (n.dips || []).filter(m => m.d < 0);
    if (dips.length || glows.length) {
      // beyond doubt, as the sentence above has it (15 % and six times the error); the rest is only possible
      const sure = m => Math.abs(m.d) > 0.15 && Math.abs(m.d) > 6 * m.e, all = [...dips, ...glows], sureNames = [...new Set(all.filter(sure).map(m => m.name))];
      head = sureNames.length ? sureNames.join(' · ') : `${T('res.possible')}: ${[...new Set(all.map(m => m.name))].join(' · ')}`;
      body = `<p class="rlabel">${esc(T('res.substances'))}</p>` + dl(all.map(m => [`${m.name} (${m.f}) · ${fx(m.b[0], 2)}–${fx(m.b[1], 2)} µm`,
        esc(m.d > 0 ? T('res.dimmed', { v: pc(m.d) }) : T('res.brighter', { v: pc(-m.d) })) + ` <span class="pm">± ${pc(Math.max(0.01, m.e))}</span>` + (sure(m) ? '' : ` <span class="pm">· ${esc(T('res.possibleTag'))}</span>`)]))
        + `<p class="rwhy">${esc(T('res.why'))}</p>` + dl([[T('res.bandsChecked'), String(n.n ?? '–')]]);
    } else {
      head = r.cls === 'none' ? T('res.noSub') : head;
      body = dl([[T('res.bandsChecked'), String(n.n ?? '–')]]);
    }
  } else if (to === 'movers') {
    body = dl([n.names?.length ? [T('res.movers'), esc(n.names.join(', '))] : null, n.frames ? [T('res.frames'), String(n.frames)] : null]);
  }
  return { head, body };
}
function resultsHtml(rows, say, film = '') {
  const ORDER = [['motion', 'res.motion', 'path'], ['lccheck', 'res.change', 'sun'], ['molecules', 'res.bands', 'flask'], ['movers', 'res.movers', 'meteor']];
  const items = ORDER.map(([to, key, ic]) => {
    const row = rows.find(x => x[0] === to && x[1].cls !== 'wait'); if (!row) return '';
    const r = row[1], { head, body } = resultBlock(to, r);
    return `<div class="resrow ${r.cls}"><div class="rtop"><span class="rl ic ic-${ic}">${esc(T(key))}</span>`
      + `<button type="button" class="rgo" data-to="${to}">${esc(T('quiz.proof'))} ↓</button></div>`
      + `<b class="rw">${head || ''}</b>${body}</div>`;
  }).join('');
  const g = film && Film.numbers(film);          // what Gaia measured, with where it was published
  const gaia = g ? `<div class="resrow found"><div class="rtop"><span class="rl ic ic-planet">${esc(T('res.gaia')).replace('Gaia', '<span lang="en">Gaia</span>')}</span><a class="rgo" href="https://www.cosmos.esa.int/web/gaia/data-release-4" target="_blank" rel="noopener">Gaia DR4 ↗</a></div>`
    + `<b class="rw">${esc(g[0])}</b><dl class="rfacts">${g[1].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>` : '';
  const rest = rows.filter(x => !ORDER.some(o => o[0] === x[0]) || x[1].cls === 'wait');
  const extra = rest.length ? `<ul class="qextra">${rest.map(([to, r]) => G`<li class="${r.cls}"><button type="button" data-to="${to}" title="Show how this was measured">${r.html}</button></li>`).join('')}</ul>` : '';
  const tools = `<span class="rtools"><button type="button" class="ic ic-quote" data-rt="citebtn" title="${esc(T('cite.btn'))}" aria-label="${esc(T('cite.btn'))}"></button>`
    + `<button type="button" class="ic ic-csv" data-rt="savecsv" title="${esc(G`Every measurement of the circled spot: date, wavelength, brightness, exposure`)}" aria-label="${esc(G`Measurements (CSV)`)}"></button></span>`;
  return `<div class="reshead"><h2 class="ic ic-chart">${esc(T('res.title'))}</h2>${tools}</div>${items || gaia ? `<div class="results">${gaia}${items}</div><p class="runits">${esc(T('res.units'))}</p>` : ''}${extra}`;
}

/**
 * The answer first: what the sections below have measured, in a few words each. Every line is
 * written by the function that makes the detailed section, from the same numbers, so the two
 * cannot disagree. Shown once the detector on show has arrived in full.
 */
function renderFindings() {
  const el = $('findings');
  if (!el) return;
  const f = S.find || {}, ready = !!S.dets[S.det]?.done, here = lightHere();
  const simple = simpleCard(), say = r => (simple && r.plain != null ? r.plain : r.html);          // the simple card: the everyday version
  const rows = ready ? [['here', here], ['motion', f.motion], ['scan', f.motion ? null : f.scan], ['lccheck', f.change], ['molecules', f.bands], ['movers', S.sel?.trail ? null : f.movers || stillLooking()]].filter(r => r[1] && say(r[1])) : [];
  const cards = !!rows.length && cardsOn(), story = cards && simple;
  // the story: the finding that leads in a box of its own (above the yearly motion), the other checks as lines under
  // what Gaia measured needs none of SPHEREx's pictures: it is there before they are
  const film = filmKey(), told = simple ? film : '', lead = story && !told ? storyLeadOf(rows) : null, lb = $('leadbox'), quiet = story && !lead && !told && ready ? storyQuiet(rows, say) : '', wait = simple && !lead && !told && !quiet && S.seq.length ? storyWait() : '';
  const first = told === 'bh3', y0 = first !== $('panel').classList.contains('filmfirst') && S.filmGen === S.gen && simple ? $('sky').getBoundingClientRect().top : null;
  S.filmGen = !simple ? 0 : told ? S.gen : S.filmGen;
  const leadHtml = told ? `<p class="kick">${esc(T('story.what'))}</p>${Film.html(told)}` : lead ? storyLeadHtml(lead, say) : quiet || wait;
  if (lb.dataset.was !== leadHtml) { lb.dataset.was = leadHtml; lb.innerHTML = leadHtml; lb.className = `leadbox ${told ? 'found' : lead ? lead[1].cls : quiet || wait ? 'quiet' : ''}`; if (told) Film.run(lb); }
  $('panel').classList.toggle('filmed', !!told); $('panel').classList.toggle('filmfirst', first);
  if (y0 !== null) requestAnimationFrame(() => requestAnimationFrame(() => {          // another star pressed: the film above the pictures goes, and they stay under the finger
    const by = $('sky').getBoundingClientRect().top - y0; if (Math.abs(by) > 2) (isNarrow() ? window : $('panel')).scrollBy(0, by);
  }));
  lb.hidden = !leadHtml;
  const html = !rows.length ? '' : story ? storyRowsHtml(rows, say, lead || (told ? ['film'] : null), !!(quiet || wait)) : cards ? resultsHtml(rows, say, film) : G`<h2>What the measurements say</h2><ul>${rows.map(([to, r]) => G`<li class="${r.cls}"><button type="button" data-to="${to}" title="Show how this was measured">${say(r)}</button></li>`).join('')}</ul>`;
  if (el.dataset.was !== html) {
    const open = [...el.querySelectorAll('details[open]')].map(d => d.dataset.q);          // a line the visitor opened stays open when the words are written again
    el.dataset.was = html; el.innerHTML = html;
    for (const q of open) el.querySelector(`details[data-q="${q}"]`)?.setAttribute('open', '');
  }
  el.classList.toggle('results-on', cards && !story); el.classList.toggle('story', story);
  el.hidden = !rows.length || (story && !html);
  leadState(); exportRow();
}
/** Cite and CSV stand beside the results' title; without a results card, in the row under the display options. */
function exportRow() {
  const f = $('findings'), inCard = !!f && !f.hidden && f.classList.contains('results-on');
  $('citebtn').hidden = $('savecsv').hidden = inCard;
  $('exportrow').hidden = inCard && $('saveades').hidden;
}
/**
 * The ringed spot itself: was the light there one of the bodies that passed through the field? A visitor who rings a
 * dot that is in one visit and gone in the next is asking exactly this. Within 12 arcseconds of the ring (its own
 * radius is 9) at one stop of the telescope counts.
 */
/** A field read live is searched once all six detectors have arrived, which takes minutes when it is wide: said meanwhile. */
function stillLooking() {
  if (S.target || S.failed || !S.grid || !S.head || S.rest === 'later') return null;          // a showcase object is searched in seconds; a hunt tells its own story; the simple card has not read the other detectors
  const all = [1, 2, 3, 4, 5, 6].every(d => S.dets[d]?.done);
  if (S.movers ? S.movers.state !== 'working' : all) return null;
  return { cls: 'wait', html: G`<b>Still looking</b> for asteroids and other bodies passing through this field…` };
}
function lightHere() {
  const ring = S.sel && S.sel.x != null && S.grid ? S.sel : null, tracks = S.movers?.state === 'done' ? S.movers.tracks : null;
  if (!ring || !tracks) return null;
  for (const t of tracks) {
    if (t.body?.own) continue;
    const q = t.sightings.find(v => Math.hypot(v.x - ring.x, v.y - ring.y) * S.grid.scale < 12);
    if (q) return { cls: 'found', follow: t, html: G`<b>The light in the ring: ${esc(bodyLabel(t))}</b>, which passed through this very spot on ${C.fmtDate(q.mjd, true)} and moved on. Press this line to follow it.` };
  }
  return null;
}
/** The lead of the panel (what to look for, what the measurements say) takes no room while it has nothing to say. */
function leadState() { document.querySelector('.cols').classList.toggle('nolook', ($('lookbox').hidden || !$('lookbox').innerHTML) && $('findings').hidden && $('leadbox').hidden && $('bodybox').hidden); }
/** The next object, from its beginning: the button stands at the foot of the last one, and the page stayed that far down (seen 22 Dec 2026). */
function openNext(slug) {
  const t = (S.targets || []).find(x => x.slug === slug); if (!t) return;
  openTarget(t); $('panel').scrollTop = 0; if (isNarrow()) window.scrollTo(0, 0);
}
$('meanwhile').addEventListener('click', e => { const nx = e.target.closest('[data-next]')?.dataset.next; if (nx) openNext(nx); });
$('leadbox').addEventListener('click', e => { const nx = e.target.closest('[data-next]')?.dataset.next; if (nx) return openNext(nx); const to = e.target.closest('button')?.dataset.to; if (!to) return; setPanelFull(true); requestAnimationFrame(() => $(to)?.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'center' })); });
$('findings').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.dataset.rt) { $(b.dataset.rt).click(); return; }          // the results' own cite and CSV buttons
  if (b?.dataset.next) return openNext(b.dataset.next);
  const to = b?.dataset.to;
  if (to === 'here') { const t = lightHere()?.follow; if (t) followBody(t); return; }
  if (!to) return;
  if (simpleCard()) setPanelFull(true);
  requestAnimationFrame(() => $(to)?.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'center' }));
});


// ------------------------------------------------------------ no paragraphs: each sentence a bullet
// Visitors do not read paragraphs (the user, 27 Nov 2026: "hala her yerde paragraf var"), and nothing may be left out
// ("detay kaybetmeden"). So every paragraph of the panel is shown as its answer in bold on a line of its own, then each
// of its sentences as a bullet: the same words, in every language and every branch, without rewriting any text. Done
// on the page (a watcher on the panel) because many places write these paragraphs; a paragraph written again is
// split again, one already split is left alone.
const BULLETED = ['#lookbox p.look:not(.yearsgo):not(.visits)', '#explain', '#motion > p.hint', '#scan > p.hint', '#movers > p.hint', '#speccmp > p.hint',
  '#specnote p.hint', '#molecules > p.hint', '#lcnote', '#lccheck > p.hint', '#years p.yearssay', '#years p.yearsnote', '#years .yearsnote2', '.wiki p', '#findings .qtxt > span', 'details.fold > p.hint', '#huntbox > p:not(.kind)', '#bodybox > p:not(.kind)'].join(', ');          // the hunt's and a body's own words too
/** A paragraph's words cut into sentences, never inside a tag or a link: a sentence ends at . ! ? … followed by a space and a
 *  capital, a digit or an opening mark; a long clause ends at a semicolon too. */
function sentencesOf(html) {
  const out = []; let cur = '', depth = 0, i = 0;
  while (i < html.length) {
    const c = html[i];
    if (c === '<') {
      const j = html.indexOf('>', i), tag = html.slice(i, j < 0 ? html.length : j + 1);
      cur += tag; i += tag.length;
      if (tag[1] === '/') depth = Math.max(0, depth - 1); else if (!/\/>$|^<(br|img|wbr|input|hr)\b/i.test(tag)) depth++;
      continue;
    }
    cur += c; i++;
    if (depth) continue;
    const rest = html.slice(i);
    const end = c === '.' && /(^|\D)\d{1,2}\.$/.test(cur) && /^\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jahrhundert)/.test(rest) ? null          // a German date: "4. Januar"
      : /[.!?…]/.test(c) ? /^(\s+)(?=[\p{Lu}\d%“"«¿¡(])/u.exec(rest) : c === ';' && cur.length > 30 ? /^(\s+)(?=\S[^<]{30})/u.exec(rest) : null;
    if (end) { out.push(c === ';' ? `${cur.slice(0, -1).trim()}.` : cur.trim()); cur = ''; i += end[1].length; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function bulletize(p) {
  if (p.querySelector(':scope > .bli')) return;
  let html = p.innerHTML.trim(), head = '';
  const m = /^<b>[\s\S]*?<\/b>/.exec(html);          // the answer in bold (or the label "What to look for") heads the bullets
  if (m) { head = m[0]; html = html.slice(m[0].length).replace(/^\s*[:;,.]?\s*/, ''); }
  const parts = sentencesOf(html);
  if (!head && parts.length < 2) return;            // one sentence is not a paragraph
  if (!parts.length) return;
  const up = s => s.replace(/^\p{Ll}/u, ch => ch.toLocaleUpperCase(Lang.locale));          // a clause cut at a semicolon starts its bullet with a capital
  // spaces between the pieces: the paragraph's text (read back by some of the code) keeps its words apart
  p.innerHTML = (head ? `<span class="bhead">${head}</span> ` : '') + parts.map(s => `<span class="bli">${up(s)}</span>`).join(' ');
  p.classList.add('bullets');
}
let bulletRaf = 0;
const SHEET_BULLETED = ':is(#sheet, #sheet article) > p:not(.eyebrow):not(.lead):not(.docgo)';          // the information sheets over the map
const bulletSoon = () => { if (!bulletRaf) bulletRaf = requestAnimationFrame(() => { bulletRaf = 0; for (const p of $('panel').querySelectorAll(BULLETED)) bulletize(p); for (const p of document.querySelectorAll(SHEET_BULLETED)) bulletize(p); }); };
new MutationObserver(bulletSoon).observe($('panel'), { childList: true, subtree: true });
if ($('sheet')) new MutationObserver(bulletSoon).observe($('sheet'), { childList: true, subtree: true });
bulletSoon();

// ------------------------------------------------------------ is the change real?
/**
 * Bright, isolated, unsaturated stars in the stacked image of the selected detector: the yardstick.
 * A star close to a much brighter target sits in that target's glow and would follow its changes,
 * so the fainter a star is compared with the target, the farther away it has to be.
 */
function findComparisons(targetFlux = 0) {
  const g = S.grid, n = g.n, img = S.deep, frames = usable(S.det);
  if (!img || frames.length < 6) return [];
  const noise = pct(frames.map(f => f.sig), 0.5);              // per-pixel noise of one exposure
  const edge = Math.ceil(34 / g.scale), peaks = [];
  for (let j = edge; j < n - edge; j++) for (let i = edge; i < n - edge; i++) {
    const v = img[j * n + i];
    if (!(v > 0)) continue;
    let top = true;
    for (let dj = -2; dj <= 2 && top; dj++) for (let di = -2; di <= 2; di++) {
      const u = img[(j + dj) * n + i + di];
      if (u !== u || u > v) { top = false; break; }          // masked pixels nearby: a saturated star, no use as a yardstick
    }
    if (!top) continue;
    // Bright enough to be measured to about 15% or better in a single exposure.
    const a = C.aperture(img, n, g.scale, i, j, noise);
    if (a && a.flux > 6.5 * a.err) peaks.push({ x: i, y: j, v: a.flux });
  }
  peaks.sort((a, b) => b.v - a.v);
  const eps = S.head?.epochs || [];
  // Never the catalogued target itself, nor whatever is circled at the moment.
  const mine = [...(S.track ? eps.map(e => trackPos((e[0] + e[1]) / 2)) : []), ...(S.sel && S.sel.x != null ? [[S.sel.x, S.sel.y]] : [])].filter(m => m[0] === m[0]);
  const crowd = 26 / g.scale;
  const clear = p => mine.every(m => {
    const d = Math.hypot(m[0] - p.x, m[1] - p.y) * g.scale;                       // arcseconds from the target
    return d >= 40 && p.v >= targetFlux * 0.006 * Math.pow(40 / d, 2.2);
  });
  return peaks.filter(p => clear(p) && !peaks.some(q => q !== p && q.v > 0.3 * p.v && Math.hypot(q.x - p.x, q.y - p.y) < crowd))
    .slice(0, 5).map(p => C.centroid(img, n, p.x, p.y, 2) || p);
}
const MIXED_CHANGE = () => G`<b>Its light is mixed with a brighter star’s.</b> The change seen here may be that star’s, so nothing is concluded about this spot.`;
const MIXED_MOVE = () => G`<b>Its light is mixed with a brighter star’s.</b> So whether this spot itself moves cannot be told here.`;
/**
 * Is the light in the ring mixed with that of a brighter star of the field (its glow, or a blend with one within
 * `close` arcseconds)? Then what that star does, or where its glow lies, would be told of the spot.
 */
function ringInGlow(close = 13) {
  const g = S.grid, p = S.sel?.follow ? S.track && S.stacks?.length ? trackPos(S.stacks[S.stacks.length >> 1].mjd) : null : S.sel?.x != null ? [S.sel.x, S.sel.y] : null;
  if (!p || !S.deep) return false;
  const noise = pct(usable(S.det).map(f => f.sig), 0.5), a = C.aperture(S.deep, g.n, g.scale, p[0], p[1], noise);
  if (!a) return false;          // its own core is missing: it is the bright one
  const me = { x: p[0], y: p[1], flux: a.flux }, field = C.fieldStars(S.deep, g.n, g.scale, noise, S.deepSig, 4);
  field.stars = field.stars.filter(b => Math.hypot(b.x - me.x, b.y - me.y) > 2);          // the spot itself
  return C.inGlow(me, field, g.scale) || field.stars.some(b => b.flux > me.flux && Math.hypot(b.x - me.x, b.y - me.y) * g.scale < close);
}
/**
 * How much did the circled spot change from visit to visit, and how much did ordinary stars in the
 * very same images change? If they stayed steady and the spot did not, the change is in the sky.
 */
function realityCheck(lc) {
  const el = $('lccheck'), eps = S.head?.epochs || [];
  const med = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  const perVisit = rows => {                                   // rows: [{mjd, ratio}] -> ratios per visit
    const by = new Map();
    for (const r of rows) { const k = gEpoch(r.mjd); if (!by.has(k)) by.set(k, []); by.get(k).push(r.ratio); }
    return by;
  };
  const tv = perVisit(lc.map(p => ({ mjd: p.x, ratio: p.y })));
  const visits = [...tv.keys()].filter(k => tv.get(k).length >= 5).sort((a, b) => a - b);
  if (!S.grid || visits.length < 2) { el.innerHTML = ''; S.find.change = null; renderFindings(); return null; }
  const base = med(tv.get(visits[0]));
  const target = visits.map(k => { const v = tv.get(k), m = med(v); return { k, n: v.length, rel: m / base, err: 1.4826 * med(v.map(x => Math.abs(x - m))) / Math.sqrt(v.length) / base }; });
  const mine = (S.pts || []).filter(p => p.det === S.det && !p.faulty);
  const sn = mine.length ? med(mine.map(p => Math.abs(p.flux) / p.err)) : 0;                    // how well one exposure measures the spot
  const relative = S.haloDets?.length > 0 && !S.haloAnchored;
  const flux = relative ? Infinity : mine.length ? med(mine.map(p => p.flux)) : 0;
  // the same measurement on comparison stars
  const g = S.grid, n = g.n, c = (n - 1) / 2, frames = usable(S.det), comps = [];
  for (const s of findComparisons(flux)) {
    const pts = [];
    for (const f of frames) {
      const a = C.aperture(f.data, n, g.scale, s.x, s.y, f.sig);
      if (a && a.flux > 0) pts.push({ lam: f.lam + f.lgx * (s.x - c) + f.lgy * (s.y - c), flux: a.flux, mjd: f.mjd });
    }
    if (pts.length < 0.6 * frames.length) continue;
    const ref = C.referenceSpectrum(pts), pv = perVisit(pts.map(p => ({ mjd: p.mjd, ratio: p.flux / ref(p.lam) })));
    if (!visits.every(k => (pv.get(k)?.length || 0) >= 3)) continue;
    const b = med(pv.get(visits[0]));
    comps.push(visits.map(k => med(pv.get(k)) / b));
  }
  // "within X%": the largest departure among the comparison stars (leaving out the single worst when there are four or more)
  const steadyAt = i => {
    if (comps.length < 2) return null;
    const d = comps.map(cs => Math.abs(cs[i] - 1)).sort((x, y) => y - x);
    return Math.max(0.01, comps.length >= 4 ? d[1] : d[0]);
  };
  const steady = comps.length >= 2 ? Math.max(...visits.slice(1).map((_, i) => steadyAt(i + 1))) : null;
  const biggest = target.slice(1).reduce((m, t) => (Math.abs(t.rel - 1) > Math.abs(m.rel - 1) ? t : m), target[1]);
  const change = Math.abs(biggest.rel - 1), sig = change / Math.max(Math.hypot(biggest.err, target[0].err), 1e-3);
  const pc = v => G`${Math.round(v * 100)}%`;
  const stars = Lang.N(comps.length, 'ordinary star');
  let verdict, word = 'none';
  if (sn < 5 && S.find.why !== 'bright') S.find.why = 'faint';
  if (sn < 5) verdict = G`The spot is too faint in D${S.det} to check for changes: one exposure measures it only to about ${pc(Math.min(1, 1 / Math.max(sn, 1)))}. Try a detector where it is brighter.`;
  else if (steady == null) verdict = relative
    ? G`A change of ${pc(change)} between visits. It cannot be checked against other stars here: next to a star this bright, every faint neighbour sits in its glow.`
    : G`A change of ${pc(change)} between visits. There are not enough ordinary stars in this small field to check it against.`;
  else if (change >= Math.max(3 * steady, 0.08) && sig >= 5) { word = 'real'; verdict = G`<b>The change is real.</b> The spot ${biggest.rel > 1 ? G`brightened` : G`faded`} by ${pc(change)} between visits in D${S.det}, while ${stars} in the same images stayed constant to within ${pc(steady)}.`; }
  else if (change >= Math.max(2 * steady, 0.04) && sig >= 3) { word = 'maybe'; verdict = G`Possibly changing: ${pc(change)} between visits in D${S.det}, against ${pc(steady)} for ${stars} in the same images. Worth a closer look.`; }
  else { word = 'steady'; verdict = G`<b>No significant change.</b> Between visits the spot differs by ${pc(change)} in D${S.det}; ${stars} in the same images differ by up to ${pc(steady)}.`; }
  if ((word === 'real' || word === 'maybe') && ringInGlow()) { word = 'mixed'; verdict = MIXED_CHANGE(); }
  const lvTop = Math.max(1, ...target.map(t => t.rel));
  const rows = visits.length <= 6 ? G`<table class="t"><thead><tr><th>${S.head.split ? G`Month` : G`Visit`}</th><th>This spot</th><th>Ordinary stars</th></tr></thead><tbody>${target.map((t, i) =>
    `<tr><td><i style="background:${C.EPOCH_COLORS[t.k % C.EPOCH_COLORS.length]}"></i>${C.fmtMonth((eps[t.k][0] + eps[t.k][1]) / 2)}</td><td class="lvl"><span aria-hidden="true"><i style="width:${(Math.min(1, t.rel / lvTop) * 100).toFixed(0)}%;background:${C.EPOCH_COLORS[t.k % C.EPOCH_COLORS.length]}"></i></span>${i ? `×${fx(t.rel, 2)}` : G`reference`}</td><td>${i ? (steadyAt(i) == null ? '–' : G`within ${pc(steadyAt(i))}`) : ''}</td></tr>`).join('')}</tbody></table>` : '';
  el.innerHTML = `${sn >= 5 ? rows : ''}<p class="hint verdict">${verdict}${steady != null && sn >= 5 ? G` The grey band in the plot is that steadiness.` : ''}</p>`;
  const spread = Math.max(...target.map(t => t.rel)) - Math.min(...target.map(t => t.rel));      // from the faintest visit to the brightest
  const bars = target.map(t => ({ v: t.rel, c: C.EPOCH_COLORS[t.k % C.EPOCH_COLORS.length], m: C.fmtMonth((eps[t.k][0] + eps[t.k][1]) / 2).replace(/\s*\d{2}(\d{2})$/, ' ’$1') }));
  S.find.change = sn < 5 ? null
    : word === 'real' ? { cls: 'found', html: G`<b>${biggest.rel > 1 ? G`Brightened` : G`Faded`} by ${pc(change)}</b> between visits in D${S.det}, while ${stars} nearby stayed within ${pc(steady)}.`,
      plain: biggest.rel > 1 ? G`<b>It got brighter.</b> Its light rose by ${pc(change)} between the visits, while the stars around it stayed steady.`
        : G`<b>It got fainter.</b> Its light dropped by ${pc(change)} between the visits, while the stars around it stayed steady.` }
    : word === 'maybe' ? { cls: 'unsure', html: G`<b>Possibly changing:</b> ${pc(change)} between visits in D${S.det}, against ${pc(steady)} for the stars nearby.`, plain: G`<b>It may be changing a little.</b> The difference is too small to be sure.` }
    : word === 'mixed' ? { cls: 'unsure', html: MIXED_CHANGE(), plain: MIXED_CHANGE(), mixed: true }
    : word === 'steady' ? { cls: 'none', html: G`<b>Brightness steady:</b> within ${pc(change)} between visits in D${S.det}, like the stars nearby.`, plain: G`<b>Its brightness did not change.</b> It is as steady as the stars around it.` }
    : spread >= 0.08 ? { cls: 'unsure', html: G`<b>Varies by ${pc(spread)}</b> from visit to visit in D${S.det}; there are no ordinary stars here to check it against.`, plain: G`<b>Its brightness differs from visit to visit.</b> There are no ordinary stars nearby to compare it with, so this is not certain.` } : null;
  if (S.find.change) S.find.change.viz = { bars, comps: comps.length, steady, real: word === 'real', change, up: biggest.rel > 1, det: S.det, sig };
  if (S.find.change && cardsOn()) {          // the results card says the verdict: under the plot only what the grey band is
    const v = el.querySelector('p.verdict');
    if (v) { if (steady != null && sn >= 5) v.textContent = G`The grey band in the plot: how much the ordinary stars in the same images change.`; else v.remove(); }
  }
  renderFindings();
  return { steady: sn >= 5 ? steady : null, comps: comps.length, word };
}

// ------------------------------------------------------------ every star in the field
/**
 * Check every measurable star of the field, in the selected detector, for the two things this
 * tool is about: did it move, and did its brightness change between visits? The yardstick is the
 * field itself: most stars do neither, so the typical star tells how well positions and
 * brightnesses repeat here. Flags are prompts to look, never findings.
 */
function scanField() {
  const g = S.grid, n = g.n, c = (n - 1) / 2, img = S.deep, frames = usable(S.det), stacks = S.stacks || [];
  if (!img || frames.length < 8 || stacks.length < 2) return null;
  const med = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  const noise = pct(frames.map(f => f.sig), 0.5), edge = Math.ceil(34 / g.scale);
  // every clear, unsaturated star
  const field = C.fieldStars(img, n, g.scale, noise, S.deepSig, edge), { stars } = field;
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) * g.scale;
  const usableStars = stars.filter(s =>
    !C.inGlow(s, field, g.scale)                                                                         // in the glow of a brighter star
    && !stars.some(b => b !== s && b.flux > 0.3 * s.flux && dist(s, b) < 13)                             // blended with a neighbour
    && !stars.some(b => b !== s && b.flux > s.flux && dist(s, b) < 25));                                 // a brighter star close enough to pull its position
  if (usableStars.length < 4) return { checked: usableStars.length, flags: [] };
  const eps = S.head.epochs;
  for (const s of usableStars) {
    const cen = C.centroid(img, n, s.x, s.y, 2); if (cen) { s.x = cen.x; s.y = cen.y; }
    // position in every visit, following it from visit to visit
    let last = [s.x, s.y]; s.pos = [];
    for (const st of stacks) {
      let m = C.locate(st.img, n, last[0], last[1], 3);
      if (m && !(m.peak > 4 * st.sig)) m = null;
      if (m) last = [m.x, m.y];
      s.pos.push(m ? { x: m.x, y: m.y, mjd: st.mjd, sn: m.peak / st.sig } : null);
    }
    const seen = s.pos.filter(Boolean);
    if (seen.length >= 2) {
      const a = seen[0], b = seen[seen.length - 1];
      s.real = lightMoved(stacks[s.pos.indexOf(a)], stacks[s.pos.lastIndexOf(b)], a, b);
      s.dE = -(b.x - a.x) * g.scale; s.dN = (b.y - a.y) * g.scale; s.shift = Math.hypot(s.dE, s.dN);
      s.fuzz = Math.hypot(8 / Math.max(4, a.sn), 8 / Math.max(4, b.sn)); s.years = Math.max((b.mjd - a.mjd) / 365.25, 0.05);
    }
    // brightness in every visit, relative to the star's own spectrum
    const pts = [];
    for (const f of frames) {
      const a = C.aperture(f.data, n, g.scale, s.x, s.y, f.sig);
      if (a && a.flux > 0) pts.push({ lam: f.lam + f.lgx * (s.x - c) + f.lgy * (s.y - c), flux: a.flux, err: a.err, mjd: f.mjd });
    }
    if (pts.length >= 0.6 * frames.length) {
      const ref = C.referenceSpectrum(pts), by = new Map();
      for (const p of pts) { const r = ref(p.lam); if (!(r > 0)) continue; const k = gEpoch(p.mjd); if (!by.has(k)) by.set(k, []); by.get(k).push(p.flux / r); }
      const vis = [...by.keys()].filter(k => by.get(k).length >= 5).sort((a, b) => a - b).map(k => { const v = by.get(k), m = med(v); return { k, m, e: 1.4826 * med(v.map(x => Math.abs(x - m))) / Math.sqrt(v.length) }; });
      if (vis.length >= 2) {
        let best = null;
        for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
          const ch = vis[j].m / vis[i].m - 1, sig = Math.abs(vis[j].m - vis[i].m) / Math.max(Math.hypot(vis[i].e, vis[j].e), 1e-4);
          if (!best || Math.abs(ch) > Math.abs(best.ch)) best = { ch, sig, from: vis[i].k, to: vis[j].k };
        }
        s.change = best;
      }
    }
  }
  // the field's own yardsticks: how the typical star behaves
  const shifts = usableStars.filter(s => s.shift != null).map(s => s.shift), changes = usableStars.filter(s => s.change).map(s => Math.abs(s.change.ch));
  const align = shifts.length >= 3 ? Math.max(0.3, 1.5 * med(shifts)) : 0.8, steady = changes.length >= 3 ? Math.max(0.01, 1.5 * med(changes)) : 0.05;
  const flags = [];
  const isOwn = s => !!S.track && eps.some(e => { const t = trackPos((e[0] + e[1]) / 2); return Math.hypot(t[0] - s.x, t[1] - s.y) < 4; });
  const ownSeen = usableStars.some(isOwn);
  for (const s of usableStars) {
    const own = isOwn(s);
    if (s.shift != null && s.real && s.shift > Math.max(3.5 * Math.hypot(align, s.fuzz), 2)) {
      flags.push({ s, own, kind: 'moved', text: G`Moved ${fx(s.shift, 1)}″ ${compass(s.dE, s.dN)}`, note: G`about ${fx((s.shift / s.years), 1)}″ per year` });
    } else if (s.change && Math.abs(s.change.ch) >= Math.max(0.15, 5 * steady) && s.change.sig >= 6) {
      const mon = k => C.fmtMonth((eps[k][0] + eps[k][1]) / 2);
      flags.push({ s, own, kind: 'changed', text: G`${s.change.ch > 0 ? G`Brightened` : G`Faded`} by ${Math.round(Math.abs(s.change.ch) * 100)}%`, note: G`between ${mon(s.change.from)} and ${mon(s.change.to)}` });
    }
  }
  return { checked: usableStars.length, flags, align, steady, ownSeen };
}
let scanKey = '', scanResult = null;
function renderScan() {
  const el = $('scan');
  if (!el) return;
  const D = S.dets[S.det];
  // (a followed body has other stars behind it in every exposure: there is no field of stars to check)
  const answer = v => { S.find.scan = v; renderFindings(); };          // its line among the answers at the top (renderFindings writes the box only when the words change)
  if (!S.grid || !D?.done || !S.stacks || S.stacks.length < 2 || followed()) { el.innerHTML = ''; scanResult = null; scanKey = ''; answer(null); return; }
  const key = `${S.gen}:${S.det}:${D.frames.length}:${[...S.off].join()}`;
  if (key !== scanKey) { scanKey = key; try { scanResult = scanField(); } catch (e) { console.error(e); scanResult = null; } }
  const r = scanResult;
  if (!r || r.checked < 4) { el.innerHTML = r ? G`<p class="hint">Too few clear stars in this field to check them against each other.</p>` : ''; answer(null); return; }
  // the object itself is measured in its own right (the results above): it is not one of the stars around it that stand out
  const others = r.flags.filter(f => !f.own), around = r.checked - (r.ownSeen ? 1 : 0), steadyN = around - others.length;
  const mid = others.length ? G`${steadyN} did not move or change, ${others.length} stand${others.length === 1 ? 's' : ''} out.` : G`none moved, none changed.`;
  const head = r.ownSeen
    ? G`<p class="hint verdict"><b>Every clear star around it, checked.</b> ${around} stars in D${S.det}: ${mid} Here, positions repeat to ${fx(r.align, 1)}″ and brightness to ${Math.round(r.steady * 100)}%.</p>`
    : G`<p class="hint verdict"><b>Every clear star in this field, checked.</b> ${around} stars in D${S.det}: ${mid} Here, positions repeat to ${fx(r.align, 1)}″ and brightness to ${Math.round(r.steady * 100)}%.</p>`;
  const list = others.length ? `<ul class="flags">${r.flags.map((f, i) => (f.own ? '' : `<li><button type="button" data-flag="${i}">${f.text}</button><span>${f.note}</span></li>`)).join('')}</ul>
    <p class="hint">${G`A flag is a reason to look, not a finding: check it in another detector and in the tools above.`}</p>` : '';
  el.innerHTML = head + list;
  answer(others.length ? { cls: 'unsure', html: G`<b>Something around it stands out.</b> The Data tab shows what.`, plain: T('story.flagged') }
    : { cls: 'none', html: G`<b>None of the ${around} clear stars around it moved or changed</b> between the visits.` });
  el.querySelectorAll('[data-flag]').forEach(b => { b.onclick = () => {
    const f = r.flags[+b.dataset.flag];
    S.sel = f.own ? { follow: true } : { x: f.s.x, y: f.s.y };
    if (S.mode === 'trail') { rebuild(); renderMovers(); }
    paint(); renderMeta(); renderMotion(); refreshPlots();
    $('sky').scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
  }; });
}

// ------------------------------------------------------------ side panels
function renderChips() {
  const el = $('examples'); el.innerHTML = '';
  for (const t of [...S.targets.filter(x => x.extra), ...tourTargets(), ...S.targets.filter(x => x.aside)]) {          // a link to the object's plain page (a search engine, a new tab); a plain press opens the object here
    const a = document.createElement('a'), file = OBJECT_FILES[t.slug];
    a.href = file ? (Lang.lang === 'en' ? '' : `${Lang.lang}/`) + file : `?target=${t.slug}`;
    a.textContent = nameOf(t);
    // A phone's opening names only what the tour does not visit, and says what it is (style.css: .intour hidden there,
    // .startkind shown there). The tour's stops are named in the tour.
    if (!t.extra) a.className = 'intour';
    else if (t.type) { const kind = document.createElement('span'); kind.className = 'startkind'; kind.textContent = ` · ${G(t.type)}`; a.appendChild(kind); }
    a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); openTarget(t); };
    el.appendChild(a);
  }
  // Suggestions on which the tool has been tried: nearby fast movers, brown dwarfs, a nebula, a galaxy.
  const en = Lang.lang === 'en';
  $('suggest').innerHTML = [...S.targets.map(nameOf), 'Proxima Centauri', 'Luhman 16', 'Wolf 359', ...(en ? ["Teegarden's Star", "Kapteyn's Star"] : []), 'NGC 7027', en ? 'Andromeda Galaxy' : 'M31', 'Ceres', '4 Vesta', '433 Eros',
    { tr: 'Uranüs', es: 'Urano', pl: 'Uran' }[Lang.lang] || 'Uranus', '2P/Encke']
    .map(n => `<option value="${n.replace(/"/g, '&quot;')}">`).join('');
}
const openTarget = t => go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, ...(t.view || { mode: 'epochs' }) });
// the map's button to the picture studio takes along what the map shows now
$('studiobtn').onclick = e => { try { const [ra, dec] = Sky.center(); e.currentTarget.href = `studio.html?ra=${ra.toFixed(5)}&dec=${dec.toFixed(5)}&fov=${Math.min(60, Sky.fov()).toFixed(2)}`; } catch { /* the plain link will do */ } };
$('heroshot').onclick = () => {          // the front page's picture: Barnard's Star over 26 years, opened in the Years view
  const t = S.targets.find(x => x.slug === 'barnard');
  if (t) go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, det: t.view?.det || 5, mode: 'years' });
  else location.search = '?target=barnard&mode=years';          // pressed before the list of objects has arrived
};

// ------------------------------------------------------------ the simple card, or every measurement
// A press on the map opens a simple card first: what it is and where, the loop of SPHEREx's visits, the answers a line
// each, and one button to all the rest. Testers found the full panel too much at first sight. "All measurements" holds
// for the object on show only: the next object opens as the simple card again (kept for good, one look into the full panel
// kept a visitor there for ever). The tour, the walk through the panel, embedded pages, passing bodies and the asteroid
// hunt (whose steps use the controls) and a link that asks for a particular way of comparing show the full panel.
let panelFull = false, fullFromLink = false;
// The layer the visitor last chose, Story or Data, opens the next object too: a researcher is not sent back to the story
// at every star (27 Nov 2026). In this browser only.
function wantsData() { try { return localStorage.getItem('chrono-layer') === 'data'; } catch { return false; } }
function keepLayer(v) { try { localStorage.setItem('chrono-layer', v); } catch { /* private mode: the story each time */ } }
try { localStorage.removeItem('chrono-panel-full'); } catch { /* private mode */ }          // what the first version kept on the device
const simpleCard = () => !panelFull && !(S.target?.body || S.track?.body);
// The simple card leaves the map more room (style.css, .app.simplecard): on a phone the map is a low strip, so that the
// pictures come onto the first screen; on a desk the card is a narrow panel beside a wide map, and "All measurements"
// widens it. The map is told when the card beside it changes, like any other change of its size. (A phone held
// sideways keeps its two columns as they are.)
const cardFlips = () => $('app').classList.contains('simplecard') !== simpleCard();
const syncCard = () => { $('app').classList.toggle('simplecard', simpleCard()); $('app').classList.toggle('datacard', !simpleCard() && !(S.target?.body || S.track?.body)); };
function applyPanelMode() {
  $('panel').classList.toggle('simple', simpleCard());
  if (cardFlips()) { if ($('app').dataset.panel === 'open' && !isSide() && tourIdx < 0 && Sky.isReady()) Sky.reshape(syncCard); else syncCard(); }
  $('loopline').hidden = S.mode !== 'epochs';
  restSay();
}
function setPanelFull(on) {
  panelFull = on;
  if (on) loadTheRest();          // the simple card held the other detectors back until now
  renderAbout(); renderFindings();
  requestAnimationFrame(() => { specPlot.draw(); lcPlot.draw(); });          // the plots were drawn while hidden, at no size
}
/** Back to the simple card, from the top of the whole panel or from the button that stays at the bottom. */
function toSimple() {
  keepLayer('story');
  setPanelFull(false);
  const how = calmMotion() ? 'auto' : 'smooth';
  $('panel').scrollTo({ top: 0, behavior: how });
  if ($('panel').getBoundingClientRect().top < 0) $('panel').scrollIntoView({ behavior: how, block: 'start' });          // a phone: the page itself scrolls
  simpleFloat();
}
$('simplebtn2').onclick = toSimple;
/** The bottom button shows once the one at the top is out of sight: above the panel's top, or under a map that stays at the top. */
function simpleFloat() {
  const f = $('simplefloat'), top = $('viewtabs'); if (!f) return;
  let on = !!top && !simpleCard() && $('app').dataset.panel === 'open';
  if (on) {
    const r = top.getBoundingClientRect(), ms = document.querySelector('.mapstage'), stuck = ms && /sticky|fixed/.test(getComputedStyle(ms).position) ? ms.getBoundingClientRect().bottom : 0;
    on = r.bottom < Math.max(0, $('panel').getBoundingClientRect().top, stuck) + 2;
  }
  if (f.hidden === on) f.hidden = !on;
}
document.addEventListener('scroll', simpleFloat, { capture: true, passive: true });
$('fullbtn').onclick = () => {
  setPanelFull(true);
  requestAnimationFrame(() => $('modes').scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'start' }));
};

function openPanel() {
  if ($('app').dataset.panel === 'open') return;
  $('app').dataset.panel = 'open'; $('welcome').hidden = true;
  if (Sky.isReady()) Sky.resize();
  requestAnimationFrame(() => { paint(); specPlot.draw(); lcPlot.draw(); });
}
function closePanel() {
  coachEnd();
  S.abort?.abort(); S.gen++; stop();
  const shut = () => { $('app').dataset.panel = 'closed'; if (Sky.isReady()) { Sky.clearMark(); Sky.resize(); if (Sky.fov() < 9) romanNear(); } if (guideLater && !rguide.on && tourIdx < 0) guideNow(); };
  if (Sky.isReady()) Sky.reshape(shut); else shut();
  history.replaceState(history.state, '', location.pathname);          // the step's own mark stays (see the phone's Back button)
  document.title = HOME_TITLE;
}
/** The page's own title, in the language in use. */
const HOME_TITLE = (location.pathname.match(/\/(tr|es|de|fr|pl)\/(index\.html)?$/)?.[1] || 'en') === Lang.lang ? document.title : `ChronosphereX · ${T('hero.map')}`;

/** Find out what the selected spot is, then look for an encyclopedia card. */
/** Where the catalogued star of this field stands today, [ra, dec], or null: a star pressed on the map is not exactly in the middle of its field. */
function starToday() {
  const k = S.track;
  return !S.target && k && !k.eph && !k.body && k.ra2000 != null ? C.propagate({ ra: k.ra2000, dec: k.dec2000, pmra: k.pmra, pmdec: k.pmdec }, 2000, yearNow()) : null;
}
/** The middle of a new field of the same thing: the star, when its field was opened beside it. */
const middle = () => { const st = starToday(); return st && sepArcsec(S.ra, S.dec, ...st) > 8 ? st : [S.ra, S.dec]; };
/** The field on the map, with the ring and the name on the star itself. */
const markHere = name => Sky.mark(S.ra, S.dec, S.size, name, starToday() || pressedStar());
/**
 * The catalogue has said which star was pressed after its field had been opened without a name (openAt): the ring goes to
 * it and follows it, unless the visitor has picked another star meanwhile. A star too near the edge to be measured in
 * this field gets a field of its own (false: that one is loading now).
 */
function takeStar(b) {
  const free = !S.sel || S.sel === S.autoSel;
  if (free && farOff([b.ra, b.dec])) {
    go({ ra: b.ra, dec: b.dec, size: S.size, track: b, info: b, keepZoom: true, same: true, ...(S.detPicked ? { det: S.det } : {}) });
    return false;
  }
  S.info = b; S.track = b; S.press = null; S.aim = 0;
  if (S.years?.src !== 'built' && builtNear()) S.years = null;          // its images of every half year instead of the sky maps shown for a spot
  S.again = () => go({ ra: S.ra, dec: S.dec, size: S.size, track: b, info: b, det: S.det, mode: S.mode, fly: false });
  if (free) S.sel = null;
  if (Sky.isReady()) markHere(b.name);
  if (S.grid) { rebuild(); refreshPlots(); }
  syncUrl();
  if (free && S.rest === 'later') { const gen = S.gen; lookFar(gen).then(() => { if (gen === S.gen) { renderFindings(); restSay(); } }).catch(e => loadFailed(e, gen)); }          // go() had asked before there was a name
  return true;
}
/** Too far from the middle of the field to be measured well in it. */
const farOff = at => sepArcsec(S.ra, S.dec, ...at) > S.size * 60 * 0.3;
/** The catalogue has nothing where the map was pressed: the ring belongs where the finger was, not on a brighter star beside it. */
function takeSpot() {
  const moved = S.sel && S.sel === S.autoSel && S.sel.meant;
  S.press = null; S.aim = 0;
  if (moved) { S.sel = null; if (Sky.isReady()) markHere(''); if (S.grid) { rebuild(); refreshPlots(); } }
  syncUrl();
}
async function loadInfo(gen) {
  try {
    if (!S.info) {
      const press = S.press, at = starToday() || [S.ra, S.dec];          // a press is looked up as widely as the finger was wide
      const found = await (press ? press.asked ||= Info.identifyFull(press.ra, press.dec, press.r, press.aim, true) : Info.identifyFull(at[0], at[1], 10, 6)).catch(() => null);      // within one SPHEREx pixel, the brightest object is the one whose light is seen
      if (press && !found) press.asked = null;          // asked anew with the next field
      if (gen !== S.gen) return;
      if (!found) { S.infoState = 'failed'; renderAbout(); return; }          // the catalogue did not answer
      S.moved = found.moved;
      if (press && found.best) { if (!takeStar(found.best)) return; }
      else { S.info = found.best; if (press) takeSpot(); }
      if (S.info?.src && S.track?.name && S.info.name === S.info.mainId) S.info.name = S.track.name;          // the star catalogues know only a number: the name the link or the search came with stays
      if (S.info && S.called) S.info.name = S.called;          // picked by this name: it keeps it (the catalogue calls Polaris "North Star")
      if (S.info && !S.target && Sky.isReady()) markHere(S.info.name);      // now the marker can carry its name
    }
    S.infoState = 'done'; renderAbout();
    if (S.target && 'info' in S.target) { S.wiki = S.target.wikiCard || null; renderAbout(); localWiki(gen); return; }      // baked in: no look-up needed
    const titles = [];
    if (S.target?.wiki) titles.push(S.target.wiki);
    if (S.info?.wiki) titles.push(...S.info.wiki);          // a body of the solar system opened by name
    else if (S.info?.oid != null) {
      const ids = await Info.aliases(S.info.oid);
      if (gen !== S.gen) return;
      const common = Info.commonName(ids);          // "Kapteyn's Star" reads better than "HD 33793"
      if (common && !S.target && !S.called) { S.info.name = common; renderAbout(); if (Sky.isReady()) markHere(common); }
      titles.push(...Info.wikiTitles([S.info.mainId, ...ids]));
    }
    if (gen !== S.gen || !titles.length) return;
    S.wiki = await Info.wikipedia(titles);
    if (gen === S.gen && S.wiki) { renderAbout(); localWiki(gen); }
  } catch { S.infoState = 'done'; if (gen === S.gen) renderAbout(); }
}
/** In another language than English: the encyclopedia card from that language's Wikipedia, when it has the article. */
function localWiki(gen) {
  const card = S.wiki;
  if (Lang.locale === 'en' || !card || card.lang) return;
  Info.wikipediaIn(Lang.locale, card).then(c => { if (c && gen === S.gen && S.wiki === card) { S.wiki = c; renderAbout(); } });
}

/** Light-years from a parallax in milliarcseconds, rounded to what the measurement supports. */
function fmtDistance(plx, err) {
  const ly = 3261.5638 / plx, rel = err != null ? err / plx : 0.01;
  const v = Number(ly.toPrecision(rel < 0.003 ? 3 : 2));
  return G`${rel < 0.003 ? '' : G`about `}${NUM2.format(v)} light-years`;
}

/** A famous object opened by its place (not through the search) gets the name the search gives it in the page's language
 *  (topics.js): "Andromeda Galaksisi", not the catalogue's "Andromeda Galaxy" (28 Nov 2026). Within 20″ only. */
function topicOf(ra, dec, called) {
  if (!(ra === ra && dec === dec) || !called) return null;
  for (const it of Object.values(Topics.ITEMS)) {
    const sk = it.do?.sky;
    // the same place and the same object: a star in the middle of a nebula keeps its own name
    if (sk && it.name && sepArcsec(ra, dec, sk[0], sk[1]) < 20 && (typeof it.name === 'string' ? [it.name] : Object.values(it.name)).some(n => Topics.fold(n) === Topics.fold(called))) return it;          // its name in any of the six languages: a search carries the one typed
  }
  return null;
}
const topicName = (ra, dec, called) => { const it = topicOf(ra, dec, called); return it ? Topics.say(it.name, Lang.lang) || null : null; };
// A place opened from a topic: what that kind of thing is (the sentences of the catalogue's kinds where one fits)
// (the catalogue's kind of thing each topic is, for its sentence; the middle of the Milky Way and its companions have their own)
const TOPIC_CODE = { smbh: 'BH', spiral: 'G', starburst: 'G', elliptical: 'G', dwarf: 'G', radio: 'AGN', quasar: 'QSO', binary: 'HXB', forming: 'HII', dark: 'HII', snr: 'SNR', pn: 'PN', open: 'OpC', globular: 'GlC' };
const topicSay = kind => kind === 'centre' ? G`The middle of our galaxy, about 26,000 light-years away. Dust hides it from the eye; infrared light gets through.`
  : kind === 'dwarf' ? G`A small galaxy, a companion of our Milky Way.` : TOPIC_CODE[kind] ? Info.gloss(TOPIC_CODE[kind]) : '';
function renderAbout() {
  const t = S.target, k = S.track, i = S.info, el = $('about');
  applyPanelMode();
  const top = !t && i ? topicOf(i.ra, i.dec, i.name) : null;          // opened from a topic: its name, its kind, its sentence
  const name = t ? nameOf(t) : top ? Topics.say(top.name, Lang.lang) || i.name : i ? i.name : k?.name ? k.name : S.infoState === 'failed' || S.infoState === 'loading' ? G`This spot` : G`Uncatalogued spot`;
  document.title = `${name} · ChronosphereX`;          // the tab, the history and a bookmark say which object this is
  const sp = t?.sp || i?.sptype;
  const spHtml = sp ? G` · spectral type <span class="asis">${esc(sp)}</span>` : '';
  const kind = t?.type ? `${esc(G(t.type))}${spHtml}` : top ? esc(Topics.kindWord(top.kind, Lang.lang)) : i ? `${esc(G(i.type))}${spHtml}`
    : S.infoState === 'loading' ? G`Identifying…` : S.infoState === 'failed' ? G`Not identified` : S.moved ? G`The star that was here has moved on` : G`Nothing catalogued at this spot`;
  // A star that catalogues list here, at its year-2000 place, but that has moved on since.
  const mv = !t && !i ? S.moved : null, mvPm = mv ? Math.hypot(mv.pmra, mv.pmdec) / 1000 : 0;
  const gloss = t ? G((simpleCard() && PLAIN_BLURB[t.slug]) || t.blurb)
    : top ? [topicSay(top.kind),          // then what is measured in the middle, unless it is the same kind of thing (the Pleiades: an open cluster)
      i.type && !(TOPIC_CODE[top.kind] && Info.gloss(i.otype, i.sptype) === Info.gloss(TOPIC_CODE[top.kind])) ? G`Measured in the middle of the field: ${G(i.type)}.` : ''].filter(Boolean).join(' ')
    : i ? i.gloss || (k?.body ? T('body.say') : Info.gloss(i.otype, i.sptype))
    : mv ? G`${mv.name} was at this spot in the year 2000, which is where catalogues still list it. It moves ${fx(mvPm, 1)}″ a year and is now ${fx((mv.dist / 60), 1)}′ away.`
      : S.infoState === 'failed' ? G`The catalogue that names objects could not be reached just now, so this spot is not identified.`
        : S.infoState === 'done' ? G`No catalogue lists an object exactly here. SPHEREx still has images of this patch: what do you see?` : '';
  const facts = [];
  const fact = (label, value, small, title) => facts.push(`<div${title ? ` title="${esc(title)}"` : ''}><dt>${label}</dt><dd>${value}${small ? `<small>${small}</small>` : ''}</dd></div>`);

  // Motion on the sky. Curated values first, then what the look-up returned.
  const pmSrc = t?.pm || (i && i.pmra != null ? i : k && k.pmra != null ? k : null);
  const pm = pmSrc ? Math.hypot(pmSrc.pmra, pmSrc.pmdec) / 1000 : 0;          // arcseconds per year
  const fast = pm > 0.2;
  const body = t?.body || k?.body;
  const led = !!(body?.visits && t?.follow);
  if (led) {
    // A body that is followed: when SPHEREx had it in view, and the two dates of its passage that are asked about most.
    const b = body, on = mjd => C.fmtRange(mjd, mjd);
    fact(G`Seen by SPHEREx`, b.visits.map(v => C.fmtRange(v.t0, v.t1)).join('<br>'), b.visits.map(v => nExp(v.exposures)).join(' + '), G`The days on which SPHEREx had it in view`);
    if (b.peri) fact(G`Closest to the Sun`, on(b.peri.mjd), G`${fx(b.peri.au, 2)} au; 1 au is the distance from the Earth to the Sun`, G`From ${b.source}`);
    if (b.near) fact(G`Closest to Earth`, on(b.near.mjd), G`${fx(b.near.au, 2)} au`, G`From ${b.source}`);
  } else if (body) {
    // A body of the solar system has no place of its own in the sky: what is told is when it was here, and where it was then.
    const b = body;
    fact(G`Crossed this field`, span(b.from, b.to), G`${arc(b.moved)} across the sky`, G`The days on which it was inside these images, and how far it moved meanwhile`);
    if (b.mag === b.mag) fact(G`Brightness`, G`magnitude ${fx(b.mag, 1)}`, G`one SPHEREx exposure reaches about 19`, G`How bright it looked on those days, from ${b.source}`);
    fact(G`Distance`, G`${fx(b.sun, 1)} au from the Sun`, G`${fx(b.earth, 1)} au from Earth; 1 au is the distance from the Earth to the Sun`, G`On those days, from ${b.source}`);
  } else {
  const [ra, dec] = starToday() || [S.ra, S.dec], [sra, sdec] = C.fmtSex(ra, dec).split(' ');
  fact(fast ? G`Position today` : G`Position`, `${sra}<br>${sdec}`,
    fast ? G`${fx(pm * (yearNow() - 2000), 0)}″ from its year-2000 place` : `${ra.toFixed(5)}°, ${dec >= 0 ? '+' : ''}${dec.toFixed(5)}°`,
    fast ? G`Catalogues list where a star was in the year 2000. This one has moved since; the position shown is for today.` : G`Right ascension and declination (ICRS)`);
  if (pmSrc) {
    fact(G`Moves across the sky`, G`${fx(pm, pm < 0.1 ? 3 : 2)}″ per year`,
      `${pm >= 0.3 ? G`${fx((pm / 6.15), 2)} SPHEREx pixels a year` : pm > 0.003 ? G`one SPHEREx pixel in ${NUM.format(Math.round(6.15 / pm))} years` : G`too slow to see here`} · ${esc(pmSrc.src || 'SIMBAD')}`,
      G`Proper motion${pmSrc.src ? `, ${pmSrc.src}` : G`, from SIMBAD`}`);
  }
  // Distance: only from a parallax measured to better than 20%.
  const plx = t?.dist?.plx ?? i?.plx ?? k?.plx, plxErr = t?.dist?.err ?? (i?.plx != null ? i.plxErr : null);
  if (plx > 0 && (plxErr != null ? plx / plxErr >= 5 : plx > 5)) {
    fact(G`Distance`, fmtDistance(plx, plxErr), G(t?.dist?.src || 'from its parallax'),
      G`Parallax ${plx} ${plxErr != null ? `± ${plxErr} ` : ''}milliarcseconds`);
  }
  if (i?.redshift > 0.002) fact(G`Redshift`, fx(i.redshift, 4), G`its light is stretched by the expanding universe`);
  }
  if (S.head && !led) {
    const eps = S.head.epochs, split = !!S.head.split;
    fact(G`SPHEREx has`, `${S.head.estimated ? G`about ` : ''}${nExp(S.head.total)}`,
      G`${Lang.N(eps.length, split ? 'time slice' : 'visit')}, ${C.fmtMonth(eps[0]?.[0] ?? 0)} to ${C.fmtMonth(eps.at(-1)?.[1] ?? 0)}`);
  }
  const w = S.wiki;
  // The encyclopedia's picture sits in the header only when it is a photograph (see isPhoto).
  const thumb = w?.thumb ? `<a class="thumb" href="${esc(w.url)}" target="_blank" rel="noopener" title="Wikipedia: ${esc(w.title)}"${photos.get(w.thumb) === true ? '' : ' hidden'}><img src="${esc(w.thumb)}" alt="${G`${esc(w.title)}, image from Wikipedia`}"></a>` : '';
  const links = [...(w ? [{ label: 'Wikipedia', title: G`Encyclopedia article: ${w.title}`, url: w.url }] : []), ...(t?.links || []).map(l => ({ ...l, title: G(l.title) })), ...(body ? (body.kind === 'planet' ? [] : Info.bodyLinks(body.number || body.id || t?.label)) : Info.externalLinks(...(starToday() || [S.ra, S.dec]), i))]
    .map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.title)}">${l.label}</a>`).join('');
  // The story first: under the name come what to look for and the pictures. Where it is, how far, how many exposures and
  // the links to other catalogues are one press away, folded under the name.
  const open = factsShown();
  // The simple card: a name that is only a catalogue number gives way to what the thing is, the number said in words below.
  // Where in the sky: the constellation, for anything that keeps its place (not a body of the solar system).
  const simple = simpleCard(), con = body ? '' : Names.constellation(S.ra, S.dec, Lang.lang);
  const coded = !t && !top && !!i && !S.wiki && /[[\]]|\d{3,}/.test(name);
  const plain = simple && coded;
  const kindShort = simple && top ? kind : simple && (t?.type || i) ? esc(G(t?.type || i.type).replace(/\s*\([^)]*\)\s*$/, '')) : kind;          // the simple card leaves the spectral type and labels like (Mira variable) to the facts
  const kindLine = plain ? (con ? esc(T('panel.inCon', { c: con })) : kind) : `${kindShort}${con ? ` · ${esc(T('panel.inCon', { c: con }))}` : ''}`;
  const head = plain ? G(i.type) : name;
  const say = plain ? [gloss && gloss.length > 40 ? gloss : '', T('panel.noname', { id: name })].filter(Boolean).join(' ') : gloss;
  el.innerHTML = `<div class="toprow">
      <div class="idblock"><p class="kind">${kindLine}</p><h1>${esc(head)}</h1>${say ? `<p class="gloss">${esc(say)}${/^(Mars|Jupiter|Saturn)$/.test(k?.body?.name) ? ` <a href="tonight.html#planets">${esc(T('note.tonightLink'))}</a>` : ''}</p>` : ''}${mv ? G`<p class="gomoved"><button type="button" class="cta" id="gomoved">Go to where it is now</button></p>` : ''}</div>
      ${thumb}<div class="headbtns"><button type="button" class="close" id="closepanel" title="${G`Close and return to the map`}" aria-label="${G`Close`}">×</button>
        <button type="button" class="roundbtn ic ic-facts factsbtn" id="factsbtn" lang="${Lang.lang}" aria-expanded="${open}" aria-controls="factsbody" title="${esc(T('panel.facts'))}" aria-label="${esc(T('panel.facts'))}"></button>
        ${S.embed ? '' : `<button type="button" class="roundbtn ic ic-howread howto" id="howto" lang="${Lang.lang}" title="${esc(T('coach.openTitle'))}" aria-label="${esc(T('coach.open'))}"></button>`}</div>
    </div>
    ${S.embed || body ? '' : `<div class="viewtabs" id="viewtabs" role="tablist" lang="${Lang.lang}"><button type="button" role="tab" class="ic ic-summary" id="tabsum" aria-selected="${simple}">${esc(T('panel.tabSummary'))}</button><button type="button" role="tab" class="ic ic-chart" id="taball" aria-selected="${!simple}">${esc(T('panel.tabAll'))}<small class="tabcost" id="tabcost" hidden></small></button></div>`}
    <div class="factsrow">
      <div class="factsbody" id="factsbody"${open ? '' : ' hidden'}>
        <dl class="facts">${facts.join('')}</dl>
        <div class="links"><span>${G`Check it in`}</span>${links}</div>
      </div>
    </div>`;
  $('closepanel').onclick = closePanel;
  $('factsbtn').onclick = () => { S.factsOpen = !factsShown(); S.factsCoach = false; showFacts(); };
  if ($('howto')) $('howto').onclick = () => coachGo(0);
  if ($('tabsum')) { $('tabsum').onclick = () => { if (!simpleCard()) toSimple(); }; $('taball').onclick = () => { keepLayer('data'); if (simpleCard()) $('fullbtn').onclick(); }; }
  restSay(); simpleFloat();
  if (mv) $('gomoved').onclick = () => {
    const preset = S.targets.find(x => !x.follow && sepArcsec(mv.ra, mv.dec, x.ra, x.dec) < 20);
    if (preset && fovPick() === preset.size) openTarget(preset);
    else go({ ra: mv.ra, dec: mv.dec, size: fovPick(), track: mv, info: mv });
  };
  if (w?.thumb && !photos.has(w.thumb)) isPhoto(w.thumb).then(() => { if (S.wiki?.thumb === w.thumb) { renderAbout(); } });
  renderLook(); renderWiki(); renderMotion();
}
/** The facts under the name are on show when the visitor opened them, and while the walk through the panel speaks of them. */
const factsShown = () => !!(S.factsOpen || S.factsCoach);
function showFacts() {
  const b = $('factsbtn');
  if (!b) return;
  b.setAttribute('aria-expanded', factsShown()); $('factsbody').hidden = !factsShown();
}
/**
 * Is this picture a photograph, or a chart on a white page? Many star articles lead with a
 * constellation map or a plot; shrunk into the header those read as a blank white square, so the
 * header shows photographs only. The article's card further down shows either kind, uncropped.
 */
const photos = new Map();          // picture address -> true (photograph) | false (chart) | null (it did not load)
function isPhoto(url) {
  return new Promise(done => {
    const im = new Image(), say = v => { photos.set(url, v); done(v); };
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 16;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 16, 16);
        const d = g.getImageData(0, 0, 16, 16).data; let paper = 0;
        for (let k = 0; k < d.length; k += 4) if (d[k + 3] < 60 || 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2] > 205) paper++;
        say(paper < 0.4 * 256);
      } catch { say(false); }
    };
    im.onerror = () => say(null);          // not to be had (no connection): no picture at all
    im.src = url;
  });
}
/** Guidance for the showcase objects. The guided tour says the same thing in its own card. */
// The showcase objects in the simple card: what they are and what the loop shows, without the parts of the full panel.
const PLAIN_BLURB = {
  barnard: 'The star whose place in our sky changes fastest. It is one of the Sun’s nearest neighbours, about 6 light-years away.',
  epsindib: 'Two brown dwarfs, bodies too big to be planets and too small to shine like stars. Together they circle a nearby star.',
  wise0855: 'The coldest brown dwarf known, a body between a planet and a star, only 7.4 light-years away.',
};
const PLAIN_LOOK = {
  bh3: 'The star in the ring looks like any other here. Its swing is over a hundred times smaller than one pixel of this picture.',
  barnard: 'The pictures loop through SPHEREx’s three visits. Watch the star in the ring. Each time it hops a little north along the dotted line, while the stars around it stay put.',
  epsindib: 'The bright star to the west is Epsilon Indi A, the star these two brown dwarfs circle. Watch the dot in the ring slide a little to the south-east from one visit to the next.',
  wise0855: 'The pictures step from the shorter to the longer wavelengths of infrared light. In the first ones the ring is almost empty. In the last ones a dot appears in it. That dot is WISE 0855, so cold that it only shows at the longest wavelengths.',
  rwaur: 'The pictures loop through SPHEREx’s visits. In this light the star lost almost half its brightness within a year, while the stars around it stayed the same.',
  rdra: 'Each picture covers about a month. Watch the star brighten and fade. It was brightest in July 2025, about half as bright that autumn, and it is climbing again in the latest pictures.',
};
/** In the simple card the words on what to look for describe SPHEREx's own pictures. While the pictures of the years play
 *  they give way to the words under those, and the way back to SPHEREx's pictures stands where the way to the years stood. */
function lookFits() {
  const box = $('lookbox'), years = S.mode === 'years';
  const plain = box.querySelector('.look.plain'), go = box.querySelector('.yearsgo:not(.yearsback)'), back = box.querySelector('.yearsback');
  if (plain) plain.hidden = years;
  if (go) go.hidden = years;
  if (back) back.hidden = !(years && simpleCard());
  box.hidden = ![...box.children].some(x => !x.hidden);
  leadState();
}
function renderLook() {
  const t = S.target, b = S.track?.body, on = tourIdx < 0 && !S.embed;
  const plain = !!(t && simpleCard() && PLAIN_LOOK[t.slug]);
  const look = plain ? G(PLAIN_LOOK[t.slug]) : t?.look ? G(t.look) : b ? G`Each image is one stop of the telescope, in time order. The stars stay where they are; the dot in the ring moves along the dotted line, the path its orbit gives. Under the images, the tool's own search for moving dots reports what it found without being told where to look.`
    + (b.mag > 21 ? ` ${G`Its expected brightness, magnitude ${fx(b.mag, 1)}, is far fainter than one SPHEREx exposure reaches (about 19): the ring shows where it is, but no dot is to be expected.`}`
      : b.kind === 'comet' && !(b.mag === b.mag) ? ` ${G`How bright a comet is cannot be told from its orbit alone: if no dot travels along the line, it was too faint for SPHEREx then.`}` : '') : '';
  // a body opened by name: the other times SPHEREx had it in view are one press away
  const times = b?.visits?.length > 1 ? `<p class="look visits"><b>${G`SPHEREx had it in view at these times`}</b>${b.visits.map(v =>
    `<button type="button" data-at="${v.mjd.toFixed(2)}" aria-pressed="${v.mjd >= b.from - 0.01 && v.mjd <= b.to + 0.01}" title="${esc(G`Stops of the telescope with it in one field: ${v.stops}`)}">${span(v.t0, v.t1).replace(/, .*/, '')}</button>`).join('')}</p>` : '';
  // a showcase star with images of a quarter of a century built for it: one press to watch them
  const Y = t && isPreset() && S.yearsIdx?.[t.slug], years = Y ? Math.round((Y.span[1] - Y.span[0]) / 365.25) : 0;
  const invite = Y ? `<p class="look yearsgo"${S.mode === 'years' ? ' hidden' : ''}><button type="button" data-years>${esc(T('years.watch', { a: yearsSpan()[0], b: yearsSpan()[1] }))}</button></p><p class="look yearsgo yearsback" hidden><button type="button" data-back>${G`Watch SPHEREx’s own pictures`}</button></p>` : '';
  $('lookbox').innerHTML = on && look ? `<p class="look${plain ? ' plain' : ''}"><b>${G`What to look for`}</b>${esc(look)}</p>${times}${invite}`
    : on && !t && !b && sepArcsec(S.ra, S.dec, ...CENTRE) < 90 ? `<p class="look yearsgo"><button type="button" data-dust>${esc(T('dust.ask'))}</button></p>` : '';          // the centre of the galaxy: the dust curtain
  // one of the places where Roman's picture is behind the map's
  const place = on && !t && !b && !look && !$('lookbox').firstChild ? closerHere(S.ra, S.dec) : null;
  if (place) $('lookbox').innerHTML = `<p class="look yearsgo"><button type="button" data-closer>${esc(T('closer.btn'))}</button></p>`;
  $('lookbox').querySelector('[data-closer]')?.addEventListener('click', () => closerOpen(place, () => $('lookbox').querySelector('[data-closer]')?.focus({ preventScroll: true })));
  if (on && !closer.length) closerLoad().then(() => { if (closer.length && $('app').dataset.panel === 'open' && closerHere(S.ra, S.dec)) renderLook(); });
  $('lookbox').querySelector('[data-dust]')?.addEventListener('click', () => dustOpen(T('dust.place'), () => $('lookbox').querySelector('[data-dust]')?.focus({ preventScroll: true })));
  $('panel').classList.toggle('haslook', !!(on && look));          // where the card is one column, these words stand in for the general line under the pictures
  $('lookbox').querySelectorAll('[data-at]').forEach(x => { x.onclick = () => openBody(b.query, +x.dataset.at); });
  $('lookbox').querySelector('[data-years]')?.addEventListener('click', () => {
    S.mode = 'years'; S.wantPlay = !calmMotion(); renderModes(); rebuild(); syncUrl(); maybeAutoplay();
    $('sky').scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
  });
  // and the way back from the years to the object's usual view (the simple card has no other: its view buttons are in the full panel)
  $('lookbox').querySelector('[data-back]')?.addEventListener('click', () => {
    stop(); S.mode = MODES[t.view?.mode] ? t.view.mode : 'epochs'; S.seq = []; S.idx = 0; S.wantPlay = !calmMotion(); renderModes(); rebuild(); syncUrl(); maybeAutoplay();
  });
  lookFits();
  renderFindings();          // the tour's start and end come by here: the game gives way to the plain list and back
}
function renderWiki() {
  const w = S.wiki, i = S.info, el = $('wikibox');
  // the catalogue's brightness: a box per band, each saying which light it is (V the eye's, J and K infrared)
  const BAND = { V: G`visible light`, J: G`infrared ${`${fx(1.2, 1)} µm`}`, K: G`infrared ${`${fx(2.2, 1)} µm`}` };
  const mags = i ? ['V', 'J', 'K'].filter(b => i.mags?.[b] != null).map(b => `<span class="mag"><b>${fx(+i.mags[b], 1)} <em>${b}</em></b><i>${esc(BAND[b])}</i></span>`) : [];
  // what else is catalogued at the spot, grouped by kind, names in order; a shared start said once (Barnard's Star b, c, d, e)
  const groups = new Map();
  for (const o of i?.others || []) { const k = G(o.type) || o.type; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o.name); }
  const namesOf = names => {
    names = [...names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const cut = names.length > 1 ? names[0].lastIndexOf(' ') : -1, pre = cut > 0 ? names[0].slice(0, cut + 1) : '';
    return pre && names.every(n => n.startsWith(pre) && !n.slice(pre.length).includes(' ')) ? `${esc(names[0])}, ${names.slice(1).map(n => esc(n.slice(pre.length))).join(', ')}` : names.map(esc).join(', ');
  };
  const others = (mags.length > 1 ? `<div class="others mags"><b>${G`Catalogued brightness (SIMBAD)`}</b><span class="magrow">${mags.join('')}</span><small>${G`In magnitudes: the lower the number, the brighter.`}</small></div>` : '')
    + (groups.size ? `<p class="others also"><b>${G`Also catalogued here`}</b>${[...groups].map(([k, n]) => `<span>${esc(k)}${n.length > 1 ? ` (${n.length})` : ''}: ${namesOf(n)}</span>`).join('')}</p>` : '');
  el.hidden = !w && !others;
  el.innerHTML = `${w ? `<h2>${Lang.locale !== 'en' && !w.lang ? G`From Wikipedia (in English)` : G`From Wikipedia`}</h2><div class="wiki">${w.thumb && photos.get(w.thumb) !== null ? `<img src="${esc(w.thumb)}"${photos.get(w.thumb) === false ? ' class="chart"' : ''} alt="" loading="lazy">` : ''}<div><p>${esc(w.extract)}</p><small><a href="${esc(w.url)}" target="_blank" rel="noopener">${G`Read the article: ${esc(w.title)}`}</a></small></div></div>` : ''}${others}`;
}
/**
 * Real motion moves the light: in the first visit it sits at the old spot, in the last visit at
 * the new one. A position that merely "jumps" between two neighbouring stars shows no such
 * change, because both stars are there all along. The test compares the balance of light between
 * the two spots in the two visits, so it does not matter if one visit's image is brighter overall.
 * a and b are the first and last measured positions {x, y}, in the stacks stA and stB.
 */
function lightMoved(stA, stB, a, b) {
  const n = S.grid.n;
  const at = (st, p) => {                                   // brightness at an exact position (bilinear)
    const i = Math.floor(p.x), j = Math.floor(p.y), fx = p.x - i, fy = p.y - j;
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return NaN;
    const v = st.img[j * n + i] * (1 - fx) * (1 - fy) + st.img[j * n + i + 1] * fx * (1 - fy) + st.img[(j + 1) * n + i] * (1 - fx) * fy + st.img[(j + 1) * n + i + 1] * fx * fy;
    return Math.max(v, 0.5 * st.sig);
  };
  const before = at(stA, a) / at(stA, b), after = at(stB, a) / at(stB, b);
  return before / after > 1.3;
}
const COMPASS = [G`north`, G`north-east`, G`east`, G`south-east`, G`south`, G`south-west`, G`west`, G`north-west`];
const compass = (dE, dN) => COMPASS[Math.round((((Math.atan2(dE, dN) * 180 / Math.PI) + 360) % 360) / 45) % 8];
/** A star's motion in everyday words: the arcseconds become how long it takes to cover the width of the Moon (half a degree, 1,800″). */
function plainMoving(rate, dir) {
  const y = 1800 / rate, years = y < 100 ? Math.round(y / 5) * 5 : y < 1000 ? Math.round(y / 10) * 10 : Math.round(y / 100) * 100;
  return G`<b>It is moving.</b> Each year it shifts a little towards the ${dir}. At this pace it would cover a stretch of sky as wide as the Moon in about ${NUM.format(years)} years.`;
}

/**
 * Did the circled spot move? Its position is measured in the stacked image of every visit and
 * compared with how well ordinary stars in the same images repeat. For a catalogued fast mover
 * the measurement is also set against the catalogue prediction.
 */
/** One stacked image per visit for any detector (the viewer keeps these only for the selected one). */
function visitStacks(det) {
  const frames = usable(det), key = `${S.gen}:${frames.length}:${[...S.off].join()}`;
  S.stackCache ||= {};
  if (S.stackCache[det]?.key === key) return S.stackCache[det].stacks;
  const npx = S.grid.n * S.grid.n, byEp = new Map();
  for (const f of frames) { const k = gEpoch(f.mjd); if (!byEp.has(k)) byEp.set(k, []); byEp.get(k).push(f); }
  const stacks = [...byEp.keys()].sort((x, y) => x - y).map(k => {
    const fr = byEp.get(k), img = C.medianStack(fr, npx);
    return { img, sig: C.robustStats(img).sig, mjd: (fr[0].mjd + fr[fr.length - 1].mjd) / 2, n: fr.length };
  });
  S.stackCache[det] = { key, stacks };
  return stacks;
}
/** The spot's position in every visit of one detector: predicted place first (catalogued target), or followed from visit to visit. */
function positionsIn(stacks, tracked) {
  const g = S.grid, n = g.n, rows = []; let last = tracked ? null : [S.sel.x, S.sel.y];
  for (const st of stacks) {
    const p = tracked ? trackPos(st.mjd) : last;
    let m = C.locate(st.img, n, p[0], p[1], 3);
    if (m && !(m.peak > 4 * st.sig)) m = null;                                       // not clearly above the noise
    if (m && C.coreMasked(st.img, n, g.scale, m.x, m.y, 6) > 0) m = null;              // a hole in the middle: saturated, no position
    // A catalogued target counts as found only if something sits at its place. At wavelengths where a
    // cold object is invisible, the nearest source is a neighbouring star, which must not be measured instead.
    if (m && tracked && Math.hypot(m.x - p[0], m.y - p[1]) > 1.3) m = null;
    if (m && !tracked) last = [m.x, m.y];
    rows.push({ st, p, m });
  }
  return rows;
}
/**
 * The same motion measured independently in every detector that sees the spot without saturating.
 * Returns the median yearly motion [east, north], how well the detectors agree, and which ones took part.
 */
function motionEverywhere(tracked) {
  const g = S.grid, plx = tracked ? (S.target?.dist?.plx ?? S.track.plx ?? 0) : 0, rates = [];
  for (let det = 1; det <= 6; det++) {
    if (!S.dets[det]?.done || S.dets[det].frames.length < 6) continue;
    const seen = positionsIn(visitStacks(det), tracked).filter(r => r.m && r.m.peak > 8 * r.st.sig);
    if (seen.length < 2) continue;
    const a = seen[0], b = seen[seen.length - 1], years = (b.st.mjd - a.st.mjd) / 365.25;
    if (years < 0.3) continue;
    let dE = -(b.m.x - a.m.x) * g.scale, dN = (b.m.y - a.m.y) * g.scale;
    if (plx > 20) {                             // take out the yearly wobble, which is not motion through space
      const [ra, dec] = C.gridToSky(g, a.m.x, a.m.y), pa = C.parallaxOffset(ra, dec, plx, a.st.mjd), pb = C.parallaxOffset(ra, dec, plx, b.st.mjd);
      dE -= pb[0] - pa[0]; dN -= pb[1] - pa[1];
    }
    rates.push({ det, e: dE / years, n: dN / years });
  }
  if (!rates.length) return null;
  const med = v => { const q = [...v].sort((x, y) => x - y); return q.length % 2 ? q[q.length >> 1] : (q[q.length / 2 - 1] + q[q.length / 2]) / 2; };
  const e = med(rates.map(r => r.e)), n = med(rates.map(r => r.n)), rate = Math.hypot(e, n);
  const spread = Math.max(...rates.map(r => Math.hypot(r.e - e, r.n - n)));
  if (rates.length > 1 && spread > Math.max(1.5, 0.5 * rate)) return null;      // the detectors tell different stories: do not average them
  return { e, n, rate, spread, dets: rates.map(r => r.det) };
}

/**
 * Did the circled spot move? Its position is measured in the stacked image of every visit and
 * compared with how well ordinary stars in the same images repeat. For a catalogued fast mover
 * the measurement is also set against the catalogue prediction (proper motion and parallax).
 */
function renderMotion() {
  const el = $('motion');
  if (!el) return;
  el.classList.remove('hasline');          // set again below where the two short lines of the simple card are written
  const sum = (cls, html, plain, viz) => { S.find.motion = cls ? { cls, html, plain, viz } : null; renderFindings(); };
  if (S.grid && bodyStops()) return bodyMotion(el, sum);
  if (!S.grid || !S.sel || !S.stacks || S.stacks.length < 2) { el.innerHTML = ''; sum(null); return; }
  const g = S.grid, n = g.n, as = v => fx((v * g.scale), 1);
  const tracked = !!(S.sel.follow && S.track && S.track.pmra != null);
  const catPm = tracked ? Math.hypot(S.track.pmra, S.track.pmdec) / 1000 : 0;          // arcseconds per year, from the catalogue
  const rows = positionsIn(S.stacks, tracked);
  const seen = rows.filter(r => r.m);
  const allIn = !!S.head && [1, 2, 3, 4, 5, 6].every(d => !+S.head.avail[d] || S.dets[d]?.done);
  const every = allIn ? motionEverywhere(tracked) : null;                              // all detectors, once they have arrived
  const list = d => d.map(x => 'D' + x).join(', ').replace(/, (D\d)$/, ` ${G`and`} $1`);
  if (seen.length < 2) {
    const holes = rows.filter(r => C.coreMasked(r.st.img, n, g.scale, r.p[0], r.p[1], 6) > 0).length > rows.length / 2;
    const elsewhere = every ? G` In ${list(every.dets)} it can be measured: ${fx(every.rate, 1)}″ per year towards the ${compass(every.e, every.n)}${tracked && catPm >= 0.1 ? G` (catalogue: ${fx(catPm, 1)}″ towards the ${compass(S.track.pmra, S.track.pmdec)})` : ''}.` : '';
    S.find.why = holes ? 'bright' : tracked && catPm >= 0.1 ? 'faint' : S.find.why;
    el.innerHTML = holes ? G`<p class="hint">The star's core is saturated in D${S.det}, so its position cannot be measured here.${elsewhere}</p>`
      : tracked && catPm >= 0.1 ? G`<p class="hint">The target is too faint in this detector to be located, so its motion cannot be measured here.${elsewhere || G` Try another detector.`}</p>` : '';
    if (every) sum('found', G`<b>Moving ${fx(every.rate, 1)}″ a year</b> towards the ${compass(every.e, every.n)}, measured in ${list(every.dets)}.${tracked && catPm >= 0.1 ? G` The catalogue says ${fx(catPm, 1)}″.` : ''}`, plainMoving(every.rate, compass(every.e, every.n)), { e: every.e, n: every.n, rate: every.rate, cat: tracked && catPm >= 0.1 ? catPm : null, dets: every.dets });
    else sum(null);
    return;
  }
  // How well do positions repeat from visit to visit? Ordinary stars in the same images are the yardstick.
  const comp = [];
  for (const c of findComparisons()) {
    const v = S.stacks.map(st => C.centroid(st.img, n, c.x, c.y, 3));
    if (v.some(x => !x)) continue;
    for (let i = 1; i < v.length; i++) comp.push(Math.hypot(v[i].x - v[0].x, v[i].y - v[0].y) * g.scale);
  }
  comp.sort((x, y) => x - y);
  const align = comp.length >= 3 ? Math.max(0.3, 1.5 * comp[comp.length >> 1]) : 0.8;      // typical repeatability; one odd star does not skew it
  const first = seen[0], end = seen[seen.length - 1];
  const dE = -(end.m.x - first.m.x) * g.scale, dN = (end.m.y - first.m.y) * g.scale, d = Math.hypot(dE, dN);
  const years = Math.max((end.st.mjd - first.st.mjd) / 365.25, 0.05);
  const fuzz = r => 8 / Math.max(4, r.m.peak / r.st.sig);                              // faint spots are located less precisely
  const sigma = Math.hypot(align, fuzz(first), fuzz(end));
  const span = G`${C.fmtMonth(first.st.mjd)} and ${C.fmtMonth(end.st.mjd)}`;
  const yard = comp.length >= 3 ? G`Ordinary stars in the same images stay put to within ${fx(align, 1)}″.` : '';
  const agree = every && every.dets.length > 1 ? G`, in ${list(every.dets)} independently (they agree to ${fx(Math.max(0.1, every.spread), 1)}″ per year)` : every ? G`, in ${list(every.dets)}` : G`, in these D${S.det} images`;

  if (tracked && catPm >= 0.1) {
    // Measured minus predicted for every visit. One common offset is taken out (the catalogue position
    // itself may be slightly off); what remains shows how well each visit fits the prediction.
    const res = seen.map(r => [-(r.m.x - r.p[0]) * g.scale, (r.m.y - r.p[1]) * g.scale]);
    const mid = v => { const q = [...v].sort((x, y) => x - y); return q.length % 2 ? q[q.length >> 1] : (q[q.length / 2 - 1] + q[q.length / 2]) / 2; };
    const off = [mid(res.map(v => v[0])), mid(res.map(v => v[1]))];
    const p0 = first.p;
    const body = rows.map(({ st, p, m }) => {
      const dot = `<i style="background:${epochColor(st.mjd)}"></i>${C.fmtMonth(st.mjd)}`;
      if (!m) return G`<tr><td>${dot}</td><td colspan="3">not detected</td></tr>`.replace('colspan="3"', 'colspan="2"');          // two columns of figures since 26 Nov 2026
      // Both figures of a row are read against one thing, the place the catalogue gives for that visit: how far that place
      // has come since the first visit, and how far from it the star was measured (one offset common to all visits taken
      // out). A third figure stood between them until 26 Nov 2026, the path from the first measured place; beside the
      // other two it did not add up (Barnard's Star: 0.0″, 0.0″, 1.7″ at the first visit), because a sideways slip of one
      // visit counted in it and in the last column in different ways.
      const r = [-(m.x - p[0]) * g.scale - off[0], (m.y - p[1]) * g.scale - off[1]];
      return `<tr><td>${dot}</td><td>${as(Math.hypot(p[0] - p0[0], p[1] - p0[1]))}″</td><td>${fx(Math.hypot(r[0], r[1]), 1)}″</td></tr>`;
    }).join('');
    // The rate on show: all the detectors' where they have arrived, else this detector's, with the yearly wobble of a near
    // star taken out as it is there (visits half a year apart see it from opposite sides of the Earth's orbit).
    let oE = dE, oN = dN; const plx = S.target?.dist?.plx ?? S.track.plx ?? 0;
    if (!every && plx > 20) {
      const [ra, dec] = C.gridToSky(g, first.m.x, first.m.y), pa = C.parallaxOffset(ra, dec, plx, first.st.mjd), pb = C.parallaxOffset(ra, dec, plx, end.st.mjd);
      oE -= pb[0] - pa[0]; oN -= pb[1] - pa[1];
    }
    const rate = every ? every.rate : Math.hypot(oE, oN) / years, dir = every ? compass(every.e, every.n) : compass(oE, oN);
    // How far off may it be? As far as positions repeat between the first visit and the last, spread over the time between
    // them; and where several detectors measured it, never less than they differ.
    const far = Math.max(every ? every.spread : 0, sigma / years), margin = fx(Math.max(0.1, Math.ceil(far * 10) / 10), 1);
    // the simple card's two short lines (as in the years view), shown while the estimate is worth more than its margin
    const brief = far < rate ? `<div class="yearsline"><b>${G`Its yearly motion across the sky`}</b><span>${G`This page’s estimate: ${fx(rate, 1)}″ ± ${margin}″`}</span><span>${G`Astronomers’ value (catalogue): ${fx(catPm, 2)}″`}</span></div><p class="yearsway">${methodLink()}</p>` : '';
    el.classList.toggle('hasline', !!brief);
    el.innerHTML = brief + G`<table class="t"><thead><tr><th>${S.head?.split ? G`Month` : G`Visit`}</th><th title="How far the catalogue says it should have moved since the first visit: proper motion and parallax">Predicted path</th><th title="Distance between the measured and the predicted position, after taking out one offset common to all visits">Measured place: off by</th></tr></thead><tbody>${body}</tbody></table>
      <p class="hint verdict"><b>This page’s estimate: ${fx(rate, 1)}″ ± ${margin}″ per year towards the ${dir}</b>${agree}. The astronomers’ value (catalogue): ${fx(catPm, 2)}″ per year towards the ${compass(S.track.pmra, S.track.pmdec)}, and it is the one to rely on. ${yard} One SPHEREx pixel is 6.15″.</p>` + `<p class="hint">${methodLink()}</p>`;
    if (cardsOn()) {          // the results card says the estimate, the catalogue's value and the method: here only what it does not say
      const v = el.querySelector('p.verdict');
      const agreeShort = every && every.dets.length > 1 ? G`Measured in ${list(every.dets)} independently: they agree to ${fx(Math.max(0.1, every.spread), 1)}″ per year.` : '';
      if (v) v.textContent = [agreeShort, yard, G`One SPHEREx pixel is 6.15″.`].filter(Boolean).join(' ');
      el.querySelectorAll('p.hint:not(.yearsway) > .methodlink').forEach(a => a.parentElement.remove());
    }
    const catDir = compass(S.track.pmra, S.track.pmdec);
    const small = far >= rate;          // an estimate no larger than its own margin is no motion seen here: the catalogue's is said, as the catalogue's
    sum(small ? 'unsure' : 'found', small ? G`<b>Moves too little to show here.</b> The catalogue says ${fx(catPm, 2)}″ a year.` : G`<b>Moving ${fx(rate, 1)}″ a year</b> towards the ${dir}. The catalogue says ${fx(catPm, 1)}″${catDir === dir ? '' : G` towards the ${catDir}`}.`, small ? null : plainMoving(rate, dir),
      { ...(every ? { e: every.e, n: every.n } : { e: oE, n: oN }), rate, margin, cat: catPm, dets: every?.dets, small });
    return;
  }
  if (d > Math.max(3 * sigma, 1.5) && ringInGlow(25)) {          // the scan of the field leaves such stars out for the same reason
    el.innerHTML = `<p class="hint verdict">${MIXED_MOVE()}</p>`;
    sum('unsure', MIXED_MOVE(), MIXED_MOVE());
    return;
  }
  if (d > Math.max(3 * sigma, 1.5) && !lightMoved(first.st, end.st, first.m, end.m)) {
    el.innerHTML = G`<p class="hint verdict"><b>Probably two stars, not motion.</b> The measured position differs by ${fx(d, 1)}″ between ${span} in D${S.det}, but the light did not leave the old spot or build up at the new one. That is what a close pair of stars looks like. ${yard}</p>`;
    sum('none', G`<b>Not motion:</b> the position shifts, but in the way a close pair of stars does.`, G`<b>Not real movement.</b> Two stars very close together can look like this.`, { pair: true, d, t0: C.fmtMonth(first.st.mjd), t1: C.fmtMonth(end.st.mjd) });
    return;
  }
  if (d > Math.max(3 * sigma, 1.5)) {
    const cat = S.info?.pmra != null && !tracked ? G` SIMBAD lists ${fx((Math.hypot(S.info.pmra, S.info.pmdec) / 1000), 2)}″ per year for the object catalogued here.` : G` Check the tools above: if no catalogue lists a fast mover here, it deserves a closer look.`;
    const rate = every ? every.rate : d / years, dir = every ? compass(every.e, every.n) : compass(dE, dN);
    el.innerHTML = G`<p class="hint verdict"><b>This spot moved.</b> ${fx(d, 1)}″ towards the ${compass(dE, dN)} between ${span} in D${S.det}. That is about ${fx(rate, 1)}″ per year towards the ${dir}${agree}. ${yard}${cat}</p>` + `<p class="hint">${methodLink()}</p>`;
    if (cardsOn()) {          // the card says how far and how fast: here only what it does not
      const v = el.querySelector('p.verdict');
      const agreeShort = every && every.dets.length > 1 ? G`Measured in ${list(every.dets)} independently: they agree to ${fx(Math.max(0.1, every.spread), 1)}″ per year.` : '';
      if (v) v.textContent = [agreeShort, yard, cat.trim()].filter(Boolean).join(' ');
      el.querySelectorAll('p.hint:not(.yearsway) > .methodlink').forEach(a => a.parentElement.remove());
    }
    sum('found', G`<b>This spot moved</b> ${fx(d, 1)}″ towards the ${compass(dE, dN)} between ${span}: about ${fx(rate, 1)}″ a year.`, G`<b>The light here moved.</b> Between the visits it shifted a little towards the ${compass(dE, dN)}.`, { e: dE, n: dN, d, rate, t0: C.fmtMonth(first.st.mjd), t1: C.fmtMonth(end.st.mjd) });
    return;
  }
  el.innerHTML = G`<p class="hint verdict"><b>No motion detected.</b> Between ${span} its position in D${S.det} is the same to within ${fx(Math.max(d, 0.1), 1)}″. ${yard} Anything slower than about ${fx((Math.max(3 * sigma, 1.5) / years), 1)}″ per year would not show here (one SPHEREx pixel is 6.15″).</p>`;
  if (cardsOn()) { const v = el.querySelector('p.verdict'); if (v) v.textContent = G`One SPHEREx pixel is 6.15″.`; }          // the card has the figures
  sum('none', G`<b>No motion:</b> the same place to within ${fx(Math.max(d, 0.1), 1)}″ between ${span}.`, G`<b>It has not moved.</b> It stays in the same place from one visit to the next.`, { d: Math.max(d, 0.1), align: comp.length >= 3 ? align : null, limit: Math.max(3 * sigma, 1.5) / years, t0: C.fmtMonth(first.st.mjd), t1: C.fmtMonth(end.st.mjd) });
}
/**
 * Beside a figure the page measured itself: the way to the method page's part on what the tool cannot tell (a plain
 * link for a new tab or a search engine; a plain press opens the same words over the map).
 */
const methodLink = () => `<a class="methodlink" href="${(NAV ? `${Lang.lang}/` : '') + PAGE_FILES.how}#limits" data-sheet="how" data-at="limits">${esc(T('panel.method'))}</a>`;
function renderModes() {
  const body = !!(S.grid && bodyStops()), own = followed();
  $('saveades').hidden = !body || own;          // the places of a body can be saved while one is followed through a field; the place of a body the images are centred on was not measured
  exportRow();
  for (const b of $('modes').children) {
    const m = b.dataset.mode;
    b.setAttribute('aria-pressed', m === S.mode);
    b.hidden = m === 'trail' ? !body : m === 'years' ? !yearsOk() : own && ['color', 'diff', 'deep'].includes(m);          // views that set one patch of sky against itself: not for a followed body
  }
  $('explain').textContent = (own && FOLLOWED[S.mode]) || (S.mode === 'years' && S.years?.src === 'maps' ? YEARS_MAPS : MODES[S.mode]);
  lookFits();
  $('loopline').hidden = S.mode !== 'epochs';
  const [y0, y1] = yearsSpan(), yb = $('modes').querySelector('[data-mode=years] small');
  if (yb) yb.textContent = `${y0} → ${y1}`;
  const small = $('overtime');
  if (small) small.textContent = S.mode === 'years' ? T('years.over', { a: y0, b: y1 }) : G`every SPHEREx exposure of this spot`;
}

// ------------------------------------------------------------ bodies of the solar system passing through
const nap0 = () => new Promise(r => setTimeout(r, 0));
const arc = v => (v >= 90 ? `${fx((v / 60), 1)}′` : `${fx(v, v < 10 ? 1 : 0)}″`);                        // a length on the sky
const pace = r => (r >= 2 ? G`${fx(r, 1)}″ an hour` : G`${fx((r * 24), r * 24 < 10 ? 1 : 0)}″ a day`);      // a speed on the sky, given in arcseconds an hour
const clock = mjd => C.fmtDate(mjd, true).slice(11, 16);
const span = (a, b) => (C.fmtDate(a) === C.fmtDate(b) ? `${C.fmtRange(a, a)}, ${clock(a)}–${clock(b)} UTC` : C.fmtRange(a, b));          // when: "6 Oct 2025, 02:04–15:09 UTC", "25 Sep – 12 Oct 2025"
const lasting = hours => (hours >= 48 ? Lang.N(Math.round(hours / 24), 'day') : Lang.N(Math.max(1, Math.round(hours)), 'hour'));
/**
 * Look through every exposure of the field for dots that are at one place for minutes and gone on other days
 * (movers.js), once all detectors have arrived; then ask what each one is.
 */
async function findBodies(gen) {
  if (!S.grid || !S.head) return;
  const dets = {}; let k = 0;
  for (let d = 1; d <= 6; d++) { dets[d] = usable(d); k += dets[d].length; }
  if (k < 12) { S.movers = null; renderMovers(); return; }          // too few exposures to tell a visitor from the sky
  S.movers = { state: 'working' }; renderMovers();
  try {
    const signal = S.abort.signal;
    const r = await Movers.findMovers(dets, S.grid, { pause: nap0, flags: navigator.onLine === false ? undefined : f => Archive.readFlags(f, S.grid, signal) });
    if (gen !== S.gen) return;
    S.movers = { state: 'done', ...r };
  } catch (e) {
    if (gen !== S.gen) return;
    console.error(e); S.movers = { state: 'failed' };
  }
  // the body this page is about, when it is one: the track that lies on its path is its own
  if (S.track?.eph) {
    const own = [];
    for (const t of S.movers.tracks || []) {
      const p = trackPos(t.sightings[0].mjd);
      if (Math.hypot(p[0] - t.sightings[0].x, p[1] - t.sightings[0].y) * S.grid.scale < 15) { t.body = { own: true, name: S.target ? nameOf(S.target) : S.track.name }; own.push(t); }
    }
    // A fast body (a near-Earth asteroid) is not joined from stop to stop by the search, which allows 80″ an hour: its known path joins it.
    if (own.length > 1) {
      own[0].sightings = own.flatMap(t => t.sightings).sort((a, b) => a.mjd - b.mjd);
      Movers.describe(own[0], S.grid.scale);
      S.movers.tracks = S.movers.tracks.filter(t => t === own[0] || !own.includes(t));
    }
  }
  renderMovers(); renderMotion(); paint();
  const tracks = S.movers.tracks || [];
  if (S.wantBody && tracks[S.wantBody - 1]) followBody(tracks[S.wantBody - 1]);
  S.wantBody = 0;
  nameBodies(gen);
}
/** What each track is: SkyBoT knows where every catalogued body of the solar system was at a moment. One question per track, unhurried. */
async function nameBodies(gen) {
  for (const t of [...(S.movers?.tracks || [])]) {
    if (t.body || gen !== S.gen) continue;
    if (navigator.onLine === false) { t.body = { unknown: true }; continue; }
    const q = t.sightings[0], [ra, dec] = C.gridToSky(S.grid, q.x, q.y);
    try {
      const rows = await Info.skybot(ra, dec, q.mjd, 60, S.abort.signal);
      // SPHEREx reaches about magnitude 19; a body listed much fainter than that is not what was seen
      const hit = rows.find(o => o.d <= 25 && !(o.v > 20.5) && !(Info.isMajor(o) && !(o.v <= 20.5)));          // a moonlet whose brightness nobody lists is not what was seen
      t.body = hit ? { ...hit, name: Info.bodyName(hit), kind: Info.bodyKind(hit) } : { none: true };
      // The search joins what moves in a straight line. A moon circling its planet, or a body seen again on a later
      // visit, comes out in pieces: pieces with one name are one body.
      const first = hit && S.movers.tracks.find(x => x !== t && !x.body?.own && x.body?.name === t.body.name);
      if (first && gen === S.gen) {
        const stops = new Set(first.sightings.map(q => q.stop));
        first.sightings = [...first.sightings, ...t.sightings.filter(q => !stops.has(q.stop))].sort((a, b) => a.mjd - b.mjd);
        Movers.describe(first, S.grid.scale);
        S.movers.tracks = S.movers.tracks.filter(x => x !== t);
        const followed = S.sel?.trail === t || S.sel?.trail === first;          // the body being followed has grown: its stops are worked out afresh
        if (S.sel?.trail === t) S.sel = { trail: first };
        if (followed) { S.bodyMemo = null; rebuild(); refreshPlots(); }
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
      t.body = { unknown: true };
    }
    if (gen !== S.gen) return;
    renderMovers(); renderMotion(); paint();
    await nap(1500);
  }
}
const bodyLabel = t => (t.body?.name ? t.body.name : t.sightings.length > 1 ? G`Unnamed moving dot` : G`Unnamed dot`);
function renderMovers() {
  const el = $('movers'), m = S.movers;
  if (!el) return;
  if (!m || m.state === 'failed') { el.innerHTML = ''; renderBodyBox(); return; }
  if (m.state === 'working') { el.innerHTML = G`<p class="hint">Looking for bodies of the solar system passing through…</p>`; return; }
  const tracks = m.tracks, sub = m.unchecked ? G` Possible sightings left out because the pipeline's flags could not be read: ${m.unchecked}.` : '';
  if (!tracks.length) {
    el.innerHTML = G`<p class="hint verdict"><b>Nothing passed through.</b> In ${nExp(m.frames)} no dot is at one place for a few minutes and gone from there on other days.${sub}</p>`;
    // a field read live had "still looking" in the lead of the panel: the answer takes its place
    S.find.movers = S.target ? null : { cls: 'none', html: G`<b>Nothing passed through</b> this field while SPHEREx was looking.`, num: { n: 0, frames: m.frames } };
    renderFindings(); renderBodyBox(); return;
  }
  const row = (t, i) => {
    const b = t.body, v = t.sightings, one = v.length === 1, on = S.sel?.trail === t || (b?.own && S.sel?.follow);
    const what = (b?.own ? G`found by this search too` : b?.name ? `${b.kind}${b.v === b.v ? G`, magnitude ${fx(b.v, 1)}` : ''}`
      : b?.none ? G`no catalogued body is there` : b?.unknown ? (navigator.onLine === false ? G`not looked up: no connection` : G`not looked up: the catalogue service did not answer`) : G`looking it up…`);
    const seen = one ? G`${Lang.N(v[0].hits.length, 'image')} within ${Lang.N(Math.max(1, Math.round((v[0].t1 - v[0].t0) * 1440)), 'minute')}, ${C.fmtDate(v[0].mjd, true)}`
      : G`${Lang.N(v.length, 'stop')}, ${span(t.t0, t.t1)} · ${arc(t.path)} at ${pace(t.rate)}`;
    return `<li><button type="button" data-body="${i}" aria-pressed="${!!on}">${esc(bodyLabel(t))}</button><span>${what} · ${seen}</span></li>`;
  };
  el.innerHTML = G`<p class="hint verdict"><b>Passed through this field: ${Lang.N(tracks.length, 'body of the solar system')}.</b> Each was a dot at one place for a few minutes, in several exposures, and gone from there on other days.${sub}</p>`
    + `<ul class="flags bodies">${tracks.map(row).join('')}</ul>`
    + G`<p class="hint">Press one to follow it from stop to stop. Names come from <a href="https://ssp.imcce.fr/webservices/skybot/" target="_blank" rel="noopener">SkyBoT</a> (Paris Observatory), which knows where every catalogued body was at that moment.</p>`;
  el.querySelectorAll('[data-body]').forEach(b => { b.onclick = () => followBody(tracks[+b.dataset.body]); });
  const others = tracks.filter(t => !t.body?.own), names = others.map(bodyLabel), strange = others.filter(t => t.body?.none).length;
  S.find.movers = others.length ? { cls: strange ? 'unsure' : 'found', html: G`<b>Passed through this field:</b> ${esc(names.slice(0, 3).join(', '))}${names.length > 3 ? '…' : ''}.`, num: { n: others.length, frames: m.frames, names: names.slice(0, 3) } } : null;
  renderFindings(); renderBodyBox();
}
/** Follow a body found in these images: the ring goes with it, the images show it stop by stop, the plots measure it. */
function followBody(t) {
  stop(); S.wantPlay = false;
  if (t.body?.own && S.track?.eph) S.sel = { follow: true }; else S.sel = { trail: t };
  S.mode = 'trail'; S.seq = []; S.idx = 0; S.view = { ...S.view, z: 1 }; resetView();
  renderModes(); rebuild(); renderMovers(); refreshPlots(); syncUrl();
  if (S.seq.length > 1 && !calmMotion()) play();
  $('sky').scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
}
function unfollow() {
  stop(); S.sel = null; S.mode = 'epochs'; S.seq = []; S.idx = 0;
  renderModes(); rebuild(); renderMovers(); refreshPlots(); syncUrl(); showReportAsk(false);
}
/** Above the measurements: which passing body they are about, while one is followed in the field of another object. */
function renderBodyBox() {
  const el = $('bodybox'), t = S.sel?.trail;
  if (!el) return;
  if (!t) { el.hidden = true; el.innerHTML = ''; leadState(); return; }
  const b = t.body || {};
  const facts = b.name ? [b.kind, b.v === b.v ? G`magnitude ${fx(b.v, 1)}` : '', b.dh ? G`${fx(b.dh, 2)} au from the Sun, ${fx(b.dg, 2)} au from Earth` : ''].filter(Boolean).join(' · ')
    : b.none ? G`SkyBoT lists no body of the solar system within 25″ of this place at that moment. Most often such a dot is a fault in an image that the checks missed; now and then it is a body nobody has catalogued. Three steps tell which:`
    : b.unknown ? G`Not looked up: SkyBoT could not be reached.` : G`Asking SkyBoT what it is…`;
  const link = b.name && !Info.isMajor(b) ? ` ${Info.bodyLinks(b.num || b.name).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.title)}">${l.label}</a>`).join(' · ')}` : '';
  // What now? A catalogued body is nothing to report: what is new are its measurements. A dot without a name is checked first.
  const q = t.sightings[0], [ra, dec] = C.gridToSky(S.grid, q.x, q.y);
  const now = b.name ? G`<p class="now"><b>What now?</b> It is in the catalogue, so there is no discovery to report. What is new is what SPHEREx measured of it: its brightness in every colour from 0.75 to 5 microns, and its place among the stars at each of these moments.</p><p class="acts"><button type="button" data-act="csv">Measurements (CSV)</button><button type="button" data-act="ades">Positions (ADES)</button></p>`
    : b.none ? G`<ol class="steps"><li><b>Look at it.</b> Under “Exposures” a real body looks like the stars around it and is in every image of a stop; a fault is a sharp speck in one image.</li><li><b>Ask the Minor Planet Center.</b> Its own check lists every body known near this place at that moment, also the ones found last week: <a href="${esc(Bodies.mpcheckerUrl(ra, dec, q.mjd))}" target="_blank" rel="noopener">MPChecker</a>.</li><li><b>Still unknown?</b> Then its places can be reported: <button type="button" data-act="ades">Report file (ADES)</button></li></ol>` : '';
  const back = `<button type="button" class="ghost" id="unfollow">${G`Back to ${esc(S.target ? nameOf(S.target) : S.info?.name || G`the spot`)}`}</button>`;
  el.innerHTML = `<p class="kind">${G`Passing through this field`}</p><h2>${esc(bodyLabel(t))}</h2><p>${facts}${link}</p>${now}${back}`;
  el.hidden = false;
  if ($('unfollow')) $('unfollow').onclick = unfollow;
  el.querySelectorAll('[data-act]').forEach(x => { x.onclick = e => {
    if (x.dataset.act === 'csv') $('savecsv').click();
    else if (x.dataset.act === 'ades') askReport();
  }; });
  leadState();
}

/** How far and how fast the followed body moved, from stop to stop; for a body whose path is known, how well the path fits. */
/**
 * A followed body: its images are centred on it, so there is no motion to measure in them. What is told instead
 * comes from its path (stored with the object, from JPL Horizons), with one check made here: where its light really
 * lies in the exposures of the detector on show, against the centre they were cut out around.
 */
function followedMotion(el, sum) {
  const b = S.target.body, n = S.grid.n, c = (n - 1) / 2;
  const rows = b.visits.map(v => `<tr><td>${C.fmtRange(v.t0, v.t1)}</td><td>${pace(v.rate)}</td><td>${v.sun.map(x => fx(x, 2)).join('–')}</td><td>${v.earth.map(x => fx(x, 2)).join('–')}</td></tr>`).join('');
  // the check: the exposures in which it is bright and nothing else is in the circle
  const off = [];
  for (const f of usable(S.det)) {
    if (f.fault || f.star) continue;
    const m = C.centroid(f.data, n, c, c, 2);
    if (m && m.peak > 12 * f.sig) off.push(Math.hypot(m.x - c, m.y - c) * S.grid.scale);
  }
  off.sort((p, q) => p - q);
  const check = off.length >= 8 ? G` In the ${off.length} exposures of D${S.det} in which it is bright, its light lies typically ${fx(off[off.length >> 1], 1)}″ from that place, at the worst ${fx(off[off.length - 1], 1)}″. One SPHEREx pixel is 6.15″.` : '';
  el.innerHTML = G`<table class="t wrap"><thead><tr><th>Visit</th><th title="How fast it moved across the sky">Across the sky</th><th title="1 au is the distance from the Earth to the Sun">From the Sun <span class="asis">(au)</span></th><th title="1 au is the distance from the Earth to the Sun">From Earth <span class="asis">(au)</span></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint verdict"><b>Followed, not searched for.</b> Every exposure is cut out around the place that NASA's JPL Horizons gives for the comet at the middle of that exposure, seen from where the spacecraft was at that moment.${check}</p>`;
  const last = b.visits[b.visits.length - 1];
  sum('found', G`<b>Moving ${pace(last.rate)}</b> across the sky in ${C.fmtMonth((last.t0 + last.t1) / 2)}: every image is centred on it.`);
}
function bodyMotion(el, sum) {
  if (followed()) return followedMotion(el, sum);
  const v = bodyStops(), t = S.sel?.trail, as = S.grid.scale;
  if (v.length < 2) {
    el.innerHTML = v.length ? G`<p class="hint">Caught at one stop of the telescope only: too little to measure a motion.</p>` : (S.dets[S.det]?.done ? G`<p class="hint">Its path does not cross these images.</p>` : '');
    sum(null); return;
  }
  const a = v[0], z = v[v.length - 1], hours = (z.mjd - a.mjd) * 24, dE = -(z.x - a.x) * as, dN = (z.y - a.y) * as;
  let path = 0; for (let i = 1; i < v.length; i++) path += Math.hypot(v[i].x - v[i - 1].x, v[i].y - v[i - 1].y) * as;
  const rate = path / Math.max(hours, 1e-6), b = t?.body;
  // a body whose path is known: how well does the search, which is not told where to look, agree with it?
  let check = '';
  const found = !t && (S.movers?.tracks || []).find(x => x.body?.own);
  if (found) {
    const off = found.sightings.map(q => { const p = trackPos(q.mjd); return Math.hypot(p[0] - q.x, p[1] - q.y) * as; }).filter(d => d === d).sort((p, q) => p - q);
    check = G` The search for moving dots, which is not told where to look, found it at ${found.sightings.length} of them, typically ${fx(off[off.length >> 1], 1)}″ from where its orbit puts it.`;
  } else if (!t && S.track?.eph && S.movers?.state === 'done') {
    // a body asked for by name that the search did not find: said plainly, since the ring then marks only where its orbit puts it
    check = G` The search for moving dots, which is not told where to look, did not find it at these stops: it is too faint for a single exposure there, or stood in front of a star.`;
  } else if (b?.name && b.rate && hours < 48) check = G` SkyBoT's orbit for ${esc(b.name)} gives ${pace(b.rate)} at that moment, ${fx(b.d, 0)}″ from this track.`;      // over days a body speeds up or slows down: one moment's speed is no yardstick then
  const rows = v.length <= 8 ? G`<table class="t"><thead><tr><th>Stop</th><th title="How far it has moved since the first stop">Moved</th><th>Detectors</th></tr></thead><tbody>${v.map((q, i) =>
    `<tr><td>${C.fmtDate(q.mjd, true)}</td><td>${i ? arc(Math.hypot(q.x - a.x, q.y - a.y) * as) : G`first`}</td><td>${q.dets.map(d => 'D' + d).join(' + ')}</td></tr>`).join('')}</tbody></table>` : '';
  el.innerHTML = G`${rows}<p class="hint verdict"><b>Moved ${arc(Math.hypot(dE, dN))} towards the ${compass(dE, dN)}</b> (${span(a.mjd, z.mjd)}): ${pace(rate)}. Stops of the telescope that caught it: ${v.length}.${check} One SPHEREx pixel is 6.15″.</p>`;
  sum('found', G`<b>Moving ${pace(rate)}</b> towards the ${compass(dE, dN)}: ${arc(path)} in ${lasting(hours)}.`);
}
const DET_COLORS = ['#fff1d0', '#ffd58a', '#ffb057', '#ff7b39', '#e2472a', '#b3261e'];
function renderDets() {
  const el = $('dets'); el.innerHTML = '';
  for (let d = 1; d <= 6; d++) {
    const b = document.createElement('button'), D = S.dets[d], avail = S.head ? +S.head.avail[d] : null, [a, z] = C.DET_BANDS[d];
    b.type = 'button'; b.textContent = `D${d}`;
    b.style.flex = String(z - a); b.style.setProperty('--c', DET_COLORS[d - 1]);
    b.setAttribute('aria-pressed', d === S.det);
    b.disabled = avail === 0;
    if (D?.loading) b.classList.add('loading');
    b.title = G`Detector ${d}: ${dn(a)} to ${dn(z)} microns${avail ? `, ${nExp(avail)}` : avail === 0 ? G`, no exposures here` : ''}`;
    b.onclick = () => { S.det = d; S.detPicked = true; S.autoNote = ''; renderDets(); rebuild(); refreshPlots(); syncUrl(); if (!S.dets[d]) setStatus(G`Detector ${d} is still loading…`); };
    el.appendChild(b);
  }
  const D = S.dets[S.det], [a, z] = C.DET_BANDS[S.det];
  const n = D ? (D.loading ? G`loading ${D.frames.length} of ${D.total || '…'} exposures` : nExp(D.frames.length)) : S.head ? nExp(S.head.avail[S.det]) : '';
  $('detnote').textContent = G`${S.autoNote ? S.autoNote + ' ' : ''}Detector ${S.det}: ${dn(a)} to ${dn(z)} µm${n ? ` · ${n}` : ''}.`;
}
function renderReleases() {
  const el = $('releases'); el.innerHTML = '';
  for (const [name, n] of Object.entries(S.head.releases).sort()) {
    const lab = document.createElement('label'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = !S.off.has(name);
    cb.onchange = () => { cb.checked ? S.off.delete(name) : S.off.add(name); rebuild(); refreshPlots(); };
    lab.append(cb, ` ${name} `, Object.assign(document.createElement('span'), { className: 'hint', textContent: nExp(n) }));
    el.appendChild(lab);
  }
}
// ------------------------------------------------------------ the pipeline's pixel flags of one exposure
/**
 * Every SPHEREx exposure carries a FLAGS layer: for each pixel, what the processing noticed about it. The names
 * and their meaning are read from the file itself, so a flag added by a later release shows up unasked; the plain
 * words below are for the ones known today. NOTES are not defects.
 */
const FLAG_SAYS = {
  TRANSIENT: () => G`a sudden jump in the signal during the exposure, as from a cosmic-ray hit or an overloaded pixel`,
  OVERFLOW: () => G`the pixel filled up during the exposure: too bright`,
  SUR_ERROR: () => G`an error in the processing on board`,
  NONFUNC: () => G`a pixel that never works`,
  DICHROIC: () => G`low sensitivity here, caused by the telescope's beam splitter`,
  MISSING_DATA: () => G`data lost on board`,
  HOT: () => G`a hot pixel: it gives signal by itself`,
  COLD: () => G`an abnormally low signal`,
  FULLSAMPLE: () => G`the pixel's full read-out history was kept`,
  PHANMISS: () => G`a correction for phantom signals was not applied`,
  NONLINEAR: () => G`the detector's response could not be corrected reliably here`,
  PERSIST: () => G`charge left over from an earlier exposure`,
  OUTLIER: () => G`marked as an outlier by the processing`,
  CROSSTALK: () => G`electrical crosstalk from another pixel`,
  SOURCE: () => G`a known star or galaxy lies on this pixel`,
  GHOST: () => G`a reflection of a bright source in this exposure`,
  GHOST_FPA: () => G`a reflection of a bright source on another detector`,
  GHOST_EXT: () => G`a reflection of a bright source outside the field`,
  STREAK: () => G`a streak across the image`,
  BLOOM: () => G`part of the bloom around a very bright source`,
  SNOWBALL: () => G`part of a snowball: a large round flash in the detector`,
  HALO: () => G`part of the halo around a sudden flash`,
};
const FLAG_NOTES = new Set(['SOURCE', 'FULLSAMPLE']);
const flagSays = pl => (FLAG_SAYS[pl.name] ? FLAG_SAYS[pl.name]() : esc(pl.text || pl.name));
const flagStore = new Map();          // one entry per exposure of the view in use: { state: 'reading' | 'done' | 'failed', res, unsupported }
const flagKey = f => `${S.gen}:${f.det}:${f.id}`;
let flagCanvas = null, flagCanvasKey = '', flagTimer = 0;
async function loadFlags(f) {
  const key = flagKey(f);
  if (flagStore.get(key)?.state === 'reading') return;
  if (flagStore.size > 60) flagStore.clear();
  flagStore.set(key, { state: 'reading' }); renderMeta();
  try {
    const res = await Archive.readFlags(f, f.c ? { ...S.grid, ra: f.c[0], dec: f.c[1] } : S.grid);          // an exposure cut out around a followed body has a centre of its own
    const count = new Map();
    for (let p = 0; p < res.bits.length; p++) { const v = res.bits[p]; if (v) for (const pl of res.planes) if (v & (1 << pl.bit)) count.set(pl.bit, (count.get(pl.bit) || 0) + 1); }
    flagStore.set(key, { state: 'done', res, count });
  } catch (e) {
    flagStore.set(key, { state: 'failed', unsupported: !!e.unsupported });
  }
  renderMeta(); paint();
}
/** The flags set inside the ring of the measured spot in this exposure. */
function flagsAtSpot(f, res) {
  const pos = selPos(f.mjd);
  if (!pos) return null;
  const n = res.n, r = 9.2 / S.grid.scale, x0 = Math.round(pos[0]), y0 = Math.round(pos[1]), k = Math.ceil(r);
  let v = 0;
  for (let j = Math.max(0, y0 - k); j <= Math.min(n - 1, y0 + k); j++) for (let i = Math.max(0, x0 - k); i <= Math.min(n - 1, x0 + k); i++) {
    if (Math.hypot(i - pos[0], j - pos[1]) <= r) v |= res.bits[j * n + i];
  }
  return res.planes.filter(pl => v & (1 << pl.bit));
}
function flagsHtml(f) {
  const e = flagStore.get(flagKey(f));
  if (!e) return G`<button type="button" class="pxread" data-flags>Read the flags of this exposure</button> <span class="hint">What the processing marked on each pixel: cosmic-ray hits, overloaded pixels, reflections and more.</span>`;
  if (e.state === 'reading') return G`Reading the flags…`;
  if (e.state === 'failed') return e.unsupported ? G`This file stores its flags in a form this page cannot read.` : G`The flags could not be read now. <button type="button" class="pxread" data-flags>Try again</button>`;
  const { res, count } = e, here = flagsAtSpot(f, res);
  const say = list => list.map(pl => `<b class="asis">${esc(pl.name)}</b> (${flagSays(pl)})`).join('; ');
  const faults = here ? here.filter(pl => !FLAG_NOTES.has(pl.name)) : null, notes = here ? here.filter(pl => FLAG_NOTES.has(pl.name)) : [];
  const spot = !here ? '' : `<p>${faults.length ? G`At the circled spot: ${say(faults)}.` : G`At the circled spot: nothing is marked as a fault.`}${notes.length ? ` ${G`Also noted there: ${say(notes)}.`}` : ''}</p>`;
  const present = res.planes.filter(pl => count.get(pl.bit));
  const share = v => { const d = v < 0.01 ? 2 : 0; return G`${(100 * v).toLocaleString(Lang.locale, { minimumFractionDigits: d, maximumFractionDigits: d })}%`; };          // written the way the language writes a percentage
  const chip = pl => `<button type="button" class="pxflag${S.flagBit === pl.bit ? ' on' : ''}${FLAG_NOTES.has(pl.name) ? ' note' : ''}" data-bit="${pl.bit}" aria-pressed="${S.flagBit === pl.bit}" title="${flagSays(pl).replace(/"/g, '&quot;')}"><span class="asis">${esc(pl.name)}</span> <i>${share(count.get(pl.bit) / res.bits.length)}</i></button>`;
  const shown = present.find(pl => pl.bit === S.flagBit);
  const field = present.length
    ? `<p>${G`In this field, with the share of its pixels. Press one to see where:`}</p><p class="pxflags">${present.map(chip).join('')}</p>${shown ? `<p class="pxsay"><b class="asis">${esc(shown.name)}</b>: ${flagSays(shown)}. ${G`Its pixels are drawn in pink on the image.`}</p>` : ''}`
    : `<p>${G`Nothing is marked in this field.`}</p>`;
  return spot + field;
}
/** The pixels of the pressed flag as a picture to lay over the image; null when there is nothing to draw. */
function flagLayer(it, n) {
  if (S.flagBit == null || !it?.frame) return null;
  const e = flagStore.get(flagKey(it.frame));
  if (e?.state !== 'done' || e.res.n !== n) return null;
  const key = `${flagKey(it.frame)}:${S.flagBit}`;
  if (flagCanvasKey !== key) {
    flagCanvas = flagCanvas || document.createElement('canvas'); flagCanvas.width = flagCanvas.height = n;
    const fx = flagCanvas.getContext('2d'), im = fx.createImageData(n, n), px = im.data, m = 1 << S.flagBit, bits = e.res.bits;
    for (let p = 0; p < bits.length; p++) {
      if (!(bits[p] & m)) continue;
      const o = ((n - 1 - ((p / n) | 0)) * n + (p % n)) * 4;
      px[o] = 255; px[o + 1] = 70; px[o + 2] = 170; px[o + 3] = 150;
    }
    fx.putImageData(im, 0, 0); flagCanvasKey = key;
  }
  return flagCanvas;
}

function renderMeta() {
  const it = S.seq[S.idx], el = $('meta');
  if (!it) { el.innerHTML = ''; return; }
  const rows = [];
  const add = (k, v) => rows.push(`<dt>${k}</dt><dd>${v}</dd>`);
  if (it.frame) {
    const f = it.frame;
    add(G`Date`, `${C.fmtDate(f.mjd, true)} (MJD ${f.mjd.toFixed(4)})`);
    add(G`Wavelength`, G`${fx(lamAt(f), 4)} µm at the circle, bandwidth ${fx(f.bw, 3)} µm`);
    add(G`Detector`, `D${f.det} (${C.DET_BANDS[f.det].map(dn).join('–')} µm)`);
    add(G`Release`, f.coll);
    add(G`Exposure`, `${f.id}${f.exp ? `, ${fx(f.exp, 0)} s` : ''}`);
    add(G`Detector pixel`, `x ${f.px[0]}, y ${f.px[1]}`);
    add(G`Sky level removed`, `${fx(f.bg, 3)} MJy/sr`);
    add(G`Noise (1σ)`, `${fx(f.sig, 3)} MJy/sr`);
    add(G`Coverage`, G`${Math.round(f.cov * 100)}% of the field`);
    add(G`PSF width`, `${f.fwhm}″`);
    add(G`Source file`, G`<a href="${f.url}" target="_blank" rel="noopener">FITS at IRSA</a>`);
    add(G`Pixel flags`, `<div class="pxbox">${flagsHtml(f)}</div>`);
  } else if (it.years) {
    const f = it.years;
    add(G`Image`, it.title);
    add(G`Telescope`, f.survey === 'SPHEREx' ? `SPHEREx D${f.det} (${C.DET_BANDS[f.det].map(dn).join('–')} µm)` : `${f.survey} ${f.band} (${fx(Years.LAM[f.band], 2)} µm)`);
    add(G`Taken`, f.survey === 'AllWISE' ? G`in WISE’s passes over this place in 2010 and early 2011, added together` : f.guessed ? G`between 1997 and 2001 (the night could not be looked up)` : f.t1 - f.t0 > 1 ? C.fmtRange(f.t0, f.t1) : C.fmtDate(f.mjd));
    if (f.n) add(G`Built from`, f.survey === '2MASS' ? G`${f.n} Atlas Images of 2MASS, joined` : G`${nExp(f.n)}, the middle value of each pixel`);
    if (!f.pic) add(G`Noise (1σ)`, `${fx(f.sig, 3)} MJy/sr`);
    add(G`Source`, f.pic ? G`sky map (HiPS) at NASA/IPAC, as its makers stretched it: where the light lies is measured, not how bright it is` : f.survey === 'SPHEREx' ? G`SPHEREx level 2 exposures at NASA/IPAC` : f.survey === '2MASS' ? G`2MASS Atlas Images at NASA/IPAC` : G`WISE and NEOWISE single exposures (level 1b) at NASA/IPAC`);
  } else {
    add(G`Image`, it.title);
    add(G`Built from`, it.sub);
    if (it.det !== 0) { const d = it.det || S.det; add(G`Detector`, `D${d} (${C.DET_BANDS[d].map(dn).join('–')} µm)`); }
    if (it.sig) add(G`Noise (1σ)`, `${fx(it.sig, 3)} MJy/sr`);
    if (it.ep) add(G`Releases`, [...new Set(it.ep.frames.map(f => f.coll))].join(', '));
    add(G`Pixel flags`, G`Flags belong to single exposures: choose “Exposures” above, then read them here.`);
  }
  if (S.grid) add(G`Pixel scale`, G`${fx(vg().scale, 2)}″ (resampled, north up, east left)`);
  el.innerHTML = rows.join('');
  if (it.frame) {
    const f = it.frame;
    el.querySelectorAll('[data-flags]').forEach(b => { b.onclick = () => { stop(); S.flagsOn = true; loadFlags(f); }; });          // flags are one exposure's: the sequence waits on it
    // Once flags have been asked for, stepping to another exposure reads its flags too: after a pause, so that
    // stepping quickly through many exposures does not fetch them all, and never while the sequence plays.
    clearTimeout(flagTimer);
    if (S.flagsOn && !S.playing && !flagStore.has(flagKey(f)) && el.closest('details')?.open) {
      flagTimer = setTimeout(() => { if (S.seq[S.idx]?.frame === f && !S.playing && !flagStore.has(flagKey(f))) loadFlags(f); }, 700);
    }
    el.querySelectorAll('[data-bit]').forEach(b => { b.onclick = () => { S.flagBit = S.flagBit === +b.dataset.bit ? null : +b.dataset.bit; renderMeta(); paint(); }; });
  }
}
function setStatus(text, frac) {
  // frac -1: under way, how far not yet known (a bar that runs, so the page is not taken for one that hangs)
  $('status').innerHTML = text ? `${text}${frac === -1 ? '<div class="bar busy"><i></i></div>' : frac ? `<div class="bar"><i style="width:${Math.round(frac * 100)}%"></i></div>` : ''}` : '';
}

// ------------------------------------------------------------ search
let sesameFailed = 0;          // when the name resolver last answered at neither address
/** A name without the name resolvers (Info.byNameHere): also a topic's name in any of the six languages ("Kutup
 *  Yıldızı" is Polaris, "Andromeda Galaksisi" a place in the sky). Throws when VizieR was needed and did not answer. */
async function nameHere(name) {
  const key = Topics.fold(name);
  const it = key && Object.values(Topics.ITEMS).find(it => it.name && it.do && (it.do.name || it.do.sky)
    && [...(typeof it.name === 'string' ? [it.name] : Object.values(it.name)), ...(it.words || [])].some(n => Topics.fold(n) === key));
  if (it?.do.sky) return { name: Topics.say(it.name, Lang.lang), ra2000: it.do.sky[0], dec2000: it.do.sky[1], pmra: null, pmdec: null, plx: null, ra: it.do.sky[0], dec: it.do.sky[1] };
  return Info.byNameHere(it?.do.name || name);
}
async function resolveName(name) {
  // A star whose years were built for this site is known here, with its catalogue's motion and parallax: it opens while
  // no service answers (22 Dec 2026: "Luhman 16" was not found, though its pictures and its film are the site's own).
  const key = Topics.fold(name), own = Object.entries(S.yearsIdx || {}).find(([k, e]) => e.track && [e.name, builtName(k)].some(n => Topics.fold(n) === key));
  if (own) {
    const [ra2000, dec2000, pmra, pmdec, plx] = own[1].track, [ra, dec] = C.propagate({ ra: ra2000, dec: dec2000, pmra, pmdec }, 2000, C.epochNow());
    return { name: builtName(own[0]), ra2000, dec2000, pmra, pmdec, plx, ra, dec };
  }
  const parse = xml => {
    const num = (s, tag) => { const m = s.match(new RegExp(`<${tag}>\\s*([-+0-9.eE]+)`)); return m ? +m[1] : null; };
    const ra = num(xml, 'jradeg'), dec = num(xml, 'jdedeg');
    if (ra === null || dec === null) return null;
    const pm = xml.match(/<pm>([\s\S]*?)<\/pm>/), plx = xml.match(/<plx>([\s\S]*?)<\/plx>/), on = xml.match(/<oname>(.*?)<\/oname>/);
    const r = { name: on ? on[1].replace(/^(NAME|V\*|\*)\s+/, '') : name, ra2000: ra, dec2000: dec,
      pmra: pm ? num(pm[1], 'pmRA') : null, pmdec: pm ? num(pm[1], 'pmDE') : null, plx: plx ? num(plx[1], 'v') : null };
    const year = C.epochNow();
    [r.ra, r.dec] = C.propagate({ ra, dec, pmra: r.pmra, pmdec: r.pmdec }, 2000, year);
    return r;
  };
  // The CDS name resolver and its mirror at Harvard, both asked at once: the first to answer is believed (they are
  // one service in two places), so that a day on which Strasbourg does not answer costs nothing. Then SIMBAD
  // itself, which knows exact identifiers.
  let answered = false;                       // did any service answer at all?
  // Sesame failed a moment ago: what the site holds is looked at first, so that a known name does not wait for it
  let looked = false;
  const here = () => { if (looked) return null; looked = true; return nameHere(name).catch(() => null); };
  if (Date.now() - sesameFailed < 5 * 60000) { const v = await here(); if (v) return v; }
  const ask = async base => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
    try { const r = await fetch(base + encodeURIComponent(name), { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return parse(await r.text()); }
    finally { clearTimeout(timer); }
  };
  // A name the site knows itself does not wait for a service that is silent: after a second and a half it is taken from here
  // (25 December 2026, with Strasbourg off and Harvard mute: a star named on the map was "looked up" for ten seconds).
  const sesame = Promise.any(['https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?', 'https://vizier.cfa.harvard.edu/viz-bin/nph-sesame/-oxp/SNV?'].map(ask))
    .then(v => { answered = true; sesameFailed = 0; return v; }, () => { sesameFailed = Date.now(); /* neither could be reached */ return null; });
  { const v = await Promise.race([sesame, nap(1500).then(here).then(v => v || sesame)]); if (v) return v; }
  { const v = await here(); if (v) return v; }
  if (API) {
    try { const r = await fetch(`${API}/api/resolve?q=${encodeURIComponent(name)}`); if (r.ok) return await r.json(); } catch { /* fall through */ }
  }
  try { const v = await Info.byName(name); if (v) return v; answered = true; } catch { /* no answer */ }
  if (!answered) throw new Error('unreachable');
  return null;
}
const sepArcsec = (ra1, dec1, ra2, dec2) => Math.hypot((ra1 - ra2) * Math.cos(dec1 * Math.PI / 180), dec1 - dec2) * 3600;

// Words for shooting stars and their showers in the six languages, accents and spaces folded away (search: plain)
const METEOR = /meteor|yildizkaymasi|kayanyildiz|goktasiyagmuru|sternschnuppe|etoilefilante|spadajacagwiazd|estrellafugaz|lluviadeestrellas|perseid|geminid|leonid|quadrantid|orionid|lyrid|draconid|aquariid|taurid|ursid/;
// Telescopes by their names
const SCOPES = new Set(['hubble', 'hst', 'hubbleteleskobu', 'hubbleuzayteleskobu', 'hubblespacetelescope', 'jameswebb', 'webb', 'jwst', 'jameswebbteleskobu', 'jameswebbuzayteleskobu', 'jameswebbspacetelescope', 'spitzer', 'chandra', 'euclid', 'tess']);
async function search(text, called = '', mapFov = 0) {
  text = text.trim();
  if (!text) return;
  { const often = Names.meant(text); if (often?.star) text = often.star; else if (often?.id === 'moon' || often?.id === 'sun') text = often.id; }          // 'the North Star', 'dolunay'
  hideFigures();
  const size = fovPick();
  const co = C.parseCoords(text);
  if (co) {
    go({ ...co, size });
    // Old coordinates of a fast mover we know? Offer to jump to where it is now.
    for (const t of S.targets) {
      const k = t.resolved;
      if (!k || k.pmra == null || Math.hypot(k.pmra, k.pmdec) < 500) continue;
      const here = sepArcsec(co.ra, co.dec, t.ra, t.dec);
      let near = false;
      for (let y = 2000; y <= 2026; y += 0.5) {
        const [r, d] = C.propagate({ ra: k.ra2000, dec: k.dec2000, pmra: k.pmra, pmdec: k.pmdec }, 2000, y);
        if (sepArcsec(co.ra, co.dec, r, d) < 20) near = true;
      }
      if (near && here > 15) {
        const el = $('notice');
        el.innerHTML = G`These look like older coordinates of <b>${t.label}</b>. It has since moved ${fx((here / 60), 1)}′ from here.<br><button type="button">Jump to where it is now</button>`;
        el.hidden = false;
        el.querySelector('button').onclick = () => openTarget(t);
      }
    }
    return;
  }
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');          // "Plüton" and "Plutón" are Pluto
  const q = plain(text);
  // a body that is followed has one view, whatever size of field is chosen: its names open it, and only its names
  const led = followedNamed(text);
  if (led) return openTarget(led);
  // the Moon and the Sun have no place on this map: why, instead of 'no object of that name, check the spelling'
  if (['ay', 'moon', 'themoon', 'mond', 'dermond', 'lune', 'lalune', 'ksiezyc', 'luna', 'laluna'].includes(q)) {
    note(G`The Moon has no fixed place on this map: it crosses the whole sky in about a month, and SPHEREx maps what stays put.`, 14000);
    const a = document.createElement('a'); a.href = 'tonight.html'; a.textContent = T('note.tonightLink'); $('mapnote').append(' ', a);
    return;
  }
  // shooting stars and showers: in our own air, not on this map; the next shower is on Tonight
  const qi = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');          // 'yıldız kayması': the dotless i kept as an i
  if (METEOR.test(qi)) {
    note(G`Shooting stars are specks of dust burning up in our air, about 100 km up: SPHEREx, looking out from far above, does not map them. When the next meteor shower comes is on the Tonight page.`, 16000);
    const a = document.createElement('a'); a.href = 'tonight.html'; a.textContent = T('nav.tonight') || 'Tonight'; $('mapnote').append(' ', a);
    return;
  }
  // another telescope by its name ('Hubble' is also an asteroid, 2069, which is not what is meant)
  if (SCOPES.has(qi)) {
    note(G`${text} is a telescope, not a thing in the sky. What this site shows comes from another one, NASA’s SPHEREx.`, 14000);
    const a = document.createElement('a'); a.href = (NAV ? `${Lang.lang}/` : '') + (PAGE_FILES.spherex || 'what-is-spherex.html'); a.textContent = (NAV && NAV.spherex) || 'What is SPHEREx?';
    a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openSheet('spherex'); };
    $('mapnote').append(' ', a);
    return;
  }
  if (!Names.fixed(Lang.lang).length) { const tok = S.openTok; await Promise.race([Names.load().catch(() => null), nap(2500)]); if (tok !== S.openTok) return; }          // asked for before the list has come
  // a constellation: the map goes to it, wide enough to hold it, with its stick figure drawn
  const con = Names.findConstellation(text, Lang.lang);
  if (con) { showConstellation(con); return; }
  if (['gunes', 'sun', 'thesun', 'sonne', 'diesonne', 'soleil', 'lesoleil', 'slonce', 'sonce', 'sol', 'elsol'].includes(q)) {
    note(G`The Sun is never in SPHEREx’s view: it looks at the sky roughly 70 to 110 degrees away from the Sun.`, 12000);
    return;
  }
  const preset = q.length > 2 && S.targets.find(t => !t.follow && [t.label, t.slug, t.query, nameOf(t)].some(s => { const v = plain(s); return v.includes(q) || q.includes(v); }));
  if (preset && size === preset.size) return openTarget(preset);
  // a bright star by its name: the site's own list knows where it is, and it is shown from farther off (pointOpen)
  // so is a cluster, a nebula or a galaxy that fills the map: opened at its middle, the Pleiades were "an uncatalogued spot"
  const said = Names.meant(text)?.deep, bare = s => plain(s.replace(/^M\d+ (?=.)/, ''));          // 'Ülker'; 'M31 Andromeda' is also Andromeda
  const bright = !mapFov && !preset && Names.fixed(Lang.lang).find(o => (o.kind === 'star' || o.width >= 40) && (said && said === (o.also || o.name) || [o.name, o.also, o.query].some(s => s && (plain(s) === q || bare(s) === q))));
  if (bright) return pointOpen(bright);
  // "asteroid Iris", "(433) Eros", "2P/Encke": a body of the solar system is asked for outright
  const outright = Bodies.saysBody(text);
  if (outright && await openBody(text)) return;
  note(T('note.lookingUpName', { name: called || text }));
  // A star, a galaxy? Or an asteroid, a comet, a planet? Both are asked at once. A star of that name wins ("Mira" is
  // the star, not asteroid 3633); a body is opened when no star is known by the name, or when the star catalogues
  // have not answered four seconds after the orbit service has.
  const tok = ++S.openTok, ask = new AbortController();
  let orbitsFailed = false;          // a name no star has and Miriade could not be asked: "could not be reached", not "not found"
  const body = outright || mapFov ? Promise.resolve(null) : Bodies.lookup(text, SURVEY0, surveyDays(), ask.signal, () => { if (tok === S.openTok) note(orbitsSlow()); })
    .catch(e => { if (e.name !== 'AbortError') orbitsFailed = true; return null; });
  const star = resolveName(text).then(r => ({ r, reached: true }), () => ({ r: null, reached: false }));
  const first = await Promise.race([star, body.then(b => (b ? nap(4000).then(() => ({ slow: true })) : star))]);
  if (first.r) ask.abort();          // a star it is: the orbit service need not be asked any further
  if (tok !== S.openTok) return;
  const known = first.r ? null : await body;
  if (known && await openBody(text, null, {}, known)) return;
  const { r, reached } = first.slow ? await star : first;
  if (tok !== S.openTok) return;
  if (!r) {
    note(!reached ? T('note.unreachable') : orbitsFailed ? orbitsDown() : T('note.notFound', { name: text }), 8000);
    return;
  }
  note('');
  if (called) r.name = called;
  go({ ra: r.ra, dec: r.dec, size, track: r, target: preset || null, called, mapFov });
}

/**
 * A body of the solar system by name: find the days SPHEREx had it in view and open the patch of sky it was crossing
 * then, with its path. `when` (a day) picks the visit that holds it, for a link that reopens a view; otherwise the
 * visit in which the body stayed in one field for the most stops of the telescope. Resolves to false when no body
 * of that name is known, to true when the request has been dealt with (also when it could only be answered in words).
 */
const orbitsDown = () => G`The service that knows the orbits of asteroids and comets (Miriade, Paris Observatory) could not be reached just now.`;
const orbitsSlow = () => G`The service that knows the orbits of asteroids and comets (Miriade, Paris Observatory) is not answering just now. Trying again for up to two minutes…`;
async function openBody(text, when = null, view = {}, known = null) {
  const led = followedNamed(text);          // an address written before the body became a showcase object, or a name written in full
  if (led) { openTarget(led); return true; }
  const tok = ++S.openTok, say = (words, ms) => { if (tok === S.openTok) note(words, ms); };
  say(T('note.lookingUpName', { name: Info.localName(text) }));
  let b, visits, fine, v, o, name;
  try {
    const slow = () => say(orbitsSlow());
    b = known || await Bodies.lookup(text, SURVEY0, surveyDays(), undefined, slow);
    if (!b) return false;
    o = { num: b.kind === 'asteroid' ? b.num : null, name: b.name, cls: b.kind === 'planet' ? 'planet' : b.kind === 'comet' ? 'comet' : b.cls };
    name = Info.bodyName(o);
    say(G`Looking through SPHEREx's exposures for ${name}…`);
    visits = await Bodies.visitsOf(b.rows);
    if (tok !== S.openTok) return true;
    if (!visits.length) {          // Mercury and Venus never: SPHEREx looks 70 to 110 degrees from the Sun, they stay within 28 and 47
      say(G`SPHEREx has not had ${name} in view in the exposures published so far.` + (/^(Mercury|Venus)$/.test(b.name) ? ' ' + G`This planet never gets far enough from the Sun: SPHEREx looks at the sky roughly 70 to 110 degrees away from the Sun.` : ''), 12000);
      if (b.kind === 'planet' && tok === S.openTok) {          // where it is tonight, instead of a dead end
        const a = document.createElement('a'); a.href = 'tonight.html'; a.textContent = T('note.tonightLink'); $('mapnote').append(' ', a);
      }
      return true;
    }
    v = (when && visits.find(x => when >= x.t0 - 1 && when <= x.t1 + 1)) || [...visits].sort((p, q) => q.inField - p.inField || q.t1 - p.t1)[0];
    // its path through that field hour by hour (a fast one: every twenty minutes), with its distance
    const quick = v.rate > 60;
    fine = await Bodies.ephemeris(b.query, v.from - 0.75, Math.ceil((v.to - v.from + 1.5) * (quick ? 72 : 24)) + 1, quick ? '20m' : '1h', undefined, slow);
    if (!fine) throw new Error('no path');
  } catch (e) { console.error(e); say(orbitsDown(), 9000); return true; }
  if (tok !== S.openTok) return true;
  const at = Bodies.pathAt(fine.rows), p0 = at(v.from), p1 = at(v.to), dwarf = Info.bodyName(o) === Info.localName(b.name) && o.num;
  const body = { name: b.name, number: o.num, id: o.num || b.code || b.name, code: b.code, kind: b.kind, query: text, mag: v.v, sun: v.sun, earth: v.delta, from: v.from, to: v.to,
    moved: p0 && p1 ? sepArcsec(p0.ra, p0.dec, p1.ra, p1.dec) : 0, source: 'Miriade (IMCCE)', visits: visits.map(x => ({ mjd: x.mjd, t0: x.from, t1: x.to, stops: x.inField })) };
  const wiki = b.kind === 'planet' ? [`${b.name} (planet)`, b.name] : b.kind === 'comet' ? [b.name, `Comet ${b.name.replace(/^\S+\//, '')}`] : dwarf ? [`${b.name} (dwarf planet)`, b.name] : o.num ? [`${o.num} ${b.name}`] : [b.name];
  say(''); $('q').value = name;
  go({ ra: v.ra, dec: v.dec, size: view.size || v.size, mode: 'trail', ...(view.det ? { det: view.det } : {}), ...(view.mode ? { mode: view.mode } : {}),
    track: { name, eph: fine.rows.map(r => [+r.mjd.toFixed(5), +r.ra.toFixed(6), +r.dec.toFixed(6), +r.delta.toFixed(6)]), body }, info: { name, type: Info.bodyKindEn(o), body: true, wiki } });
  // Jupiter and Saturn are far brighter than anything SPHEREx is made for: the exposures show them, the numbers cannot
  if (/^(Jupiter|Saturn)$/.test(b.name)) setTimeout(() => say(G`${name} is too bright for SPHEREx: its detectors saturate, so the planet's own light cannot be measured here.`, 14000), 900);          // the kind in English: the header says it in the language in use
  return true;
}

const NAMED_FOV = 60;          // degrees: on a map as near as this the bright stars carry their names (pointsPlace); a press on a wider one goes to that part of the sky first (diveIn)
const DUST_FOV = 12;          // degrees: a wider map is too far out for a press to mean one object, and shows the points of the dust curtain and the stories (pointsPlace)
/** A click on the map: work out what is there today and open it. */
async function openAt(ra, dec, mapFov) {
  if (!Number.isFinite(ra) || !Number.isFinite(dec)) return;          // beside the globe there is no sky
  if (S.tapHook?.(ra, dec)) return;          // the guide's step that asks for a press on a star takes it (guide.js)
  if (pointOn() && pointPress?.(...(Sky.screenOf(ra, dec) || [-1, -1]))) return;          // the name of a constellation: told about, the phone stays held up
  const point = pointsPress(ra, dec); if (point) return point.open();
  if (mapFov > DUST_FOV && dustPress(ra, dec)) return dustFromMap();
  if (mapFov > NAMED_FOV && !pointOn()) { S.busyUntil = performance.now() + 9000; return diveIn(ra, dec, mapFov); }
  if (matchMedia('(pointer: coarse)').matches) { let seen = true; try { seen = !!localStorage.getItem('chrono-loupe-hint'); localStorage.setItem('chrono-loupe-hint', '1'); } catch { /* private mode */ }
    if (!seen) setTimeout(() => note(T('loupe.hint'), 5000), 2600); }
  S.busyUntil = performance.now() + 9000;
  if (pointOn()) pointEnd();          // a press on the map while it follows the phone: stay here, and go on as a press does
  if (mapFov > DUST_FOV) {                 // too far out to mean one object: dive in first
    note(T('note.zoomIn'), 3500);
    Sky.flyTo(ra, dec, Math.max(mapFov / 6, 2));
    return;
  }
  // How well can a click be aimed? A few pixels of the map, whatever that is on the sky at this zoom.
  const pixel = mapFov * 3600 / Math.max(200, $('map').clientWidth);
  const tok = ++S.openTok, r = clamp(12 * pixel, 8, 90), aim = clamp(5 * pixel, 5, 200), size = fovPick();
  const preset = S.targets.find(t => !t.follow && sepArcsec(ra, dec, t.ra, t.dec) < Math.max(20, Math.min(aim, 60)));          // a followed body is not at the place the list gives for it any more
  if (preset && size === preset.size) return openTarget(preset);
  note(T('note.lookingUp'));
  // The pictures do not wait for the name. It says which star was meant, and a catalogue at hand answers within a
  // second or so; but on 22 December 2026, with every address of SIMBAD down, a press showed nothing for 8 to 89
  // seconds, while the pictures themselves needed three. So the field opens without a name, which follows (takeStar).
  const press = { ra, dec, r, aim, asked: Info.identifyFull(ra, dec, r, aim, true) };          // by hand: a click inside a bright star's glare means the star
  const soon = await Promise.race([press.asked.catch(() => { press.asked = null; }), nap(NAME_WAIT)]);          // the answer; nothing where it failed or is still on its way
  if (tok !== S.openTok) return;
  note('');
  const info = soon?.best;
  if (info) go({ ra: info.ra, dec: info.dec, size, track: info, info, keepZoom: true });
  else go({ ra, dec, size, keepZoom: true, press: soon ? null : press });
}
const NAME_WAIT = 1200;          // ms
/**
 * A press on the wide map, where it means a part of the sky and not one object: the map goes there, the constellation is drawn and
 * named, and its bright stars carry names that can be pressed (pointsPlace). Near enough to see it, and far enough that at least one
 * name is on the screen. Until 25 December 2026 one came to a field of blue dots without a word on any of them.
 */
async function diveIn(ra, dec, mapFov) {
  const tok = ++S.openTok; hideFigures();
  await Promise.race([Names.load().catch(() => null), nap(1500)]);
  if (tok !== S.openTok) return;
  const con = Names.findConstellation(Names.latin(ra, dec), Lang.lang), whole = con && con.fov <= 58, at = whole ? [con.ra, con.dec] : [ra, dec];          // the whole figure where a screen can hold it; of the few longer ones the part that was pressed
  const near = Names.fixed(Lang.lang).reduce((c, o) => Math.max(c, Names.cosTo(o, ...at)), -1);
  if (!con) { note(T('note.zoomIn'), 3500); Sky.flyTo(ra, dec, Math.max(mapFov / 6, 2)); return; }
  note(T('note.dive', { con: con.name }), 14000);
  const flight = Sky.flyTo(...at, clamp(Math.max(whole ? con.fov : mapFov / 5, 2.6 * Math.acos(Math.min(1, near)) * 180 / Math.PI), 18, 58));
  drawConstellation(con);
  await flight; if (tok === S.openTok) pointsPlace();
}
/** A press nobody could name yet, from the address of its field (syncUrl). */
const pressOf = q => (+q.get('aim') > 0 ? { ra: +q.get('ra'), dec: +q.get('dec'), r: clamp(2.4 * q.get('aim'), 8, 90), aim: clamp(+q.get('aim'), 5, 200), asked: null } : null);

let noteTimer = 0;
function note(text, ms) {
  const el = $('mapnote');
  clearTimeout(noteTimer);
  el.textContent = text; el.hidden = !text;
  if (text && ms) noteTimer = setTimeout(() => { el.hidden = true; }, ms);
}

function syncUrl() {
  const p = new URLSearchParams();
  if (isPreset()) p.set('target', S.target.slug);
  else if (S.track?.body?.query) { p.set('sso', S.track.body.query); p.set('at', S.track.body.from.toFixed(2)); p.set('fov', S.size); }          // a body opened by name: the name, and which of its visits
  else {
    // the field's own middle, under which this device keeps it; the star beside it goes along below, or how wide the press
    // was that nobody could name yet
    const st = starToday(), [ra, dec] = st && farOff(st) ? st : [S.ra, S.dec];
    p.set('ra', ra.toFixed(5)); p.set('dec', dec.toFixed(5)); p.set('fov', S.size); if (S.press) p.set('aim', Math.round(S.press.aim));
    // a catalogued star in the ring: its place in 2000, its motion and parallax, and its name go with the link, so that
    // whoever opens it gets the star followed and measured (its walk in the Years view), not only the place
    const k = S.track;
    if (k && !k.eph && !k.body && k.ra2000 != null && (k.pmra || k.pmdec)) {
      p.set('star', [k.ra2000.toFixed(7), k.dec2000.toFixed(7), (+k.pmra || 0).toFixed(2), (+k.pmdec || 0).toFixed(2), (+k.plx || 0).toFixed(3)].join(','));
      if (k.name) p.set('name', k.name.replace(/\s+/g, ' ').trim());
    }
  }
  p.set('det', S.det); p.set('mode', S.mode);
  const followed = S.sel?.trail ? (S.movers?.tracks || []).indexOf(S.sel.trail) + 1 : 0;
  if (followed) p.set('body', followed);
  if (document.body.classList.contains('embed')) p.set('embed', '1');
  history.replaceState(history.state, '', '?' + p.toString());
}

// ------------------------------------------------------------ the search box's list: topics and names
// Someone who knows no name types "galaksi" or "kara delik", or nothing at all (27 Nov 2026: 32 of 40 such Turkish
// searches found nothing). The list under the box offers ready-made searches (topics) while it is empty, the things that
// fit what is typed as it is typed, and always the archives' own search (names, catalogues, coordinates).
const Finder = (() => {
  const box = $('finder'), q = $('q');
  let rows = [], at = -1, inTopic = null;
  const L = () => Lang.lang, W = k => Topics.say(Topics.WORDS[k], L());
  const targetOf = slug => S.targets.find(t => t.slug === slug);
  const sheetName = id => (id === 'planetx' ? T('tour.px.title') : (NAV && NAV[id]) || id);
  const usable = id => { const d = Topics.ITEMS[id]?.do; return !!d && (!d.target || !!targetOf(d.target)) && (!d.compare || d.compare.every(targetOf)); };
  const nameOfItem = id => {
    const d = Topics.ITEMS[id].do;
    if (d.target) { const t = targetOf(d.target); return t ? nameOf(t) : id; }
    if (d.sheet) return sheetName(d.sheet);
    return Topics.say(Topics.ITEMS[id].name, L());
  };
  const lineOf = id => {
    const it = Topics.ITEMS[id], d = it.do;
    if (d.target) { const t = targetOf(d.target); return t?.type ? G(t.type) : ''; }
    return [Topics.kindWord(it.kind, L()), it.note ? Topics.say(it.note, L()) : ''].filter(Boolean).join(' · ');
  };
  // the site's own names of its showcase objects and pages, in the language in use, to be found by too
  const extra = () => {
    const o = {};
    for (const [id, it] of Object.entries(Topics.ITEMS)) {
      const d = it.do;
      if (d.target) { const t = targetOf(d.target); if (t) o[id] = [nameOf(t), t.label]; }
      else if (d.sheet) o[id] = [sheetName(d.sheet)];
    }
    return o;
  };
  const shown = () => !box.hidden;
  function hide() { box.hidden = true; at = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
  function row(r, i, chip) {
    const id = `fnd${i}`;
    if (r.kind === 'topic') {
      const t = Topics.topic(r.id), name = esc(Topics.say(t.name, L()));
      return chip ? `<button type="button" role="option" id="${id}" class="fchip" data-i="${i}">${name}</button>`
        : `<button type="button" role="option" id="${id}" class="frow topic" data-i="${i}"><b>${name}</b><span>${esc(W('count').replace('{n}', t.items.filter(usable).length))}</span></button>`;
    }
    if (r.kind === 'search') return `<button type="button" role="option" id="${id}" class="frow plain" data-i="${i}"><b>${esc(W('searchFor').replace('{q}', r.text))}</b></button>`;
    if (r.kind === 'con') return `<button type="button" role="option" id="${id}" class="frow" data-i="${i}"><b>${esc(r.con.name)}</b><span>${esc(G`Constellation`)}</span></button>`;
    if (r.kind === 'closer') return `<button type="button" role="option" id="${id}" class="frow closer" data-i="${i}"><b>${esc(closerName(r.place))}</b><span>${esc(T('closer.btn'))}</span></button>`;
    return `<button type="button" role="option" id="${id}" class="frow" data-i="${i}"><b>${esc(nameOfItem(r.id))}</b><span>${esc(lineOf(r.id))}</span></button>`;
  }
  function render() {
    if (pointOn()) { hide(); return; }          // the phone held up: the box finds things in the sky above, with its own list
    const text = q.value.trim(), home = !text && !inTopic;
    let head = '';
    if (inTopic) {
      const t = Topics.topic(inTopic);
      rows = t.items.filter(usable).map(id => ({ kind: 'item', id }));
      head = `<button type="button" class="fback" data-back>← ${esc(W('back'))}</button><p class="ftitle">${esc(Topics.say(t.name, L()))}</p><p class="fsay">${esc(Topics.say(t.say, L()))}</p>`;
    } else if (home) {
      rows = Topics.TOPICS.map(t => ({ kind: 'topic', id: t.id }));
      head = `<p class="ftitle">${esc(W('ask'))}</p>`;
    } else {
      const plainT = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');
      const found = METEOR.test(plainT) || SCOPES.has(plainT) ? [] : Topics.find(text, L(), extra());          // a shower or a telescope: the search below says why it is not here
      rows = found.filter(r => r.kind === 'topic' || usable(r.id));
      // a constellation by its name: first, unless something is called exactly that (Orion: the nebula, then the constellation)
      const con = Names.findConstellation(text, L());
      if (con && !rows.some(r => Topics.ITEMS[r.id]?.do?.con === con.latin)) rows.splice(found[0]?.score >= 100 && rows.length ? 1 : 0, 0, { kind: 'con', con });          // not twice: eight are topics' items
      // a place with Roman's picture behind the map's: beside the object itself, or first where its name fits better than anything else
      for (const place of closer) { const s = Topics.fits(text, [...Object.values(place.name), ...(place.words || [])]); if (s >= 50) rows.splice(s > (found[0]?.score || 0) ? 0 : 1, 0, { kind: 'closer', place, score: s }); }
      rows.push({ kind: 'search', text });
    }
    box.innerHTML = head + `<div class="${home ? 'fchips' : 'flist'}">${rows.map((r, i) => row(r, i, home)).join('')}</div>` + (home ? `<p class="fhint">${esc(W('hint'))}</p>` : '');
    box.setAttribute('aria-label', W('label'));
    box.hidden = false; at = -1; q.setAttribute('aria-expanded', 'true'); q.removeAttribute('aria-activedescendant');
    box.querySelector('[data-back]')?.addEventListener('click', () => { inTopic = null; render(); refocus(); });
  }
  // a mouse or the keys keep the typing in the box; a finger does not (the keyboard would cover the list)
  let byTouch = false;
  const refocus = () => { if (!byTouch) q.focus({ preventScroll: true }); };
  box.addEventListener('pointerdown', e => { byTouch = e.pointerType === 'touch'; if (!byTouch) e.preventDefault(); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) act(+b.dataset.i); });
  function mark(i) {
    at = i; box.querySelectorAll('[role=option]').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    if (i >= 0) { q.setAttribute('aria-activedescendant', `fnd${i}`); $(`fnd${i}`)?.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
  }
  function act(i) {
    const r = rows[i]; if (!r) return;
    if (r.kind === 'topic') { inTopic = r.id; render(); refocus(); count('topic-' + r.id); return; }
    if (r.kind === 'search') { hide(); submitSearch(); return; }
    if (r.kind === 'con') { hide(); inTopic = null; q.value = r.con.name; count('con-' + r.con.latin); afterSearchCloses(() => { hideFigures(); showConstellation(r.con); }); return; }
    if (r.kind === 'closer') { hide(); inTopic = null; q.value = closerName(r.place); afterSearchCloses(() => closerOpen(r.place)); return; }          // not counted here: the count would say which
    open(r.id);
  }
  function open(id) {
    const d = Topics.ITEMS[id].do, name = nameOfItem(id);
    hide(); inTopic = null; q.value = name; count('item-' + id);
    afterSearchCloses(() => {
      if (d.sky) {
        const there = () => go({ ra: d.sky[0], dec: d.sky[1], size: fovPick(), called: name, mapFov: d.sky[2] });
        // the centre of the galaxy, looked for the first time: the dust curtain first, and behind it what SPHEREx has there
        // what fills the map is shown whole on it, as when its name is pressed there: opened at its middle, the Pleiades were "an uncatalogued spot"
        if (d.sky[2] >= 1 && id !== 'gc') pointOpen({ kind: 'deep', name, what: Topics.kindWord(Topics.ITEMS[id].kind, L()), ra: d.sky[0], dec: d.sky[1], fov: d.sky[2] });
        else if ((id === 'gc' || id === 'sgra') && !dustSeen()) dustOpen(T('dust.place'), how => { if (how !== 'back') there(); }); else there();
      }
      else if (d.con) { const c = Names.findConstellation(d.con, L()); if (c) { hideFigures(); showConstellation(c); } else search(d.con); }
      else if (d.name) search(d.name, name);
      else if (d.target) openTarget(targetOf(d.target));
      else if (d.body) openBody(d.body);
      else if (d.compare) compareReady(d.compare, Topics.say(Topics.ITEMS[id].tell, L()));
      else if (d.sheet) openSheet(d.sheet);
      else if (d.href) location.href = d.href + (L() !== 'en' ? `?lang=${L()}` : '');
    });
  }
  const count = path => tally(`search-${path}`, path);
  q.addEventListener('focus', () => { if (!shown()) render(); closerLoad().then(() => { if (shown() && q.value.trim() && !inTopic && at < 0) render(); }); });
  q.addEventListener('input', () => { inTopic = null; render(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && !shown()) { e.preventDefault(); render(); return; }
    if (!shown()) return;
    const n = rows.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(n - 1, at + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(-1, at - 1)); }
    else if (e.key === 'Enter') {
      // a picked line; or, typed, a topic or a thing that fits the words well (not coordinates: those go to the archives' search)
      const strong = !inTopic && q.value.trim() && !C.parseCoords(q.value) && rows[0] && rows[0].kind !== 'search' && (rows[0].kind === 'con' || (rows[0].kind === 'closer' && rows[0].score >= 60 && !/\d/.test(q.value)) || Topics.find(q.value, L(), extra())[0]?.score >= 60);          // 60: a slip of a letter too ("glaksi")
      if (at >= 0 || strong) { e.preventDefault(); e.stopImmediatePropagation(); act(at >= 0 ? at : 0); }
      else hide();
    } else if (e.key === 'Escape') {
      if (inTopic) { e.preventDefault(); e.stopImmediatePropagation(); inTopic = null; render(); } else hide();
    }
  });
  // the list closes when something else is pressed, or when the keys leave the search for another part of the page
  document.addEventListener('pointerdown', e => {
    if ($('search').contains(e.target) || $('searchbtn').contains(e.target)) return;
    if (shown()) hide();
    if ($('top').classList.contains('searching') && document.activeElement !== q) searchBox(false);
  }, true);
  $('search').addEventListener('focusout', e => { if (e.relatedTarget && !$('search').contains(e.relatedTarget)) hide(); });
  return { hide, render, shown, open };
})();
function submitSearch() { const text = $('q').value; Finder.hide(); afterSearchCloses(() => { if (pointOn() && pointFind) pointFind(text); else search(text); }); }
/**
 * Close the phone's search and then do what was asked. Its box was a step in the browser's history (Back closes it);
 * closing it goes one step back, and the page's address must be written after that step, not before: a place opened
 * at once (a topic's line, coordinates) would otherwise keep the address of the view before it (27 Nov 2026).
 */
function afterSearchCloses(fn) {
  const was = $('top').classList.contains('searching');
  searchBox(false); $('q').blur();
  if (!was || !backOn) { fn(); return; }
  let done = false;
  const run = () => { if (done) return; done = true; window.removeEventListener('popstate', run); fn(); };
  window.addEventListener('popstate', run); setTimeout(run, 400);
}

// ------------------------------------------------------------ events
$('search').onsubmit = e => { e.preventDefault(); submitSearch(); };          // the phone held up: found in the sky above
// Phones: the search box opens from its button, across the top of the map, and steps aside again when it is left.
function searchBox(on) { $('top').classList.toggle('searching', on); $('searchbtn').setAttribute('aria-expanded', String(on)); }
$('searchbtn').onclick = () => { closeMenu(); searchBox(true); $('q').focus(); };
$('search').addEventListener('focusout', e => { if (!$('search').contains(e.relatedTarget) && $('finder').hidden) searchBox(false); });
$('q').addEventListener('keydown', e => { if (e.key === 'Escape' && $('top').classList.contains('searching')) $('q').blur(); });
$('fov').onchange = () => { const [ra, dec] = middle(); if (S.grid || S.ra) go({ ra, dec, size: +$('fov').value, target: S.target, track: S.track, info: S.info?.body ? S.info : null, press: S.press, same: true }); };
$('play').onclick = () => { S.wantPlay = false; S.playing ? stop() : play(); };
$('prev').onclick = () => { S.wantPlay = false; stop(); step(-1); };
$('next').onclick = () => { S.wantPlay = false; stop(); step(1); };
$('seek').oninput = e => { S.wantPlay = false; stop(); S.idx = +e.target.value; show(); };
$('fps').onchange = e => { S.fps = +e.target.value; if (S.playing) play(); };
for (const b of $('modes').children) b.onclick = () => { stop(); S.mode = b.dataset.mode; S.seq = []; S.idx = 0; renderModes(); rebuild(); syncUrl(); };
$('white').oninput = e => { S.white = +e.target.value; paint(); };
$('invert').onchange = e => { S.invert = e.target.checked; paint(); };
$('smooth').onchange = e => { S.smooth = e.target.checked; paint(); };
$('gaia').onchange = e => { S.showGaia = e.target.checked; paint(); };
$('marks').onchange = e => { S.marks = e.target.checked; paint(); };
$('bandsOn').onchange = e => { S.showBands = e.target.checked; drawPlots(); };
$('ptsOn').onchange = e => { S.showPts = e.target.checked; drawPlots(); };

$('wise').onchange = e => { S.showWise = e.target.checked; if (S.showWise) loadCatwise(); paint(); };
$('mask').onchange = e => { S.mask = e.target.checked; paint(); };
$('resetview').onclick = () => { resetView(); paint(); };
document.addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if (tourIdx >= 0 && (e.key === 'PageDown' || e.key === 'n')) { e.preventDefault(); return tourGo(tourIdx + 1); }
  if (tourIdx >= 0 && (e.key === 'PageUp' || e.key === 'b')) { e.preventDefault(); return tourGo(tourIdx - 1); }
  if (!$('sheetwrap').hidden && e.key === 'Escape') return closeSheet();
  if (e.key === 'Escape' && $('nav').classList.contains('open')) return closeMenu();
  if (coachAt >= 0 && e.key === 'Escape') return coachEnd();
  if (tourIdx >= 0 && e.key === 'Escape') return tourEnd();
  // A focused control keeps its own keys: the space bar presses a button or ticks a box, the arrows move a slider.
  if (!$('sheetwrap').hidden || e.target.closest?.(e.key === ' ' ? 'button, a, summary, input, select, textarea, [role=button]' : 'input, select, textarea')) return;
  if (e.key === ' ') { e.preventDefault(); S.wantPlay = false; S.playing ? stop() : play(); }
  else if (e.key === 'ArrowRight') { S.wantPlay = false; stop(); step(1); }
  else if (e.key === 'ArrowLeft') { S.wantPlay = false; stop(); step(-1); }
});
new ResizeObserver(() => paint()).observe(cv);

// pointer: tap = measure, drag = pan, pinch / wheel = zoom
const ptrs = new Map(); let pinch = null;
function clampView() {
  const n = vg().n; S.view.z = clamp(S.view.z, 1, 32);
  const half = n / (2 * S.view.z);                       // the image always fills the frame
  S.view.cx = clamp(S.view.cx, half - 0.5, n - 0.5 - half); S.view.cy = clamp(S.view.cy, half - 0.5, n - 0.5 - half);
  // Not zoomed in: a vertical swipe scrolls the page. Zoomed in: dragging pans the image.
  cv.classList.toggle('zoomed', S.view.z > 1.01);
}
function resetView() {
  if (!S.grid) return;
  const c = (vg().n - 1) / 2; S.view = { z: 1, cx: c, cy: c };
  cv.classList.remove('zoomed');
}
function zoomAt(X, Y, factor) {
  const [gx, gy] = c2g(X, Y);
  S.view.z = clamp(S.view.z * factor, 1, 32);
  const W = cv.clientWidth, H = cv.clientHeight, s = W / vg().n * S.view.z;
  S.view.cx = gx - (X - W / 2) / s; S.view.cy = gy + (Y - H / 2) / s;
  clampView(); paint();
}
cv.addEventListener('pointerdown', e => {
  if (!S.grid) return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY, moved: false });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; a.moved = b.moved = true; }          // two fingers zoom: neither is a tap, even one that never moved
});
cv.addEventListener('pointermove', e => {
  if (!S.grid) return;
  const p = ptrs.get(e.pointerId);
  if (!p) {
    const [gx, gy] = c2g(e.offsetX, e.offsetY), [ra, dec] = C.gridToSky(vg(), gx, gy);
    $('readout').textContent = `${C.fmtSex(ra, dec)}   (${ra.toFixed(5)}°, ${dec.toFixed(5)}°)`; $('readout').classList.add('mono');
    return;
  }
  const dx = e.offsetX - p.x, dy = e.offsetY - p.y;
  p.x = e.offsetX; p.y = e.offsetY;
  if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) p.moved = true;
  if (ptrs.size === 1 && p.moved) {
    const s = cv.clientWidth / vg().n * S.view.z;
    S.view.cx -= dx / s; S.view.cy += dy / s; clampView(); paint();
  } else if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    a.moved = b.moved = true;
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch.d); pinch.d = d;
  }
});
const endPtr = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (p && !p.moved && e.type === 'pointerup' && S.grid) pick(e.offsetX, e.offsetY);
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { if (!S.grid) return; e.preventDefault(); zoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
cv.addEventListener('dblclick', e => { if (S.grid) zoomAt(e.offsetX, e.offsetY, 2); });

function pick(X, Y) {
  if (followed()) return;          // the images are centred on the body: no other spot keeps its place in them
  if (S.mode === 'years') return;          // the ring stays on what was chosen in the other views
  const [gx, gy] = c2g(X, Y), it = S.seq[S.idx];
  // Clicking on the tracked target's predicted spot re-attaches the moving aperture.
  if (S.track && it) { const t = trackPos(it.mjd); if (Math.hypot(t[0] - gx, t[1] - gy) < 3) { S.sel = { follow: true }; paint(); renderMotion(); refreshPlots(); return; } }
  const own = !!it?.img, img = own ? it.img : S.deep, was = S.sel?.trail;
  S.sel = img ? C.snap(img, S.grid.n, gx, gy, own ? it.sig : S.deepSig) : { x: gx, y: gy };          // the middle of the star pressed, not where the finger fell
  if (was || S.mode === 'trail') { S.mode = 'frames'; rebuild(); renderMovers(); syncUrl(); }
  paint(); renderMeta(); renderMotion(); refreshPlots();
}

// ------------------------------------------------------------ share and export
const slugOf = () => (S.target?.label || S.info?.name || `${S.ra.toFixed(4)}_${S.dec.toFixed(4)}`).replace(/[^A-Za-z0-9+.-]+/g, '_').replace(/^_|_$/g, '');
let exportTimer = 0;
function exportNote(text) {
  const el = $('exportnote'); el.textContent = text;
  clearTimeout(exportTimer); if (text) exportTimer = setTimeout(() => { el.textContent = ''; }, 5000);
}
$('citebtn').title = T('cite.btn');
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
$('citebtn').onclick = async () => {
  const name = S.target ? nameOf(S.target) : S.info?.name || `${S.ra.toFixed(4)}°, ${S.dec >= 0 ? '+' : ''}${S.dec.toFixed(4)}°`;
  const day = new Date().toISOString().slice(0, 10);
  const ref = `${name}. ChronosphereX, ${location.href} (${T('cite.accessed')} ${day}). ${T('cite.data')}: NASA SPHEREx (NASA/IPAC IRSA), Gaia DR3${filmKey() ? ', Gaia DR4' : ''}, CatWISE2020, SIMBAD.`;
  try { await navigator.clipboard.writeText(ref); exportNote(T('cite.copied')); } catch { exportNote(ref); }
};
$('copylink').onclick = async () => {
  // a phone or tablet: its own share sheet (the app has one too); a computer: the link is copied
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    const name = S.target ? nameOf(S.target) : S.info?.name || S.track?.name || '';
    try { await navigator.share({ title: name ? `${name} · ChronosphereX` : 'ChronosphereX', url: location.href }); return; }
    catch (e) { if (e?.name === 'AbortError') return; }          // closed without sharing: nothing to say
  }
  try { await navigator.clipboard.writeText(location.href); exportNote(G`Link copied. It reopens exactly this view.`); }
  catch { exportNote(location.href); }
};
$('savepng').onclick = () => {
  if (!S.seq.length) return exportNote(G`Nothing to save yet.`);
  cv.toBlob(b => { if (b) { download(b, `chronospherex_${slugOf()}_D${S.det}_${S.mode}.png`); exportNote(G`Image saved.`); } }, 'image/png');
};
$('savecsv').onclick = () => {
  const pts = S.pts || [];
  if (!pts.length) return exportNote(G`No measurements yet: pick a star in the image.`);
  const relative = S.haloDets?.length > 0 && !S.haloAnchored, q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['date_utc', 'mjd', 'detector', 'wavelength_um', relative ? 'relative_brightness' : 'flux_mJy', relative ? 'relative_error' : 'flux_error_mJy', 'method', 'release', 'exposure', 'source_file', 'status'];
  const rows = [...pts].sort((a, b) => a.mjd - b.mjd).map(p => [C.fmtDate(p.mjd, true).replace(' UTC', ''), p.mjd.toFixed(5), p.det, p.lam.toFixed(4),
    p.flux.toPrecision(5), p.err.toPrecision(3), p.halo ? (relative ? 'halo (relative)' : 'halo joined to neighbouring detector (approximate)') : `aperture 9.2 arcsec${p.spoiled === 'star' ? '; a catalogued star behind it adds to this one' : p.spoiled === 'fault' ? '; faulty pixels in the aperture' : ''}`,
    q(p.frame.coll), q(p.frame.id), q(p.frame.url),
    p.faulty ? `faulty: marked ${FAULT} by the SPHEREx pipeline` : p.spoiled ? (p.spoiled === 'star' ? 'a star behind it adds light' : 'faulty pixels') : p.halo ? 'approximate' : p.common ? `good (marked ${FAULT}, as most exposures of this bright spot are)` : p.faulty === false ? 'good' : 'not checked'].join(','));
  // Say which spot was measured: the object itself, or another star the user circled in its field.
  const trail = S.sel?.trail, path = bodyStops();
  const own = !trail && (!!S.sel?.follow || !S.grid || (S.sel && Math.hypot(S.sel.x - (S.grid.n - 1) / 2, S.sel.y - (S.grid.n - 1) / 2) < 3));
  const [sra, sdec] = trail ? C.gridToSky(S.grid, trail.sightings[0].x, trail.sightings[0].y) : own ? starToday() || [S.ra, S.dec] : C.gridToSky(S.grid, S.sel.x, S.sel.y);
  const what = trail ? `${bodyLabel(trail)}, a body of the solar system passing through the field of ${slugOf()}, followed from stop to stop; the position is where it was first seen`
    : own ? `${slugOf()}${path ? ', followed along its orbit' : S.sel?.follow ? ', following its catalogued motion' : ''}` : `a spot in the field of ${slugOf()}`;
  const pos = `# ChronosphereX: ${what}. RA ${sra.toFixed(6)} Dec ${sdec.toFixed(6)} (ICRS). SPHEREx level-2 exposures from NASA/IPAC IRSA.\n# ${location.href}\n`;
  const name = own ? slugOf() : `${sra.toFixed(5)}_${sdec >= 0 ? '+' : ''}${sdec.toFixed(5)}`;
  download(new Blob([pos + head.join(',') + '\n' + rows.join('\n') + '\n'], { type: 'text/csv' }), `chronospherex_${name}_measurements.csv`);
  exportNote(G`${pts.length} measurements saved.`);
};
/**
 * The measured places of the body being followed, as a report in the Minor Planet Center's format (ADES): one line
 * for every moment at which the search found it. The two detectors that looked at once make one observation. Where
 * the spacecraft was at each moment comes from the exposure's header.
 */
const reportTrack = () => S.sel?.trail || (S.sel?.follow && S.track?.eph ? (S.movers?.tracks || []).find(t => t.body?.own) : null) || null;
function showReportAsk(on) {
  $('reportask').hidden = !on;
  if (on) { try { $('reporter').value = localStorage.getItem('chrono-reporter') || ''; } catch { /* private mode */ } $('reporter').focus(); }
}
function askReport() {
  // the Minor Planet Center keeps the positions of minor planets, comets and far-out moons: a planet or one of its large moons is none of them
  const who = reportTrack()?.body;
  if (who && (Info.isMajor(who) || (who.own && S.track?.body?.kind === 'planet'))) return exportNote(G`A planet or one of its moons is not reported to the Minor Planet Center: there is no file to write for this one.`);
  if (!reportTrack()) return exportNote(S.movers?.state !== 'done' ? G`The search for moving dots is still at work: try again in a moment.`
    : S.sel?.follow && S.track?.eph ? G`The search did not find it in these images: there are no measured places to save.` : G`Follow a passing body first: its measured places are what the file holds.`);
  showReportAsk(true);
  $('reportask').scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
}
async function saveReport() {
  const t = reportTrack(), who = $('reporter').value.trim().replace(/[|\n\r]+/g, ' ').slice(0, 60);
  if (!t) return showReportAsk(false);
  try { localStorage.setItem('chrono-reporter', who); } catch { /* private mode */ }
  const by = new Map();
  for (const q of t.sightings) for (const c of q.hits) { const k = `${c.stop}:${c.sub}`; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
  exportNote(G`Reading where the spacecraft was at each exposure…`);
  const groups = [...by.values()], obs = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < groups.length) {
      const hits = groups[next++], f = hits[0].frame, w = hits.reduce((k, c) => k + c.snr, 0);
      const sc = await Archive.whereWasIt(f, S.abort.signal).catch(() => null);
      if (!sc) continue;
      const [ra, dec] = C.gridToSky(S.grid, hits.reduce((k, c) => k + c.x * c.snr, 0) / w, hits.reduce((k, c) => k + c.y * c.snr, 0) / w), snr = Math.hypot(...hits.map(c => c.snr));
      obs.push({ mjd: f.mjd, ra, dec, rms: Bodies.placeError(snr), sc, snr, exp: f.exp, remark: `${[...hits].sort((p, q) => p.det - q.det).map(c => `D${c.det} ${c.lam.toFixed(2)} um`).join(', ')}; ${f.id}` });
    }
  }));
  if (obs.length < 2) return exportNote(G`Too few places could be measured for a report.`);
  const own = t.body?.own ? S.target?.body || S.track?.body : null, first = [...obs].sort((a, b) => a.mjd - b.mjd)[0];
  const id = Bodies.reportId(own ? { num: own.number, name: S.track?.name, code: own.code } : t.body, first.ra, first.dec, first.mjd);
  const text = Bodies.ades(id, obs, who || 'NAME OF THE PERSON WHO MEASURED (initials and surname)', [
    'Measured with ChronosphereX (chronospherex.com) in SPHEREx level-2 exposures from NASA/IPAC IRSA.',
    'Places: centroids in exposures resampled to 3.1 arcsec pixels. Astrometry of each exposure by the SPHEREx pipeline, tied to Gaia DR3.',
    'pos1 to pos3: the spacecraft at mid-exposure, from the keywords X_SC, Y_SC, Z_SC of each exposure.',
    'Archival data: the Minor Planet Center asks to be contacted before such observations are submitted.']);
  download(new Blob([text], { type: 'text/plain' }), `chronospherex_${(id.permID || id.provID || id.trkSub).replace(/[^A-Za-z0-9]+/g, '_')}_positions_ades.psv`);
  showReportAsk(false);
  exportNote(G`${obs.length} positions saved, in the Minor Planet Center's format.`);
}
$('saveades').onclick = askReport;
$('reportsave').onclick = saveReport;
$('reportcancel').onclick = () => showReportAsk(false);
$('reporter').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveReport(); } });
const canRecord = !!(window.MediaRecorder && cv.captureStream);
if (!canRecord) $('savevideo').hidden = true;
/**
 * One image of the film that "Save video" makes, 1080 x 1350: the image as shown with its markings, and round it what
 * somebody who has never seen the page needs to make sense of it — the object's name, the image's date and telescope,
 * how far through the sequence it is, and where to open it.
 */
const film = document.createElement('canvas'); film.width = 1080; film.height = 1350;
const plainText = html => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };
function filmFrame(name) {
  const c = film.getContext('2d'), it = S.seq[S.idx], W = film.width, top = 132, side = 1080;
  c.fillStyle = '#0a0908'; c.fillRect(0, 0, W, film.height);
  const k = Math.min(side / cv.width, side / cv.height), w = cv.width * k, h = cv.height * k;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(cv, (W - w) / 2, top + (side - h) / 2, w, h);
  c.textBaseline = 'alphabetic';
  // above the image: the name, and where this can be opened
  c.textAlign = 'right'; c.fillStyle = '#f2c14e'; c.font = '500 34px "IBM Plex Sans", system-ui, sans-serif';
  c.fillText('chronospherex.com', W - 44, 84);
  const room = W - 88 - c.measureText('chronospherex.com').width - 36;
  c.textAlign = 'left'; c.fillStyle = '#f3eee6';
  let size = 66; do { c.font = `${size}px "Instrument Serif", Georgia, serif`; size -= 4; } while (c.measureText(name).width > room && size > 30);
  c.fillText(name, 44, 92);
  if (!it) return;
  // below it: when and with which telescope, as the page's own caption says, and how far through the sequence
  const y = top + side;
  c.fillStyle = it.color || epochColor(it.mjd); c.beginPath(); c.arc(60, y + 48, 13, 0, 2 * Math.PI); c.fill();
  c.fillStyle = '#f3eee6'; c.font = '56px "Instrument Serif", Georgia, serif'; c.fillText(plainText(it.title), 88, y + 66);
  c.textAlign = 'right'; c.fillStyle = '#b0a79a'; c.font = '30px "IBM Plex Mono", ui-monospace, monospace'; c.fillText(`${S.idx + 1} / ${S.seq.length}`, W - 44, y + 62);
  c.textAlign = 'left'; c.font = '28px "IBM Plex Mono", ui-monospace, monospace';
  let sub = `${it.det === 0 ? '' : `D${it.det || S.det} · `}${plainText(it.sub)}`;
  while (c.measureText(sub).width > W - 88 && sub.includes(' · ')) sub = sub.slice(0, sub.lastIndexOf(' · '));          // what does not fit is left off from the end
  c.fillText(sub, 44, y + 112);
}
$('savevideo').onclick = async () => {
  if (S.seq.length < 2) return exportNote(G`There is only one image here: nothing to animate.`);
  // MP4 where the browser can write it (it plays everywhere and can be posted as it is), WebM otherwise
  const type = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  if (!type) return exportNote(G`This browser cannot record video.`);
  S.wantPlay = false; stop();
  const name = S.target ? nameOf(S.target) : S.info?.name || S.track?.name || `${S.ra.toFixed(4)}° ${S.dec >= 0 ? '+' : ''}${S.dec.toFixed(4)}°`;
  try { await Promise.all(['66px "Instrument Serif"', '500 34px "IBM Plex Sans"', '30px "IBM Plex Mono"'].map(f => document.fonts.load(f))); } catch { /* drawn in the fonts at hand */ }
  const stream = film.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 }), chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const finished = new Promise(r => { rec.onstop = r; });
  const hold = Math.max(250, 1000 / S.fps), loops = S.seq.length <= 4 ? 3 : 1, n = loops * S.seq.length;
  exportNote(G`Recording…`);
  // every image is drawn again and again while it is held, so that the film runs at an even pace
  const held = async ms => { const until = performance.now() + ms; while (performance.now() < until) { filmFrame(name); await new Promise(r => requestAnimationFrame(r)); } };
  S.idx = 0; show(); filmFrame(name); rec.start();
  for (let k = 0; k < n; k++) { S.idx = k % S.seq.length; show(); await held(k === 0 ? hold + 700 : k === n - 1 ? hold + 1000 : hold); }
  rec.stop(); await finished; stream.getTracks().forEach(t => t.stop());
  const ext = type.includes('mp4') ? 'mp4' : 'webm', file = new File(chunks, `chronospherex_${slugOf()}_D${S.det}_${S.mode}.${ext}`, { type: type.split(';')[0] });
  // On a phone or tablet the film can go straight to another app: that needs a fresh press, so it is offered beside
  // saving it. On a computer it is saved at once, as before (some desktop browsers can share files too, but there a
  // file in the downloads folder is what is wanted).
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    clearTimeout(exportTimer);
    const el = $('exportnote'); el.innerHTML = `${G`Video ready.`} <button type="button" data-share>${G`Share`}</button> <button type="button" data-keep>${G`Save`}</button> <button type="button" class="x" data-x aria-label="${G`Close`}">×</button>`;
    el.querySelector('[data-share]').onclick = () => navigator.share({ files: [file], title: name, text: `${name} · chronospherex.com` }).then(() => exportNote('')).catch(() => {});
    el.querySelector('[data-keep]').onclick = () => { download(file, file.name); exportNote(G`Video saved.`); };
    el.querySelector('[data-x]').onclick = () => exportNote('');
  } else { download(file, file.name); exportNote(G`Video saved.`); }
};

// ------------------------------------------------------------ map controls
let sweeping = false, sweepTok = 0;
// The colours the guided tour steps through: three per detector, enough to tell the story and few enough to keep offline.
const TOUR_FRAMES = [2, 8, 14, 20, 25, 31, 37, 43, 48, 54, 60, 66, 71, 77, 83, 89, 95, 100];
const nap = ms => new Promise(r => setTimeout(r, ms));
/** Fetch map tiles ahead of time. They land in this device's storage, where the map then finds them. */
const warm = Sky.prefetch;
function showWave(z) {
  $('wave').value = z;
  $('wavelabel').textContent = `${fx(Sky.waves()[z], 2)} µm`;
}
/**
 * The colour to arrive in at a place, for the flight there (Sky.flyTo's `z`), or null to leave the colour as it is. A nebula whose dust
 * shines is shown at 3.3 µm, and the next place that is none of those at 1.35 µm again; a colour that the visitor has chosen stays.
 */
const PLAIN = 25, DUST = 62;
let dustWave = false;          // the map is at 3.3 µm because of a nebula, not because it was asked for
function waveFor(ra, dec) {
  if (!Sky.isSpherex() || sweeping || tourIdx >= 0 || navigator.onLine === false) return null;
  const now = Sky.currentSlice(), glows = ra !== undefined && Names.dusty(ra, dec);
  if (now !== DUST) dustWave = false;
  if (glows ? now !== PLAIN : !dustWave) return null;
  dustWave = glows; showWave(glows ? DUST : PLAIN); return glows ? DUST : PLAIN;
}
/** Show one colour of the SPHEREx map. The map dissolves into it once it is complete. */
function setWave(z) {
  const r = Sky.setSlice(z);
  showWave(r.z);
  r.done.then(ok => {
    if (ok !== 'missing') return;
    showWave(Sky.currentSlice());
    note(navigator.onLine === false ? T('note.colourNotSaved') : T('note.colourFailed'), 4000);
  });
  return r.done;
}
/** Step the map through its colours. Each one is loaded out of sight and dissolves in as a whole. */
async function sweep(on, frames = null) {
  sweeping = on; const my = ++sweepTok;
  $('waveplay').textContent = on ? '❚❚' : '▶';
  if (!on) return;
  const list = (frames || Sky.waves().map((_, i) => i)).filter(z => !Sky.isBlank(z));
  let i = list.findIndex(z => z >= Sky.currentSlice()), misses = 0;
  if (i < 0) i = list.length - 1;
  while (sweeping && my === sweepTok) {
    i = (i + 1) % list.length;
    const z = list[i];
    const ok = await Sky.setSlice(z, { fade: frames ? 420 : 280, onShow: () => showWave(z) }).done;
    if (!sweeping || my !== sweepTok) break;
    if (ok === 'missing') {
      if (++misses >= 3) { sweeping = false; $('waveplay').textContent = '▶'; showWave(Sky.currentSlice()); note(T('note.coloursNotSaved'), 4000); break; }
    } else misses = 0;
    if (ok !== true) await nap(250);
  }
}
function setLayer(id) {
  Sky.setLayer(id); $('layer').value = id;
  $('layershort').textContent = Sky.LAYERS.find(l => l.id === id)?.short || '';
  $('wavebox').style.display = id === 'spherex' ? '' : 'none';
  if (id !== 'spherex') sweep(false);
}

// ------------------------------------------------------------ the tour's worked example
/**
 * Two real SPHEREx pictures of one small patch of sky for the step of the tour that tells how Pluto
 * was found by comparing two photographs: Pluto itself, at two stops of the telescope about six days
 * apart (the gap between Tombaugh's two plates), in one detector, the middle of the stamp, drawn the
 * way the viewer draws them. They are made here, from the file that the Pluto step opens, so nothing
 * is shown that the tool itself did not compute.
 */
let blinkPair = null, blinkTimer = 0, blinkSide = 0;
function blinkFrames() {
  blinkPair ||= (async () => {
    const t = S.targets.find(x => x.slug === 'pluto' && x.eph);
    if (!t) return null;
    const frames = []; let head = null;
    await C.loadStream(dataUrl(t, 'd1.ndjson'), line => {
      if (line.t === 'head') head = line;
      else if (line.t === 'frame') { if (line.b64) { line.data = C.decodeF16(line.b64); delete line.b64; } frames.push(line); }
    });
    if (!head?.grid || frames.length < 4) return null;
    frames.sort((a, b) => a.mjd - b.mjd);
    const n = head.grid.n, npx = n * n, crop = Math.round(n * 0.74), x0 = (n - crop) >> 1, px = 5;      // most of the stamp, 5 screen pixels per image pixel
    // the stops of the telescope that caught the body inside the part shown, with two exposures or more
    const by = new Map();
    for (const f of frames) {
      const p = ephAt(t.eph, f.mjd);
      if (!p || f.cov < 0.95) continue;
      const [x, y] = C.skyToGrid(head.grid, p[0], p[1]);
      if (x < x0 + 6 || y < x0 + 6 || x > x0 + crop - 7 || y > x0 + crop - 7) continue;
      const k = Movers.stopOf(f.id); if (!by.has(k)) by.set(k, []); by.get(k).push(f);
    }
    const stops = [...by.values()].filter(v => v.length >= 2).map(v => ({ frames: v, mid: v.reduce((s, f) => s + f.mjd, 0) / v.length }));
    // of those, the two nearest to six days apart, with three exposures each if that can be had
    let pair = null;
    for (const a of stops) for (const b of stops) {
      if (b.mid <= a.mid) continue;
      const score = Math.abs(b.mid - a.mid - 6) - 0.2 * Math.min(a.frames.length, b.frames.length, 3);
      if (!pair || score < pair.score) pair = { a, b, score };
    }
    if (!pair) return null;
    const all = C.robustStats(C.medianStack(frames.filter((_, i) => i % Math.ceil(frames.length / 60) === 0), npx));
    const top = Math.max(all.p(0.9996), 60 * all.sig);         // one brightness scale for both pictures; high, so that the bright star stays a dot
    const days = pair.b.mid - pair.a.mid;
    return Object.assign([pair.a, pair.b].map(v => {
      // two exposures: the fainter of the two at each pixel, which leaves cosmic-ray hits out; three or more: their median
      const img = v.frames.length >= 3 ? C.medianStack(v.frames, npx) : Float32Array.from(v.frames[0].data, (q, p) => (v.frames[1].data[p] < q ? v.frames[1].data[p] : q));
      const sig = C.robustStats(img).sig;
      const lo = -2 * sig, soft = 3 * sig, norm = Math.asinh((Math.max(top, 10 * sig) - lo) / soft);
      const small = document.createElement('canvas'); small.width = small.height = crop;
      const sx = small.getContext('2d'), im = sx.createImageData(crop, crop);
      for (let j = 0; j < crop; j++) for (let i = 0; i < crop; i++) {
        const val = img[(x0 + crop - 1 - j) * n + x0 + i], o = (j * crop + i) * 4;          // north up: the stamp's rows run from the bottom
        const g = val === val ? 255 * stretch(val, lo, soft, norm) : 255;                   // a hole inside a star is a saturated core
        im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255;
      }
      sx.putImageData(im, 0, 0);
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = crop * px;
      const cx = canvas.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.drawImage(small, 0, 0, crop * px, crop * px);
      return { canvas, label: C.fmtRange(v.mid, v.mid) };
    }), { days });
  })().catch(() => null);
  return blinkPair;
}
async function showExample(on) {
  const el = $('blink');
  clearInterval(blinkTimer); blinkTimer = 0;
  if (!on) { el.hidden = true; document.body.classList.remove('example'); return; }
  const pair = await blinkFrames();
  if (!pair || tourSteps[tourIdx]?.demo !== 'blink') return;
  const c = $('blinkcv'), x = c.getContext('2d');
  const draw = () => {
    const f = pair[blinkSide];
    if (c.width !== f.canvas.width) c.width = c.height = f.canvas.width;
    x.drawImage(f.canvas, 0, 0); $('blinkdate').textContent = f.label;
  };
  const flip = () => { blinkSide = 1 - blinkSide; draw(); };
  const byHand = T('blink.flip');
  // six days apart, as Tombaugh's two plates were: said only when these two are
  $('blinkcap').textContent = `${T('blink.caption', { a: pair[0].label, b: pair[1].label })} ${pair.days > 5.5 && pair.days < 6.5 ? T('blink.pluto') : ''} ${calmMotion() ? byHand : ''}`;
  $('blinkstage').onclick = () => { if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = 0; $('blinkcap').textContent += ` ${byHand}`; } flip(); };
  blinkSide = 0; draw(); el.hidden = false; document.body.classList.add('example');
  if (!calmMotion()) blinkTimer = setInterval(flip, 850);          // a blink comparator: a hard flip, not a fade
}

/**
 * The tour's second example: a ladder of brightness, from the brightest star down to Planet X as
 * predicted. Magnitudes: Sirius -1.46 and the naked-eye limit of about 6 are textbook values;
 * Barnard's Star V 9.5 (SIMBAD); Pluto 15.1 at mean opposition (NASA fact sheet); one SPHEREx
 * exposure reaches about AB 19 in one colour at 5 sigma (SPHEREx sky simulator paper, 2025);
 * Planet X 22 to 25 (Brown & Batygin 2016), with searches complete to about 21 (Brown, Holman &
 * Batygin 2024). `times` is how many times fainter a rung is than the one above: 10^(0.4 x the
 * difference in magnitude), rounded.
 */
const RUNGS = [
  { mag: '−1.5', key: 'r1' }, { mag: '6', key: 'r2', times: [1000] }, { mag: '9.5', key: 'r3', times: [25] }, { mag: '15', key: 'r4', times: [160] },
  { mag: '19', key: 'r5', times: [40] }, { mag: '22–25', key: 'r6', times: [16, 250], unseen: true },
];
function showLadder(on) {
  const el = $('ladder');
  el.hidden = !on;
  if (!on) return;
  const nf = new Intl.NumberFormat(Lang.locale), point = nf.format(1.5).charAt(1);          // the decimal mark of the language in use
  $('laddertitle').textContent = T('ladder.title'); $('laddernote').textContent = T('ladder.note');
  $('rungs').innerHTML = RUNGS.map((r, i) => `${r.unseen ? `<li class="limit">${esc(T('ladder.limit'))}</li>` : ''}<li class="rung${r.unseen ? ' unseen' : ''}"><i style="--s:${i}"></i><b>${r.mag.replace('.', point)}</b><span>${esc(T(`ladder.${r.key}`))}${
    r.times ? `<small>${esc(T('ladder.times', { x: r.times.map(v => nf.format(v)).join('–') }))}</small>` : ''}</span></li>`).join('');
  document.body.classList.add('example');
}

// ------------------------------------------------------------ guided tour
let tourSteps = [], tourIdx = -1;
const tourApi = {
  closePanel: () => { if ($('app').dataset.panel === 'open') closePanel(); },
  layer: id => { if (Sky.isReady() && Sky.currentLayer() !== id) setLayer(id); },
  slice: z => { if (Sky.isReady()) setWave(z); },
  sweep: on => { if (Sky.isReady()) sweep(on && !calmMotion(), TOUR_FRAMES); },      // no automatic sweep for people who asked for less motion
  fly: (ra, dec, fov) => { if (Sky.isReady()) { S.busyUntil = performance.now() + 9000; Sky.flyTo(ra, dec, fov); } },
  open: t => openTarget(t),
  viewFov: Sky.objectFov,
  // Getting the next step ready while the current one is being read: its map tiles and its first images.
  warm: (ra, dec, fov, layout = 'open') => {
    if (!Sky.isReady() || !Sky.isSpherex()) return;
    const [w, h] = tourSizes()[layout];                    // the size the map will have at that step, not the size it has now
    warm(Sky.tiles({ ra, dec, fov: Sky.fitFov(typeof fov === 'function' ? fov(w) : fov, w, h), w, h, coarse: true }));
  },
  preload: t => { fetch(dataUrl(t, `d${t.view?.det || 2}.ndjson`), { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); },
  example: () => { blinkFrames(); },
  // the Years view of an object: switched to when the object is the one open, opened in it otherwise
  years: t => {
    if (S.target?.slug === t.slug && isPreset() && S.grid) { S.mode = 'years'; S.wantPlay = !calmMotion(); renderModes(); rebuild(); syncUrl(); maybeAutoplay(); }
    else go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, det: t.view?.det || 2, mode: 'years' });
  },
  preloadYears: t => { const Y = S.yearsIdx?.[t.slug]; if (Y) for (const f of Years.filesFor(t.view?.det || 2)) fetch(`data/${t.slug}/${f}?v=${encodeURIComponent(Y.built)}`, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); },
};
/** The tour card docks under the map or floats over it, which changes the map's size. */
function relayout() {
  requestAnimationFrame(() => { if (Sky.isReady()) Sky.resize(); paint(); specPlot.draw(); lcPlot.draw(); });
}
/**
 * The map keeps one height through the tour: the one that leaves room for the longest card that docks under it. That
 * card's height is measured here, on a copy of the card that is never shown: every step's words are set into the copy,
 * at the width the docked card has, and the tallest result goes to the style sheet as --tourcard. On a phone every
 * step docks, but the two with a worked example are left out (there the example sits in the card and the page
 * scrolls); on a wide screen only the steps with an object open dock.
 */
let tourMeasured = '';
function measureTour() {
  if (!tourSteps.length) tourSteps = buildTour(tourTargets(), T, nameOf, slug => !!S.yearsIdx?.[slug]);
  const narrow = isNarrow(), W = window.innerWidth, key = `${narrow}|${W}|${tourSteps.length}|${document.fonts?.status || ''}`;
  if (key === tourMeasured) return;
  tourMeasured = key;
  const real = $('tour'), ghost = real.cloneNode(true);
  ghost.querySelectorAll('.blink').forEach(e => e.remove());          // a worked example that sits in the card just now
  ghost.querySelectorAll('[id]').forEach(e => { e.dataset.was = e.id; e.removeAttribute('id'); });
  ghost.removeAttribute('id'); ghost.hidden = false; ghost.className = 'tour tourprobe'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true'); ghost.removeAttribute('aria-live');
  ghost.style.width = `${Math.round(narrow ? W : W - Math.min(0.62 * W, 1000))}px`;
  document.body.appendChild(ghost);          // outside the map's column: the rules for a card that floats over the map, or is docked and stretched, do not reach it
  const part = id => ghost.querySelector(`[data-was=${id}]`);
  let tall = 0;
  tourSteps.forEach((st, i) => {
    if (narrow ? st.demo : !st.object) return;
    // the words as tourGo and showGuides set them
    part('tourcount').textContent = T('tour.count', { i: i + 1, n: tourSteps.length });
    part('tourtitle').textContent = st.title;
    part('tourtext').innerHTML = esc(st.text).replace(/\*([^*]+)\*/g, '<em>$1</em>');
    const links = part('tourlinks');
    links.hidden = !st.tryNext; links.textContent = st.tryNext ? `${T('tour.try')} ` : '';
    for (const o of (st.tryNext || [])) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.shown || o.name; links.appendChild(b); }
    const pts = st.points || [], list = part('tourpoints');
    list.hidden = !pts.length; part('tourwalk').hidden = !pts.length;
    list.innerHTML = pts.map((p, k) => `<li><i class="guide">${k + 1}</i><span><b>${esc(p.label)}</b> ${esc(p.text)}</span></li>`).join('');
    tall = Math.max(tall, ghost.getBoundingClientRect().height);
  });
  ghost.remove();
  if (tall) document.documentElement.style.setProperty('--tourcard', `${Math.ceil(tall)}px`);
}
/** On a phone, held either way, the tour's two worked examples sit in the card, under its title; on a wide screen they float over the map. */
function seatFigures() {
  const card = $('tour'), stage = $('mapstage'), inCard = isNarrow() || isSide();
  for (const id of ['blink', 'ladder']) {
    const el = $(id);
    if (inCard && el.parentNode !== card) card.insertBefore(el, $('tourtext'));
    else if (!inCard && el.parentNode !== stage) stage.appendChild(el);
  }
}
// A turned phone, a resized window, the fonts arriving: the card is measured again and the examples take their seats.
// Only a real change of size counts: the map is told of a new layout with a resize event of the page's own making
// (Sky.resize), and on a phone the height alone changes whenever the browser's bars slide away, which moves nothing here.
const tourWindow = () => (isNarrow() ? `${window.innerWidth}` : `${window.innerWidth}x${window.innerHeight}`);
let tourResize = 0, tourWas = tourWindow();
const tourFit = force => {
  const now = tourWindow();
  if (force !== true && now === tourWas) return;
  tourWas = now;
  clearTimeout(tourResize); tourResize = setTimeout(() => { if (tourIdx < 0) return; seatFigures(); measureTour(); relayout(); if (Sky.isReady()) Sky.reshape(); }, 140);
};
window.addEventListener('resize', () => tourFit());
document.fonts?.ready.then(() => tourFit(true));
function tourGo(i) {
  coachEnd();
  if (!tourSteps.length) tourSteps = buildTour(tourTargets(), T, nameOf, slug => !!S.yearsIdx?.[slug]);
  seatFigures(); measureTour();
  if (i < 0) return;
  if (i >= tourSteps.length) return tourEnd();
  tourIdx = i;
  const st = tourSteps[i];
  document.body.classList.add('touring');
  $('welcome').hidden = true; $('tour').hidden = false;
  $('tourcount').textContent = T('tour.count', { i: i + 1, n: tourSteps.length });
  $('tourmini').textContent = `${i + 1} / ${tourSteps.length}`;
  $('tourprog').style.width = `${(i + 1) / tourSteps.length * 100}%`;
  $('tourtitle').textContent = st.title;
  $('tourtext').innerHTML = esc(st.text).replace(/\*([^*]+)\*/g, '<em>$1</em>');          // *words between asterisks* in italics
  const links = $('tourlinks');
  links.hidden = !st.tryNext; links.textContent = st.tryNext ? `${T('tour.try')} ` : '';
  for (const o of st.tryNext || []) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = o.shown || o.name;
    b.onclick = () => openKnown(o);
    links.appendChild(b);
  }
  showGuides(st.points || []);
  $('tourback').disabled = i === 0;
  $('tournext').textContent = i === tourSteps.length - 1 ? T('tour.finish') : T('tour.next');
  st.run(tourApi);
  showExample(st.demo === 'blink'); showLadder(st.demo === 'ladder');
  setTimeout(() => { if (tourIdx === i) tourSteps[i + 1]?.prep?.(tourApi); }, 1500);
  renderLook(); relayout();
  if (Sky.isReady()) Sky.reshape();          // the card may have changed the size of the map
  if (isNarrow()) window.scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' });
}
// ------------------------------------------------------------ a walk through the panel
// For whoever wants to learn the tool: the parts of the panel, one at a time. The part is lit, the
// rest of the panel dimmed, and a card says what the part shows and what can be done with it.
// Parts that are not on screen for this object (nothing to say yet, no motion table) are passed over.
const COACH = [          // the part (a CSS selector) and the key of its words in lang.js
  { at: '#about', key: 'about' },
  { at: '#findings', key: 'findings' },
  { at: '.viewer .stage', key: 'images' },
  { at: '.imgtools', key: 'export' },
  { at: '#modes', key: 'modes' },
  { at: '.detwrap', key: 'dets' },
  { at: '.stack > section:nth-child(1)', key: 'spectrum' },
  { at: '.stack > section:nth-child(2)', key: 'lc' },
  { at: '#motion', key: 'motion' },
];
let coachAt = -1, coachTimer = 0, coachThen = null;          // coachThen: what follows when the walk has reached its end
const onScreen = sel => { const el = document.querySelector(sel); return !!el && el.offsetParent !== null && el.getBoundingClientRect().height > 12; };
const coachParts = () => COACH.map((s, k) => (onScreen(s.at) ? k : -1)).filter(k => k >= 0);
function coachSpot() {
  const st = COACH[coachAt], t = st && document.querySelector(st.at), spot = $('spot'), panel = $('panel');
  if (!t || !onScreen(st.at)) { spot.hidden = true; return; }
  const r = t.getBoundingClientRect(), pr = panel.getBoundingClientRect(), pad = 7;
  Object.assign(spot.style, { left: `${Math.round(r.left - pr.left + panel.scrollLeft - pad)}px`, top: `${Math.round(r.top - pr.top + panel.scrollTop - pad)}px`,
    width: `${Math.round(r.width + 2 * pad)}px`, height: `${Math.round(r.height + 2 * pad)}px` });
  spot.hidden = false;
}
/** Show the part before (-1), after (+1) or, to begin, the first part (0). */
function coachGo(dir) {
  const parts = coachParts();
  if (!parts.length || $('app').dataset.panel !== 'open') return;
  let k;
  if (dir === 0 || coachAt < 0) k = parts[0];
  else if (dir > 0) k = parts.find(x => x > coachAt);
  else k = [...parts].reverse().find(x => x < coachAt) ?? coachAt;
  if (k === undefined) { const then = coachThen; coachEnd(); then?.(); return; }
  if (coachAt < 0) showGuides([]);                    // the tour's own numbered pointers step aside meanwhile
  coachAt = k;
  S.factsCoach = COACH[k].key === 'about'; showFacts();
  const st = COACH[k], pos = Math.max(0, parts.indexOf(k)), last = pos === parts.length - 1;
  $('coachcount').textContent = T('coach.count', { i: pos + 1, n: parts.length });
  $('coachtitle').textContent = T(`coach.${st.key}.title`); $('coachtext').textContent = T(`coach.${st.key}.text`);
  $('coachnote').textContent = pos === 0 ? T('coach.note') : ''; $('coachnote').hidden = !$('coachnote').textContent;
  $('coachback').disabled = pos === 0; $('coachnext').textContent = last ? T('coach.done') : T('tour.next');
  $('coach').hidden = false; document.body.classList.add('coaching');
  // Bring the part into view: the panel scrolls by itself on a wide screen, the page does on a phone.
  const t = document.querySelector(st.at), r = t.getBoundingClientRect(), panel = $('panel'), behavior = calmMotion() ? 'auto' : 'smooth';
  if (isNarrow()) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 14), behavior });
  else panel.scrollTo({ top: Math.max(0, panel.scrollTop + r.top - panel.getBoundingClientRect().top - 18), behavior });
  clearInterval(coachTimer); coachSpot(); coachTimer = setInterval(coachSpot, 200);
}
function coachEnd() {
  coachThen = null;
  if (coachAt < 0) return;
  coachAt = -1; clearInterval(coachTimer);
  S.factsCoach = false; showFacts();
  $('coach').hidden = true; $('spot').hidden = true; document.body.classList.remove('coaching');
  if (tourIdx >= 0) showGuides(tourSteps[tourIdx]?.points || []);
  if (!isNarrow()) $('panel').scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' });
}
$('coachnext').onclick = () => coachGo(1);
$('coachback').onclick = () => coachGo(-1);
$('coachclose').onclick = coachEnd;
$('tourwalk').onclick = () => coachGo(0);
/**
 * Numbered pointers from the tour's card to parts of the panel: the card lists what each number is,
 * and the same number sits on the part itself. The parts are redrawn and move as data arrives, so the
 * pointers are not put inside them: they lie on a layer of their own and are placed again a few times a second.
 */
let guideTimer = 0;
function showGuides(points) {
  clearInterval(guideTimer);
  const list = $('tourpoints'), layer = $('guides'), panel = $('panel');
  list.hidden = layer.hidden = !points.length;
  $('tourwalk').hidden = !points.length;
  list.innerHTML = points.map((p, i) => `<li><i class="guide">${i + 1}</i><span><b>${esc(p.label)}</b> ${esc(p.text)}</span></li>`).join('');
  layer.innerHTML = points.map((p, i) => `<i class="guide" data-at="${esc(p.at)}" data-dx="${+p.dx || 0}" data-dy="${+p.dy || 0}" hidden>${i + 1}</i>`).join('');
  if (!points.length) return;
  const place = () => {
    const pr = panel.getBoundingClientRect(), nudge = isNarrow() ? 0 : 1;      // on a phone the pointers sit above their part, not beside it
    for (const g of layer.children) {
      const t = document.querySelector(g.dataset.at), r = t && t.offsetParent !== null ? t.getBoundingClientRect() : null;
      g.hidden = !r || !r.width;
      if (!g.hidden) { g.style.left = `${Math.round(r.left - pr.left + panel.scrollLeft + nudge * g.dataset.dx)}px`; g.style.top = `${Math.round(r.top - pr.top + panel.scrollTop + nudge * g.dataset.dy)}px`; }
    }
  };
  place(); guideTimer = setInterval(place, 300);
}
/** Where a catalogued object is this month: its year-2000 place, moved along by its yearly motion. */
function placeNow(o) {
  const [ra, dec] = C.propagate({ ra: o.ra2000, dec: o.dec2000, pmra: o.pmra, pmdec: o.pmdec }, 2000, C.epochNow());
  return { ...o, ra, dec };
}
const TRY_SIZE = 5;          // the field, in arcminutes, at which the tour's last objects are opened and kept
/** Open one of the objects the tour's last step offers. Without a connection that works for the ones kept on this device. */
async function openKnown(o) {
  const r = placeNow(o);
  if (navigator.onLine === false && !(await Store.has(liveKey(r.ra, r.dec, TRY_SIZE, S.det))) && !(await Store.has(liveKey(r.ra, r.dec, TRY_SIZE, 'kept')))) {
    note(T('note.needsConnection', { name: o.name }), 9000);
    return;
  }
  tourEnd(); $('q').value = o.name;
  go({ ra: r.ra, dec: r.dec, size: TRY_SIZE, track: r });
}
function tourEnd() {
  coachEnd();
  tourIdx = -1; $('tour').hidden = true; document.body.classList.remove('touring'); showExample(false); showLadder(false); showGuides([]);
  sweep(false); renderLook(); relayout();
  if (Sky.isReady()) Sky.reshape();
}
// The guide (guide.js, since 27 Nov 2026): the visitor does each step; the older presenter's tour (tourGo) is no longer offered.
const rguide = makeGuide({ $, T, S, Sky, nameOf, openTarget, simpleCard, isNarrow,
  closePanel: () => { if ($('app').dataset.panel === 'open') closePanel(); },
  panelOpen: () => $('app').dataset.panel === 'open',
  layer: {
    get: () => { try { return localStorage.getItem('chrono-layer'); } catch { return null; } },
    set: v => { if (v) keepLayer(v); else try { localStorage.removeItem('chrono-layer'); } catch { /* private mode */ } if (v !== 'data' && !simpleCard() && $('app').dataset.panel === 'open') setPanelFull(false); },
  } });
// The glossary (glossary.js): every word in a sheet from the menu; the harder ones underlined where they first appear.
const gloss = makeGlossary({ lang: Lang.lang, title: T('nav.glossary'), more: T('gl.more'), close: G`Close`, intro: T('gl.intro'), onAll: () => openSheet('glossary') });
SHEETS.glossary = () => gloss.sheetHtml();
$('navgloss').onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); closeMenu(); openSheet('glossary'); };
$('tourbtn').onclick = () => (rguide.on ? rguide.stop() : rguide.start());
$('tourlink').onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); closeMenu(); rguide.start(); };          // the same button as a line of the phone's menu
$('tournext').onclick = () => {
  // At the first object the audience meets the panel: Next walks through its parts once, then goes on.
  // The walk can be left at any moment with its ×; the next press of Next then goes on with the tour.
  const st = tourSteps[tourIdx], at = tourIdx;
  if (st?.points?.length && !st.walked && $('app').dataset.panel === 'open' && coachParts().length) {
    st.walked = true;
    coachGo(0);
    coachThen = () => { if (tourIdx === at) tourGo(at + 1); };
    return;
  }
  tourGo(tourIdx + 1);
};
$('tourback').onclick = () => tourGo(tourIdx - 1);
$('tourclose').onclick = tourEnd;
// "Explore the sky": the welcome goes, and the map says what to do next (it used to say nothing at all)
// On a phone the opening's words lie over the whole map (they scroll when the text is large) and used to swallow every
// press (22 December 2026). A press beside the words goes to the map; one on the sentence does what "Explore the sky" does.
let pressedAt = null;          // a press that closes a panel, a drag, or letting go of a selected text is no press on the sky
document.addEventListener('pointerdown', e => {
  const busy = !$('lookpanel').hidden || !$('homepanel').hidden || $('nav').classList.contains('open') || $('top').classList.contains('searching') || !getSelection().isCollapsed;
  pressedAt = busy ? null : { on: e.target, x: e.clientX, y: e.clientY };
}, true);          // before the panels close themselves
$('welcome').addEventListener('click', e => {
  const w = $('welcome'), at0 = pressedAt; pressedAt = null;
  if (!at0 || Math.hypot(e.clientX - at0.x, e.clientY - at0.y) > 10 || !getSelection().isCollapsed || (e.target === w && at0.on !== w)) return;
  if (e.target.closest('.lede') && matchMedia('(pointer: coarse)').matches) { $('hidewelcome').click(); return; }
  if (e.target !== w || !Sky.isReady()) return;
  const r = $('map').getBoundingClientRect(), at = Sky.worldAt(e.clientX - r.left, e.clientY - r.top);
  if (!at) return;
  w.hidden = true; Sky.hush(400); openAt(at[0], at[1], Sky.fov());
});
// "Explore the sky" draws back until the sky is a globe with points on it: what is worth a press, by name. The guide is offered
// when the first object opened from there is closed, or at the next "Explore the sky"; the map may still be on its way (outLater).
let guideLater = false, mapOut = false, outLater = false;          // mapOut: this device gets no map
function guideNow() { guideLater = false; return rguide.offer(); }
/** The first words on the open map: a phone's are one short sentence, beside the map chooser and clear of the names on the map. */
const exploreSay = () => T(isNarrow() || isSide() ? 'note.exploreShort' : 'note.explore');
function outward() { outLater = false; S.busyUntil = performance.now() + 9000; Sky.flyOut(waveFor()); note(exploreSay(), 14000); pointsPlace(); }
$('waymap').onclick = () => $('hidewelcome').onclick();
$('hidewelcome').onclick = () => {
  let before = dustSeen(); try { before ||= !!localStorage.getItem('chrono-explored'); localStorage.setItem('chrono-explored', '1'); } catch { /* private mode */ }
  $('welcome').hidden = true;
  if (mapOut) { if (!guideNow()) note(exploreSay(), 14000); return; }
  if (Sky.isReady()) outward(); else { outLater = true; note(T('note.loadingMap')); }
  if (!before) guideLater = true; else guideNow();
};

// ------------------------------------------------------------ the dust curtain, at the centre of our galaxy (dust.js)
// Two pictures of the Roman telescope, one behind the other, and a finger that draws the first aside. It never opens by
// itself. The map carries it, not the opening: a point at the galaxy's centre asks what the dark part there hides, and is
// called by its name once it has been opened. A visitor's first press on the centre of the opening's sky opens it too (it would
// only have zoomed in), and so does a first search for the centre. The panel of the place has a button.
const CENTRE = [266.4168, -29.0078], DUST_KEY = 'chrono-dust';
let dustMod = null, dustTok = 0, dustWas = false;          // dustWas: opened on this visit, where nothing can be stored
const dustSeen = () => { try { return dustWas || !!localStorage.getItem(DUST_KEY); } catch { return dustWas; } };
/** Open it. `next`: the words of the button that leads on; `onEnd(how)`: how it was left (dust.js). */
function dustOpen(next, onEnd = () => {}) {
  if (!$('dust').hidden) return;
  tally('dust-curtain', 'The dust curtain opened');
  dustWas = true; try { localStorage.setItem(DUST_KEY, '1'); } catch { /* private mode */ }
  curtain(next, how => { if (how === 'failed') { dustWas = false; try { localStorage.removeItem(DUST_KEY); } catch { /* private mode */ } } onEnd(how); });
}
/** The curtain itself, with the dust or with what `pairOf(dust.js)` gives. `next` may be a function: its words depend on the list of places (closerLoad), which is waited for a moment. */
function curtain(next, onEnd, pairOf) {
  const tok = ++dustTok, playing = S.playing; stop(); note('');
  const end = how => { if (how === 'failed') { $('dust').hidden = true; note(T('dust.failed'), 7000); } if (playing) play(); onEnd(how); };
  $('dust').hidden = false;          // dark at once, while its code and pictures come
  const asked = typeof next === 'function' ? Promise.race([closerLoad(), nap(800)]) : null;
  import('./dust.js').then(async D => { dustMod = D; const pair = await pairOf?.(D); await asked; if (tok === dustTok) D.open({ box: $('dust'), T, fx, calm: calmMotion(), next: asked ? next() : next, onEnd: end, pair }); }).catch(() => { if (tok === dustTok) end('failed'); });
}
/** The phone's Back button, and the way back to the opening. */
function dustClose() { if ($('dust').hidden) return; dustTok++; dustMod?.close('back'); $('dust').hidden = true; }
/**
 * From the map. The button leads on to the first of the places where Roman's picture is behind the map's (closerOpen): who
 * has just drawn one curtain aside wants to draw another, and nothing else on the first screen says that they are there. The
 * last of them leads to the star that circles a black hole, and so does this one where their list did not come. The cross leads
 * back to the map.
 */
function dustFromMap(byKey) {
  let first; const back = how => {
    if (how !== 'back' && how !== 'failed' && $('welcome').hidden) note(exploreSay(), 12000);
    pointsPlace(); if (byKey) ($('dustmark').hidden ? $('q') : $('dustmark')).focus({ preventScroll: true });
  };
  dustOpen(() => closerNext(first = closer[0]), how => (how !== 'next' ? back(how) : first ? closerOpen(first, back, []) : closerPast(back)));
}
/** Where the centre of the galaxy is on the screen: under the opening's photograph, in the middle, where the photograph shows it. */
const dustAt = () => (Sky.openingUp() ? [$('map').clientWidth / 2, $('map').clientHeight / 2] : Sky.fov() > DUST_FOV ? Sky.screenOf(...CENTRE) : null);
/** Is a press on the opening, which shows no points, a press on the galaxy's centre, for the first time? */
function dustPress(ra, dec) {
  if (rguide.on || pointOn() || document.body.classList.contains('touring') || !$('dustmark').hidden || dustSeen()) return false;
  const c = dustAt(), p = Sky.screenOf(ra, dec);
  return !!c && !!p && Math.hypot(p[0] - c[0], p[1] - c[1]) < 40;
}
{
  const watch = new MutationObserver(() => pointsPlace());
  for (const el of [$('welcome'), $('app'), $('dust')]) watch.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'data-panel'] });
  watch.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true });          // the guide's offer comes and goes there
  window.addEventListener('resize', () => { pointsPlace(); setTimeout(pointsPlace, 300); });          // again once the map has taken its new size
}

// ------------------------------------------------------------ the curtain's other places: the map in front, Roman's picture behind
// data/closer.json lists them and scripts/build_closer.py says how their pictures were made; one more place is one more entry
// there and its pictures in img/closer. A point marks each on the map until Roman's own outline takes over (roman.js),
// whose words open the curtain too; so do a line in the search and a button in the panel of the object. The list is fetched when
// the map is first used, the pictures when a place is opened. The counter hears that the curtain was opened, as for the dust.
let closer = [], closerAsked = null, closerDrawn = () => false;          // closerDrawn: is Roman's outline of this place on the map?
const closerName = p => p.name[Lang.lang] || p.name.en, closerWhat = p => p.what?.[Lang.lang] || p.what?.en || closerName(p);
function closerLoad() {
  closerAsked ??= fetch('data/closer.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(j => { closer = j.places; pointsPlace(); })
    .catch(() => { setTimeout(() => { closerAsked = null; }, 60000); });          // not to be had now: asked again a minute later at the earliest
  return closerAsked;
}
/** The place that shows (ra, dec), or null: `reach` arcminutes from its middle, the side of its picture where the list gives none. */
const closerHere = (ra, dec) => closer.find(p => Math.abs(p.dec - dec) < 1 && sepArcsec(ra, dec, p.ra, p.dec) < (p.reach || p.side) * 60) || null;
/** The words of the orange button: the next place, or after the last one the star that circles a black hole. */
const closerNext = p => (p ? T('closer.next', { name: closerName(p) }) : T(S.targets.some(t => t.slug === 'bh3') ? 'story.seeHole' : 'hero.explore'));
/** Past the last place. */
function closerPast(back) { $('welcome').hidden = true; if (S.targets.some(t => t.slug === 'bh3')) openNext('bh3'); else back('next'); }
/** Open a place. `back(how)`: the curtain was closed. `seen`: the places before it in this row of curtains; null for the first one opened by itself. */
function closerOpen(p, back = () => {}, seen = null) {
  if (!$('dust').hidden) return;
  if (!seen) tally('dust-curtain', 'The dust curtain opened');
  const been = [...(seen || []), p], i = closer.indexOf(p), next = [...closer.slice(i + 1), ...closer.slice(0, i)].find(q => !been.includes(q));
  curtain(closerNext(next), how => {
    if (how === 'next') return next ? closerOpen(next, back, been) : closerPast(back);
    if (how === 'map') return closerShow(p);
    pointsPlace(); back(how);
  }, async D => {
    const studio = await import('./studio/sources.js').then(({ TELS }) => TELS.roman?.fields?.find(f => sepArcsec(p.ra, p.dec, f.ra, f.dec) < f.side * 30), () => null);
    return D.closer(p, { T, fx, name: closerName(p), what: closerWhat(p), studio: studio && romanMake(studio) });
  });
}
/** The place on the map, as near as Roman's outline of it fits. */
function closerShow(p) {
  if ($('app').dataset.panel === 'open') closePanel();
  $('welcome').hidden = true;
  if (Sky.isReady()) { S.busyUntil = performance.now() + 9000; Sky.flyTo(p.ra, p.dec, 2); }
}

// ------------------------------------------------------------ the points on the map
// What is worth a press, each called by what it is and not by its catalogue name ("a star circling a black hole", not "Gaia BH3"): in orange the places of the curtain, where Roman's close picture is behind the map (the centre
// of the galaxy first), in white this site's own stories, on the wide map only. They take no presses themselves, so the map can still be dragged from
// there; openAt asks pointsPress. Nearer (NAMED_FOV), the bright stars and the well-known clusters and galaxies carry their names too. A point that would lie on another, or under the page's buttons, waits until the map is turned
// or nearer, and so does a name.
const STORIES = ['barnard', 'bh3', 'wise0855', 'rwaur', 'rdra', 'epsindib'];
let points = [], pointsFor = '', namesAsked = false;
function pointsMake() {
  const told = STORIES.map(k => S.targets.find(t => t.slug === k)).filter(Boolean), known = Names.fixed(Lang.lang), key = `${closer.length} ${told.length} ${known.length}`;
  if (key === pointsFor) return;
  pointsFor = key; for (const m of points) if (m.el.id !== 'dustmark') m.el.remove();
  const make = (cls, name, say) => { const el = document.createElement('button'); el.type = 'button'; el.className = cls; el.hidden = true; el.innerHTML = `<i></i><span>${esc(name)}</span>`; el.setAttribute('aria-label', say); return el; };
  const back = el => () => (el.hidden ? $('q') : el).focus({ preventScroll: true });
  points = [{ el: $('dustmark'), ra: CENTRE[0], dec: CENTRE[1], wide: true, open: dustFromMap },
    ...told.map(t => { const name = T(`pt.${t.slug}`); return { el: make('closermark told', name, `${name}: ${t.name}`), ra: t.ra, dec: t.dec, wide: true, open: () => openNext(t.slug) }; }),
    ...closer.map(p => { const el = make('closermark', closerWhat(p), `${closerWhat(p)}: ${closerName(p)}. ${T('closer.btn')}`); return { el, p, ra: p.ra, dec: p.dec, open: byKey => closerOpen(p, byKey ? back(el) : undefined) }; }),
    ...known.map(o => ({ el: make('closermark told known', o.name, o.name), ra: o.ra, dec: o.dec, near: true, open: () => pointOpen(o) }))];
  for (const m of points) { m.el.onclick = () => m.open(true); if (!m.el.isConnected) $('dustmark').after(m.el); }          // onclick: the keys and a screen reader
}
let pointsBox = null;          // the map's size and what stands on it, measured at rest: nothing is measured while the map moves
/**
 * Put them where the map shows their places. While the map moves (`rest` false, from the map's own drawing, sky.js) the points go with it
 * to the fraction of a pixel, and what is on show stays as it is as long as it has room, so that no name jumps from side to side under
 * the hand; at rest the room is given out afresh. What comes or goes fades (style.css).
 */
function pointsPlace(rest = true) {
  if (rest || !pointsBox) {
    const at = $('map'), o = at.getBoundingClientRect(), offer = $('rgoffer')?.getBoundingClientRect();
    pointsBox = { w: at.clientWidth, h: at.clientHeight, taken: offer?.width ? [[offer.left - o.left, offer.top - o.top, offer.right - o.left, offer.bottom - o.top]] : [] };
  }
  const { w, h } = pointsBox, phone = w <= 700, low = h - (phone ? 124 : 84), wide = Sky.isReady() && Sky.fov() > DUST_FOV;
  const still = !Sky.gliding(), on = still && Sky.isReady() && !Sky.openingUp() && $('welcome').hidden && $('dust').hidden && $('app').dataset.panel !== 'open' && !['touring', 'rguiding', 'pointing', 'embed'].some(c => document.body.classList.contains(c));
  if (on) { if (!closerAsked) closerLoad(); if (!namesAsked) { namesAsked = true; Names.load().then(() => pointsPlace()).catch(() => { namesAsked = false; }); } pointsMake(); }
  if (!points.length) return;
  const seen = dustSeen(), gc = $('dustmark');
  if (gc.classList.contains('seen') !== seen) { gc.classList.toggle('seen', seen); gc.querySelector('span').textContent = T(seen ? 'dust.say' : 'dust.ask'); points[0].width = 0; }
  const [ra, dec] = Sky.center(), r = Math.PI / 180, taken = [...pointsBox.taken], fov = Sky.isReady() ? Sky.fov() : 180, named = fov <= NAMED_FOV && fov > 2.5, edge = Math.cos(Math.min(84, fov * Math.hypot(1, h / w) / 2 + 3) * r);
  const free = (b, give) => b[0] > 6 - give && b[2] < w - 6 + give && b[1] > (phone ? 104 : 54) - give && b[3] < low + give && !(b[2] > w - 62 + give && b[1] < 320 - give) && !taken.some(t => b[0] < t[2] - give && b[2] > t[0] + give && b[1] < t[3] - give && b[3] > t[1] + give);
  for (const m of points) {
    const front = Math.sin(dec * r) * Math.sin(m.dec * r) + Math.cos(dec * r) * Math.cos(m.dec * r) * Math.cos((ra - m.ra) * r) > (m.near ? (named ? edge : 2) : 0.1);
    const s = front && Sky.isReady() ? Sky.screenOf(m.ra, m.dec) : null, may = s && on && (wide || !m.wide) && (named || !m.near) && !(m.p && closerDrawn(m.p)), ring = s && [s[0] - 13, s[1] - 13, s[0] + 13, s[1] + 13];
    m.at = may && free(ring, !rest && m.at ? 8 : 0) ? s : null; m.el.hidden = !m.at;
    if (s && still) m.el.style.transform = `translate3d(${s[0].toFixed(2)}px, ${s[1].toFixed(2)}px, 0)`;          // one that is fading away goes with the map too
    if (m.at) taken.push(ring);
  }
  if (conName) taken.push(conName);
  for (const m of points) {          // the names after all the points: none lies on another point. Under it, else over it, else pushed in from the edge
    if (!m.at) { m.box = null; continue; }
    m.width ||= m.el.querySelector('span').offsetWidth;
    const [x, y] = m.at, half = m.width / 2 + 4, right = w - 8 - 58 * Math.max(0, Math.min(1, (380 - y) / 60)), dx = Math.max(8 + half - x, 0) + Math.min(right - half - x, 0), ask = m === points[0] && !seen ? 10 : 0, box = up => [x + dx - half, y + (up ? -36 - ask : 13), x + dx + half, y + (up ? -13 : 36 + ask)];
    const give = !rest && m.box ? 6 : 0, stay = give && free(box(m.up), give), up = stay ? m.up : !free(box(false), 0) && free(box(true), 0), b = box(up), named = Math.abs(dx) < half - 12 && (stay || free(b, 0));
    m.el.classList.toggle('bare', !named); if (named) { m.up = up; m.el.classList.toggle('up', up); } if (m.dx !== dx) { m.dx = dx; m.el.style.setProperty('--dx', `${dx.toFixed(2)}px`); } m.box = named ? b : null; if (named) taken.push(b);
  }
}
const pointHit = (m, x, y) => !m.el.hidden && !!m.at && (Math.hypot(x - m.at[0], y - m.at[1]) < 24 || (!!m.box && x > m.box[0] && x < m.box[2] && y > m.box[1] && y < m.box[3]));
/** The point whose ring or name a press on the map at (ra, dec) has met, or undefined. */
function pointsPress(ra, dec) { const s = Sky.screenOf(ra, dec); return s ? points.find(m => pointHit(m, s[0], s[1])) : undefined; }
$('map').addEventListener('pointermove', e => {          // a mouse sees that a point can be pressed
  if (e.pointerType !== 'mouse' || !points.length) return;
  const o = $('map').getBoundingClientRect(); let any = false;
  for (const m of points) { const over = !e.buttons && !any && pointHit(m, e.clientX - o.left, e.clientY - o.top); m.el.classList.toggle('over', over); any ||= over; }
  $('map').classList.toggle('closerover', any);
}, { capture: true, passive: true });

// ------------------------------------------------------------ article sheets
let sheetOpener = null, sheetTok = 0;
function openSheet(id, at = '') {
  if (!SHEETS[id] && !PAGE_FILES[id]) return;
  sheetOpener = document.activeElement;
  const wrap = $('sheetwrap'), sh = $('sheet'), tok = ++sheetTok;
  const fill = html => {
    sh.innerHTML = `<button type="button" class="close" aria-label="${NAV ? G('Close') : 'Close'}">×</button>${html}`;
    sh.querySelector('.close').onclick = closeSheet;
    // the page's invitation to the tour starts it here, over the same map
    sh.querySelectorAll('.docgo a').forEach(a => { a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); closeSheet(); rguide.start(); }; });
  };
  fill(SHEETS[id] ? SHEETS[id]() : '');
  wrap.hidden = false; wrap.scrollTop = 0; sh.focus({ preventScroll: true });          /* the focus scrolled the sheet's top edge away, and in the app its close button under the notch */
  if (at) requestAnimationFrame(() => sh.querySelector(`#${at}`)?.scrollIntoView({ block: 'start' }));          // a link to one part of the page opens on that part
  if (!SHEETS[id]) pageWords(id).then(html => { if (tok === sheetTok && !wrap.hidden) fill(html); })
    .catch(() => { if (tok === sheetTok) location.href = pageAddress(id); });          // not to be had as a sheet: the page itself
}
/** The address of a page that exists as a plain page only (scripts/build_pages.mjs), in the language in use. */
const pageAddress = id => new URL((Lang.locale === 'en' ? '' : `${Lang.locale}/`) + PAGE_FILES[id], document.baseURI).href;
const pageCache = new Map();
/** The words of such a page, for showing over the map: its article, without the links that lead around the plain pages. */
function pageWords(id) {
  if (!pageCache.has(id)) {
    const url = pageAddress(id);
    pageCache.set(id, fetch(url).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); }).then(text => {
      const art = new DOMParser().parseFromString(text, 'text/html').querySelector('article');
      art.querySelector('.docmore')?.remove();
      for (const el of art.querySelectorAll('[src]')) el.setAttribute('src', new URL(el.getAttribute('src'), url).href);          // addresses in the page are relative to the page
      for (const el of art.querySelectorAll('a[href]')) el.setAttribute('href', new URL(el.getAttribute('href'), url).href);
      return art.innerHTML;
    }));
    pageCache.get(id).catch(() => pageCache.delete(id));
  }
  return pageCache.get(id);
}
function closeSheet() {
  $('sheetwrap').hidden = true;
  if (sheetOpener?.isConnected) sheetOpener.focus();          // back to where the reader was
  sheetOpener = null;
}
$('sheetwrap').addEventListener('click', e => { if (e.target === $('sheetwrap')) closeSheet(); });
// While an article is open, Tab stays inside it.
$('sheet').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const items = [...$('sheet').querySelectorAll('button, a[href]')];
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === $('sheet'))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
// The pages also exist as plain pages with addresses of their own (scripts/build_pages.mjs): a plain click opens
// the words over the map, a click meant for a new tab or window follows the link. The three whose words are in
// pages.js are shown from there; "Planet X", written by that script from the tour's words, is read from its plain page.
// links to a page written into the panel later (beside a measured figure): a plain press opens the page's words over the map, at the part the link names
$('panel').addEventListener('click', e => {
  const a = e.target.closest?.('a[data-sheet]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); openSheet(a.dataset.sheet, a.dataset.at || '');
});
document.querySelectorAll('[data-sheet]').forEach(b => {
  b.href = SHEETS[b.dataset.sheet] ? (NAV ? `${Lang.lang}/` : '') + PAGE_FILES[b.dataset.sheet] : pageAddress(b.dataset.sheet);
  b.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); closeMenu(); openSheet(b.dataset.sheet); };
});
if (NAV) {          // the three pages are in the language in use: so are their names in the top bar
  document.querySelectorAll('[data-sheet]').forEach(b => { b.textContent = NAV[b.dataset.sheet] || b.textContent; });
  $('navlinks').removeAttribute('lang'); $('sheetwrap').removeAttribute('lang');
}
// comet Encke's page (scripts/encke_page.mjs), in the language in use; in its weeks the card of "Tonight" names the comet too
$('navencke').href = `${Lang.lang === 'en' ? '' : `${Lang.lang}/`}comet-encke.html`; if (Date.now() > Date.UTC(2027, 1, 10)) $('navencke').remove();
if (COMETS.some(c => c.id === 'encke' && Date.now() > c.from && Date.now() < c.to)) for (const e of document.querySelectorAll('[data-t="way.tonightSay"]')) { e.dataset.t = 'way.tonightComet'; e.textContent = T('way.tonightComet'); }
function closeMenu() { $('nav').classList.remove('open'); $('menubtn').setAttribute('aria-expanded', 'false'); }
$('menubtn').onclick = () => { const open = $('nav').classList.toggle('open'); $('menubtn').setAttribute('aria-expanded', String(open)); };
document.addEventListener('click', e => { if (!e.target.closest('#nav')) closeMenu(); });

// ------------------------------------------------------------ point the phone at the sky
// A phone knows where it looks: its compass and its tilt say in which direction its back points, its place on Earth
// and the clock say which part of the sky lies there. While this is on, the map follows the phone, turned as the
// phone is held, so that the screen is a window on the sky behind it, by day too (js/point.js has the sums).
// The sky then carries names: the brightest stars, well-known clusters and galaxies, the showcase objects, the Sun,
// the Moon and the planets where they are at this hour (js/names.js). The ring in the middle of the map is the aim:
// what it holds is named in the bar below, and the bar's button opens it. A name can be pressed as well; a press on
// the bare map stops the following and dives in there.
// A finger that drags the sky turns it along the horizon, for a compass that is wrong: laid on the real star or the real
// Moon, it stays there (steady() in js/point.js).
// It ends when an object is opened, with its own button or with the phone's Back.
const TURN_SIGN = -1;          // the map library turns its picture anticlockwise for a positive angle; the sums give the screen's top, from north through east
const NAMES_SHOWN = 12, HOLD_IN = 38, HOLD_OUT = 54;          // names on the map at once; how near the middle (px) a name is taken into the ring, and how far it may stray before it is let go
let pointStop = null, pointLock = null, pointSaid = '', pointHeld = null;
let pointFind = null, findHinted = false, findLater = '';          // findLater: a name to look for once the phone is held up (an iPhone waits for a press)          // pointFind: while the phone is held up, finds a thing in the sky by its name and shows the way to it
const pointOn = () => document.body.classList.contains('pointing');
/**
 * The constellations' stick figures, drawn while the phone is held up to the sky (data/conlines.json, from Olaf Frohn's
 * d3-celestial, under the licence that file carries). Loaded once: each line a list of points with their unit vectors.
 */
let figuresAsked = null;
const loadFigures = () => (figuresAsked ??= fetch('data/conlines.json').then(r => r.json()).then(d => d.lines.map(l => {
  const pts = [];
  for (let i = 0; i < l.length; i += 2) { const a = l[i] * Math.PI / 180, b = l[i + 1] * Math.PI / 180; pts.push([l[i], l[i + 1], Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]); }
  return pts;
})).catch(() => { figuresAsked = null; return []; }));
/**
 * A constellation searched for by its name (28 Nov 2026): the map goes to it, wide enough to hold it, and the stick
 * figures are drawn over SPHEREx's sky, its own in the site's orange with its name at its middle. They stay while the
 * map is looked around; a press on the map (which opens that spot), the opening's words, the phone held up to the sky
 * or another search takes them away.
 */
let conSketch = null, conRaf = 0, conName = null;          // conName: where on the map its name stands (a box), for the points to keep clear of it
function hideFigures() { conName = null; if (conSketch) conSketch.hidden = true; if (conRaf) cancelAnimationFrame(conRaf); conRaf = 0; }
async function showConstellation(con) {
  if ($('app').dataset.panel === 'open') closePanel();
  $('welcome').hidden = true;
  S.busyUntil = performance.now() + 9000; Sky.flyTo(con.ra, con.dec, con.fov, { z: waveFor() });
  note(T('note.dive', { con: con.name }), 14000);
  drawConstellation(con);
}
/** Its lines, and more quietly those of its neighbours, over the map; they go when the map is wide again. */
async function drawConstellation(con) {
  const figures = await loadFigures(); if (!figures.length) return;
  const mine = figures.map(pts => Names.latin(pts[0][0], pts[0][1]) === con.latin);
  const layer = $('skynames'), host = $('map');          // the names' sheet is hidden unless the phone is held up: the map gives the size
  if (!conSketch) { conSketch = document.createElement('canvas'); conSketch.className = 'figures config'; conSketch.setAttribute('aria-hidden', 'true'); layer.parentNode.insertBefore(conSketch, layer); }
  hideFigures(); conSketch.hidden = false;
  let last = '', near = false;
  const r = Math.PI / 180, label = con.name.toLocaleUpperCase(Lang.locale);
  const paint = () => {
    const Wd = host.clientWidth, Hd = host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (conSketch.width !== Math.round(Wd * dpr) || conSketch.height !== Math.round(Hd * dpr)) { conSketch.width = Math.round(Wd * dpr); conSketch.height = Math.round(Hd * dpr); }
    const g = conSketch.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wd, Hd);
    const [cra, cdec] = Sky.center(), c = [Math.cos(cdec * r) * Math.cos(cra * r), Math.cos(cdec * r) * Math.sin(cra * r), Math.sin(cdec * r)];
    const reach = Math.cos(Math.min(85, Sky.fov() * Math.hypot(Wd, Hd) / Math.max(Wd, 1) / 2 + 20) * r);
    for (const own of [false, true]) {
      g.lineWidth = own ? 2.2 : 1.1; g.strokeStyle = own ? 'rgba(255, 138, 76, 0.95)' : 'rgba(150, 185, 255, 0.38)'; g.lineCap = 'round'; g.beginPath();
      figures.forEach((pts, i) => {
        if (mine[i] !== own) return;
        let prev = null;
        for (const p of pts) {
          const s = p[2] * c[0] + p[3] * c[1] + p[4] * c[2] > reach ? Sky.screenOf(p[0], p[1]) : null;
          if (s && prev) { g.moveTo(prev[0], prev[1]); g.lineTo(s[0], s[1]); }
          prev = s;
        }
      });
      g.stroke();
    }
    const at = Math.cos(con.dec * r) * Math.cos(con.ra * r) * c[0] + Math.cos(con.dec * r) * Math.sin(con.ra * r) * c[1] + Math.sin(con.dec * r) * c[2] > reach ? Sky.screenOf(con.ra, con.dec) : null;
    if (at) {
      g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if ('letterSpacing' in g) g.letterSpacing = '2px';
      const half = g.measureText(label).width / 2, x = at[0] > -40 && at[0] < Wd + 40 ? clamp(at[0], half + 10, Math.max(half + 10, Wd - half - (at[1] < 330 ? 66 : 10))) : at[0];          // not cut by the edge, nor under the buttons
      at[0] = x; conName = [x - half - 3, at[1] - 9, x + half + 3, at[1] + 9];
      g.lineWidth = 4; g.strokeStyle = 'rgba(0, 0, 0, 0.7)'; g.strokeText(label, at[0], at[1]);
      g.fillStyle = 'rgba(255, 214, 190, 0.95)'; g.fillText(label, at[0], at[1]);
    }
  };
  const frame = () => {
    conRaf = 0;
    if (conSketch.hidden) return;
    const wide = Sky.fov(); near ||= wide < 90;
    if ($('app').dataset.panel === 'open' || pointOn() || !$('welcome').hidden || (near && wide > 100)) { hideFigures(); return; }
    const [cra, cdec] = Sky.center(), key = `${cra.toFixed(4)} ${cdec.toFixed(4)} ${Sky.fov().toFixed(4)} ${host.clientWidth}x${host.clientHeight}`;
    if (key !== last) { last = key; const had = conName; conName = null; paint(); if (!had && conName) pointsPlace(); }
    conRaf = requestAnimationFrame(frame);
  };
  frame();
}
/** The studio's address that makes Roman's picture at a place it has data of (studio/sources.js), at once. */
const romanMake = f => `studio.html?tel=roman&ra=${f.ra}&dec=${f.dec}&fov=${Math.min(0.05, f.side / 60).toFixed(3)}&make=1`;
/**
 * Where the Roman Space Telescope has looked (roman.js): fetched when the map has first come close enough to show such a
 * place. A press on the words opens the curtain where one of its places is inside (closerOpen), makes the studio's picture
 * where it has Roman's data of a spot in view, as the dust curtain does; elsewhere they say when Roman looked, with a link to NASA's own picture if there is one of
 * this region. The words belong to a map under 9 degrees, the ring of the dust curtain to one over DUST_FOV (12).
 * The archive's preview pictures are not offered (looked at some of each of 43 programmes, 22 Dec 2026): 3.5 MB each, orange, with the
 * camera's gaps and seams, often half empty, and sent as a download.
 */
let romanAsked = false;
async function romanNear() {
  if (romanAsked || $('map').clientHeight < 380 || !$('welcome').hidden) return;
  romanAsked = true;
  try {
    const Roman = await import('./roman.js'), phone = matchMedia('(max-width: 700px)').matches;
    await Roman.near(Sky.map(), { words: G`The Roman telescope looked closer here`, hush: Sky.hush, clear: phone ? [296, 12, 122, 12] : [58, 60, 78, 12],
      drawn: places => { closerDrawn = p => !!Roman.at(places, p.ra, p.dec); pointsPlace(); },
      quiet: () => !$('welcome').hidden || !$('dustmark').hidden || !!$('rgoffer') || rguide.on || pointOn() || tourIdx >= 0,
      press: async (place, view) => {
        await closerLoad();
        const [look] = closer.filter(p => Roman.at([place], p.ra, p.dec) && Roman.apart(p, view) < view.fov).sort((a, b) => Roman.apart(a, view) - Roman.apart(b, view));
        if (look) { closerOpen(look); return; }
        const { TELS } = await import('./studio/sources.js'), ready = TELS.roman?.fields?.find(p => Roman.at([place], p.ra, p.dec) && Roman.apart(p, view) < view.fov / 2);
        if (ready) { location.href = romanMake(ready); return; }
        const days = new Intl.DateTimeFormat(Lang.locale, { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(place.from, place.to), pic = Roman.picture(view);
        note(' ', 20000);
        $('mapnote').innerHTML = `${G`<b>NASA’s new Roman space telescope took pictures here.</b><br>${days} · filters: ${place.filters.length}`} <a href="${pic || 'https://science.nasa.gov/mission/roman-space-telescope/'}" target="_blank" rel="noopener">${pic ? G`NASA’s picture of this region` : G`About the telescope (NASA)`} ↗</a>`;
        const said = $('mapnote').textContent;
        return () => { if ($('mapnote').textContent === said) note(''); };
      } });
  } catch { setTimeout(() => { romanAsked = false; }, 60000); }          // not to be had now: a change of zoom asks again, a minute later at the earliest
}
/** Find something in the sky above by its name: the phone is held up first, if it is not yet. */
async function findInSky(text) {
  if (!pointOn()) await pointStart();
  if (pointOn() && pointFind) pointFind(text);
}
/**
 * Leave the following and open what the ring or a press chose.
 * A star: its panel, under the name it carried on the sky, with the map held far enough off for it to be seen as a
 * star. Every star bright enough to have a name of its own is too bright for SPHEREx: its middle is missing from
 * the map, and at the depth an object is usually opened at that hole fills the view (the user, 25 November 2026:
 * "there was no star where it showed"). The page says so in a note.
 * A cluster, a nebula, a galaxy: no panel. The map goes there and shows the whole of it, where any point of it can
 * then be picked; opened at its middle, the Pleiades were an empty patch between their stars.
 */
function pointOpen(thing) {
  if (pointOn()) pointEnd();
  if (thing.target) return openTarget(thing.target);
  if (thing.kind === 'deep') {
    S.busyUntil = performance.now() + 9000;
    const z = waveFor(thing.ra, thing.dec);
    const say = () => note(`${thing.name}${thing.what ? `: ${thing.what.toLocaleLowerCase(Lang.lang)}` : ''}. ${dustWave && Names.dusty(thing.ra, thing.dec, true) ? T('note.dust') : dustWave ? `${T('note.at33')} ${exploreSay()}` : exploreSay()}`, 12000);
    if ($('app').dataset.panel === 'open') closePanel();
    $('welcome').hidden = true;
    if (!Sky.isReady()) return note(thing.name, 6000);
    say(); Sky.flyTo(thing.ra, thing.dec, thing.fov || clamp(1.6 * thing.width / 60, 0.36, 20), { z }).then(say);          // said again on arrival: the end of the following clears the note on its way
    return;
  }
  S.busyUntil = performance.now() + 9000; Sky.flyTo(thing.ra, thing.dec, 2.2, { z: waveFor(thing.ra, thing.dec) });          // the map goes at once: where the star is, is known; its catalogue entry is asked for meanwhile
  search(thing.query, thing.name, 2.2).then(() => { if (S.called === thing.name) note(T('point.bright', { name: thing.name }), 12000); });
}
/** A name on the map of the sky above: its width on the screen, guessed (12 px letters of one width, with its padding and
 *  dot), at most NAME_MAX: a longer one ("Nébuleuse de l’Amérique du Nord") wraps onto two lines (.skyname.long in
 *  style.css, the same width), so that on a phone 360 px wide every name fits on one side of its dot or the other. */
const NAME_MAX = 172, nameLong = name => 18 + 7.6 * name.length > NAME_MAX, nameWide = name => Math.min(NAME_MAX, 18 + 7.6 * name.length);
/** Whether such a name is written to the left of its dot, because it would run off the right edge otherwise; where it
 *  fits on neither side (a narrow screen), on the side where less of it is lost. */
const nameFlips = (x, name, W) => { const w = nameWide(name); return Math.max(0, x + w - (W - 6)) > Math.max(0, 6 - (x - w)); };
const PICTURED = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];          // the bar shows their pictures
// What only the telescope sees is what this site has over every other sky (the user, 25 December 2026): the bar shows SPHEREx's own picture of
// what is in the ring (img/point, scripts/build_point_pics.py), and says so where the eye sees nothing there.
const UNSEEN = ['M 1', 'M 57', 'M 51', 'M 81', 'M 83', 'M 104', 'NGC 5128', 'NGC 7293'], UNPICTURED = ['M 27', 'Sgr A*'];          // unpictured: nothing of it shows on the map
function photoOf(thing) {
  const t = thing.target, key = t ? t.slug : thing.kind === 'deep' ? thing.query : '';
  if (!key || UNPICTURED.includes(key)) return null;
  const small = t ? ['barnard', 'rdra'].includes(key) : true;          // the others would be one dot among many
  return { pic: small ? `img/point/${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webp` : '', say: key === 'bh3' ? G(t.type) : T(t || UNSEEN.includes(key) ? 'point.unseen' : 'point.photo') };
}
const DESK = !Point.able() && Steer.able();          // no compass, but a mouse: the same sky, turned by hand (js/steer.js)
/** The place for the sky on a computer, without asking for it: the one chosen on "Tonight" (or allowed there), else the main place of the time zone. */
async function deskPlace() {
  const kept = key => { try { const k = JSON.parse(localStorage.getItem(key)); return k && Number.isFinite(k.lat) && Number.isFinite(k.lon) ? k : null; } catch { return null; } };
  const own = kept('chrono-town') || kept('chrono-place'); if (own) return own;
  try { const { zones: z } = await (await fetch('data/zones.json')).json(); let o = z[Intl.DateTimeFormat().resolvedOptions().timeZone]; if (typeof o === 'string') o = z[o]; return o ? { lat: o[0], lon: o[1], name: o[3]?.[Lang.lang] || o[2] } : null; } catch { return null; }
}
let pointGlad = false;          // something looked for was found: told to the app once the phone is lowered
let pointTurn = null;          // turns the held-up sky by hand: (dx, dy) of the finger on the screen; null: the finger has let go
let pointPress = null;          // what a press on the held-up sky means there (x, y on the map), true if it meant something
async function pointStart() {
  if (pointOn()) return;
  for (let i = 0; i < 75 && !Sky.isReady(); i++) await nap(200);          // pressed while the map is still starting (the app's bar is there at once): it waits for the map
  if (pointOn() || !Sky.isReady()) return;
  closeMenu();
  if (!DESK) await Point.allow();          // where the browser asks first, it asks now; whether the compass really answers shows below, when it is listened to
  const [here] = await Promise.all([DESK ? deskPlace() : Point.place(), Names.load().catch(() => null)]);          // without the lists the map follows the phone all the same, unnamed
  if (!here) { note(T(DESK ? 'desk.place' : 'point.place'), 14000); return; }
  if (pointOn()) return;          // pressed twice while the phone asked
  if (tourIdx >= 0) tourEnd();
  if ($('app').dataset.panel === 'open') closePanel();
  $('welcome').hidden = true;
  document.body.classList.remove('pointwait');
  document.body.classList.add('pointing'); Sky.holdUp(true);
  for (const id of ['pointbtn', 'pointbtn2']) $(id).setAttribute('aria-pressed', 'true');
  note(pointSaid = DESK ? T(here.name ? 'desk.on' : 'desk.here', { place: here.name }) : T('point.on'), DESK ? 14000 : 8000);
  const dirs = T('point.sides').split(','), layer = $('skynames'), ring = $('aimring');
  const when = new Date(), east = declination(here.lat, here.lon, when.getFullYear() + when.getMonth() / 12);          // the compass needle's error here
  const outlook = Lookout.make(here, Sky.screenOf, Lang.lang, dirs), crafts = [['iss', 'ISS', -4], ['css', 'Tiangong', 0], ['hst', 'HST', 0]].map(([id, also, rank]) => ({ id, name: T(`sky.${id}`), kind: 'body', craft: true, rank, also, ra: 0, dec: 0, v: null, far: 0, seen: false }));
  const list = () => [...Names.things(clock(), here.lat, here.lon, S.targets.filter(t => !t.follow), id => T(`sky.${id}`), Lang.lang).map(o => (o.target ? Object.assign(o, { name: nameOf(o.target) }) : o)), ...crafts.filter(c => c.v)];
  // the hour the sky is shown for: now, or up to a day on, as the clock's button sets it
  let shift = 0, sunSaid = false; const clock = () => Date.now() + shift;
  let all = list(), listedAt = performance.now();
  let aimed = null, there = 0, raf = 0, chosenAt = 0, saidAt = 0, shown = [], said = '', wanted = null, wantedAt = 0;          // there: 0 the map has not set out, 1 on its way, 2 following
  const moonUp = DESK && (list().find(t => t.id === 'moon') || null), first = moonUp?.v ? Steer.stands(moonUp.v, here.lat, here.lon, clock()) : null;          // a computer looks at the Moon first, or south where it is down
  const hand = DESK ? Steer.steer($('map').parentNode, $('map'), { alt: first?.alt > 5 ? Math.min(60, first.alt) : 14, az: first?.alt > 5 ? first.az : here.lat < 0 ? 0 : 180, tell: (back, top) => { aimed = { back, top }; }, fov: () => Sky.fov(), zoom: f => Sky.zoomBy(f), press: (x, y) => pointPress?.(x, y), end: () => pointEnd() }) : null;
  const quit = hand ? hand.stop : Point.watch((back, top) => { aimed = { back, top }; }, () => { pointEnd(); note(T('point.nosensor'), 9000); }, east);
  // the sky turned by a finger, along the horizon only: how high the phone looks is felt from gravity, and is right
  let turnedBy = 0; pointTurn = hand ? null : d => {
    if (!d) {
      if (Math.abs(turnedBy) < 1) return; turnedBy = 0; note(pointSaid = T('point.moved'), 7000);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = T('point.compass'); b.onclick = () => { quit.compass(); note(''); }; $('mapnote').append(' ', b); return;
    }
    if (!aimed || there !== 2) return;
    const { back: b, top: t } = aimed, l = Math.hypot(b[0], b[1]); if (l < 0.1) return;          // straight up: every way is along the horizon
    const h = [b[1] / l, -b[0] / l], right = [b[1] * t[2] - b[2] * t[1], b[2] * t[0] - b[0] * t[2]];          // the way to the right along the horizon; the screen's right edge
    const by = -(d[0] * (h[0] * right[0] + h[1] * right[1]) - d[1] * (h[0] * t[0] + h[1] * t[1])) * Sky.fov() / layer.clientWidth / Math.max(0.2, l);
    turnedBy += Math.abs(by); quit.nudge(by); chosenAt = 0;
  };
  // the horizon, the stars, the figures, the Moon and the planets: on a sheet of their own under the names, drawn again every frame (js/lookout.js)
  const sketch = document.createElement('canvas'); sketch.className = 'figures'; sketch.setAttribute('aria-hidden', 'true'); layer.parentNode.insertBefore(sketch, layer);
  let clear = [], logo = null, conOn = '';          // where buttons and words lie over the map (walls), and the map maker's mark, kept clear of the ground
  const paint = sky => {
    const Wd = layer.clientWidth, Hd = layer.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), ms = clock();
    if (sketch.width !== Math.round(Wd * dpr) || sketch.height !== Math.round(Hd * dpr)) { sketch.width = Math.round(Wd * dpr); sketch.height = Math.round(Hd * dpr); }
    const g = sketch.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const c of crafts) { const now = outlook.station(ms, c.id); if (now) { Object.assign(c, now); if (!all.includes(c)) all.push(c); } }
    outlook.draw(g, Wd, Hd, sky, ms, Sky.fov(), all.filter(t => t.kind === 'body' && !t.craft), [...clear, ...shown.filter(o => o.box).map(o => o.box)], logo, conOn);
  };
  // the names: a few buttons made once and handed from one owner to the next
  const pool = Array.from({ length: NAMES_SHOWN }, () => { const el = document.createElement('button'); el.type = 'button'; el.className = 'skyname'; el.hidden = true; layer.appendChild(el); return el; });
  // Looking for something (the search box while the phone is held up, or a line of "Tonight"): its name is put on
  // the map and kept there whatever lies around it, and while it is out of sight an arrow says which way to turn the
  // phone, how far it is and whether it is below the horizon now.
  let found = null, foundAs = '', foundHeld = false, wayAt = 0;
  const way = $('findway'), wayName = $('findname'), wayTip = way.querySelector('.findtip');
  const rad = Math.PI / 180, plainN = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const vecOf = (ra, dec) => [Math.cos(dec * rad) * Math.cos(ra * rad), Math.cos(dec * rad) * Math.sin(ra * rad), Math.sin(dec * rad)];
  const altOf = t => { const h = (Point.gmst(clock()) + here.lon - t.ra) * rad, d = t.dec * rad, f = here.lat * rad; return Math.asin(Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(h)) / rad; };
  /** A point `step` degrees from (ra0, dec0) on the way to (ra1, dec1), and how far that is in all. */
  const towards = (ra0, dec0, ra1, dec1, step) => {
    const a = vecOf(ra0, dec0), b = vecOf(ra1, dec1), sep = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
    if (sep < 1e-6) return { sep: 0, ra: ra0, dec: dec0 };
    if (Math.sin(sep) < 1e-3) return towards(ra0, dec0, ra1, clamp(dec1 + (dec1 > 0 ? -1 : 1), -89, 89), step);          // right behind the phone: any way round will do
    const s = Math.min(step * rad, sep), k0 = Math.sin(sep - s) / Math.sin(sep), k1 = Math.sin(s) / Math.sin(sep), v = a.map((x, i) => k0 * x + k1 * b[i]);
    return { sep: sep / rad, ra: (Math.atan2(v[1], v[0]) / rad + 360) % 360, dec: Math.asin(clamp(v[2], -1, 1)) / rad };
  };
  const dropFound = () => { found = null; foundHeld = false; way.hidden = true; for (const s of shown) s.el.classList.remove('found'); };
  let findTok = 0; const upper1 = t => t.trim().replace(/^./u, c => c.toLocaleUpperCase(Lang.lang));
  pointFind = async text => {
    const tok = ++findTok;          // another search, or the end of this one, while it waits
    const often = Names.meant(text), want = plainN(often?.star || often?.deep || text);          // "the evening star", "çoban yıldızı": what people call things
    if (!want) return;
    { const c = crafts.find(o => !o.v && (o.id === often?.id || [plainN(o.name), plainN(o.also)].includes(want))); if (c) {          // asked for before its orbit has come
      note(pointSaid = T('note.lookingUpName', { name: c.name })); await Promise.race([outlook.ready, nap(12000)]); for (let i = 0; i < 20 && !outlook.station(clock(), c.id) && c.id !== 'iss'; i++) await nap(150);
      if (!pointOn() || tok !== findTok) return; const now = outlook.station(clock(), c.id); if (!now) { note(T('sky.noway', { name: c.name }), 8000); return; } Object.assign(c, now); if (!all.includes(c)) all.push(c);
    } }
    if (often?.id && !all.some(t => t.id === often.id)) { const p = Names.farPlanet(often.id, clock(), id => T(`sky.${id}`)); if (p) all.push(p); }          // Uranus, Neptune
    const con = Names.findConstellation(text, Lang.lang);
    let thing = (often?.id && all.find(t => t.id === often.id)) || all.find(t => plainN(t.name) === want) || all.find(t => t.also && plainN(t.also) === want) || all.find(t => t.query && plainN(t.query) === want)
      || (con && { name: con.name, ra: con.ra, dec: con.dec, kind: 'con', rank: -9, key: con.latin, v: vecOf(con.ra, con.dec) })
      || (want.length >= 3 ? all.find(t => plainN(t.name).startsWith(want)) : null)
      || (want.length >= 3 ? all.find(t => t.kind === 'deep' && (plainN(t.name).includes(want) || plainN(t.also || '').includes(want))) : null);          // "Ülker", "Pleiades", "Kuzey Amerika"
    if (!thing) {
      note(pointSaid = T('note.lookingUpName', { name: text }));
      const r = await resolveName(text).catch(() => null);
      if (!pointOn() || tok !== findTok) return;
      if (!r) { note(T('note.notFound', { name: text }), 8000); return; }
      thing = { name: upper1(text), ra: r.ra, dec: r.dec, kind: 'star', rank: -9, query: text.trim(), v: vecOf(r.ra, r.dec) };
      all.push(thing);
    }
    all = all.filter(t => t.kind !== 'con'); if (thing.kind === 'con') all.push(thing);
    dropFound(); found = thing; chosenAt = 0; foundAs = often?.star === 'Alnilam' ? upper1(text) : thing.name;          // the belt is asked for, its middle star is what is pointed at
    if (hand) { const at = Steer.stands(found.v || vecOf(found.ra, found.dec), here.lat, here.lon, clock()); note(''); hand.go(at.alt, at.az); return; }          // a computer turns there by itself
    note(pointSaid = T('find.turn', { name: foundAs }), 9000);
  };
  $('findstop').onclick = () => { findTok++; dropFound(); note(''); };
  // while the phone is held up, the search box finds things in the sky above, and suggests the names on the list
  const placeholder = $('q').placeholder, suggestions = $('suggest').innerHTML;
  $('q').placeholder = T(isNarrow() ? 'search.short' : 'find.placeholder');
  $('suggest').innerHTML = [...new Set([...all.filter(t => t.kind !== 'target').map(t => t.name), ...Names.constellations(Lang.lang)])].map(n => `<option value="${esc(n)}">`).join('');
  $('q').setAttribute('list', 'suggest'); Finder.hide();
  if (findLater) { const w = findLater; findLater = ''; pointFind(w); }
  else if (!findHinted && !DESK) { findHinted = true; setTimeout(() => { if (pointOn() && !found && $('mapnote').textContent === T('point.on')) note(pointSaid = T('find.hint'), 9000); }, 8500); }          // takes the place of the first words only, never of what a press just said
  const caps1 = t => t.charAt(0).toLocaleUpperCase(Lang.lang) + t.slice(1);
  const issSay = c => T(c.seen && !shift && c.id !== 'hst' ? 'sky.issseen' : 'sky.issfar', { far: (Math.round(c.far / 10) * 10).toLocaleString(Lang.locale) });
  // what is worth knowing of the Sun, the Moon or a planet: when it next rises or sets, and how far it is
  const hm = new Intl.DateTimeFormat(Lang.locale, { hour: 'numeric', minute: '2-digit' }), known = {};
  const facts = b => {
    const ms = clock(), k = known[b.id];
    const turn = k && ms >= k.from && ms < k.to ? k.turn : (known[b.id] = { from: ms, turn: outlook.crosses(b.id, ms) }).turn; known[b.id].to = turn ? turn.t : ms + 3600000;
    const n = b.id === 'moon' ? Math.round(b.far / 1000) * 1000 : b.far * 149.5979;
    return [(b.comet || b.dim) && T('sky.comet'), turn && T(turn.up ? 'sky.rises' : 'sky.sets', { t: hm.format(turn.t) }), T(b.id === 'moon' ? 'sky.farkm' : 'sky.farm', { n: Math.round(n).toLocaleString(Lang.locale) })].filter(Boolean).join(' · ');
  };
  // a constellation: its brightest star, and in which month it stands highest at nine in the evening here, if it rises at all
  let picked = null, pickedTill = 0; const told = {}, month = new Intl.DateTimeFormat(Lang.locale, { month: 'long', timeZone: 'UTC' });
  const conFacts = key => {
    if (told[key]) return told[key];
    const c = Names.findConstellation(key, Lang.lang), star = Names.brightest(key); if (!c) return '';
    const top = 90 - Math.abs(here.lat - c.dec), low = Math.abs(here.lat + c.dec) - 90, day = ((c.ra / 15 - 9 + 24) % 24) / 24 * 365.25;          // at nine in the evening the Sun stands nine hours west of the south; it was at right ascension 0 on 20 March
    const seen = top + c.fov / 2.8 < 3 ? T('con.never') : top < 12 ? T('con.part') : low > 8 && c.dec * here.lat > 0 ? T('con.always') : T('con.best', { m: month.format(Date.UTC(2027, 2, 20) + day * 86400000) });
    return told[key] = [star && T('con.bright', { n: star }), seen].filter(Boolean).join(' · ');
  };
  pointPress = (x, y) => { const c = outlook.nameAt(x, y); if (!c) return false; picked = c; pickedTill = performance.now() + 9000; saidAt = 0; return true; };
  // another hour: a slider from now, on the left, through the next day, coloured as the sky will be
  const hour = $('hour'), hourSay = t => `${new Date(t).getDate() !== new Date().getDate() ? `${T('point.tomorrow')} ` : ''}${hm.format(t)}`, hourSet = () => {
    const m = +hour.value, t = Date.now() + m * 60000, to = m ? Math.round(t / 600000) * 600000 : 0; shift = m ? to - Date.now() : 0;
$('hourat').textContent = hour.ariaValueText = hourSay(m ? to : Date.now());
    $('hourback').setAttribute('aria-pressed', String(!m)); $('hourbtn').classList.toggle('away', !!m); outlook.move(all, clock()); chosenAt = 0;
  };
  const hourOpen = on => { $('hourbar').hidden = !on; $('hourbtn').setAttribute('aria-pressed', String(on)); if (on) { note(''); hour.style.setProperty('--light', outlook.light(Date.now())); $('hourmid').textContent = hourSay(Date.now() + 43200000); $('hourend').textContent = hourSay(Date.now() + 86400000); } else { hour.value = 0; hourSet(); } };
  $('hourbtn').onclick = () => hourOpen($('hourbar').hidden); hour.oninput = hourSet; $('hourback').onclick = () => { hour.value = 0; hourSet(); };
  hourOpen(false);
  // the camera's picture behind the sky; the map turns on unseen, as wide as the picture
  let camShut = null; const camera = async on => {
    if (!on) { if (camShut && pointOn()) Sky.zoomBy(60 / Sky.fov()); camShut?.(); camShut = null; $('camview').hidden = true; outlook.bare = false; document.body.classList.remove('camera'); $('cambtn').setAttribute('aria-pressed', 'false'); return; }
    let shut; try { shut = await Camera.open($('camview')); } catch { note(pointSaid = T('point.camno'), 6000); return; }
    if (!pointOn()) return shut();
    camShut = shut; $('camview').hidden = false; outlook.bare = true; document.body.classList.add('camera'); $('cambtn').setAttribute('aria-pressed', 'true'); note(pointSaid = T('point.camon'), 8000);
    const wide = Camera.width($('camview'), layer.clientWidth, layer.clientHeight); Sky.zoomBy(wide / Sky.fov());
  };
  $('cambtn').hidden = DESK || !Camera.able(); $('cambtn').onclick = () => camera(!camShut);
  layer.onclick = e => {
    const thing = shown.find(s => s.el === e.target)?.thing;
    if (!thing) return;
    if (thing.kind === 'con') return;
    if (thing.craft) note(pointSaid = `${thing.name}: ${issSay(thing)}`, 7000);
    else if (thing.kind === 'body') note(pointSaid = `${thing.name}: ${facts(thing)}`, 7000); else pointOpen(thing);
  };
  $('aimgo').onclick = () => {
    if (pointHeld && pointHeld.kind !== 'body' && pointHeld.kind !== 'con') return pointOpen(pointHeld);
    if (conOn) depthOpen(conOn, outlook.zenith(clock()));          // a constellation: its stars at their distances
  };
  /** The buttons, chips and cards that lie over the map while the phone is held up, as boxes on the names' sheet. */
  const KEEP_CLEAR = '#top .brand, #top .nav > button, #search, #mapstage .mapui, #mapnote, #findway, #aimbar, #map .aladin-logo';
  const seen = el => !el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true });
  const walls = () => {
    const o = layer.getBoundingClientRect();
    return [...document.querySelectorAll(KEEP_CLEAR)].filter(seen).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0)
      .map(r => [r.left - o.left - 4, r.top - o.top - 3, r.right - o.left + 4, r.bottom - o.top + 3]);
  };
  /** Which names to show: of those in view the most worth it, none on top of another and none under a button; a name already shown keeps its button. */
  const choose = sky => {
    const W = layer.clientWidth, H = layer.clientHeight, reach = Math.cos(Math.min(89, Sky.fov() * Math.hypot(W, H) / W * 0.6) * Math.PI / 180);
    const inView = [];
    for (const thing of all) {
      if (Names.cosTo(thing, sky.ra, sky.dec) < reach) continue;
      const p = Sky.screenOf(thing.ra, thing.dec);
      if (p && p[0] > 4 && p[0] < W - 30 && p[1] > 50 && p[1] < H - 84) inView.push({ thing, x: p[0], y: p[1] });          // clear of the chips at the top and of the bar at the bottom
    }
    // What the phone is aimed at is named whatever lies around it: Orion's belt has brighter neighbours on every side,
    // and a name that gave way to them would leave the ring empty on the very star it is held on.
    let aimedAt = null, aimedOff = HOLD_IN;
    for (const c of inView) { const off = Math.hypot(c.x - W / 2, c.y - H / 2); if (off < aimedOff) { aimedOff = off; aimedAt = c; } }
    const worth = c => (c.thing === pointHeld ? -99 : c === aimedAt ? -98 : c.thing === found ? -97 : c.thing.rank - (shown.some(s => s.thing === c.thing) ? 0.6 : 0));          // a name on the map gives way only to one clearly more worth it: they do not take turns
    inView.sort((a, b) => worth(a) - worth(b));
    const wide = c => nameWide(c.thing.name), tall = c => (nameLong(c.thing.name) ? 24 : 20);          // a name's room on the screen, near enough (two lines of 12 px letters stand 29 px high, one line 12 px)
    // The side of its dot a name is written on: the usual one (nameFlips), or the other where a button lies on the usual
    // one and the other is free and on the screen. Where a button lies on both, the name is left out, unless it is the
    // one the phone is aimed at or the one looked for.
    const m = document.querySelector('#map .aladin-logo')?.getBoundingClientRect(), o = layer.getBoundingClientRect(); logo = m?.width ? [m.left - o.left, m.top - o.top, m.width, m.height] : null;
    const blocks = clear = walls(), sideSpan = (c, left) => (left ? [c.x - wide(c), c.x] : [c.x, c.x + wide(c)]);
    const under = (c, left) => { const [x0, x1] = sideSpan(c, left), h = tall(c) / 2; return blocks.some(b => x0 < b[2] && b[0] < x1 && c.y - h < b[3] && b[1] < c.y + h); };
    for (const c of inView) {
      const usual = nameFlips(c.x, c.thing.name, W), [x0, x1] = sideSpan(c, !usual);
      c.left = usual;
      if (!under(c, usual)) continue;
      if (x0 >= 4 && x1 <= W - 4 && !under(c, !usual)) { c.left = !usual; c.turned = true; }
      else c.covered = c.thing !== pointHeld && c !== aimedAt && c.thing !== found;
    }
    const span = c => sideSpan(c, c.left);
    const next = [];
    for (const c of inView) {
      if (next.length >= NAMES_SHOWN) break;
      if (c.covered) continue;
      if (!next.some(n => Math.abs(n.y - c.y) < (tall(n) + tall(c)) / 2 && span(c)[0] - 6 < span(n)[1] && span(n)[0] - 6 < span(c)[1])) next.push(c);          // no name on top of another
    }
    const free = pool.filter(el => !next.some(n => shown.find(s => s.thing === n.thing)?.el === el));
    shown = next.map(n => {
      const had = shown.find(s => s.thing === n.thing), el = had ? had.el : free.pop();
      if (!had) { el.textContent = n.thing.name; el.className = `skyname ${n.thing.kind}${n.thing.id === 'sun' ? ' sun' : ''}${nameLong(n.thing.name) ? ' long' : ''}`; }
      el.hidden = false; el.classList.toggle('found', n.thing === found); el.classList.toggle('low', n.thing !== found && outlook.height(n.thing.v, clock()) < -0.5);
      return { thing: n.thing, el, side: n.turned ? n.left : undefined, flip: had?.flip };          // side: written on the other side of its dot until the names are chosen again
    });
    for (const el of free) el.hidden = true;
  };
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if ($('app').dataset.panel === 'open' || tourIdx >= 0 || !$('welcome').hidden) return pointEnd();          // the map has other work now
    if (!aimed || depthView) return;          // a constellation in depth lies over all of this
    const sky = Point.sight(aimed.back, aimed.top, here.lat, here.lon, clock());
    S.busyUntil = performance.now() + 4000;          // the tiles the map asks for go first
    if (there === 0) { there = 1; Sky.flyTo(sky.ra, sky.dec, DESK ? 85 : 60, { z: waveFor() }).then(() => { there = 2; }); return; }
    if (there !== 2) return;
    Sky.look(sky.ra, sky.dec, TURN_SIGN * sky.turn);
    paint(sky);
    if (now - listedAt > 60000) { listedAt = now; outlook.move(all, clock()); if (!shift) $('hourat').textContent = hm.format(Date.now()); }          // the Moon has moved on
    if (now - chosenAt > 450) { chosenAt = now; choose(sky); }
    // every frame: each name to its owner's place, and the ring takes the one nearest the middle
    const cx = layer.clientWidth / 2, cy = layer.clientHeight / 2;
    let best = null, bestAt = Infinity, heldAt = Infinity;
    for (const s of shown) {
      const p = Sky.screenOf(s.thing.ra, s.thing.dec);
      if (!p) { s.el.style.transform = 'translate3d(-999px,-999px,0)'; continue; }
      const flip = s.side ?? (s.flip === undefined ? nameFlips(p[0], s.thing.name, cx * 2) : nameFlips(p[0] + (s.flip ? 14 : -14), s.thing.name, cx * 2));          // it changes sides once, not back and forth
      if (flip !== s.flip) { s.flip = flip; s.el.classList.toggle('flip', flip); }
      const grown = s.thing.id === 'sun' || s.thing.id === 'moon' ? Math.max(0, 0.265 * cx * 2 / Sky.fov() - 17) * (flip ? -1 : 1) : 0;          // seen close, its disc is wide: the name stands beside it
      s.el.style.transform = `translate3d(${(p[0] + grown).toFixed(1)}px,${p[1].toFixed(1)}px,0) translate(${flip ? '-100%' : '0'},-50%)`;
      const wide = nameWide(s.thing.name), high = nameLong(s.thing.name) ? 18 : 11; s.box = [flip ? p[0] - wide : p[0] - 8, p[1] - high, flip ? p[0] + 8 : p[0] + wide, p[1] + high];
      const off = Math.hypot(p[0] - cx, p[1] - cy);
      if (off < bestAt) { bestAt = off; best = s.thing; }
      if (s.thing === pointHeld) heldAt = off;
    }
    // The ring does not hop from star to star: what is in it stays until it is well out of it, and another takes its
    // place only when it is clearly nearer the middle and has been so for a moment.
    const next = pointHeld && heldAt < HOLD_OUT && !(best !== pointHeld && bestAt < HOLD_IN && bestAt < heldAt - 14) ? pointHeld : bestAt < HOLD_IN ? best : null;
    if (next !== wanted) { wanted = next; wantedAt = now; }
    const hold = next === pointHeld || now - wantedAt > (pointHeld && heldAt < HOLD_OUT ? 260 : 110) ? next : heldAt < Infinity ? pointHeld : null;
    if (hold !== pointHeld || now - saidAt > 400) {
      if (hold !== pointHeld) {
        pointHeld = hold; ring.classList.toggle('on', !!hold);
        for (const s of shown) s.el.classList.toggle('held', s.thing === hold);
        if (hold?.id === 'sun' && !sunSaid && !shift && sky.alt > 0) { sunSaid = true; note(pointSaid = T('sky.suneyes'), 9000); }          // the phone is held at the real Sun: once each time
        if (hold && hold === found && !foundHeld) { foundHeld = pointGlad = true; navigator.vibrate?.([20, 70, 20]); note(pointSaid = T('find.there', { name: foundAs }), 6000); if (found.kind === 'con') { all = all.filter(t => t !== found); dropFound(); pointHeld = null; chosenAt = 0; } }          // a constellation lights up by itself
      }
      saidAt = now;
      const where = T(Math.abs(sky.alt) < 0.5 ? 'point.level' : sky.alt > 0 ? 'point.up' : 'point.down', { dir: caps1(dirs[Math.round(sky.az / 45) % 8]), alt: Math.abs(Math.round(sky.alt)) });
      if (picked && now > pickedTill) picked = null;
      const at = picked ? { ra: Math.atan2(picked.v[1], picked.v[0]) / rad, dec: Math.asin(picked.v[2]) / rad } : hold || sky; conOn = picked ? picked.key : Names.latin((at.ra + 360) % 360, at.dec);
      const con = Names.constellation((at.ra + 360) % 360, at.dec, Lang.lang), star = !picked && hold && hold.kind !== 'con';          // star: a single thing is in the ring, no constellation
      const title = star ? hold.name : con || where, sub = [star && !hold.craft && con, picked ? '' : con || hold ? where : ''].filter(Boolean).join(' · '), photo = star && photoOf(hold), more = !star ? conFacts(conOn) : hold.craft ? issSay(hold) : hold.kind === 'body' ? facts(hold) : photo ? photo.say : '';
      const go = star && hold.kind === 'body' ? '' : T(star ? 'point.open' : 'point.space'), all3 = `${title}|${sub}|${more}|${go}`;
      if (all3 !== said) { said = all3; $('aimname').textContent = title; $('aimsub').textContent = sub; $('aimsub').hidden = !sub; $('aimmore').textContent = more; $('aimmore').hidden = !more; const pic = photo ? photo.pic : star && PICTURED.includes(hold.id) ? `img/planet/${hold.id}.webp` : ''; if (pic) $('aimpic').src = pic; $('aimpic').classList.toggle('photo', !!photo); $('aimpic').hidden = !pic; $('aimgo').textContent = go; $('aimgo').hidden = !go; }
    }
    // the way to what is looked for: hidden once it is on the screen, otherwise an arrow from the middle towards it
    if (found) {
      const Wd = layer.clientWidth, Hd = layer.clientHeight, p = Sky.screenOf(found.ra, found.dec), t = towards(sky.ra, sky.dec, found.ra, found.dec, Sky.fov() * 0.2);
      const inside = p && p[0] > 16 && p[0] < Wd - 16 && p[1] > 60 && p[1] < Hd - 96;
      const m = inside ? null : Sky.screenOf(t.ra, t.dec);
      if (!m) way.hidden = true;
      else {
        const ang = Math.atan2(m[1] - cy, m[0] - cx), R = Math.min(cx, cy) * 0.6;
        const x = clamp(cx + R * Math.cos(ang), 92, Wd - 92), y = clamp(cy + R * Math.sin(ang), 110, Hd - 140);
        way.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
        wayTip.style.transform = `rotate(${(ang / rad).toFixed(1)}deg)`;
        if (now - wayAt > 400) { wayAt = now; const words = [foundAs, `${Math.round(t.sep)}°`, altOf(found) < 0 ? T('find.below') : ''].filter(Boolean).join(' · '); if (wayName.textContent !== words) wayName.textContent = words; }
        way.hidden = false;
      }
    }
  };
  raf = requestAnimationFrame(frame); const keepAt = setTimeout(() => Lookout.keep(pointOn), 12000);          // once the map has its pictures
  navigator.wakeLock?.request('screen').then(lock => { if (pointOn()) pointLock = lock; else lock.release(); }).catch(() => { /* the screen may dim */ });
  pointStop = () => {
    findTok++; cancelAnimationFrame(raf); clearTimeout(keepAt); quit(); $('hourbar').hidden = true; layer.onclick = null; layer.textContent = ''; ring.classList.remove('on'); $('aimname').textContent = $('aimsub').textContent = ''; $('aimpic').hidden = true;
    camera(false); $('cambtn').hidden = true; way.hidden = true; pointFind = pointPress = pointTurn = null; $('q').placeholder = placeholder; $('suggest').innerHTML = suggestions; $('q').removeAttribute('list'); sketch.remove();
  };
}
// A constellation in depth (js/depth.js): over everything, until it is closed.
let depthView = null, depthFrom = null;
async function depthOpen(con, up) {
  let s; try { s = await Depth.stars(con); } catch { return note(T('dust.failed'), 7000); }
  if (!s.own.length || !$('depth').hidden) return;
  const far = o => { const q = Depth.said(o, Lang.locale); return T(q.how ? `depth.${q.how}` : 'depth.ly', { n: q.n }); }, by = [...s.own].sort((a, b) => a.far - b.far);
  depthFrom = document.activeElement; $('depthname').textContent = Names.findConstellation(con, Lang.lang)?.name || con; $('depthsay').textContent = T('depth.say', { a: far(by[0]), b: far(by.at(-1)) }); $('depthflip').textContent = T('depth.side');
  $('depth').hidden = false; $('depthclose').focus();
  depthView = Depth.show($('depthcv'), s, { up, label: far, earth: T('depth.earth'), turned: side => { $('depthflip').textContent = T(side ? 'depth.front' : 'depth.side'); } });
}
function depthShut() { if ($('depth').hidden) return; depthView?.stop(); depthView = null; $('depth').hidden = true; depthFrom?.focus?.(); }
$('depthclose').onclick = depthShut; $('depthflip').onclick = () => depthView?.flip();
$('depth').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); depthShut(); } if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('depthclose') ? $('depthflip') : $('depthclose')).focus(); } });
function pointEnd() {
  if (!pointOn()) return;
  pointStop?.(); pointStop = null; pointHeld = null; if (pointGlad) { pointGlad = false; try { window.ChronoApp?.glad?.(); } catch { /* an older app */ } }
  pointLock?.release().catch(() => {}); pointLock = null;
  document.body.classList.remove('pointing'); Sky.holdUp(false);
  for (const id of ['pointbtn', 'pointbtn2']) $(id).setAttribute('aria-pressed', 'false');
  if (Sky.isReady()) Sky.look(...Sky.center(), 0);          // north up again
  if (pointSaid && $('mapnote').textContent.startsWith(pointSaid)) note('');          // with its button, where it has one
}
$('pointbtn').onclick = $('pointbtn2').onclick = () => (pointOn() ? pointEnd() : pointStart());
// Night mode: the page in red light (js/tabs.js lays it and keeps the choice, on every page). Its button shows while
// the phone is held up to the sky; on a phone it is also a line of the menu.
const nightOn = () => document.documentElement.classList.contains('night');
const nightSync = () => { for (const id of ['nightbtn', 'nightlink']) $(id).setAttribute('aria-pressed', String(nightOn())); };
const nightFlip = () => { window.__chronoNight?.(!nightOn()); nightSync(); if (nightOn()) note(T('night.on'), 7000); else if (pointOn()) note(pointSaid, 4000); };
$('nightbtn').onclick = nightFlip;
// While the phone is held up: one press between what the eye sees (the Digitized Sky Survey, visible light) and what
// SPHEREx sees (infrared, whose light passes through the dust that hides stars from the eye). The map chooser follows.
const seeSync = () => $('seebtn').setAttribute('aria-pressed', String($('layer').value === 'dss'));
$('seebtn').onclick = () => { const eye = $('layer').value !== 'dss'; setLayer(eye ? 'dss' : 'spherex'); seeSync(); note(pointSaid = T(eye ? 'see.eye' : 'see.ir'), 7000); };
$('layer').addEventListener('change', seeSync);
$('nightlink').onclick = () => { closeMenu(); nightFlip(); };
nightSync();
if (Point.able()) { document.body.classList.add('canpoint'); $('pointbtn').hidden = $('pointbtn2').hidden = false; }
else if (DESK) { document.body.classList.add('deskpoint'); $('pointbtn').hidden = $('pointbtn2').hidden = false; $('pointbtn2').dataset.t = $('pointbtn').dataset.tLabel = 'desk.btn'; $('pointbtn2').textContent = T('desk.btn'); $('pointbtn').setAttribute('aria-label', T('desk.btn')); $('desksky').onclick = e => { e.preventDefault(); closeMenu(); pointStart(); }; }
// One finger that drags the held-up sky turns it (pointTurn); two fingers zoom it, and turn nothing until both are lifted.
{ const down = new Map(); let drags = false, two = false;
  $('map').parentNode.addEventListener('pointerdown', e => { if (!$('map').contains(e.target) && !e.target.classList.contains('skyname')) return; down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size > 1) two = true; }, { capture: true, passive: true });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => { if (!down.delete(e.pointerId) || down.size) return; if (drags) { Sky.hush(500); pointTurn?.(null); } drags = two = false; }, { capture: true, passive: true });
  window.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId);
    if (!pointTurn || !p || two || (!drags && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 10)) return;
    if (drags) pointTurn([e.clientX - p[0], e.clientY - p[1]]); drags = true; p[0] = e.clientX; p[1] = e.clientY;
  }, { capture: true, passive: true }); }

// ------------------------------------------------------------ the magnifier: a finger held on the map
// A finger covers the point it presses. Held still for a moment on a touch screen, a round magnifier shows what lies
// under it, beside the finger, with a cross at the point; the finger moves it; lifted, that point opens as a tap would
// (and the library's own click after it is let go). A quick tap, a drag and two fingers work as before. The map's
// canvases can be read back with drawImage (measured in Edge and WebKit, 27 Nov 2026).
if (matchMedia('(pointer: coarse)').matches) {
  const L = { t: 0, on: false, id: null, x: 0, y: 0, x0: 0, y0: 0, el: null, cv: null, raf: 0 }, D = 132, MAG = 2.6;
  const map = $('map');
  function make() {
    L.el = document.createElement('div'); L.el.className = 'loupe'; L.el.hidden = true; L.el.setAttribute('aria-hidden', 'true');
    L.cv = document.createElement('canvas'); L.cv.width = L.cv.height = Math.round(D * (window.devicePixelRatio || 1));
    L.el.append(L.cv, document.createElement('i')); document.body.append(L.el);
  }
  function draw() {
    if (!L.on) return;
    const g = L.cv.getContext('2d'), W = L.cv.width;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
    for (const cv of map.querySelectorAll('canvas.aladin-imageCanvas, canvas.aladin-catalogCanvas')) {
      const r = cv.getBoundingClientRect(); if (!r.width) continue;
      const k = cv.width / r.width, src = D / MAG * k;
      try { g.drawImage(cv, (L.x - r.left) * k - src / 2, (L.y - r.top) * k - src / 2, src, src, 0, 0, W, W); } catch { /* a canvas that cannot be read: the rest still shows */ }
    }
    // beside the finger, never under it: above, or at the side near the top edge; inside the screen
    const gap = 92; let cx = L.x, cy = L.y - gap - D / 2;
    if (cy - D / 2 < 8) { cx = L.x + (L.x < innerWidth / 2 ? 1 : -1) * (gap + D / 2); cy = L.y; }
    cx = clamp(cx, D / 2 + 6, innerWidth - D / 2 - 6); cy = clamp(cy, D / 2 + 6, innerHeight - D / 2 - 6);
    L.el.style.left = `${cx}px`; L.el.style.top = `${cy}px`;
    L.raf = requestAnimationFrame(draw);
  }
  function begin() {
    const w = map.querySelector('.romanhere:not([hidden])')?.getBoundingClientRect();          // words to be pressed, not a point of the sky
    if (pointOn() || (w && L.x >= w.left && L.x <= w.right && L.y >= w.top && L.y <= w.bottom)) return;
    if (!L.el) make();
    L.on = true; L.el.hidden = false; try { navigator.vibrate?.(12); } catch { /* not every phone */ }
    draw();
  }
  function end(open) {
    clearTimeout(L.t); if (!L.on) return;
    L.on = false; cancelAnimationFrame(L.raf); L.el.hidden = true;
    if (!open) return;
    const r = map.getBoundingClientRect(), w = Sky.worldAt(L.x - r.left, L.y - r.top);
    Sky.hush(800);
    if (w) openAt(w[0], w[1], Sky.fov());
  }
  map.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    if (!e.isPrimary) { end(false); return; }          // a second finger: a zoom, no magnifier
    clearTimeout(L.t); L.id = e.pointerId; L.x = L.x0 = e.clientX; L.y = L.y0 = e.clientY;
    L.t = setTimeout(begin, 330);
  }, { capture: true, passive: true });
  // while it is open, the map does not move under the finger: its moves stop here, before the library's canvas
  for (const ev of ['pointermove', 'touchmove', 'mousemove']) map.addEventListener(ev, e => {
    if (ev === 'pointermove' && e.pointerId === L.id) {
      if (!L.on && Math.hypot(e.clientX - L.x0, e.clientY - L.y0) > 9) clearTimeout(L.t);          // a drag: the map's
      if (L.on) { L.x = e.clientX; L.y = e.clientY; }
    }
    if (L.on) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }
  }, { capture: true, passive: false });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => { if (e.pointerId === L.id) end(ev === 'pointerup'); }, { capture: true, passive: true });
}

// ------------------------------------------------------------ the phone's Back button
// A phone's Back button, and the swipe that stands for it, leaves a page that keeps no history of its own: one press
// in the middle of an object and the app is gone. So every layer opened over the opening view is a step of the
// browser's history, innermost last: the map without the opening's words, the tour or an object's panel, the walk
// through the panel, an article, the menu, the search box. Back undoes the innermost one; on the opening view it
// leaves, as it should. The layers are read off the page itself whenever one of them changes, whatever opened or
// closed it, so no other part of the code reports here. What one touch opened is one step, and one Back closes it: a
// name pressed on the opening hides the opening's words and opens the object, and Back from there is the opening
// again. Each step carries its depth, which tells Back from Forward.
// Only where Back is part of the device (touch screens, the installed app): on a desk the browser's Back leaves the
// site as before. The state the page opened in (a shared link opens on an object) is the ground: Back leaves from it.
/** Back to the opening view: whatever is open closes, the opening's words return, the map flies to where it began. */
function goHome() {
  if (tourIdx >= 0) tourEnd();
  dustClose(); pointEnd(); coachEnd(); closeSheet(); closeMenu(); searchBox(false);
  S.abort?.abort(); S.gen++; stop(); note('');
  // The panel closes as part of the flight, a moment from now: until then the page still looks as it did, and that
  // must not be read as layers opened anew (backHold).
  let home = false;
  backHold = () => home;
  const release = setTimeout(() => { home = true; backSync(); }, 5000);          // in case the flight never comes to its change of layout
  const shut = () => { clearTimeout(release); home = true; $('app').dataset.panel = 'closed'; $('welcome').hidden = false; if (Sky.isReady()) Sky.clearMark(); backSync(); };
  history.replaceState(history.state, '', location.pathname); document.title = HOME_TITLE;          // the opening's own address, whatever object was on show
  if (Sky.isReady()) { S.busyUntil = performance.now() + 9000; Sky.flyHome(shut, waveFor()); } else shut();
}
const BACK = {
  away: { on: () => $('welcome').hidden, undo: goHome },
  tour: { on: () => document.body.classList.contains('touring'), undo: () => { tourEnd(); shutPanel(); } },          // Back leaves the tour and the object it had open
  object: { on: () => !document.body.classList.contains('touring') && $('app').dataset.panel === 'open', undo: () => shutPanel() },
  point: { on: () => document.body.classList.contains('pointing'), undo: () => pointEnd() },
  coach: { on: () => document.body.classList.contains('coaching'), undo: () => coachEnd() },
  sheet: { on: () => !$('sheetwrap').hidden, undo: () => closeSheet() },
  menu: { on: () => $('nav').classList.contains('open'), undo: () => closeMenu() },
  look: { on: () => !$('lookpanel').hidden, undo: () => closeSettings() },
  home: { on: () => !$('homepanel').hidden, undo: () => { $('homepanel').hidden = true; } },
  dust: { on: () => !$('dust').hidden, undo: () => dustClose() },
  depth: { on: () => !$('depth').hidden, undo: () => depthShut() },
  spec: { on: () => !!bigSpec, undo: () => bigSpec?.close() },
  search: { on: () => $('top').classList.contains('searching'), undo: () => { searchBox(false); $('q').blur(); } },
};
// backKeys: the layers above the ground, innermost last. backSteps: how many of them each history step undoes.
// backHold: while an undo is still under way (a panel closes as part of a move of the map), a function that says when
// it is over; until then the page still looks as it did, and that must not be read as layers opened anew.
let backKeys = [], backSteps = [], backGround = 0, backOn = false, backHold = null;
const backLayers = () => Object.keys(BACK).filter(k => BACK[k].on());
/** Close the object's panel as one undo: the panel goes a moment later, with the map's change of shape. */
function shutPanel() {
  if ($('app').dataset.panel !== 'open') return;
  const since = performance.now();
  backHold = () => $('app').dataset.panel === 'closed' || performance.now() - since > 3000;
  closePanel();
  setTimeout(backSync, 3100);
}
function backSync() {
  if (!backOn) return;
  if (backHold) { if (!backHold()) return; backHold = null; }
  const all = backLayers();
  if (all.length < backGround) backGround = all.length;          // the state the page opened in has been left
  const want = all.slice(backGround);
  // What stays is what both lists begin with. Steps that held only layers now gone go; a step that held more keeps the rest.
  let same = 0;
  while (same < want.length && same < backKeys.length && want[same] === backKeys[same]) same++;
  let have = backSteps.reduce((n, s) => n + s, 0), gone = 0;
  while (backSteps.length && have - backSteps.at(-1) >= same) { have -= backSteps.pop(); gone++; }
  if (have > same) backSteps[backSteps.length - 1] -= have - same;
  // What is new is one step. A step freed in the same breath is taken over as it stands (the menu's step becomes the
  // step of what was picked in the menu), instead of a step back and a step forward in the browser's history.
  if (want.length > same) { backSteps.push(want.length - same); if (gone) gone--; else history.pushState({ chrono: backSteps.length }, ''); }
  if (gone) history.go(-gone);
  backKeys = want;
}
window.addEventListener('popstate', e => {
  if (!backOn) return;
  const depth = Math.max(0, e.state?.chrono | 0);
  if (depth > backSteps.length) { history.go(backSteps.length - depth); return; }          // Forward, to a layer that is closed: it cannot be opened from here
  while (backSteps.length > depth) {
    const keys = backKeys.splice(backKeys.length - backSteps.pop());
    if (keys.includes('away')) goHome();          // closes everything in one move
    else for (const k of keys.reverse()) if (BACK[k].on()) BACK[k].undo();
  }
});
function backStart() {
  if (backOn || S.embed) return;
  backOn = true; backGround = backLayers().length;
  const watch = new MutationObserver(backSync);
  for (const el of [$('welcome'), $('app'), document.body, $('sheetwrap'), $('nav'), $('top'), $('lookpanel'), $('homepanel'), $('dust'), $('depth')]) watch.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'data-panel'] });
}
// From the first touch on: what the page does by itself while it opens is the ground, not a step.
if (matchMedia('(pointer: coarse)').matches || matchMedia('(display-mode: standalone)').matches) {
  try { history.replaceState(null, ''); } catch { /* a page that may not touch its history */ }          // a reloaded page starts at depth 0
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, backStart, { capture: true, once: true });
}
$('zoomin').onclick = () => { S.busyUntil = performance.now() + 6000; Sky.zoomBy(0.5); };
$('zoomout').onclick = () => { S.busyUntil = performance.now() + 6000; Sky.zoomBy(2); };
// Dragging or zooming the map by hand also asks for tiles: let those go first.
for (const ev of ['pointerdown', 'wheel']) $('map').addEventListener(ev, () => { S.busyUntil = performance.now() + 6000; }, { passive: true, capture: true });
// Phones: the map fills what is left under the header, whatever its height.
const setTopH = () => document.documentElement.style.setProperty('--toph', `${$('top').offsetHeight}px`);
new ResizeObserver(setTopH).observe($('top')); setTopH();
// A library request that fails while offline must not surface as an error.
window.addEventListener('unhandledrejection', e => { if (/Failed to fetch|NetworkError|Load failed/i.test(String(e.reason?.message || e.reason))) e.preventDefault(); });
$('wave').oninput = e => { sweep(false); dustWave = false; setWave(+e.target.value); };
$('waveplay').onclick = () => sweep(!sweeping);
$('layer').onchange = e => setLayer(e.target.value);

// ------------------------------------------------------------ offline
// The line that says what is kept on this device, and offers the rest: under the opening's words on a desk; on a phone,
// held either way, the last line of the menu, so that the opening has fewer words.
// A phone's menu ends with what the site holds on the phone, in megabytes, and a button that empties it.
const keptEl = Object.assign(document.createElement('p'), { id: 'kept', className: 'offline kept' });
function seatOffline() {
  const phone = isNarrow() || isSide(), el = $('offline'), home = phone ? $('navlinks') : $('welcome');
  if (el.parentNode !== home) home.appendChild(el);
  if (phone) $('navlinks').appendChild(keptEl); else keptEl.remove();
}
seatOffline(); window.addEventListener('resize', seatOffline);
// an iPhone: how the site is put on the home screen, in three pictured steps; from its card and from the menu
const homeShut = () => { $('homepanel').hidden = true; };
const homeShow = () => { closeMenu?.(); closeSettings(); $('homepanel').hidden = false; $('homex').focus({ preventScroll: true }); };
$('homego').onclick = homeShow; $('homex').onclick = homeShut;
$('homelink').onclick = e => { e.preventDefault(); homeShow(); };
$('homeclose').onclick = () => { document.documentElement.classList.remove('homeoffer'); try { localStorage.setItem('chrono-homecard', 'closed'); } catch { /* private mode */ } };
document.addEventListener('pointerdown', e => { if (!$('homepanel').hidden && !e.target.closest('#homepanel, #homego')) homeShut(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') homeShut(); });
$('appguidelink').onclick = e => { e.preventDefault(); closeMenu(); window.__chronoAppGuide?.(); };
// a computer: the window about the Android app, from the opening's card, its button and the menu
const appShow = async e => { e?.preventDefault(); closeMenu?.(); try { (await import('./appshow.js')).open(Lang.lang); } catch { window.open(document.querySelector('.navapp').href, '_blank', 'noopener'); } };
$('appsee').onclick = $('appbtn').onclick = appShow;
document.querySelector('.navapp').addEventListener('click', e => { if (Steer.able() && innerWidth > 900 && !e.ctrlKey && !e.metaKey) appShow(e); });
$('appstripx').onclick = () => { document.documentElement.classList.remove('appdesk'); try { localStorage.setItem('chrono-appstrip', 'closed'); } catch { /* private mode */ } };
// the Android app's card on a phone's opening: closed once, it stays away (its line in the menu remains)
$('appclose').onclick = () => { document.documentElement.classList.remove('appoffer'); try { localStorage.setItem('chrono-appcard', 'closed'); } catch { /* private mode */ } };
/** Sky-map tiles the guided tour shows: the wide views, the colour sweep and each of the five stops. */
/** Size of the map, in pixels, during the tour: with no object open (wide) and with one open (open). */
function tourSizes() {
  const W = window.innerWidth, H = window.innerHeight - topH(), narrow = isNarrow(), side = isSide();
  if (S.targets.length) measureTour();                    // the map's height in the tour follows from the tour's longest card
  const card = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tourcard')) || 400;
  // on a phone the map has one height at every step (the style sheet's --tourmap, worked out here the same way); on a
  // wide screen it fills the window, and with an object open it leaves the docked card its room; on a phone held
  // sideways the card is a column beside the map (44 per cent of the screen), and with an object open it lies over
  // the map's column, which keeps its whole height
  const phone = document.body.classList.contains('touring') && narrow ? $('mapstage').offsetHeight : Math.max(170, Math.min(H - 62 - card, 0.45 * window.innerHeight));
  const beside = W - Math.min(0.62 * W, 1000);          // the map's width beside the panel
  return {
    full: [W, H],
    wide: narrow ? [W, phone] : side ? [Math.round(0.56 * W), H] : [W, H],
    open: narrow ? [W, phone] : side ? [beside, H] : [beside, Math.max(150, H - Math.min(card, H - 150))],
  };
}
function tourTiles() {
  if (!Sky.isReady()) return [];
  const { full, wide, open } = tourSizes();
  const urls = new Set();
  const add = (ra, dec, fov, [w, h], z = 25) => Sky.tiles({ ra, dec, fov: Sky.fitFov(fov, w, h), z, w, h, coarse: z === 25 }).forEach(u => urls.add(u));      // with the coarse tiles the map asks for first when it arrives somewhere
  for (const size of [wide, full]) {
    for (const z of TOUR_FRAMES) add(266.4, -29.0, 110, size, z);
    add(83.82, -5.39, 60, size);
  }
  for (const t of tourTargets()) { add(t.ra, t.dec, Sky.objectFov(t.size, open[0]), open); add(t.ra, t.dec, Sky.objectFov(t.size, wide[0]), wide); }
  return [...urls];
}
/**
 * Keep the guided tour on this device so that it runs without a connection.
 * lite: what each stop shows first. full: every detector of every stop, and the tour's sky maps.
 */
async function saveTourOffline(full) {
  if (!('caches' in window)) return;
  await caches.open(KEPT).catch(() => null);          // from here on the map's tiles and the objects' data are kept as they pass (sw.js)
  const el = $('offline'), say = html => { if (el) el.innerHTML = html; };
  const files = [];
  for (const t of tourTargets()) {
    const d = t.view?.det || 2;
    files.push(dataUrl(t, `d${d}.ndjson`), dataUrl(t, 'gaia.json'));       // what each tour step shows first
    if (t.eph && !full) for (let k = 1; k <= 6; k++) if (k !== d) files.push(dataUrl(t, `d${k}.ndjson`));      // a body is shown stop by stop, across the detectors
    if (t.wikiCard?.thumb) files.push(t.wikiCard.thumb);
    const Y = S.yearsIdx?.[t.slug];
    if (Y && t.slug === 'barnard') for (const f of Years.filesFor(d)) files.push(`data/${t.slug}/${f}?v=${encodeURIComponent(Y.built)}`);          // the tour's step of its 26 years
    if (t.wikiCard && Lang.locale !== 'en') Info.wikipediaIn(Lang.locale, t.wikiCard);          // asked once here, the encyclopedia card in the page's language is kept for offline use too
  }
  if (full) {
    for (const t of tourTargets()) for (let d = 1; d <= 6; d++) if (d !== (t.view?.det || 2)) files.push(dataUrl(t, `d${d}.ndjson`));
    for (const t of tourTargets()) files.push(dataUrl(t, 'catwise.json'));
    for (const t of tourTargets()) if (FAULTS_KEPT.has(t.slug)) files.push(dataUrl(t, 'faults.json'));
    files.push(...tourTiles());
  }
  let done = 0, failed = 0, next = 0;
  // Saving happens behind the scenes and must never slow down what the visitor is looking at:
  // it waits whenever something is being loaded or the map is on the move.
  const busy = savingMustWait;
  const worker = async () => {
    while (next < files.length) {
      while (busy()) await nap(600);
      const f = files[next++];
      try { const r = await Sky.quietFetch(f, { mode: 'cors', priority: 'low' }); if (r.ok) await r.arrayBuffer(); else failed++; } catch { failed++; }
      done++;
      if (done % 3 === 0 || done === files.length) say(esc(T('off.saving', { p: Math.round(done / files.length * 100) })));
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const ok = failed <= files.length * 0.02;
  try { localStorage.setItem('chrono-offline', ok ? (full ? 'full' : 'lite') : ''); } catch { /* private mode */ }
  if (full && ok) { say(TOUR_SAVED); offerLastObjects(say); }
  else if (full) say(`${esc(T('off.some', { failed, n: files.length }))} <button type="button" id="savetour">${esc(T('off.retry'))}</button>`);
  else say(`${esc(T('off.lite'))} <button type="button" id="savetour">${esc(T('off.full'))}</button>`);
  const btn = $('savetour'); if (btn) btn.onclick = () => saveTourOffline(true);
}
const savingMustWait = () => performance.now() < S.busyUntil || sweeping || Object.values(S.dets).some(d => d.loading);
const TOUR_SAVED = esc(T('off.saved'));
/**
 * The objects offered at the end of the tour are read live from NASA's archive: some 400 exposures
 * each, about a megabyte apiece. That is too much to fetch unasked, so it is offered: once read, they
 * are kept on this device like any position already opened, and open without a connection too.
 */
async function offerLastObjects(say) {
  if (!tourSteps.length) tourSteps = buildTour(tourTargets(), T, nameOf, slug => !!S.yearsIdx?.[slug]);          // the tour may not have been started yet
  const list = (tourSteps.at(-1)?.tryNext || []).map(placeNow);
  if (!list.length || !('caches' in window)) return;
  const kept = await Promise.all(list.map(o => Store.has(liveKey(o.ra, o.dec, TRY_SIZE, 'kept'))));
  if (kept.every(Boolean)) return say(esc(T('off.savedWith', { n: list.length })));
  say(`${TOUR_SAVED} <button type="button" id="savelast">${esc(T('off.keep', { n: list.length }))}</button> ${esc(T('off.keepNote'))}`);
  $('savelast').onclick = () => keepLastObjects(list, say);
}
async function keepLastObjects(list, say) {
  let failed = 0;
  for (const [i, o] of list.entries()) {
    const tell = what => say(`${TOUR_SAVED} ${esc(T('off.keeping', { name: o.name, i: i + 1, n: list.length }))}${what ? `, ${esc(what)}` : ''}…`);
    if (await Store.has(liveKey(o.ra, o.dec, TRY_SIZE, 'kept'))) continue;
    tell('');
    try {
      // What the catalogue says, the encyclopedia card, the stars of the field: the very requests the
      // page makes when the object is opened. The service worker keeps their answers.
      const found = await Info.identifyFull(o.ra, o.dec, 10, 6).catch(() => null);
      if (found?.best) {
        // found in the star catalogues while SIMBAD was down: its encyclopedia titles come with it
        const titles = found.best.wiki || Info.wikiTitles([found.best.mainId, ...await Info.aliases(found.best.oid)]);
        const card = await Info.wikipedia(titles).catch(() => null);
        if (card?.thumb) await isPhoto(card.thumb);          // loads the encyclopedia's picture, which keeps it
      }
      await Info.gaiaStars(o.ra, o.dec, TRY_SIZE * 0.75 + 0.5).catch(() => null);
      // Its Years view, where it was built (the stars of the tour's last step): the files of every detector's bands.
      const yk = Object.keys(S.yearsIdx || {}).find(k => S.yearsIdx[k].at && sepArcsec(S.yearsIdx[k].at[0], S.yearsIdx[k].at[1], o.ra, o.dec) < 90);
      if (yk) for (const f of ['years-2mass.ndjson', 'years-w1.ndjson', 'years-w2.ndjson', 'years-spherex.ndjson']) await fetch(`data/${yk}/${f}?v=${encodeURIComponent(S.yearsIdx[yk].built)}`).then(r => r.arrayBuffer()).catch(() => null);
      // The images, detector by detector, exactly as opening the object reads them.
      const frames = await Archive.findFrames(o.ra, o.dec);
      let whole = true;
      for (let det = 1; det <= 6; det++) {
        if (!frames.some(f => f.det === det)) continue;
        const key = liveKey(o.ra, o.dec, TRY_SIZE, det);
        if (await Store.has(key)) continue;
        while (savingMustWait()) await nap(600);
        tell(T('off.det', { d: det }));
        const lines = [];
        await Archive.stream(o.ra, o.dec, TRY_SIZE, det, line => lines.push(line), undefined, frames);
        if (Archive.wholeEnough(lines)) await Store.put(key, lines); else if (lines.find(l => l.t === 'done')?.failed !== 0) whole = false;          // no picture and no failure: there is nothing to keep here
      }
      if (whole) await Store.put(liveKey(o.ra, o.dec, TRY_SIZE, 'kept'), [{ t: 'kept', name: o.name, at: Date.now() }]); else failed++;
    } catch { failed++; }
  }
  if (!failed) say(esc(T('off.savedWith', { n: list.length })));
  else {
    say(`${TOUR_SAVED} ${esc(T('off.failed', { failed, n: list.length }))} <button type="button" id="savelast">${esc(T('off.retry'))}</button>`);
    $('savelast').onclick = () => keepLastObjects(list, say);
  }
}
function startOfflineSave() {
  // Nothing is fetched unasked, on a phone or on a desk: the tool works online, and the tour for use without a
  // connection (a class, a talk in a room with poor reception) is offered to whoever wants it. Once asked for, it is
  // kept whole on later visits too. Until 25 November 2026 a desk saved it by itself, some 54 MB a visitor
  // (gzipped) and the tour's map tiles from IRSA on top; what that left is let go once, below.
  forgetDeskSave().then(tidyStorage).then(showKept);
  offerOffline();
}
/** A desk saved the tour unasked until 25 November 2026: once, forget that, so the tour is kept only where it is asked for. */
async function forgetDeskSave() {
  if (isNarrow() || isSide() || !('caches' in window)) return;          // a phone never saved unasked: what it keeps, it asked for
  try {
    if (localStorage.getItem('chrono-desk-unasked-gone')) return;
    localStorage.setItem('chrono-desk-unasked-gone', '1');
    localStorage.removeItem('chrono-offline');          // done before offerOffline reads it (this part runs at once)
  } catch { return; }
  await caches.delete(KEPT).catch(() => null);
}
/** A phone's menu: what of the tour is on this device already, and the button that fetches the rest. */
function offerOffline() {
  if (!('caches' in window)) return;
  let kept = '';
  try { kept = localStorage.getItem('chrono-offline') || ''; } catch { /* private mode */ }
  if (kept === 'full') return saveTourOffline(true);          // asked for on an earlier visit: read again from this device, and whatever is new is added
  $('offline').innerHTML = `${kept === 'lite' ? `${esc(T('off.lite'))} ` : ''}<button type="button" id="savetour">${esc(T('off.full'))}</button>`;
  $('savetour').onclick = () => saveTourOffline(true);
}
/**
 * A device that asked for nothing keeps the site itself and the last five places opened: map tiles and objects'
 * data left by earlier versions of the site, which kept all that passed, are let go. Where the tour was asked for, it stays.
 */
async function tidyStorage() {
  if (!('caches' in window)) return;
  let asked = '';
  try { asked = localStorage.getItem('chrono-offline') || ''; } catch { /* private mode */ }
  try {
    if (asked) { await caches.open(KEPT); return; }
    if (await caches.has(KEPT)) return;          // being saved right now
    for (const name of ['chrono-tiles-v1', 'chrono-data-v2']) await caches.delete(name);
    const c = await caches.open(Store.name), keys = await c.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - 30))) await c.delete(k);          // the last five places, as Store.put keeps them
  } catch { /* storage unavailable */ }
}
/** The menu's last line on a phone: how much the site holds on this device, and the button that empties it. */
async function showKept() {
  if (!keptEl.isConnected || !navigator.storage?.estimate) return;
  try {
    const { usage = 0 } = await navigator.storage.estimate();
    const mb = (usage / 1e6).toLocaleString(Lang.locale, { maximumFractionDigits: usage < 9.5e6 ? 1 : 0 });
    keptEl.innerHTML = `${esc(T('kept.size', { mb }))} <button type="button" id="keptclear">${esc(T('kept.clear'))}</button>`;
    $('keptclear').onclick = async e => {
      e.stopPropagation();          // the menu stays open: the line says what is left
      for (const name of ['chrono-tiles-v1', 'chrono-data-v2', Store.name, KEPT]) await caches.delete(name).catch(() => null);
      try { localStorage.removeItem('chrono-offline'); } catch { /* private mode */ }
      try { window.ChronoApp?.clearCache?.(); } catch { /* a browser, or an older app */ }          // the app empties its engine's own cache too
      offerOffline(); await showKept();
    };
  } catch { /* the browser does not say */ }
}
$('menubtn').addEventListener('click', showKept);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  // A newer version of the site that turns up in the first seconds, before anything has been touched,
  // is applied by reloading once. Later it simply waits for the next visit: never in the middle of a demonstration.
  const hadWorker = !!navigator.serviceWorker.controller, opened = performance.now();
  let touched = false;
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { touched = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadWorker && !touched && performance.now() - opened < 8000 && tourIdx < 0) location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(reg => { reg.update().catch(() => {}); return navigator.serviceWorker.ready; })      // look for a newer version straight away
    .then(() => setTimeout(startOfflineSave, 3000)).catch(() => {});
  // installed as an app on Windows: the coming nights for its card on the Widgets board (js/widget.js)
  if (/Windows/.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches) setTimeout(() => import('./widget.js').then(w => w.keep(Lang.lang, Object.fromEntries(['mercury', 'venus', 'mars', 'jupiter', 'saturn'].map(id => [id, T(`sky.${id}`)])))).catch(() => {}), 5000);
}

// ------------------------------------------------------------ settings, top right: language, colours, the sky map's colour, night mode
// Pictures to press, few words (27 Nov 2026). The languages as flag and the language's own name (a flag alone names a
// country); the flags drawn, since Windows shows flag emoji as two letters. The site's colours live in js/look.js.
const FLAGS = { tr: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/><polygon fill="#fff" points="14.9,10 17.31,10.78 17.31,13.31 18.8,11.27 21.21,12.05 19.72,10 21.21,7.95 18.8,8.73 17.31,6.69 17.31,9.22"/></svg>', en: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.5"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/></svg>', es: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></svg>', de: '<svg viewBox="0 0 30 20"><rect width="30" height="7" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/></svg>', fr: '<svg viewBox="0 0 30 20"><rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/></svg>', pl: '<svg viewBox="0 0 30 20"><rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/></svg>' };
const LOOKS = [['night', 'look.night', 'linear-gradient(90deg, #0a0d13 0 42%, #1b2232 42% 76%, #ff7b39 76%)'], ['coffee', 'look.coffee', 'linear-gradient(90deg, #0a0908 0 42%, #1e1b18 42% 76%, #ff7b39 76%)'],
  ['graphite', 'look.graphite', 'linear-gradient(90deg, #0e0e0f 0 42%, #212124 42% 76%, #ff7b39 76%)']];
const grad = list => `linear-gradient(90deg, ${list.join(', ')})`;
const MAPS = [['grayscale', 'map.gray', 'linear-gradient(90deg, #000, #fff)'],
  ...['nightblue', 'starlight', 'ice'].map(k => [k, `map.${k}`, grad(Sky.OWN_CMAPS[k])]),          // the calm ones (sky.js)
  ['redtemperature', 'map.heat', 'linear-gradient(90deg, #000, #8b0000, #ff4500, #ffd700, #fff)'],
  ['magma', 'map.magma', 'linear-gradient(90deg, #000004, #3b0f70, #8c2981, #de4968, #fe9f6d, #fcfdbf)']];
const MAPKEY = 'chrono-map';
let mapCm = 'nightblue';          // the night sky's blue by default since 28 Nov 2026 (the user; blue is the hue liked most, Palmer & Schloss 2010); grey and the rest in Settings
try { const m = localStorage.getItem(MAPKEY); if (MAPS.some(x => x[0] === m)) mapCm = m; } catch { /* private mode: the default */ }
function renderSettings() {
  const look = window.__chronoLook?.() || 'night';
  $('langgrid').innerHTML = Object.entries(Lang.LANGS).map(([c, name]) => `<button type="button" data-lang="${c}" lang="${c}" aria-pressed="${c === Lang.lang}"><span class="flag">${FLAGS[c] || ''}</span>${esc(name)}</button>`).join('');
  $('lookgrid').innerHTML = LOOKS.map(([id, key, g]) => `<button type="button" data-look="${id}" aria-pressed="${id === look}"><i class="sw" style="background:${g}"></i>${esc(T(key))}</button>`).join('');
  $('mapgrid').innerHTML = MAPS.map(([id, key, g]) => `<button type="button" data-map="${id}" aria-pressed="${id === mapCm}"><i class="sw" style="background:${g}"></i>${esc(T(key))}</button>`).join('');
  $('nightset').setAttribute('aria-pressed', String(nightOn()));
}
function openSettings() { renderSettings(); $('lookpanel').hidden = false; for (const b of ['setbtn', 'langbtn']) $(b).setAttribute('aria-expanded', 'true'); closeMenu?.(); requestAnimationFrame(() => $('langgrid').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })); }
function closeSettings() { if ($('lookpanel').hidden) return; $('lookpanel').hidden = true; for (const b of ['setbtn', 'langbtn']) $(b).setAttribute('aria-expanded', 'false'); }
$('langflag').innerHTML = FLAGS[Lang.lang] || ''; $('langcode').textContent = Lang.lang.toUpperCase();
$('setbtn').onclick = () => ($('lookpanel').hidden ? openSettings() : closeSettings());
$('langbtn').onclick = () => ($('lookpanel').hidden ? openSettings() : closeSettings());
$('lookclose').onclick = closeSettings;
$('lookpanel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lang) { Lang.choose(b.dataset.lang); return; }
  if (b.dataset.look) { window.__chronoLook?.(b.dataset.look); renderSettings(); specPlot.draw(); lcPlot.draw(); return; }
  // grey is kept too: it is no longer the default
  if (b.dataset.map) { mapCm = b.dataset.map; try { localStorage.setItem(MAPKEY, mapCm); } catch { /* this visit only */ } Sky.setColormap(mapCm); renderSettings(); return; }
  if (b.id === 'nightset') { nightFlip(); renderSettings(); }
});
document.addEventListener('pointerdown', e => { if (!$('lookpanel').hidden && !e.target.closest('#lookpanel, #setbtn, #langbtn')) closeSettings(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lookpanel').hidden) { closeSettings(); $('setbtn').focus(); } });

// ------------------------------------------------------------ start
(async function init() {
  const q = new URLSearchParams(location.search);
  S.embed = q.has('embed');
  if (q.has('debug')) window.__app = { press: openAt, rguide, S, C, findComparisons, usable, gEpoch, scan: () => scanResult, specShape, cmpShape, cmpList: () => cmp, specOpt: () => specPlot.opt, specPts: () => specPlot.pts };      // for inspection from the console
  if (S.embed) document.body.classList.add('embed');
  Lang.applyStatic(); if (isNarrow()) $('q').placeholder = T('search.short');          // the long one is cut on a phone
  if (Lang.DEC !== '.') for (const el of document.querySelectorAll('.rulerticks span, .detticks span, #wavelabel')) el.textContent = el.textContent.replace(/(\d)\.(\d)/, `$1${Lang.DEC}$2`);          // the wavelength scales of the HTML: 0,75 µm in the languages that write a comma
  document.title = HOME_TITLE;
  const pick = $('lang');
  pick.innerHTML = Object.entries(Lang.LANGS).map(([code, name]) => `<option value="${code}"${code === Lang.lang ? ' selected' : ''}>${name}</option>`).join('');
  pick.onchange = () => Lang.choose(pick.value);
  renderModes(); renderDets();
  try { S.targets = await (await fetch('data/targets.json')).json(); } catch { S.targets = []; }
  try { S.yearsIdx = await (await fetch('data/years.json')).json(); } catch { S.yearsIdx = {}; }
  renderChips();
  $('layer').innerHTML = Sky.LAYERS.map(l => `<option value="${l.id}">${G(l.label)}</option>`).join('');
  if (!S.embed) {
    try {
      await Sky.init('#map', { still: !(q.has('target') || (q.has('ra') && q.has('dec'))), onClick: openAt, onMove: pointsPlace, onFov: f => { $('fovlabel').textContent = f >= 10 ? `${Math.round(f)}°` : f >= 1 ? `${fx(f, 1)}°` : `${Math.round(f * 60)}′`; if (f < 9) romanNear(); } });
      setWave(25);
      Sky.setColormap(mapCm);          // the colour chosen in Settings (the night sky's blue unless another was chosen)
      document.querySelector('#map .aladin-input-text')?.setAttribute('aria-label', T('search.label'));          // the map library's own position box has no name of its own
      // On a slow connection the first picture takes a few seconds: say so, instead of an empty map.
      const loading = T('note.loadingMap'), slow = setTimeout(() => { if ($('mapnote').hidden && ($('welcome').hidden || !(isNarrow() || isSide()))) note(loading); }, 1800);          // a phone's opening is about more than the map: nothing is said there
      if (outLater && $('welcome').hidden && $('app').dataset.panel !== 'open') outward();
      pointsPlace(); Sky.firstPicture().then(() => { pointsPlace(); if (!$('welcome').hidden) setTimeout(() => Sky.readyGlobe(!navigator.connection?.saveData), 400); clearTimeout(slow); if ($('mapnote').textContent === loading) note(''); });
    } catch (e) {
      console.error(e); mapOut = true; if (guideLater) guideNow();
      if (e?.noLibrary) {
        // The map's library did not come from any of its addresses (sky.js, aladin.js): the map is out, not the page.
        // Only the welcome's title and lines say so; its buttons, cards and objects stay, as they work without the map.
        // (A line of its own in place of the sentence, which is about pressing the map.)
        const w = $('welcome'), h = w.querySelector('h1'), say = document.createElement('p');
        h.removeAttribute('data-t'); h.textContent = G`The sky map could not be downloaded.`;
        say.className = 'mapout';
        say.innerHTML = `${esc(G`The objects, search and the guided tour still work.`)} <button type="button" class="ghost" id="mapretry">${esc(T('off.retry'))}</button>`;
        w.querySelector('.lede').replaceWith(say);
        $('mapretry').onclick = () => location.reload();
      } else $('welcome').innerHTML = G`<h1>The sky map could not start here.</h1><p class="lede">It needs WebGL 2. Search still works, and so does the guided tour.</p>`;
      $('wavebox').style.display = 'none'; $('layer').parentNode.style.display = 'none';
    }
  }
  const det = +q.get('det') || undefined, mode = q.get('mode') || undefined;
  if (mode && !['epochs', 'years'].includes(mode)) fullFromLink = true;          // the object the link opens, not the ones after it
  Names.load().then(() => { if ($('app').dataset.panel === 'open') renderAbout(); }).catch(() => {});          // the constellation under the name
  S.wantBody = +q.get('body') || 0;          // a passing body that the link was following: taken up again once the search has found it
  const t = S.targets.find(x => x.slug === q.get('target'));
  if (t) return go({ ra: t.ra, dec: t.dec, size: t.size, target: t, info: t.info || null, ...(t.view || {}), ...(det ? { det } : {}), ...(mode ? { mode } : {}) });
  if (q.has('ra') && q.has('dec')) {
    await Promise.race([Names.load().catch(() => null), nap(900)]);          // whether it is one of the bright stars decides how far off it is shown
    const st = (q.get('star') || '').split(',').map(Number), track = st.length === 5 && st.every(v => v === v)
      ? { ra2000: st[0], dec2000: st[1], pmra: st[2], pmdec: st[3], plx: st[4] || null, name: q.get('name') || '' } : null;
    return go({ ra: +q.get('ra'), dec: +q.get('dec'), size: +(q.get('fov') || q.get('size') || 5), det, mode, ...(track ? { track } : { press: pressOf(q) }) });
  }
  if (q.get('sso')) return openBody(q.get('sso'), +q.get('at') || null, { det, mode, size: +q.get('fov') || 0 }).then(known => { if (!known) note(T('note.notFound', { name: q.get('sso') }), 8000); });
  if (q.has('tour')) rguide.start();
  if (q.has('point') && (Point.able() || DESK)) {          // from the app's bar of places, a shortcut or "Tonight": straight to the sky above, looking for something if asked (the words leave the address, so a reload does not start it again)
    const what = q.get('find');
    q.delete('point'); q.delete('find'); history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);
    // An iPhone or an iPad sends a page its compass only once a press has allowed it: there the page waits for "Point
    // at the sky" and looks then. Android's browsers send it at once (they have the same question now, and say no
    // without a press, but send the compass all the same), so there the phone is followed straight away.
    const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    // The note names the button to press: on a phone the opening does not show it otherwise (the map's corner button is
    // under the opening, and has no words), so it shows there, first, until the phone is held up (style.css, pointwait).
    if (apple) { findLater = what || ''; document.body.classList.add('pointwait'); note(what ? T('find.press', { name: what }) : T('point.press'), 12000); }
    else if (what) findInSky(what); else pointStart();
  }
  if (PAGE_FILES[location.hash.slice(1)]) openSheet(location.hash.slice(1));
})();
