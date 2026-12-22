// The picture studio's data: the bands of a frame read straight from the telescopes' public maps (sources.js).
//
// SPHEREx: NASA's public copy of the all-sky cube (the same files the IRSA archive serves, on Amazon's open-data
// store, which answers several times faster). Each order-5 tile is one FITS file of 102 planes, 512 x 512 values of
// 4 bytes each (big-endian, MJy/sr), the planes one after another from byte 8640. Only the rows a frame needs of the
// planes asked for are fetched; a wide frame averages blocks of them as they arrive.
// WISE, DSS and Roman: HiPS tiles of the order that matches the frame's pixels, each a whole small FITS file (WISE's
// often and Roman's always gzipped without saying so: told by their first two bytes).
import { TILE, TILE_PX, makeMap, resample, bytesPerPlane } from './geom.js';
import { planOf, bandOf, tileUrl, hipsBytes } from './sources.js';

export const SOURCES = [
  'https://nasa-irsa-spherex.s3.amazonaws.com/dr1/hips5_cube/hips_20261026',
  'https://irsa.ipac.caltech.edu/data/hips/SPHEREx/spherex_allsky_cube',              // the archive itself, if Amazon's copy does not answer
];
const DATA0 = 8640, PLANE_BYTES = TILE_PX * 4, ROW_BYTES = TILE * 4;
const cubeUrl = (base, pix) => `${base}/Norder5/Dir${Math.floor(pix / 10000) * 10000}/Npix${pix}_cube.fits`;
/** A request (fetch and the reading of its answer) that gives up after `ms` with no answer: a silent server would
 *  otherwise keep the picture waiting for ever. The caller's own signal still stops it at once. */
export const PATIENCE = 25000;
async function within(ms, signal, go) {
  const own = new AbortController(), timer = setTimeout(() => own.abort(Object.assign(new Error('no answer in time'), { timeout: true })), ms);
  const stop = () => own.abort(signal.reason); signal?.addEventListener('abort', stop, { once: true });
  try { return await go(own.signal); } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
}
const nap = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });

/** Which copy of the cube a read starts with: Amazon's, until it has once been silent or refused a read three times;
 *  then, for the rest of the visit, the archive's own (otherwise every read would wait out Amazon's trouble first). */
let firstSource = 0;
/** Rows r0..r1 of one plane of one tile, as bytes. Tries again on a failure, then the second source. */
async function rows(pix, z, r0, r1, { signal, fetcher = fetch, sources = SOURCES } = {}) {
  const from = DATA0 + z * PLANE_BYTES + r0 * ROW_BYTES, to = DATA0 + z * PLANE_BYTES + (r1 + 1) * ROW_BYTES - 1, want = to - from + 1;
  let last = null, silent = 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    // a failure is tried again; Amazon's copy silent, or three failures: the archive's own copy; silent twice: give up
    const which = attempt < 3 && !silent ? Math.min(firstSource, sources.length - 1) : Math.min(1, sources.length - 1), base = sources[which];
    try {
      const buf = await within(PATIENCE, signal, async s => {
        const r = await fetcher(cubeUrl(base, pix), { headers: { Range: `bytes=${from}-${to}` }, signal: s });
        if (r.status !== 206) throw new Error(`answer ${r.status}`);
        return r.arrayBuffer();
      });
      if (buf.byteLength !== want) throw new Error(`short answer: ${buf.byteLength} of ${want}`);
      return buf;
    } catch (e) {
      if (signal?.aborted) throw e;
      last = e; if (which === 0 && (e?.timeout || attempt >= 2)) firstSource = 1;          // silent, or refused three times
      if (e?.timeout && ++silent >= 2) break;
      await nap(400 * (attempt + 1) ** 2, signal);
    }
  }
  throw new Error(`tile ${pix}, plane ${z}: ${last?.message || last}`);
}

/** Big-endian 4-byte floats into the machine's own order, written into `out` from `at`. */
function intoFloats(buf, out, at) {
  const src = new Uint8Array(buf), n = src.length >> 2, dst = new Uint8Array(out.buffer, out.byteOffset + at * 4, n * 4);
  for (let i = 0, k = 0; i < n; i++, k += 4) { dst[k] = src[k + 3]; dst[k + 1] = src[k + 2]; dst[k + 2] = src[k + 1]; dst[k + 3] = src[k]; }
}
/** Rows of the cube (big-endian floats, 512 a row) averaged in blocks of 2^bin x 2^bin into a tile of tw a side,
 *  from its row r0; a block's mean is of the pixels that hold a value (none: NaN). */
function intoBlocks(buf, nrows, out, at, r0, tw, bin) {
  const v = new DataView(buf), sum = new Float64Array(tw * (nrows >> bin)), n = new Uint16Array(sum.length);
  for (let r = 0; r < nrows; r++) {
    const R = (r >> bin) * tw;
    for (let c = 0; c < TILE; c++) { const x = v.getFloat32((r * TILE + c) * 4); if (x === x) { sum[R + (c >> bin)] += x; n[R + (c >> bin)]++; } }
  }
  for (let i = 0; i < sum.length; i++) out[at + r0 * tw + i] = n[i] ? sum[i] / n[i] : NaN;
}

