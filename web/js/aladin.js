// The map library, Aladin Lite (CDS, GPL-3.0), from the package CDS publishes on npm, at a fixed version. It is not part
// of this site's own files, which are not under the GPL (see sky.js). Each address below gives the same file, byte for
// byte (checked against the npm package itself on 21 December 2026: 2,622,096 bytes, SHA-256 b09213ee2e2a5f1a…).
//
// Until that day the page imported it from jsDelivr alone, at the top of its code: a network that refused jsDelivr
// stopped the whole page, not only the map (measured: none of the page's code ran, so search, the buttons and the
// tour were dead too). Now the page starts without it and asks, in turn: jsDelivr; jsDelivr again under its
// Fastly-only name, for a network that blocks the first name; esm.sh's untouched copy (?raw), another company.
// unpkg.com is left out: from Turkey its connection is reset. CDS's own address was down that week.
export const ALADIN = [
  'https://cdn.jsdelivr.net/npm/aladin-lite@3.9.5/dist/aladin.js',
  'https://fastly.jsdelivr.net/npm/aladin-lite@3.9.5/dist/aladin.js',
  'https://esm.sh/aladin-lite@3.9.5/dist/aladin.js?raw',
];

let asked = null;

/** The library, from the first address that gives it. An address that fails hands over to the next at once; one that
 *  stays silent for `patience` ms gets the next asked beside it (the first copy to arrive is used: on a slow line the
 *  first download is not thrown away). Fails when every address has failed, or after `limit` ms with none arrived. */
export function loadAladin({ patience = 15000, limit = 60000 } = {}) {
  asked ??= new Promise((resolve, reject) => {
    let started = 0, failed = 0, over = false, wait = 0;
    const end = (ok, v) => { if (over) return; over = true; clearTimeout(wait); clearTimeout(cap); ok ? resolve(v) : reject(v); };
    const cap = setTimeout(() => end(false, new Error('The map library did not arrive in time')), limit);
    const next = () => {
      if (over || started >= ALADIN.length) return;
      const url = ALADIN[started++];
      clearTimeout(wait); wait = setTimeout(next, patience);
      import(url).then(m => end(true, m.default), () => {
        if (++failed === ALADIN.length) end(false, new Error('The map library could not be downloaded'));
        else if (failed === started) next();          // nothing else is on its way: the next address now
      });
    };
    next();
  });
  asked.catch(() => { asked = null; });          // a later call (a retry) asks again
  return asked;
}

/**
 * A map whose box changes size keeps its width in degrees, which this site is written for. Aladin Lite up to 3.8 did so;
 * 3.9 keeps the scale of the picture instead, so a map narrowed by the object panel would zoom in by as much.
 */
export function keepWidth(al) {
  const v = al.view;
  if (!v?.wasm?.resize) return;          // another build of the library: leave its own behaviour
  v.debounceResize = () => {
    const wide = al.getFov()[0];
    v.wasm.resize(v.width, v.height);
    v.setFoV(wide);
  };
}

/**
 * Calls `fn` in every frame right after the map itself has been drawn, so that what the page lays over the map reaches the screen in the
 * same frame as the map and does not trail behind it while it is dragged. Returns what ends it.
 */
export function afterDraw(al, fn) {
  const v = al.view; let over = false;
  const now = () => { if (!over) { try { fn(); } catch { /* the next frame */ } } };
  if (typeof v.redrawClbk === 'function') { const draw = v.redrawClbk; v.redrawClbk = t => { draw(t); now(); }; }          // the library asks for its next frame by this name (3.9.5)
  else { const step = () => { if (over) return; now(); requestAnimationFrame(step); }; requestAnimationFrame(step); }
  return () => { over = true; };
}
