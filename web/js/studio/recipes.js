// The picture studio's ready-made pictures: which wavelengths, which colours.
//
// Plane numbers count SPHEREx's 102 colours from 0 (0.75 µm) to 101 (4.99 µm); see WAVES in geom.js.
// Colours of the 'gas' picture follow the habit of infrared pictures from Spitzer and WISE (stars blue, dust red);
// its two features are the ones NASA's own "Dust and Gas" all-sky map shows: dust molecules near 3.3 µm and hot
// hydrogen near 4.05 µm (https://spherex.caltech.edu/image/spherex20251218c-spherex-all-sky-map-2025-dust-and-gas).
// The 'stars' picture uses the three wavelengths of NASA's "Stars and Galaxies" map: 0.83, 1.7 and 4.8 µm.
import { planeNear, BLANK, WAVES } from './geom.js';
import { telOf, isBand } from './sources.js';

/** A feature minus its neighbours: the neighbours weighted so that together they stand at the feature's own
 *  wavelength (a straight line through them), which is what makes a plain star cancel out. */
export function lineSrc(on, off) {
  const um = z => WAVES[z], at = on.reduce((s, z) => s + um(z), 0) / on.length;
  const lo = off.filter(z => um(z) < at), hi = off.filter(z => um(z) > at);
  if (!lo.length || !hi.length) return { kind: 'line', on, off: off.map(z => [z, +(1 / off.length).toFixed(4)]) };
  const a = lo.reduce((s, z) => s + um(z), 0) / lo.length, b = hi.reduce((s, z) => s + um(z), 0) / hi.length, wLo = (b - at) / (b - a);
  return { kind: 'line', on, off: [...lo.map(z => [z, +(wLo / lo.length).toFixed(4)]), ...hi.map(z => [z, +((1 - wLo) / hi.length).toFixed(4)])] };
}
const layer = (id, src, color, more = {}) => ({ id, src, color, gain: 1, on: true, bg: 'level', bgPct: 20, lo: 50, loS: 0, hi: 99.8, hiS: 0, curve: 'asinh', k: 8, smooth: 0, ...more });
/** `n` planes around a wavelength (n odd): the nearest one and its neighbours on both sides, blank ones passed over. */
export function around(um, n = 1) {
  const z0 = planeNear(um), out = [z0];
  for (let d = 1; out.length < n && d < 12; d++) for (const z of [z0 - d, z0 + d]) if (z >= 0 && z < WAVES.length && !BLANK.has(z) && out.length < n) out.push(z);
  return out.sort((a, b) => a - b);
}

/** quality: 1 = one wavelength a colour (quick), 2 = three (less noise, gaps of one covered by the others), 3 = five. */
const N_OF = { 1: 1, 2: 3, 3: 5 };

