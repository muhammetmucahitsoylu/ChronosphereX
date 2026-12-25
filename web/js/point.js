// Point the phone at the sky. From the phone's compass and tilt, its place on Earth and the time: the place in the
// sky its back looks at, and how the top of its screen lies there. Everything here is worked out on the device, and
// nothing of it leaves the device.

const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp1 = x => Math.max(-1, Math.min(1, x));

/**
 * Where the phone looks. The angles are those of an orientation event that knows true north: alpha about the
 * vertical, beta front to back, gamma left to right (the W3C's turns Z, X', Y''). `turn` is the turn of what the screen
 * shows (screen.orientation.angle): 0 held upright, 90 with the phone's top to the left.
 * Returns two directions as (east, north, up): where the phone's back looks, and where the top of the picture on
 * its screen points.
 */
export function aim(alpha, beta, gamma, turn = 0) {
  const a = alpha * RAD, b = beta * RAD, g = gamma * RAD, s = turn * RAD;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g), cs = Math.cos(s), ss = Math.sin(s);
  const x = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];          // the phone's right edge
  const y = [-sa * cb, ca * cb, sb];                                               // its top edge
  const z = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];            // out of its screen, towards the eye
  return { back: [-z[0], -z[1], -z[2]], top: [cs * y[0] + ss * x[0], cs * y[1] + ss * x[1], cs * y[2] + ss * x[2]] };
}

/** Greenwich mean sidereal time in degrees, at a moment given in milliseconds since 1970. */
export const gmst = ms => { const d = ms / 86400000 - 10957.5; return ((280.46061837 + 360.98564736629 * d) % 360 + 360) % 360; };          // d: days since 2000 January 1, 12 h

/**
 * A direction as (east, north, up), at a place (degrees; north and east positive) and a moment (ms since 1970):
 * its right ascension and declination, its height above the horizon and its compass bearing, all in degrees.
 */
export function toSky(v, lat, lon, ms) {
  const [e, n, u] = unit(v), f = lat * RAD, sf = Math.sin(f), cf = Math.cos(f);
  const dec = Math.asin(clamp1(u * sf + n * cf));
  const hour = Math.atan2(-e, u * cf - n * sf);          // the hour angle: west of the meridian positive
  return { ra: (((gmst(ms) + lon - hour * DEG) % 360) + 360) % 360, dec: dec * DEG, alt: Math.asin(clamp1(u)) * DEG, az: (Math.atan2(e, n) * DEG + 360) % 360 };
}

/** How the equator's frame of 2000 lies in that of a moment (ms since 1970): v(date) = P v(2000), P by rows. The slow turn of the Earth's axis. */
export function precession(ms) {
  const T = (ms / 86400000 - 10957.5) / 36525, sec = RAD / 3600;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) * sec, z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) * sec,
    theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) * sec;
  const cz = Math.cos(zeta), sz = Math.sin(zeta), cZ = Math.cos(z), sZ = Math.sin(z), ct = Math.cos(theta), st = Math.sin(theta);
  return [cz * ct * cZ - sz * sZ, -sz * ct * cZ - cz * sZ, -st * cZ, cz * ct * sZ + sz * cZ, -sz * ct * sZ + cz * cZ, -st * sZ, cz * st, -sz * st, ct];
}

/**
 * Where the phone looks, in the map's own coordinates (J2000): from the two directions of aim(), the place on Earth
 * and the moment, the right ascension and declination its back points at, the angle `turn` from the sky's north
 * through east to the top of the picture on the screen, and for the reader the height above the horizon and the
 * compass bearing. All in degrees.
 */
export function sight(back, top, lat, lon, ms) {
  const f = lat * RAD, th = (gmst(ms) + lon) * RAD, cf = Math.cos(f), sf = Math.sin(f), ct = Math.cos(th), st = Math.sin(th), P = precession(ms);
  // from (east, north, up) at the place to the equator's frame of the date, then back to that of 2000
  const sky = ([e, n, u]) => {
    const x = -st * e - sf * ct * n + cf * ct * u, y = ct * e - sf * st * n + cf * st * u, z = cf * n + sf * u;
    return [P[0] * x + P[3] * y + P[6] * z, P[1] * x + P[4] * y + P[7] * z, P[2] * x + P[5] * y + P[8] * z];
  };
  const b = unit(back), v = sky(b), t = sky(unit(top)), l = Math.hypot(v[0], v[1]);
  // at the place looked at: east is (pole x v), north is (v x east)
  const east = l < 1e-6 ? [0, 1, 0] : [-v[1] / l, v[0] / l, 0], north = cross(v, east);
  return { ra: (Math.atan2(v[1], v[0]) * DEG + 360) % 360, dec: Math.asin(clamp1(v[2])) * DEG, turn: l < 1e-6 ? 0 : Math.atan2(dot(t, east), dot(t, north)) * DEG,
    alt: Math.asin(clamp1(b[2])) * DEG, az: (Math.atan2(b[0], b[1]) * DEG + 360) % 360 };
}

