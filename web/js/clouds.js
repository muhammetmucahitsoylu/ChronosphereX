// How cloudy the coming night will be over a place, asked of Open-Meteo (open-meteo.com, data under CC BY 4.0) only where
// the visitor has pressed for it ("Tonight"): the place is sent rounded to a tenth of a degree, about ten kilometres.
const HOUR = 3600000, WISH = 'chrono-clouds'; let kept = null;

/** Whether the visitor has asked for the clouds before, on this device; wish(true) and wish(false) keep and forget it. */
export function wish(on) { try { if (on === undefined) return localStorage.getItem(WISH) === '1'; if (on) localStorage.setItem(WISH, '1'); else localStorage.removeItem(WISH); } catch { /* private mode */ } return !!on; }

/** The hours between two moments, [{ t, cloud }] with the part of the sky under clouds in percent; asked for again after an hour. Throws where there is no answer. */
export async function hours(lat, lon, from, to) {
  const a = (Math.round(lat * 10) / 10).toFixed(1), b = (Math.round(lon * 10) / 10).toFixed(1), key = `${a},${b}`;
  if (kept?.key !== key || Date.now() - kept.at > HOUR) {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a}&longitude=${b}&hourly=cloud_cover&forecast_days=3&timeformat=unixtime`, { signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw new Error(`clouds ${r.status}`);
    const { hourly: h } = await r.json(); kept = { key, at: Date.now(), all: h.time.map((t, i) => ({ t: t * 1000, cloud: h.cloud_cover[i] })).filter(o => Number.isFinite(o.cloud)) };
  }
  return kept.all.filter(o => o.t > from - HOUR / 2 && o.t < to + HOUR / 2);
}
/** What the hours come to: { kind: 'clear' | 'cloudy' | 'part' | 'mixed', from, to }; part: clear between the two; mixed: never clear, least cloudy at `from`. Clear: under three tenths of the sky covered. */
export function sum(list) {
  const ok = list.map(o => o.cloud <= 30); if (!list.length) return null; if (ok.every(Boolean)) return { kind: 'clear' };
  let best = null; for (let i = 0; i < list.length; i++) if (ok[i]) { let j = i; while (ok[j + 1]) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j; }
  if (best && best[1] > best[0]) return { kind: 'part', from: list[best[0]].t, to: list[best[1]].t };
  const low = list.reduce((a, b) => (b.cloud < a.cloud ? b : a)); return low.cloud <= 65 ? { kind: 'mixed', from: low.t } : { kind: 'cloudy' };
}
