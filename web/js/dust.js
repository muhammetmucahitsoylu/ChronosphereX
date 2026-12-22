// The dust curtain: the centre of our galaxy, seen in two infrared lights by the Roman Space Telescope. At 1.06 µm the
// sky there is almost empty; at 2.13 µm the same patch is full of stars, because dust stops less of the longer light.
// One finger draws the first picture aside, and behind it is the second, star for star in the same place and on the
// same brightness scale. (A light that is turned from one to the other was tried too: it reads as a brightness knob.)
// Drawn aside all the way, the stars take their colours: three wavelengths, the shortest blue, the longest red (NASA's own
// colour picture stood there first; its gold drowned the star cluster and the dark dust). Two fingers, or the wheel, look closer.
// The same curtain has a second use: in front what the site's own map shows of a famous object, behind it Roman's sharp
// picture of the same field (closer(), the places of data/closer.json, pictures in img/closer).
// Loaded, with its pictures (img/dust, scripts/build_dust.py), only when it is opened. app.js says where that is.

export const PLACE = [266.4168, -29.0078];          // the middle of the pictures, 3 arcminutes wide: the centre of the galaxy
const STUDIO = `studio.html?ra=${PLACE[0]}&dec=${PLACE[1]}&fov=0.05&tel=roman&make=1`;          // the studio starts on the picture at once
const START = 14, DONE = 92, CLOSEST = 3;          // per cent drawn aside: at first, and from where it goes the rest of the way by itself; how far one may look closer
const CREDIT = 'Roman Space Telescope · NASA, STScI · ChronosphereX';

/** What hangs in front and what is behind it, and the words for them. The dust: */
const dust = (T, fx) => ({
  dir: 'img/dust', front: '106', back: '213', colour: 'colour', tags: [`${fx(1.06, 2)} µm`, `${fx(2.13, 2)} µm`], credit: CREDIT,
  say: T('dust.say'), by: T('dust.by'), info: T('dust.info'), lit: T('dust.colour'), slider: T('dust.slider'), closed: T('dust.closed'), open: T('dust.open'),
  second: { text: T('dust.make'), href: STUDIO },
});
/** A place of data/closer.json, called `name`, which is `what`: the site's map and Roman's picture. `studio`: the address that makes Roman's picture there, where the studio has it. */
export function closer(p, { T, fx, name, what, studio }) {
  const [a, b] = [Math.min(...p.um), Math.max(...p.um)].map(um => fx(um, 2));
  return {
    dir: 'img/closer', front: `${p.key}-map`, back: `${p.key}-roman`, tags: ['SPHEREx', 'Roman'], credit: 'SPHEREx: NASA/JPL-Caltech · Roman: NASA, STScI · ChronosphereX',
    say: name, by: what === name ? T('closer.by') : what, info: T('closer.info'), lit: a === b ? T('closer.one', { a }) : T('closer.colour', { a, b }), slider: T('closer.slider'), closed: T('closer.closed'), open: T('closer.open'),
    second: studio ? { text: T('dust.make'), href: studio } : { text: T('closer.map') },
  };
}

let shut = null;          // closes the curtain that is open

/**
 * Open it in `box`. `next` names the button that leads on; `pair` is what it shows (the dust, or a place from closer());
 * `onEnd(how)` hears how it was left: 'next' (that button), 'map' (the quiet button of a place the studio has not),
 * 'close' (the cross, Escape), 'back' (the phone's Back button) or 'failed' (its pictures did not come).
 */
