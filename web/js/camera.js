// The camera's picture behind the sky, while the phone is held up to it (js/app.js, pointStart): the stars, the figures and
// the names stand over what the camera sees. The picture stays on the device: it is shown, and neither kept nor sent.
const RAD = Math.PI / 180;
const LONG = 66;          // how much sky the long side of a phone's main camera shows as video, degrees: nearly the same on all of them (a lens like one of 26 mm, a little cut off); no browser tells it

/** Can this page show a camera? In the Android app only where the app passes the question on. */
export const able = () => !!navigator.mediaDevices?.getUserMedia && (!window.ChronoApp || typeof window.ChronoApp.camera === 'function');

/** Open the camera at the phone's back into `video`; resolves to a function that closes it. Throws where there is none or it is refused. */
export async function open(video) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  const shut = () => { for (const t of stream.getTracks()) t.stop(); video.srcObject = null; };
  try { await video.play(); } catch (e) { shut(); throw e; }
  return shut;
}
/** How wide the sky map must be, degrees, to lie on the picture that fills a stage of W by H pixels. The map shows the sky as from far away, a camera does not: they agree best a third of the way out. */
export function width(video, W, H) {
  const w = video.videoWidth || 1080, h = video.videoHeight || 1920, k = Math.max(W / w, H / h), f = Math.max(w, h) * k / 2 / Math.tan(LONG / 2 * RAD);          // f: the picture's focal length in pixels of the stage
  const R = f / Math.cos(LONG / 6 * RAD); return 2 * Math.asin(Math.min(1, W / 2 / R)) / RAD;
}
