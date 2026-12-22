// The telescopes the picture studio makes pictures from (5 Dec 2026, the user: "istediği teleskop verilerinden seçse,
// geniş bir alan seçmek istiyorsa ona da izin verelim, çözünürlüğü o seçse").
//
//   SPHEREx  NASA's all-sky cube: 102 colours from 0.75 to 5 µm, pixels of 12.9″ (cube.js reads it from NASA's
//            archive). Its tiles exist at order 5 only: a wide frame reads them all and averages blocks of pixels.
//   WISE     the AllWISE atlas in its four colours, 3.4, 4.6, 12 and 22 µm, as the HiPS maps CDS made of it, served
//            by IRSA. Finest pixels 1.6″ (order 8; WISE itself sees about 6″, 12″ at 22 µm).
//   DSS      the second Digitized Sky Survey's red plates (Palomar in the north, the UK Schmidt in the south), scanned
//            at the Space Telescope Science Institute; HiPS by CDS, served by IRSA. Finest pixels 0.8″ (order 9).
//   Roman    NASA's Nancy Grace Roman Space Telescope: the few places of its first public observations that were prepared
//            for this page (scripts/build_roman.py), three filters, tiles of the site's own. Finest pixels 0.1″ (order 12).
// The HiPS maps also have every coarser order (a tile of order k is 512 pixels of 12.9″ × 2^(5-k)), so a wide frame
// is read from coarse tiles and costs about what a narrow one does. All are cut and laid out like the cube's tiles
// (spike/studio/hipsrule.mjs).
//
// A band is known everywhere by a number, as SPHEREx's planes are: 0..101 SPHEREx, 200..203 WISE, 300 DSS, 400..402 Roman.
import { NATIVE, WAVES, BLANK, pixelScale } from './geom.js';

const CDS = 'https://irsa.ipac.caltech.edu/data/hips/CDS', ROMAN = new URL('../../data/roman/2026-12', import.meta.url).href;
export const TELS = {
  spherex: { id: 'spherex', name: 'SPHEREx', order: 5, credit: 'NASA SPHEREx', unit: 'MJy/sr', maxStep: 4,
    kinds: ['gas', 'stars', 'dust', 'own'], map: 'spherex' },
  wise: { id: 'wise', name: 'WISE', order: 8, credit: 'NASA/JPL-Caltech/UCLA WISE', unit: 'DN', maxStep: 7, tileBytes: 1051456,
    kinds: ['wise', 'own'], map: 'wise',
    bands: [{ z: 200, key: 'W1', um: 3.4, url: `${CDS}/AllWISE/W1` }, { z: 201, key: 'W2', um: 4.6, url: `${CDS}/AllWISE/W2` },
      { z: 202, key: 'W3', um: 12, url: `${CDS}/AllWISE/W3` }, { z: 203, key: 'W4', um: 22, url: `${CDS}/AllWISE/W4` }] },
  dss: { id: 'dss', name: 'DSS', order: 9, credit: 'DSS2: STScI/NASA', unit: 'ADU', maxStep: 8, tileBytes: 527168,
    kinds: ['dss'], map: 'dss',
    bands: [{ z: 300, key: 'R', um: 0.65, url: `${CDS}/DSS2/red` }] },
  // fields: the only places that have data, squares of `side` arcminutes (PLACES in scripts/build_roman.py); the frame is
  // kept inside them (ui.js hold()), and `pic` is what the map shows there
  roman: { id: 'roman', name: 'Roman', order: 12, credit: 'NASA, STScI, Roman', unit: 'MJy/sr', maxStep: 3,
    kinds: ['roman', 'rdust', 'own'], map: '2mass',
    fields: [{ id: 'gc', ra: 266.4168, dec: -29.0078, side: 4.0, tileBytes: 310000, pic: `${ROMAN}/gc.jpg`, prog: '1054' },
      { id: 'orion', ra: 83.8273, dec: -5.3786, side: 2.8, tileBytes: 250000, pic: `${ROMAN}/orion.jpg`, prog: '1083' }],
    bands: [{ z: 400, key: 'F106', um: 1.06, url: `${ROMAN}/F106` }, { z: 401, key: 'F158', um: 1.58, url: `${ROMAN}/F158` }, { z: 402, key: 'F213', um: 2.13, url: `${ROMAN}/F213` }] },
};
export const TEL_IDS = Object.keys(TELS);
const BAND = new Map(); for (const t of Object.values(TELS)) for (const b of t.bands || []) BAND.set(b.z, { ...b, tel: t.id });

/** Which telescope a band belongs to. */
export const telOf = z => (z >= 400 ? 'roman' : z >= 300 ? 'dss' : z >= 200 ? 'wise' : 'spherex');
/** The band's wavelength in microns. */
export const waveOf = z => (z < 200 ? WAVES[z] : BAND.get(z)?.um ?? NaN);
/** A HiPS band's own description: { z, key, um, url, tel }; undefined for SPHEREx's planes. */
export const bandOf = z => BAND.get(z);
/** The bands one may choose from: SPHEREx's 100 planes that hold data, or the telescope's own. */
export const bandsOf = tel => (tel === 'spherex' ? WAVES.map((_, z) => z).filter(z => !BLANK.has(z)) : TELS[tel].bands.map(b => b.z));
/** Is z a band of this telescope that holds data? */
export const isBand = (tel, z) => Number.isInteger(z) && telOf(z) === tel && (tel === 'spherex' ? z >= 0 && z < WAVES.length && !BLANK.has(z) : BAND.has(z));

/** The finest pixel a telescope's map offers, in arcseconds. */
export const finest = tel => (tel === 'spherex' ? NATIVE : pixelScale(TELS[tel].order));
/** The pixel sizes one may choose: the finest and each twice as coarse, as far as the telescope goes. */
export const scales = tel => Array.from({ length: TELS[tel].maxStep + 1 }, (_, n) => finest(tel) * 2 ** n);
/** How a frame of a given pixel size is read: the tiles' order and the blocks averaged (SPHEREx only). */
export function planOf(tel, scale) {
  const n = Math.max(0, Math.min(TELS[tel].maxStep, Math.round(Math.log2(scale / finest(tel)))));
  return tel === 'spherex' ? { order: 5, bin: n, n } : { order: TELS[tel].order - n, bin: 0, n };
}
/** The place of a telescope that has data only here and there (Roman) nearest to a position; undefined for the others. */
export function fieldNear(tel, ra, dec) {
  const far = p => Math.hypot(((ra - p.ra + 540) % 360 - 180) * Math.cos(p.dec * Math.PI / 180), dec - p.dec);
  return TELS[tel]?.fields?.reduce((best, p) => (far(p) < far(best) ? p : best));
}
/** Bytes one band of a frame takes, from the number of HiPS tiles it touches. Roman's are gzipped and end with its square:
 *  never more than the square holds, counted in whole tiles. */
export function hipsBytes(tel, order, n, ra, dec) {
  const p = fieldNear(tel, ra, dec); if (!p) return n * TELS[tel].tileBytes;
  return Math.round(Math.min(n, (p.side * 60 / (pixelScale(order) * 512)) ** 2) * p.tileBytes);
}
/** The address of a HiPS tile. */
export const tileUrl = (band, order, pix) => `${band.url}/Norder${order}/Dir${Math.floor(pix / 10000) * 10000}/Npix${pix}.fits`;