export const RECIPES = {
  // what the sky looks like in infrared: short waves blue, long waves red; stars come out near white, dust glows red,
  // clouds that block the short waves show as dark, reddened patches
  stars: q => ({
    layout: 'one', blend: 'ratio', balance: 'own', stretch: { k: 10, depth: 0.7, blur: 2.5 },
    layers: [
      layer('long', { kind: 'band', planes: around(4.8, N_OF[q]) }, [1, 0, 0], { lo: 50 }),
      layer('mid', { kind: 'band', planes: around(1.7, N_OF[q]) }, [0, 1, 0], { lo: 50 }),
      layer('short', { kind: 'band', planes: around(0.83, N_OF[q]) }, [0, 0, 1], { lo: 50 }),
    ],
    look: {},
  }),
  // glowing gas and dust picked out of the starlight: each is one wavelength minus what its neighbours predict
  gas: q => ({
    layout: 'one', blend: 'add', balance: 'own',
    layers: [
      // the dust feature near 3.3 µm, like hydrogen's line below, is shared between two of SPHEREx's colours differently
      // from strip to strip of the survey: the two together show no stripes (tried on the Pleiades and the Lagoon)
      layer('dust', lineSrc([62, 63], [60, 65]), [1, 0.22, 0.05], { lo: 50, loS: 6, hi: 99.8, hiS: 120, k: 8, smooth: 0.6 }),
      // hydrogen's line (4.052 µm) falls between two of SPHEREx's colours, and how its light is shared between them changes
      // from one strip of the survey to the next: one colour alone shows stripes, the two together do not (tried on Orion)
      layer('hydrogen', lineSrc([74, 75], [72, 77]), [0.10, 1, 0.35], { lo: 50, loS: 6, hi: 99.8, hiS: 120, k: 8, smooth: 0.6 }),
      layer('starlight', { kind: 'band', planes: around(1.2, q >= 2 ? 3 : 1) }, [0.22, 0.42, 1], { lo: 50, loS: 1.5, hi: 99.9, hiS: 40, k: 12 }),
    ],
    look: { sat: 1.1 },
  }),
  // the picture NASA's APOD showed on 25 November 2026: the same patch at three wavelengths, one above the other;
  // the longer the wave, the more of the dust it passes through
  dust: q => ({
    layout: 'panels', blend: 'add', balance: 'own',
    layers: [
      layer('p1', { kind: 'band', planes: around(1.2, N_OF[q]) }, [0.43, 0.88, 1], { lo: 3, hi: 99.8 }),
      layer('p2', { kind: 'band', planes: q === 1 ? around(3.1, 1) : [53, 58, 62, 66] }, [1, 0.66, 0.31], { lo: 3, hi: 99.8 }),
      layer('p3', { kind: 'band', planes: q === 1 ? around(4.74, 1) : [86, 94, 101] }, [0.92, 0.25, 0.33], { lo: 3, hi: 99.8 }),
    ],
    look: {},
  }),
  // WISE in its four colours, the way the WISE team colours them: 3.4 µm blue, 4.6 µm cyan, 12 µm green, 22 µm red;
  // stars come out blue-white, the warm dust of star-forming clouds green and red
  wise: () => ({
    layout: 'one', blend: 'add', balance: 'own',
    layers: [
      layer('W4', { kind: 'band', planes: [203] }, [1, 0.12, 0.05], { lo: 50, hi: 99.8, k: 8 }),
      layer('W3', { kind: 'band', planes: [202] }, [0.35, 1, 0.12], { lo: 50, hi: 99.8, k: 8 }),
      layer('W2', { kind: 'band', planes: [201] }, [0, 0.7, 1], { lo: 50, hi: 99.9, k: 10 }),
      layer('W1', { kind: 'band', planes: [200] }, [0.15, 0.3, 1], { lo: 50, hi: 99.9, k: 10 }),
    ],
    look: { sat: 1.1 },
  }),
  // the Digitized Sky Survey's red plates: visible light, in black and white, as the photographic plates took it
  dss: () => ({
    layout: 'one', blend: 'add', balance: 'own',
    layers: [layer('R', { kind: 'band', planes: [300] }, [1, 1, 1], { lo: 40, hi: 99.9, k: 6 })],
    look: {},
  }),
  // Roman's three filters in one picture, each stretched alike and added: 2.13 µm red, 1.58 µm green, 1.06 µm blue, each
  // leaning a little on the next so that the three together make white (a star burnt out in all of them) and no pure green
  roman: () => ({
    layout: 'one', blend: 'add', balance: 'own',
    layers: [
      layer('F213', { kind: 'band', planes: [402] }, [1, 0.22, 0], { lo: 2, hi: 99.8, k: 60 }),
      layer('F158', { kind: 'band', planes: [401] }, [0.05, 0.74, 0.32], { lo: 2, hi: 99.8, k: 60 }),
      layer('F106', { kind: 'band', planes: [400] }, [0, 0.06, 0.72], { lo: 2, hi: 99.8, k: 60 }),
    ],
    look: { sharpen: 0.3 },
  }),
  // the same place at the three wavelengths, side by side, one black and one white for all three
  rdust: () => ({
    layout: 'panels', blend: 'add', balance: 'linked',
    layers: [
      layer('p1', { kind: 'band', planes: [400] }, [0.43, 0.88, 1], { lo: 3, hi: 99.8, k: 60 }),
      layer('p2', { kind: 'band', planes: [401] }, [1, 0.72, 0.36], { lo: 3, hi: 99.8, k: 60 }),
      layer('p3', { kind: 'band', planes: [402] }, [1, 0.42, 0.3], { lo: 3, hi: 99.8, k: 60 }),
    ],
    look: {},
  }),
};

/** Pro, step one: a picture from wavelengths of one's own choosing. One layer for each, coloured along the spectrum the
 *  way infrared pictures are by habit (the shortest blue, the longest red, the ones between through green); the blend
 *  is the one of the 'stars' picture, which shares the colours out so that plain stars come out near white. */
export const OWN_MAX = 8, OWN_START = [around(1.25)[0], around(2.2)[0], around(3.6)[0]];
/** The bands Pro's own picture starts with, for each telescope (WISE: three of its four, its sharp ones and 12 µm). */
export const OWN_FIRST = { spherex: OWN_START, wise: [200, 201, 202], roman: [400, 401, 402] };
export function ownRecipe(planes) {
  const tel = telOf(planes[0] ?? 0), zs = [...new Set(planes)].filter(z => isBand(tel, z)).sort((a, b) => a - b).slice(0, OWN_MAX), n = zs.length;
  // t: 0 for the shortest wavelength chosen, 1 for the longest: blue, cyan, green, yellow, red
  const hue = t => { const h = (1 - t) * 4, x = +(1 - Math.abs(h % 2 - 1)).toFixed(3); return h < 1 ? [1, x, 0] : h < 2 ? [x, 1, 0] : h < 3 ? [0, 1, x] : [0, x, 1]; };
  const colour = i => (n === 1 ? [1, 1, 1] : n === 2 ? [[0, 0.6, 1], [1, 0.4, 0]][i] : hue(i / (n - 1)));
  return {
    layout: 'one', blend: 'ratio', balance: 'own', stretch: { k: 10, depth: 0.7, blur: 2.5 },
    layers: zs.map((z, i) => layer('w' + z, { kind: 'band', planes: [z] }, colour(i), { lo: 50 })).reverse(),          // the longest first, as in the 'stars' picture
    look: {},
  };
}

/** Features of gas, dust and ice that SPHEREx's colours can pick out; `on`/`off` as plane numbers. For the Pro panel. */
export const LINES = [
  { id: 'pah', um: 3.29, on: [62, 63], off: [60, 65] },             // dust molecules (PAH)
  { id: 'bra', um: 4.05, on: [74, 75], off: [72, 77] },         // hydrogen, Brackett alpha
  { id: 'paa', um: 1.875, on: [39, 40], off: [37, 42] },        // hydrogen, Paschen alpha
  { id: 'he', um: 1.083, on: [15, 16], off: [13, 19] },         // helium
];