/** The angle, in degrees, from celestial north through east to the top of the picture on the screen, at the place looked at. */
export function tilt(back, top, lat) {
  const v = unit(back), f = lat * RAD, pole = [0, Math.cos(f), Math.sin(f)];
  const east = cross(pole, v), l = Math.hypot(east[0], east[1], east[2]);
  if (l < 1e-6) return 0;          // looking at the pole itself: no north to turn to
  const eh = [east[0] / l, east[1] / l, east[2] / l], north = cross(v, eh);
  return Math.atan2(dot(top, eh), dot(top, north)) * DEG;
}

/** Can this device tell the page where it looks? (Whether it has a compass at all only shows when it is asked.) */
export const able = () => window.matchMedia('(pointer: coarse)').matches
  && ('ondeviceorientationabsolute' in window || typeof window.DeviceOrientationEvent?.requestPermission === 'function');

/** Where the browser asks before it lets a page read the phone's motion (iPhones), ask: only a press may. */
export async function allow() {
  const ask = window.DeviceOrientationEvent?.requestPermission;
  if (typeof ask !== 'function') return true;
  try { return (await ask.call(window.DeviceOrientationEvent)) === 'granted'; } catch { return false; }
}

/**
 * The phone's place on Earth, to a tenth of a degree (eleven kilometres: far more than the sky needs). Kept on this
 * device, so that the next time starts at once and works without a connection; it is looked up again meanwhile.
 * Resolves to { lat, lon }, or to null where the place is neither known nor allowed.
 */
export function place() {
  const KEY = 'chrono-place';
  let kept = null;
  try { const k = JSON.parse(localStorage.getItem(KEY)); if (k && Number.isFinite(k.lat) && Number.isFinite(k.lon)) kept = k; } catch { /* private mode */ }
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve(kept);
    if (kept) resolve(kept);
    navigator.geolocation.getCurrentPosition(p => {
      const here = { lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 };
      try { localStorage.setItem(KEY, JSON.stringify(here)); } catch { /* private mode */ }
      resolve(here);
    }, () => resolve(kept), { enableHighAccuracy: false, maximumAge: 6 * 3600e3, timeout: 9000 });
  });
}

// ---- how the phone is held, as a quaternion [w, x, y, z]
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const back4 = q => [q[0], -q[1], -q[2], -q[3]];
const about = deg => [Math.cos(deg * RAD / 2), 0, 0, Math.sin(deg * RAD / 2)];          // a turn about the vertical
const held = (alpha, beta, gamma) => mul(mul(about(alpha), [Math.cos(beta * RAD / 2), Math.sin(beta * RAD / 2), 0, 0]), [Math.cos(gamma * RAD / 2), 0, Math.sin(gamma * RAD / 2), 0]);
/** The turn from a to b, seen from the Earth, as a vector: its axis, as long as its angle in degrees. */
const between = (a, b) => { const d = mul(b, back4(a)), s = d[0] < 0 ? -1 : 1, l = Math.hypot(d[1], d[2], d[3]); if (l < 1e-9) return [0, 0, 0]; const k = 2 * Math.atan2(l, d[0] * s) * DEG * s / l; return [d[1] * k, d[2] * k, d[3] * k]; };
const turned = (q, v) => { const l = Math.hypot(v[0], v[1], v[2]); if (l < 1e-9) return q; const h = l * RAD / 2, k = Math.sin(h) / l, r = mul([Math.cos(h), v[0] * k, v[1] * k, v[2] * k], q), n = Math.hypot(...r); return r.map(x => x / n); };
const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;

/**
 * The phone's readings made steady. Two of them are used. The gyroscope's (`moved`) follows the hand without a shiver
 * but does not know north; the compass's (`north`) knows north but wanders by degrees beside metal and shivers. So the
 * hand's turns come from the first and only its error about the vertical from the second: at once in the first moments,
 * afterwards while the phone is being turned, where it is not seen; a phone held still shows a sky that stands still.
 * A phone that sends only the compass is followed by that. `at` gives the way the phone is held at a moment (ms),
 * asked for once a picture: calm while the hand is still, close behind it while it turns.
 * `nudge(deg)` turns the sky by hand, for a compass that is wrong (the magnets of a case, a car): from then on north is
 * where the hand has put it, and the compass is not listened to, until `compass()`. A phone lying still sends no turns at
 * all: the sky stays as it is then, unless the compass itself tells that the phone has been turned. After a silence the
 * gyroscope may count from somewhere else (the page was away): the sky is then as far from the compass as the hand had put it.
 */
