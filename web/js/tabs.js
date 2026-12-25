// Read in the head of the site's three phone pages, before anything is drawn, so that nothing moves when it has run.
// Everywhere: night mode, the page in red light, kept on this device. Inside the Android app, and nowhere else: the
// app's window lets the page have the whole glass and tells it how much of each edge is taken (the camera's notch, the
// bar of the phone's own buttons), and a phone held upright gets the app's bar of places along the bottom: the sky,
// tonight's sky, the phone held up to it, the sky of a date of one's own, today's puzzle. (The star of a year had that
// fourth place until 24 Dec 2026; it is a part of "The sky that night" and a line of the menu on the site.)
(function () {
  var A = window.ChronoApp, h = document.documentElement, self = document.currentScript && document.currentScript.src;
  // Night mode: red light leaves eyes used to the dark as they are (white light undoes twenty minutes of getting used
  // to it). A red glass over the whole page, which lets only the red of each colour through.
  var NIGHT = 'chrono-night';
  try { if (localStorage.getItem(NIGHT) === '1') h.classList.add('night'); } catch (e) { /* private mode */ }
  var red = document.createElement('style');
  red.textContent = '#nightglass{display:none}html.night #nightglass{display:block;position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:#d00000;mix-blend-mode:multiply}';
  h.appendChild(red);
  var glass = function () {
    if (!document.body) return false;
    if (!document.getElementById('nightglass')) { var g = document.createElement('div'); g.id = 'nightglass'; g.setAttribute('aria-hidden', 'true'); document.body.appendChild(g); }
    return true;
  };
  if (!glass()) document.addEventListener('DOMContentLoaded', glass);
  window.__chronoNight = function (on) {
    h.classList.toggle('night', !!on); glass();
    try { if (on) localStorage.setItem(NIGHT, '1'); else localStorage.removeItem(NIGHT); } catch (e) { /* private mode */ }
  };
  // A page opened by itself (the app's tabs, a kept tab) looks for a newer version of the site too: before, only the map's
  // page did, and the others stayed as they had been stored. The new one shows at once where nothing has been touched yet,
  // else at the next opening. The map's page has its own way (js/app.js).
  var sw = navigator.serviceWorker;
  if (sw && sw.getRegistration && !/\/(index\.html)?$/.test(location.pathname)) {
    var had = !!sw.controller, born = Date.now(), asked = 0, touched = false;
    var look = function () { if (Date.now() - asked < 600000) return; asked = Date.now(); sw.getRegistration().then(function (r) { if (r) return r.update(); }).catch(function () { /* no connection */ }); };
    ['pointerdown', 'keydown'].forEach(function (n) { window.addEventListener(n, function () { touched = true; }, { once: true, capture: true }); });
    sw.addEventListener('controllerchange', function () { if (had && !touched && Date.now() - born < 20000) location.reload(); had = true; });
    window.addEventListener('load', look); document.addEventListener('visibilitychange', function () { if (!document.hidden) look(); });
  }
  if (!A) return;
  h.classList.add('in-app');
  // the edges, in the page's own pixels; the app says them again whenever they change (the phone is turned)
  window.__chronoInsets = function (t, r, b, l) {
    h.style.setProperty('--sat', t + 'px'); h.style.setProperty('--sar', r + 'px'); h.style.setProperty('--sab', b + 'px'); h.style.setProperty('--sal', l + 'px');
  };
  try { if (A.insets) window.__chronoInsets.apply(null, String(A.insets()).split(',').map(Number)); } catch (e) { /* an older app: it keeps the page clear of the edges itself */ }

  var q = new URLSearchParams(location.search), path = location.pathname;
  var page = /\/(that-night|star)\.html$/.test(path) ? 'thatnight' : /\/(play|fingerprint|games)\.html$/.test(path) ? 'daily' : /\/tonight\.html$/.test(path) ? 'tonight' : /\/studio\.html$/.test(path) ? 'studio' : /\/(index\.html)?$/.test(path) ? 'sky' : 'read';          // the picture studio and the pages to read (an article, the privacy page) are none of the bar's places: from them every place is a link
  var lang = q.get('lang') || (path.match(/\/(tr|es|de|fr|pl)\//) || [])[1];
  try { lang = lang || localStorage.getItem('chrono-lang'); } catch (e) { /* private mode */ }
  var WORDS = {          // the sky, tonight, the phone held up, the sky of a date, the games (their objects are brown dwarfs: never "star")
    en: ['Map', 'Tonight', 'Point', 'That night', 'Games'], tr: ['Harita', 'Bu gece', 'Göğe tut', 'O gece', 'Oyunlar'], de: ['Karte', 'Heute Nacht', 'Ausrichten', 'Jene Nacht', 'Spiele'],
    fr: ['Carte', 'Cette nuit', 'Viser', 'Autre nuit', 'Jeux'], pl: ['Mapa', 'Dziś w nocy', 'Wskaż', 'Tamta noc', 'Gry'], es: ['Mapa', 'Esta noche', 'Apuntar', 'Otra noche', 'Juegos'],
  };
  if (!WORDS[lang]) lang = ((navigator.languages || [navigator.language || 'en']).map(function (l) { return l.slice(0, 2).toLowerCase(); }).filter(function (l) { return WORDS[l]; })[0] || '');
  var W = WORDS[lang] || WORDS.en, to = lang ? 'lang=' + lang : '';
  // a phone that can tell where it looks (the same test as js/point.js)
  var canPoint = window.matchMedia('(pointer: coarse)').matches && ('ondeviceorientationabsolute' in window || (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function'));
  var ICON = {
    sky: '<path d="M12 3.2l1.9 5.4 5.4 1.9-5.4 1.9L12 17.8l-1.9-5.4-5.4-1.9 5.4-1.9z"/><path d="M18.6 16.4v3.2M17 18h3.2"/>',
    tonight: '<path d="M18.6 14.9A7.6 7.6 0 0 1 9.1 5.4a7.6 7.6 0 1 0 9.5 9.5z"/><path d="M17.4 3v3.4M15.7 4.7h3.4"/>',
    point: '<circle cx="12" cy="12" r="8.6"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    thatnight: '<rect x="4" y="5.2" width="16" height="14.6" rx="2.4"/><path d="M8 3.2v3.6M16 3.2v3.6M4 9.8h16"/><path d="M12 12.2l.8 1.7 1.9.2-1.4 1.3.4 1.9-1.7-1-1.7 1 .4-1.9-1.4-1.3 1.9-.2z"/>',
    daily: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  };
  var PLACES = [
    ['sky', W[0], './' + (to ? '?' + to : '')],
    ['tonight', W[1], 'tonight.html' + (to ? '?' + to : '')],
    ['point', W[2], './?point=1' + (to ? '&' + to : '')],
    ['thatnight', W[3], 'that-night.html' + (to ? '?' + to : '')],
    ['daily', W[4], 'games.html' + (to ? '?' + to : '')],          // the games, on one page (28 Nov 2026); the app's reminder still opens today's puzzle itself
  ].filter(function (p) { return p[0] !== 'point' || canPoint; });

  // upright phones and small tablets: the same test as the site's one-column layout
  var UPRIGHT = '(max-width: 599px), (max-width: 900px) and (orientation: portrait), (max-width: 900px) and (min-height: 501px)';
  var ON = 'html.in-app:not(.typing) body:not(.touring)';
  var css = document.createElement('style');
  css.textContent =
    '.placesbar{display:none}' +
    '@media ' + UPRIGHT + '{' +
      ON + '{--tabs:calc(58px + var(--sab,0px));padding-bottom:var(--tabs)}' +
      ON + ' .placesbar{display:flex;position:fixed;z-index:75;left:0;right:0;bottom:0;height:calc(58px + var(--sab,0px));box-sizing:border-box;padding:0 6px var(--sab,0px);background:color-mix(in srgb, var(--bg, #0a0d13) 95%, transparent);border-top:1px solid #ffffff1f;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
      '.placesbar a{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--ink-2, #a8b3c3);font:500 10.5px/1.1 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:0;text-decoration:none;text-align:center;overflow-wrap:anywhere;padding:0 1px;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation}' +
      '.placesbar svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;transition:transform .12s}' +
      '.placesbar a:active svg{transform:scale(.9)}' +
      '.placesbar a[aria-current]{color:#ff7b39}' +
      // the star's and the game's own pages: the bar says where one is and leads everywhere, so their top line (the name, the language) steps aside
      'html.in-app .wrap>header,html.in-app #tool,html.in-app .doctop{display:none}html.in-app .doc{padding-top:calc(14px + var(--sat,0px))}' +
      // the map's page: what the bar of places offers is not offered again, and the round button that points the map
      // where the phone looks gives its corner to the next
      'html.in-app #pointbtn2,html.in-app #starlink,html.in-app .pointbtn{display:none!important}' +
      // and the menu does not say again what the bar says: tonight's sky, the sky of a date (the star of a year is a part of that page) and the games
      ON + ' #navgroup{display:none!important}' +
      'html.in-app body.canpoint:not(.touring) .app[data-panel=closed] .zoom{top:104px}html.in-app body.pointing .nightbtn{top:56px}html.in-app body.pointing .hourbtn{top:104px}html.in-app body.pointing .cambtn{top:152px}html.in-app body.pointing .seebtn{top:200px}html.in-app body.pointing .cambtn[hidden]~.seebtn{top:152px}' +
      'html.in-app .wrap:not(.seg,.t){padding-top:calc(18px + var(--sat,0px))}' +
    '}' +
    // from one place to the next the new page fades in over the old one and the bar stays where it is (an engine
    // that does not know this at-rule goes from page to page as before)
    '@view-transition{navigation:auto}.placesbar{view-transition-name:placesbar}::view-transition-old(root),::view-transition-new(root){animation-duration:.16s}' +
    // in the app nothing of the page is picked up by a long press, and a touch leaves no grey flash
    'html.in-app{-webkit-tap-highlight-color:transparent;scroll-padding-top:calc(var(--sat,0px) + 8px)}html.in-app body{-webkit-touch-callout:none}html.in-app a,html.in-app button,html.in-app img{-webkit-user-drag:none;user-select:none;-webkit-user-select:none}';
  h.appendChild(css);

  var bar = document.createElement('nav'); bar.className = 'placesbar'; bar.id = 'placesbar';
  bar.innerHTML = PLACES.map(function (p) { return '<a href="' + p[2] + '" data-place="' + p[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[p[0]] + '</svg><span>' + p[1] + '</span></a>'; }).join('');
  var mark = function () {
    var now = page === 'sky' && document.body && document.body.classList.contains('pointing') ? 'point' : page;
    Array.prototype.forEach.call(bar.children, function (a) { if (a.dataset.place === now) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  };
  bar.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null; if (!a) return;
    try { if (navigator.vibrate) navigator.vibrate(6); } catch (err) { /* no motor */ }
    if (page !== 'sky') return;          // another page: the link is followed
    var btn = document.getElementById('pointbtn'), pointing = document.body.classList.contains('pointing');
    if (a.dataset.place === 'point') { e.preventDefault(); if (!pointing && btn) btn.click(); return; }
    if (a.dataset.place === 'sky') {
      e.preventDefault();          // the map is this page: it is never loaded again
      if (pointing && btn) { btn.click(); return; }          // back from the sky above to the map
      var app = document.getElementById('app'), close = document.getElementById('closepanel');
      if (app && app.dataset.panel === 'open' && close) close.click();          // an object open: back to the map
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  var seat = function () {
    if (!document.body) return false;
    document.body.appendChild(bar); mark();
    if (self && page !== 'read') window.addEventListener('load', function () { window.__chronoPage = { name: page, lang: lang }; var s = document.createElement('script'); s.src = self.replace(/tabs\.js.*$/, 'appguide.js'); document.body.appendChild(s); });          // the first opening's guide
    new MutationObserver(mark).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return true;
  };
  if (!seat()) { var wait = new MutationObserver(function () { if (seat()) wait.disconnect(); }); wait.observe(h, { childList: true }); }
  // while something is being typed the keyboard has the bottom of the screen: the bar steps aside
  var typing = function (e) { return e.target && e.target.matches && e.target.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea'); };
  document.addEventListener('focusin', function (e) { if (typing(e)) h.classList.add('typing'); });
  document.addEventListener('focusout', function (e) { if (typing(e)) h.classList.remove('typing'); });
})();
