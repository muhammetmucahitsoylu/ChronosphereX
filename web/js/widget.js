// "Tonight" on the Widgets board of Windows 11, for the site installed there as an app. The board shows a card
// (widgets/tonight.json) that the service worker fills in; a service worker cannot load this site's modules, so the
// page works out the next two weeks of nights here, each time the app is opened, and leaves them in this device's
// storage (sw.js reads them there). Same rules as "Tonight": the dark is while the Sun is 6 degrees or more down,
// and a planet counts while it stands 5 degrees or more up in it. Nothing of it leaves the device.
import { planet, moon } from './ephem.js';
import { offset } from './places.js';
import { load, moonFace, seen, frame } from './nightsky.js';

export const KEPT = 'chrono-widget-v1', NIGHTS = 14, MIN = 60000, HOUR = 60 * MIN;
const PHASES = {
  en: ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
  tr: ['Yeni Ay', 'Büyüyen hilal', 'İlk dördün', 'Büyüyen Ay', 'Dolunay', 'Küçülen Ay', 'Son dördün', 'Küçülen hilal'],
  de: ['Neumond', 'Zunehmende Sichel', 'Erstes Viertel', 'Zunehmender Mond', 'Vollmond', 'Abnehmender Mond', 'Letztes Viertel', 'Abnehmende Sichel'],
  fr: ['Nouvelle Lune', 'Premier croissant', 'Premier quartier', 'Gibbeuse croissante', 'Pleine Lune', 'Gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'],
  pl: ['Nów', 'Przybywający sierp', 'Pierwsza kwadra', 'Przybywający, przed pełnią', 'Pełnia', 'Ubywający, po pełni', 'Ostatnia kwadra', 'Ubywający sierp'],
  es: ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Luna menguante'] };
const SAY = {
  en: { tonight: 'Tonight', none: 'It does not get dark tonight.', down: 'Not up while it is dark', stale: 'Open the app to bring this up to date.' },
  tr: { tonight: 'Bu gece', none: 'Bu gece hava tam kararmıyor.', down: 'Karanlıkta görünmüyor', stale: 'Güncellemek için uygulamayı aç.' },
  de: { tonight: 'Heute Nacht', none: 'Heute Nacht wird es nicht dunkel.', down: 'Im Dunkeln nicht zu sehen', stale: 'Zum Aktualisieren die App öffnen.' },
  fr: { tonight: 'Cette nuit', none: 'Il ne fait pas nuit noire ce soir.', down: 'Pas visible de nuit', stale: 'Ouvrez l’application pour mettre à jour.' },
  pl: { tonight: 'Tej nocy', none: 'Tej nocy nie robi się ciemno.', down: 'Niewidoczny po zmroku', stale: 'Otwórz aplikację, aby odświeżyć.' },
  es: { tonight: 'Esta noche', none: 'Esta noche no llega a oscurecer.', down: 'No se ve de noche', stale: 'Abre la aplicación para actualizar.' } };

const PLANETS = ['venus', 'jupiter', 'mars', 'saturn', 'mercury'];
const height = (id, t, lat, lon) => { const o = id === 'moon' ? moon(t, lat, lon) : planet(id, t); return seen(frame(t, lat, lon), o).alt; };

/** The dark of each of the coming nights ([from, to]), beginning with the one under way. */
export function darks(now, lat, lon, n = NIGHTS) {
  const out = [], dark = t => height('sun', t, lat, lon) < -6, edge = (a, b) => { const was = dark(a); while (b - a > 5000) { const m = (a + b) / 2; if (dark(m) === was) a = m; else b = m; } return Math.round(b); };
  let from = dark(now) ? now : 0;
  for (let t = now; t < now + (n + 1) * 24 * HOUR && out.length < n; t += 10 * MIN) {
    const a = dark(t), b = dark(t + 10 * MIN);
    if (!a && b) from = edge(t, t + 10 * MIN);
    if (a && !b) { out.push([from, edge(t, t + 10 * MIN)]); from = 0; }
  }
  return out;
}
/** When something stands well above the horizon in the dark: [from, to] or null. */
export function up(id, [from, to], lat, lon) {
  let a = 0;
  for (let t = from; ; t = Math.min(t + 10 * MIN, to)) { const high = height(id, t, lat, lon) > 5; if (high && !a) a = t; if (a && (!high || t >= to)) return [a, t]; if (t >= to) return null; }
}
export function phase(t) { const lit = moon(t).lit, grows = moon(t + 6 * HOUR).lit > lit; return { lit, grows, k: lit < .03 ? 0 : lit > .97 ? 4 : lit < .42 ? (grows ? 1 : 7) : lit <= .58 ? (grows ? 2 : 6) : (grows ? 3 : 5) }; }

const picture = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c.toDataURL('image/png'); };
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** The place chosen on "Tonight", or the largest town of this computer's time zone. */
export async function where(lang) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, kept = k => { try { const p = JSON.parse(localStorage.getItem(k)); return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null; } catch { return null; } };
  const t = kept('chrono-town'); if (t?.name && t.zone) return t;
  const p = kept('chrono-place'); if (p) return { lat: p.lat, lon: p.lon, zone, name: '' };
  const { zones: z } = await (await fetch('data/zones.json')).json(); let o = z[zone]; if (typeof o === 'string') o = z[o];
  return o ? { name: o[3]?.[lang] || o[2], lat: o[0], lon: o[1], zone } : null;
}

/** Work the nights out and leave them for the service worker. `names`: what the Moon and the planets are called. */
export async function keep(lang, names, now = Date.now()) {
  const p = await where(lang); if (!p) return null;
  const W = SAY[lang] || SAY.en, F = PHASES[lang] || PHASES.en, { lat, lon } = p;
  offset(now, p.zone);          // an unknown zone stops here
  const clock = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', timeZone: p.zone }), span = s => `${clock.format(s[0])} – ${clock.format(s[1])}`;
  await new Promise(ok => { load(what => { if (what === 'moon') ok(); }, { way: false }); setTimeout(ok, 8000); });
  const faces = {}; for (const id of PLANETS) { const i = await image(`img/planet/${id}.webp`); faces[id] = picture(96, (x, s) => { const k = Math.min(s / i.width, s / i.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, (s - i.width * k) / 2, (s - i.height * k) / 2, i.width * k, i.height * k); }); }
  const south = lat < 0, nights = darks(now, lat, lon).map(n => {
    const mid = (n[0] + n[1]) / 2, f = phase(mid), m = up('moon', n, lat, lon);
    const rows = PLANETS.map(id => ({ id, at: up(id, n, lat, lon) })).filter(r => r.at).sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    return { from: n[0], to: n[1], phase: F[f.k], moon: picture(192, (x, s) => moonFace(x, [s / 2, s / 2], s * .47, f.grows !== south ? 0 : Math.PI, south ? Math.PI / 2 : -Math.PI / 2, f.lit, { K: 2, glow: false })), moonAt: m ? span(m) : W.down,
      planets: rows.map(r => ({ id: r.id, name: names[r.id], at: span(r.at) })) };
  });
  const all = { made: now, title: p.name ? `${W.tonight} · ${p.name.split(',')[0]}` : W.tonight, none: W.none, stale: W.stale, faces, nights };
  await (await caches.open(KEPT)).put('widgets/nights.json', new Response(JSON.stringify(all), { headers: { 'Content-Type': 'application/json' } }));
  navigator.serviceWorker?.ready.then(r => r.active?.postMessage({ widget: true })).catch(() => null);
  return all;
}