export function open({ box, T, fx, calm, next, onEnd, pair = dust(T, fx) }) {
  if (shut) return;
  const phone = Math.min(innerWidth, innerHeight) <= 600, second = pair.second;
  box.innerHTML = `<div class="duststage"><img class="dustnear" alt=""><div class="dustfar"><img class="dustlong" alt="">${pair.colour ? '<img class="dustcolour" alt="">' : ''}</div></div>
    <div class="dustedge" aria-hidden="true"><i></i><span class="dusttag long"></span><b><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></b><span class="dusttag short"></span></div>
    <input class="dustrange" type="range" min="0" max="100" step="5">
    <div class="dustfoot"><p class="dustsay" id="dustsay"></p>
      <div class="dustgo"><button type="button" class="cta"></button>${second.href ? `<a class="ghost" href="${second.href}"></a>` : '<button type="button" class="ghost"></button>'}</div>
      <p class="dustinfo"><span></span> <small></small></p></div>
    <button type="button" class="dustx">×</button>`;
  const q = s => box.querySelector(s), near = q('.dustnear'), long = q('.dustlong'), colour = q('.dustcolour'), range = q('.dustrange'), go = q('.dustgo'), stage = q('.duststage');
  q('.dustsay').textContent = pair.say; if (pair.by) q('.dustsay').append(' ', Object.assign(document.createElement('small'), { textContent: pair.by }));
  q('.dustx').setAttribute('aria-label', T('set.close'));
  q('.dusttag.long').textContent = pair.tags[1]; q('.dusttag.short').textContent = pair.tags[0];
  q('.cta').textContent = next; q('.dustgo .ghost').textContent = second.text;
  range.setAttribute('aria-label', pair.slider);

  /** The picture of that name, on its way; its older form where the browser does not know the new one. */
  const load = (im, name) => new Promise((done, fail) => {
    im.fetchPriority = 'high';          // else the browser lets them wait behind the map's own tiles, for seconds when the archive is slow
    im.onload = () => done();
    im.onerror = () => { im.onerror = () => fail(new Error(name)); im.src = `${pair.dir}/${name}-s.webp`; };
    im.src = `${pair.dir}/${name}${phone ? '-s' : ''}.avif`;
  });
  let at = 0, raf = 0, golden = 0, ended = false, touched = false;          // golden: 1 the colours are asked for, 2 they are here
  const words = () => {
    const full = at >= 100, lit = full && (golden === 2 || !pair.colour);
    box.classList.toggle('full', full); box.classList.toggle('golden', lit);
    q('.dustinfo span').textContent = lit ? pair.lit : pair.info; q('.dustinfo small').textContent = pair.credit;
  };
  const draw = v => {
    const was = at; at = Math.max(0, Math.min(100, v));
    box.style.setProperty('--at', `${at}%`);
    const w = box.clientWidth, x = at / 100 * w;
    box.classList.toggle('nolong', x < 106); box.classList.toggle('noshort', w - x < 106);          // no room for that side's figure
    range.value = at; range.setAttribute('aria-valuetext', at < 5 ? pair.closed : at < 100 ? T('dust.part', { p: Math.round(at) }) : pair.open);
    if (pair.colour && at > 20 && !golden && touched) { golden = 1; load(colour, pair.colour).then(() => { golden = 2; words(); }, () => { /* the grey picture stays */ }); }
    if (at > 60) go.classList.add('on');
    if (was >= 100 !== at >= 100) words();
  };
  /** Glide to v within ms. */
  const glide = (v, ms, then) => {
    cancelAnimationFrame(raf);
    if (calm) { draw(v); then?.(); return; }
    const from = at, t0 = performance.now();
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / ms)); draw(from + (v - from) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(step); else then?.(); };
    raf = requestAnimationFrame(step);
  };
  const settle = () => { if (at >= DONE && at < 100) glide(100, 260); };

  // both pictures larger, and moved, as one: two fingers or the wheel; one finger moves them once the dust is all the way aside
  let zoom = 1, X = 0, Y = 0;
  const look = (z, x, y) => {
    zoom = Math.max(1, Math.min(CLOSEST, z)); X = Math.min(0, Math.max(box.clientWidth * (1 - zoom), x)); Y = Math.min(0, Math.max(box.clientHeight * (1 - zoom), y));
    stage.style.setProperty('--zoom', `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) scale(${zoom.toFixed(3)})`);
  };
  stage.onwheel = e => { e.preventDefault(); const z = Math.max(1, Math.min(CLOSEST, zoom * Math.exp(-e.deltaY / 400))), k = z / zoom; look(z, e.clientX - (e.clientX - X) * k, e.clientY - (e.clientY - Y) * k); };

  // the finger or the mouse, anywhere on the picture: the edge goes to it and follows; a tap on the handle does the whole of it
  let hold = null, pinch = null; const down = new Map();
  const under = e => (e.clientX - box.getBoundingClientRect().left) / box.clientWidth * 100;
  const two = () => { const [a, b] = [...down.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  stage.onpointerdown = e => {
    if (e.button || !box.classList.contains('ready') || down.size > 1) return;
    touched = true; stage.setPointerCapture(e.pointerId); range.focus({ preventScroll: true }); e.preventDefault();
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (down.size === 2) {          // the edge goes back to where it was before the first of the two fingers came down
      if (hold && at !== hold.was) glide(hold.was, 160);
      hold = null; pinch = { ...two(), zoom, X, Y }; return;
    }
    const b = q('.dustedge b').getBoundingClientRect(), grip = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < 40;
    hold = { x: e.clientX, y: e.clientY, X, Y, was: at, grip, pan: !grip && zoom > 1 && at >= 100, off: grip ? at - under(e) : 0, moved: false };          // taken by the handle, the edge keeps its place in the hand
    cancelAnimationFrame(raf); if (!grip && !hold.pan) glide(under(e), 180);
  };
  stage.onpointermove = e => {
    if (!down.has(e.pointerId)) return;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) { if (down.size === 2) { const p = two(), z = Math.max(1, Math.min(CLOSEST, pinch.zoom * p.d / pinch.d)), k = z / pinch.zoom; look(z, p.x - (pinch.x - pinch.X) * k, p.y - (pinch.y - pinch.Y) * k); } return; }
    if (!hold || (!hold.moved && Math.hypot(e.clientX - hold.x, hold.pan ? e.clientY - hold.y : 0) < 4)) return;
    hold.moved = true;
    if (hold.pan) { look(zoom, hold.X + e.clientX - hold.x, hold.Y + e.clientY - hold.y); return; }
    cancelAnimationFrame(raf); draw(under(e) + hold.off);
  };
  stage.onpointerup = stage.onpointercancel = e => {
    down.delete(e.pointerId);
    if (pinch) { if (!down.size) pinch = null; return; }          // the finger that is left does nothing more
    if (!hold) return;
    const h = hold; hold = null;
    if (h.pan) return;
    if (h.grip && !h.moved) glide(at >= 100 ? 0 : 100, 1500); else if (h.moved) settle();
  };
  range.oninput = () => { touched = true; const v = +range.value; range.value = at; glide(v, 140); };          // the keys, a screen reader's swipe

  const end = how => {
    if (ended) return;
    ended = true; shut = null; cancelAnimationFrame(raf); box.hidden = true; box.innerHTML = ''; box.className = 'dust';
    onEnd(how);
  };
  shut = end;
  q('.dustx').onclick = () => end('close'); q('.cta').onclick = () => end('next'); if (!second.href) q('.dustgo .ghost').onclick = () => end('map');
  // the keys stay in here: Escape closes, Tab goes round, and the arrows do not reach the page's own pictures
  box.onkeydown = e => {
    e.stopPropagation(); box.classList.add('keys');          // from now on the handle shows that it has the focus
    if (e.key === 'Escape') { e.preventDefault(); end('close'); }
    if (e.key !== 'Tab') return;
    const all = [range, ...(go.classList.contains('on') ? go.children : []), q('.dustx')], i = all.indexOf(document.activeElement);
    e.preventDefault(); all[(i + (e.shiftKey ? all.length - 1 : 1) + all.length) % all.length].focus();
  };

  draw(0); words(); box.hidden = false; range.focus({ preventScroll: true });
  Promise.all([load(near, pair.front), load(long, pair.back)]).then(() => {
    if (ended) return;
    box.classList.add('ready');
    // it lifts a little by itself, to show that it can be drawn
    if (calm) draw(START); else glide(START + 14, 900, () => glide(START, 700));
  }, () => end('failed'));
}
export const close = how => shut?.(how);
