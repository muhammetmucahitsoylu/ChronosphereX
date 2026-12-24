// The sky above one's own place on a computer: what a phone does with its compass ("Point at the sky"), a mouse, the
// arrow keys and the wheel do here. The page asks for the same two directions as Point.watch gives (js/point.js).
import { gmst, precession } from './point.js';

const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** A mouse, and no compass to follow. */
export const able = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** The height above the horizon and the compass bearing, in degrees, of a direction in the map's coordinates (a unit vector of J2000) over a place at a moment. */
export function stands(v, lat, lon, ms) {
  const P = precession(ms), d = [0, 3, 6].map(k => P[k] * v[0] + P[k + 1] * v[1] + P[k + 2] * v[2]), th = (gmst(ms) + lon) * RAD, f = lat * RAD;
  const a = d[0] * Math.cos(th) + d[1] * Math.sin(th), e = -d[0] * Math.sin(th) + d[1] * Math.cos(th), u = a * Math.cos(f) + d[2] * Math.sin(f), n = -a * Math.sin(f) + d[2] * Math.cos(f);
  return { alt: Math.asin(clamp(u, -1, 1)) / RAD, az: (Math.atan2(e, n) / RAD + 360) % 360 };
}

/**
 * Takes the mouse over `host` until it is let go. tell(back, top): where one looks and which way is up, as (east,
 * north, up). fov(): the width of the picture in degrees; zoom(factor); press(x, y): a click that was no drag; end():
 * the Escape key. Returns { stop, go(alt, az) }: go turns there, over at most a second.
 */
export function steer(host, map, { alt, az, tell, fov, zoom, press, end }) {
  let raf = 0, drag = null, dragged = false;
  const say = () => { const a = alt * RAD, b = az * RAD; tell([Math.sin(b) * Math.cos(a), Math.cos(b) * Math.cos(a), Math.sin(a)], [-Math.sin(b) * Math.sin(a), -Math.cos(b) * Math.sin(a), Math.cos(a)]); };
  const turn = (dAz, dAlt) => { az = (az + dAz + 360) % 360; alt = clamp(alt + dAlt, -89, 89); say(); };
  const go = (toAlt, toAz) => {
    cancelAnimationFrame(raf); toAlt = clamp(toAlt, -89, 89); const a0 = alt, z0 = az, dz = ((toAz - az + 540) % 360) - 180, da = toAlt - a0, long = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 300 + 700 * Math.min(1, Math.hypot(da, dz) / 90), t0 = performance.now();
    const move = now => { const t = clamp((now - t0) / long, 0, 1), k = t * t * (3 - 2 * t); alt = a0 + da * k; az = (z0 + dz * k + 360) % 360; say(); if (t < 1) raf = requestAnimationFrame(move); }; raf = requestAnimationFrame(move);
  };
  const mine = e => map.contains(e.target) || e.target.classList?.contains('skyname');
  const down = e => { if (e.button || !mine(e)) return; cancelAnimationFrame(raf); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; dragged = false; };
  const moved = e => {
    if (!drag) return; if (!dragged && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
    if (!dragged) { dragged = true; host.classList.add('steering'); }
    const k = fov() / host.clientWidth; turn(-(e.clientX - drag.x) * k / Math.max(0.2, Math.cos(alt * RAD)), (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY;
  };
  const up = () => { drag = null; host.classList.remove('steering'); };
  const click = e => { if (!mine(e)) return; if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; return; } if (map.contains(e.target)) { const r = map.getBoundingClientRect(); press(e.clientX - r.left, e.clientY - r.top); e.stopPropagation(); } };
  const wheel = e => { if (!mine(e)) return; e.preventDefault(); e.stopPropagation(); const f = fov(), to = clamp(f * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), 12, 100); if (Math.abs(to / f - 1) > 0.002) zoom(to / f); };
  const quiet = e => { if (map.contains(e.target)) e.stopPropagation(); };          // the map's own hand stays off
  const key = e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const s = fov() / 12, by = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (by) { cancelAnimationFrame(raf); turn(by[0] / Math.max(0.2, Math.cos(alt * RAD)), by[1]); } else if (e.key === '+' || e.key === '=') zoom(Math.max(12, fov() * 0.8) / fov()); else if (e.key === '-') zoom(Math.min(100, fov() * 1.25) / fov()); else if (e.key === 'Escape') end(); else return;
    e.preventDefault(); e.stopPropagation();
  };
  const on = [[host, 'pointerdown', down], [window, 'pointermove', moved], [window, 'pointerup', up], [window, 'pointercancel', up], [host, 'click', click], [host, 'wheel', wheel], ...['pointerdown', 'mousedown', 'mousemove', 'mouseup', 'dblclick', 'touchstart'].map(n => [host, n, quiet]), [document, 'keydown', key]];
  for (const [w, n, f] of on) w.addEventListener(n, f, { capture: true, passive: false });
  say();
  return { go, stop: () => { cancelAnimationFrame(raf); up(); for (const [w, n, f] of on) w.removeEventListener(n, f, { capture: true }); } };
}
