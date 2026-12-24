// The towns of data/cities.json, found by a name typed in any language, and the clock kept at a place and a time.
// Shared by "Tonight" and "The sky that night". Nothing of it leaves the device.
import { vec } from './nightsky.js';

let lang = 'en'; export function use(l) { lang = l; }
export const country = cc => { try { return new Intl.DisplayNames([lang], { type: 'region' }).of(cc); } catch { return cc; } };

// ---- the clocks: in the time zone kept there that year (the browser's own table of zones)
const clocks = {};
export function offset(ms, zone) {
  clocks[zone] ||= new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = Object.fromEntries(clocks[zone].formatToParts(new Date(ms)).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
export function moment(y, m, d, time, zone) {
  const [h, min] = time.split(':').map(Number), clock = Date.UTC(y, m - 1, d, h, min);
  const t = clock - offset(clock, zone); return clock - offset(t, zone);
}

// ---- the towns
let cities = null;
export const fold = s => s.toLowerCase().replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/æ/g, 'ae').normalize('NFD').replace(/[^a-z0-9]/g, '');
export const town = s => fold(s.split(',')[0]);          // "Divriği, Sivas" is looked for as Divriği
let loading = null;
export const loadCities = () => (loading ||= fetch('data/cities.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { cities = d.cities.map(c => ({ c: [c[0], c[1], c[2] / 100, c[3] / 100, d.zones[c[4]]], v: vec(c[3] / 100, c[2] / 100), f: town(c[0]), o: c[5] ? c[5].split('|').map(n => [n, fold(n)]) : [] })); }).catch(e => { loading = null; throw e; }));
/** Up to six places whose name, in any language the list knows, begins with what is typed; the largest first, one called exactly that before all. */
export function match(text) {
  const t = town(text), more = fold(text.split(',')[1] || ''); if (!t || !cities) return [];
  const out = [];
  for (const { c, f, o } of cities) {
    const other = f.startsWith(t) ? null : o.find(n => n[1] === t) || o.find(n => n[1].startsWith(t));
    if (f.startsWith(t) || other) out.push({ at: other ? [other[0], ...c.slice(1)] : c, exact: f === t || other?.[1] === t });
  }
  const named = r => more && fold(`${r.at[0].split(',')[1] || ''} ${country(r.at[1])}`).includes(more) ? 0 : 1;          // "Ereğli, Konya": what stands after the comma chooses between places of one name
  return out.sort((a, b) => b.exact - a.exact || named(a) - named(b)).slice(0, 6).map(r => r.at);
}
/** The nearest place of the list, and how far it is. */
export function nearest(lat, lon) {
  const v = vec(lon, lat); let c = null, most = -2; for (const o of cities || []) { const a = v[0] * o.v[0] + v[1] * o.v[1] + v[2] * o.v[2]; if (a > most) { most = a; c = o.c; } }
  return { c, km: Math.acos(Math.max(-1, Math.min(1, most))) * 6371 };
}
/** The clock kept at a spot: the nearest place's, or far out at sea the ships' own, by the longitude. */
export function zoneAt(lat, lon) { const { c, km } = nearest(lat, lon), h = Math.round(lon / 15); return c && km < 300 ? c[4] : h ? `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}` : 'Etc/GMT'; }