export function steady() {
  let own = false, extra = 0, hand = null, handAt = -1e9, spin = [0, 0, 0], needle = null, needleAt = -1e9, first = 0, off = null, lag = 0, apart = 0, rest = null, strayed = false, doubt = false, near = null, shown = null, last = 0;
  const follows = () => hand && off !== null && (needleAt - handAt < 400 || !strayed);          // apart: how far the gyroscope lies from the compass; lag: how far the hand has put north from it; rest: the compass when the gyroscope was last heard
  const feel = (from, to, dt) => { if (!from || dt <= 0) return; const v = between(from, to), k = 1 - Math.exp(-dt / 110); spin = dt > 400 ? [0, 0, 0] : spin.map((x, i) => x + k * (v[i] / dt * 1000 - x)); };
  return {
    moved(alpha, beta, gamma, t) { const q = held(alpha, beta, gamma); feel(hand, q, t - handAt); if (t - handAt > 1000) doubt = true; hand = q; handAt = t; },
    north(alpha, beta, gamma, t) {
      const q = held(alpha, beta, gamma), dt = Math.min(200, t - needleAt); if (!follows()) feel(needle, q, t - needleAt); needle = q; needleAt = t; if (!first) first = t;
      if (!hand) return; if (t - handAt > 400) { strayed ||= !rest || Math.hypot(...between(rest, q)) > 8; return; }
      rest = q; strayed = false; const d = mul(q, back4(hand)), is = 2 * Math.atan2(d[3], d[0]) * DEG; apart = is;
      if (own) { const by = wrap(off - is - lag); if (doubt && Math.abs(by) > 10) off = is + lag; else lag += by * (1 - Math.exp(-dt / 2000)); doubt = false; return; }
      if (doubt && off !== null && Math.abs(wrap(is - off)) > 15) off = null;          // back from elsewhere, and the gyroscope counts anew: north is taken from the compass at once
      doubt = false; if (off === null) { off = is; first = t; return; }
      const err = wrap(is - off), speed = Math.hypot(...spin);
      if (t - first < 1500) off += err * (1 - Math.exp(-dt / 250));
      else { const most = 0.03 + 0.1 * Math.min(60, speed) + Math.max(0, Math.abs(err) - 25) * 0.6, step = err * dt / 1200; off += Math.sign(step) * Math.min(Math.abs(step), most * dt / 1000); }
    },
    at(t) {
      const to = follows() ? mul(about(off), hand) : needle && mul(about(own ? lag : extra), needle); if (!to) return null;
      if (!shown || t - last > 500) { near = shown = to; last = t; return shown; }
      const dt = Math.max(0, t - last) / 1000, k = 1 - Math.exp(-dt * 2 * Math.PI * Math.min(16, 1.5 + 0.5 * Math.hypot(...spin))); last = t;
      near = turned(near, between(near, to).map(x => x * k)); shown = turned(shown, between(shown, near).map(x => x * k)); return shown;
    },
    /** Turn what is looked at by so many degrees to the right along the horizon: at once, as it lies under a finger. */
    nudge(deg) { if (follows() || own) { if (!own) { own = true; lag = wrap(off - apart); } off -= deg; lag -= deg; } else extra -= deg; if (shown) { near = mul(about(-deg), near); shown = mul(about(-deg), shown); } },
    compass() { if (own) { own = false; off = null; } extra = lag = 0; },
  };
}
/** The two directions of aim(), from a quaternion. */
export function looks(q, turn = 0) {
  const spun = v => mul(mul(q, [0, ...v]), back4(q)).slice(1), s = turn * RAD, z = spun([0, 0, 1]);
  return { back: z.map(x => -x), top: spun([Math.sin(s), Math.cos(s), 0]) };
}

/**
 * Follow where the phone looks. `tell(back, top)` gets the two directions of aim(), steadied, once a picture;
 * `none()` is called once if no compass has answered after three seconds. Returns the function that stops it.
 * A phone's compass knows magnetic north, not the true one: `east` is how far east of true north the needle points
 * at this place, in degrees (magnet.js), and is taken out here. The function returned also carries steady()'s nudge and compass.
 */
export function watch(tell, none, east = 0) {
  const s = steady(), ok = e => e.alpha != null && e.beta != null && e.gamma != null; let sure = false, heard = false, raf = 0;
  const north = (alpha, e) => { heard = true; s.north(alpha - east, e.beta, e.gamma, performance.now()); };          // alpha counts anticlockwise: a needle east of north makes it too large
  // Android: one event fixed to the Earth (to magnetic north), and the plain one, which is the gyroscope's. iPhones: the plain one, with the compass bearing beside it.
  const onTrue = e => { if (ok(e)) { sure = true; north(e.alpha, e); } };
  const onPlain = e => {
    if (!ok(e)) return;
    if (e.webkitCompassHeading != null) { s.moved(e.alpha, e.beta, e.gamma, performance.now()); if (e.webkitCompassHeading >= 0) north(360 - e.webkitCompassHeading, e); }
    else if (!e.absolute) s.moved(e.alpha, e.beta, e.gamma, performance.now());
    else if (!sure) north(e.alpha, e);
  };
  const frame = () => { raf = requestAnimationFrame(frame); const q = s.at(performance.now()); if (!q) return; const { back, top } = looks(q, window.screen?.orientation?.angle ?? window.orientation ?? 0); tell(back, top); };
  raf = requestAnimationFrame(frame);
  window.addEventListener('deviceorientationabsolute', onTrue);
  window.addEventListener('deviceorientation', onPlain);
  const wait = setTimeout(() => { if (!heard) none?.(); }, 3000);
  return Object.assign(() => { cancelAnimationFrame(raf); clearTimeout(wait); window.removeEventListener('deviceorientationabsolute', onTrue); window.removeEventListener('deviceorientation', onPlain); }, { nudge: s.nudge, compass: s.compass });
}
