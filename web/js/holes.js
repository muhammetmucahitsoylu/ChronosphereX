// A worker of the sky map (js/sky.js). Where a star is too bright for SPHEREx its middle is missing from the map's
// tiles, and every bright star had a black dot in it. The tiles tell the missing pixels (transparent) from dark sky
// (opaque), so the two are not confused. The middle of a star is made white, as an overexposed photograph shows it;
// any other gap (a ghost of a bright star, a worn patch in a cluster) takes the tone of the light around it. Sky that
// was never photographed is a gap too wide for that, and stays empty.
const RIM = 140, CORE = 90, FULL = 225, WIDE = 6000;          // how bright (0 to 255, the median) the light around a star's middle is at least; its size in pixels, unless its rim is all but white; the widest gap filled
/** Fills the gaps in RGBA pixels, in place; how many pixels were changed. */
export function fill(px, w, h) {
  const seen = new Uint8Array(w * h); let changed = 0;
  const round = p => { const x = p % w, o = []; if (x) o.push(p - 1); if (x < w - 1) o.push(p + 1); if (p >= w) o.push(p - w); if (p < w * (h - 1)) o.push(p + w); return o; };
  const set = (p, v) => { px[4 * p] = px[4 * p + 1] = px[4 * p + 2] = v; px[4 * p + 3] = 255; };
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || px[4 * s + 3]) continue;
    const hole = [s], rim = []; seen[s] = 1;
    for (let k = 0; k < hole.length; k++) for (const q of round(hole[k])) { if (px[4 * q + 3]) rim.push(px[4 * q]); else if (!seen[q]) { seen[q] = 1; hole.push(q); } }
    if (!rim.length || hole.length > WIDE) continue;
    changed += hole.length;
    const light = rim.sort((a, b) => a - b)[rim.length >> 1];
    if (light >= FULL || (light >= RIM && hole.length <= CORE)) { for (const p of hole) set(p, 255); continue; }
    // from the rim inwards, ring by ring, each pixel the mean of those already known beside it; then smoothed
    let left = hole;
    while (left.length) {
      const got = [], rest = [];
      for (const p of left) { let t = 0, n = 0; for (const q of round(p)) if (px[4 * q + 3]) { t += px[4 * q]; n++; } if (n) got.push([p, t / n]); else rest.push(p); }
      for (const [p, v] of got) set(p, v);
      left = rest;
    }
    for (let k = 0; k < 12; k++) for (const [p, v] of hole.map(p => { const o = round(p); return [p, o.reduce((t, q) => t + px[4 * q], 0) / o.length]; })) set(p, v);
  }
  return changed;
}
/** Whether a PNG says at its beginning that some of its pixels are transparent (a tRNS chunk): most tiles have none, and are not even opened. */
export function mayHaveHoles(bytes) {
  for (let p = 8; p + 8 < bytes.length;) {
    const kind = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
    if (kind === 'tRNS') return true;
    if (kind === 'IDAT') return false;
    p += 12 + ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]);
  }
  return false;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: { id, bytes } }) => {
  let out = null;
  try {
    const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' })), c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0); img.close();
    const d = g.getImageData(0, 0, c.width, c.height);
    if (fill(d.data, c.width, c.height)) { g.putImageData(d, 0, 0); out = await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer(); }
  } catch { /* the tile as it came */ }
  self.postMessage({ id, out }, out ? [out] : []);
};