/** A HiPS tile as numbers (Float32Array of 512 x 512, NaN where blank), or null where the map has no tile. */
async function hipsTile(url, { signal, fetcher = fetch } = {}) {
  let last = null, silent = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      let buf = await within(PATIENCE, signal, async s => {
        const r = await fetcher(url, { signal: s });
        if (r.status === 404) return null;
        if (!r.ok) throw new Error(`answer ${r.status}`);
        return r.arrayBuffer();
      });
      if (!buf) return { data: null, bytes: 0 };
      const bytes = buf.byteLength, head = new Uint8Array(buf, 0, 2);
      if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return { data: fitsImage(buf), bytes };
    } catch (e) {
      if (signal?.aborted) throw e;
      last = e; if (e?.timeout && ++silent >= 2) break;          // silent twice: it will not answer now
      await nap(400 * (attempt + 1) ** 2, signal);
    }
  }
  throw new Error(`${url.split('/').slice(-4).join('/')}: ${last?.message || last}`);
}
/** The image of a FITS file of 512 x 512 (BITPIX 16, 32 or -32; BZERO, BSCALE and BLANK as its header says). */
export function fitsImage(buf) {
  const b = new Uint8Array(buf), head = {};
  let at = 0;
  for (; at + 80 <= b.length; at += 80) {
    let card = ''; for (let i = 0; i < 80; i++) card += String.fromCharCode(b[at + i]);
    const key = card.slice(0, 8).trim(); if (key === 'END') break;
    if (card[8] === '=') head[key] = card.slice(10).split('/')[0].replace(/'/g, '').trim();
  }
  const start = Math.ceil((at + 80) / 2880) * 2880, bp = +head.BITPIX, W = +head.NAXIS1, H = +head.NAXIS2;
  if (W !== TILE || H !== TILE) throw new Error(`a tile of ${W} x ${H}`);
  const z0 = +(head.BZERO || 0), sc = +(head.BSCALE || 1), blank = head.BLANK !== undefined ? +head.BLANK : NaN, v = new DataView(buf, start), out = new Float32Array(TILE_PX);
  if (bp === -32) for (let i = 0; i < TILE_PX; i++) out[i] = v.getFloat32(i * 4) * sc + z0;
  else if (bp === 16) for (let i = 0; i < TILE_PX; i++) { const x = v.getInt16(i * 2); out[i] = x === blank ? NaN : x * sc + z0; }
  else if (bp === 32) for (let i = 0; i < TILE_PX; i++) { const x = v.getInt32(i * 4); out[i] = x === blank ? NaN : x * sc + z0; }
  else if (bp === -64) for (let i = 0; i < TILE_PX; i++) out[i] = v.getFloat64(i * 8) * sc + z0;
  else throw new Error(`BITPIX ${bp}`);
  return out;
}

/**
 * Reads bands of a frame. `planes`: band numbers (sources.js); `onPlane(z, values, done, total)` is called as each is
 * laid on the frame (values: Float32Array W x H, NaN where the map has no value); `onBytes(got, all)` as data arrives.
 * At most `lanes` requests run at once. Returns the map used (for its size and tiles).
 */
export async function readFrame(frame, planes, { onPlane, onBytes, signal, lanes = 6, fetcher, sources, map, tel = 'spherex' } = {}) {
  const plan = planOf(tel, frame.scale);
  map ??= makeMap(frame, 1, plan.order, plan.bin);
  const S = map.tiles.length, TP = map.tw * map.tw, per = tel === 'spherex' ? bytesPerPlane(map) : hipsBytes(tel, map.order, S, frame.ra, frame.dec), all = per * planes.length;
  let got = 0, done = 0;
  for (const z of planes) {
    const atlas = new Float32Array(S * TP).fill(NaN);
    let next = 0;
    const lane = tel === 'spherex' ? async () => {
      while (next < S) {
        const s = next++, r0 = map.rows[2 * s], r1 = map.rows[2 * s + 1];
        if (r1 < r0) continue;
        const nr0 = r0 << map.bin, nr1 = ((r1 + 1) << map.bin) - 1, buf = await rows(map.tiles[s], z, nr0, nr1, { signal, fetcher, sources });
        if (map.bin) intoBlocks(buf, nr1 - nr0 + 1, atlas, s * TP, r0, map.tw, map.bin); else intoFloats(buf, atlas, s * TP + r0 * map.tw);
        got += buf.byteLength; onBytes?.(got, all);
      }
    } : async () => {
      const band = bandOf(z);
      while (next < S) {
        const s = next++, t = await hipsTile(tileUrl(band, map.order, map.tiles[s]), { signal, fetcher });
        if (t.data) atlas.set(t.data, s * TP);
        got += per / S; onBytes?.(Math.min(got, all), all);          // counted as the tile's size unpacked: the bar ends where it said it would
      }
    };
    await Promise.all(Array.from({ length: Math.min(lanes, S) }, lane));
    if (signal?.aborted) throw signal.reason;
    const values = resample(map, atlas);
    done++; await onPlane?.(z, values, done, planes.length);
  }
  return map;
}

/** What a frame costs before anything is fetched: tiles, bytes per band, pixels. Quick (a coarse table). */
export function cost(frame, tel = 'spherex') {
  const plan = planOf(tel, frame.scale), step = Math.max(1, Math.round(Math.min(frame.W, frame.H) / 160)), m = makeMap(frame, step, plan.order, plan.bin);
  if (tel !== 'spherex') return { tiles: m.tiles.length, bytesPerPlane: hipsBytes(tel, plan.order, m.tiles.length, frame.ra, frame.dec), W: frame.W, H: frame.H };
  // a coarse table can miss a row or two at a tile's edge: allow for it
  let rows = 0; for (let s = 0; s < m.tiles.length; s++) rows += Math.min(m.tw, m.rows[2 * s + 1] - m.rows[2 * s] + 1 + 2 * step);
  return { tiles: m.tiles.length, bytesPerPlane: rows * (1 << plan.bin) * TILE * 4, W: frame.W, H: frame.H };
}
