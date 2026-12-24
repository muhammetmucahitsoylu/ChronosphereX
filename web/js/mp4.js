// A short film made on the device: pictures drawn one after another on a canvas, pressed by the browser's own H.264
// encoder (WebCodecs) and put into an MP4 file here. Every picture gets its place whatever the speed of the device,
// so a slow phone takes longer and the film is as smooth. No sound.

const text = s => [...s].map(c => c.charCodeAt(0));
const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const box = (name, ...parts) => { const b = parts.flat(); return [...u32(b.length + 8), ...text(name), ...b]; };
const full = (name, version, flags, ...parts) => box(name, [version, 0, 0, flags], ...parts);
const ONE = [0, 1, 0, 0, ...Array(12).fill(0), 0, 1, 0, 0, ...Array(12).fill(0), 0x40, 0, 0, 0];          // the matrix that changes nothing

/** The file: `samples` are { data, key, pts } in the order they came, pts counted in pictures. */
export function mp4(samples, { width, height, fps, avcC }) {
  const STEP = 512, scale = fps * STEP, n = samples.length, long = n * STEP;
  const late = Math.max(0, ...samples.map((s, i) => i - s.pts)), shift = samples.map((s, i) => (s.pts - i + late) * STEP), moved = shift.some(v => v !== 0);
  const keys = samples.map((s, i) => (s.key ? i + 1 : 0)).filter(Boolean);
  const head = at => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(scale), u32(long), [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ONE, Array(24).fill(0), u32(2)),
    box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(long), Array(16).fill(0), ONE, u16(width), [0, 0], u16(height), [0, 0]),
      ...(late ? [box('edts', full('elst', 0, 0, u32(1), u32(long), u32(late * STEP), [0, 1, 0, 0]))] : []),
      box('mdia',
        full('mdhd', 0, 0, u32(0), u32(0), u32(scale), u32(long), [0x55, 0xc4, 0, 0]),
        full('hdlr', 0, 0, u32(0), text('vide'), Array(12).fill(0), text('video'), [0]),
        box('minf',
          full('vmhd', 0, 1, Array(8).fill(0)),
          box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl',
            full('stsd', 0, 0, u32(1), box('avc1', Array(6).fill(0), u16(1), Array(16).fill(0), u16(width), u16(height), [0, 0x48, 0, 0, 0, 0x48, 0, 0], u32(0), u16(1), Array(32).fill(0), [0, 0x18, 0xff, 0xff], box('avcC', [...avcC]))),
            full('stts', 0, 0, u32(1), u32(n), u32(STEP)),
            ...(moved ? [full('ctts', 0, 0, u32(n), shift.flatMap(v => [...u32(1), ...u32(v)]))] : []),
            full('stss', 0, 0, u32(keys.length), keys.flatMap(u32)),
            full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
            full('stsz', 0, 0, u32(0), u32(n), samples.flatMap(s => u32(s.data.byteLength))),
            full('stco', 0, 0, u32(1), u32(at)))))));
  const type = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41')), at = type.length + head(0).length + 8, size = samples.reduce((a, s) => a + s.data.byteLength, 0);
  return new Blob([new Uint8Array(type), new Uint8Array(head(at)), new Uint8Array([...u32(size + 8), ...text('mdat')]), ...samples.map(s => s.data)], { type: 'video/mp4' });
}

const CODECS = ['28', '2a', '33', '34'].flatMap(level => ['6400', '4d00', '4200', '42e0'].map(profile => `avc1.${profile}${level}`));          // the lowest level that holds the size: every phone plays it
/** The settings with which this browser can make a film of that size, or null. */
export async function able(width, height, fps = 30) {
  if (!('VideoEncoder' in window) || !('VideoFrame' in window)) return null;
  for (const codec of CODECS) {
    const c = { codec, width, height, framerate: fps, bitrate: Math.min(6e7, Math.round(18e6 * (width * height / 2073600) ** 0.75 * (fps / 30) ** 0.6)), avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch { /* the next */ }
  }
  return null;
}
/** Make the film: `draw(i)` draws picture i of `count` on `canvas`; `tell(part)` hears how far it is, 0 to 1; `stop()` true gives up (null). */
export async function film(canvas, config, count, draw, tell = () => {}, stop = () => false) {
  const samples = [], fps = config.framerate; let avcC = null, wrong = null;
  const enc = new VideoEncoder({
    output: (chunk, meta) => { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === 'key', pts: Math.round(chunk.timestamp * fps / 1e6) }); const d = meta?.decoderConfig?.description; if (d) avcC = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d); },
    error: e => { wrong = e; },
  });
  enc.configure(config);
  for (let i = 0; i < count && !wrong; i++) {
    if (stop()) { enc.close(); return null; }
    draw(i);
    const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
    enc.encode(f, { keyFrame: i % (2 * fps) === 0 }); f.close(); tell((i + 1) / count);
    do await new Promise(r => setTimeout(r, 0)); while (enc.encodeQueueSize > 3 && !wrong);          // the page stays awake, and the encoder is not run over
  }
  if (!wrong) await enc.flush();
  if (wrong || !avcC || samples.length !== count) throw wrong || new Error('no film');
  enc.close(); return mp4(samples, { width: config.width, height: config.height, fps, avcC });
}
