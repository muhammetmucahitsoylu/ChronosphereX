// The Earth to turn and to come down on, to choose a place by its exact spot. Nothing of it is loaded before it is asked
// for: the library (js/maplibre, MapLibre GL JS 6.23.1, BSD licence) comes from this site; the pictures come from two services
// that need no key and set no cookies. From afar: the Earth as ESA's Sentinel-2 satellites saw it in 2016 (EOxCloudless,
// CC BY 4.0). Close by: OpenStreetMap's streets, from OpenFreeMap. The two services see which part of the Earth is looked at,
// as any map does; nothing else that was typed on the page reaches them.
const SAT = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const CREDIT = '<a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
let lib = null;

function library() {
  return (lib ||= (async () => {
    const at = new URL('./maplibre/', import.meta.url);
    await new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('maplibre-gl.css', at); l.onload = ok; l.onerror = no; document.head.append(l); });
    const m = await import(new URL('maplibre-gl.mjs', at)); m.setWorkerUrl?.(String(new URL('maplibre-gl-worker.mjs', at))); return m;
  })().catch(e => { lib = null; throw e; }));
}

/** The streets' style with the satellite's picture over it, which clears away as one comes near, and names in the page's language. */
async function style(lang) {
  const r = await fetch(STYLE, { credentials: 'omit' }); if (!r.ok) throw new Error(r.status); const s = await r.json();
  s.projection = { type: 'globe' };
  s.sky = { 'sky-color': '#0b1430', 'horizon-color': '#5f8fd6', 'fog-color': '#0b1430', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.7, 8, 0] };
  s.sources.sat = { type: 'raster', tiles: [SAT], tileSize: 256, maxzoom: 14, attribution: CREDIT };
  const words = s.layers.filter(l => l.type === 'symbol'), rest = s.layers.filter(l => l.type !== 'symbol');
  for (const l of words) {
    if (JSON.stringify(l.layout?.['text-field'] || '').includes('name')) l.layout['text-field'] = ['coalesce', ['get', `name:${lang}`], ['get', 'name:latin'], ['get', 'name']];
    if (!l.paint || !l.layout?.['text-field']) continue;
    // over the satellite's picture: white words with a dark edge; over the streets: the style's own
    const flat = v => (typeof v === 'string' ? v : null), ink = flat(l.paint['text-color']) || '#333', edge = flat(l.paint['text-halo-color']) || '#fff';
    l.paint['text-color'] = ['step', ['zoom'], '#ffffff', 13.6, ink]; l.paint['text-halo-color'] = ['step', ['zoom'], 'rgba(6,12,28,.85)', 13.6, edge]; l.paint['text-halo-width'] = 1.3;
  }
  // under the satellite's picture nothing is drawn, so that the Earth is dark, not white, until the picture is there
  const base = rest.filter(l => l.type !== 'background').map(l => ({ ...l, minzoom: Math.max(12.6, l.minzoom || 0) })).filter(l => !(l.maxzoom <= l.minzoom));
  const ground = rest.find(l => l.type === 'background')?.paint?.['background-color'];
  s.layers = [{ id: 'ground', type: 'background', paint: { 'background-color': ['step', ['zoom'], '#0d1a33', 12.8, typeof ground === 'string' ? ground : '#f8f4f0'] } }, ...base, { id: 'sat', type: 'raster', source: 'sat', maxzoom: 15, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 13, 1, 14.4, 0], 'raster-brightness-max': 0.9, 'raster-saturation': -0.12, 'raster-fade-duration': 200 } }, ...words];
  return s;
}

/** Open the Earth inside `box` over [lat, lon]; `moved(lat, lon)` is called as the middle of the map goes from place to place. */
export async function earth(box, { lang, lat, lon, calm, moved }) {
  const [m, st] = await Promise.all([library(), style(lang)]);
  const map = new m.Map({ container: box, style: st, center: [lon, lat], zoom: calm ? 9 : 1.6, minZoom: 0.6, maxZoom: 19, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
    scrollZoom: { around: 'center' }, touchZoomRotate: { around: 'center' }, doubleClickZoom: false });          // the pin stands in the middle: a wheel, a trackpad and two fingers come closer to the pin, not to the pointer
  map.touchZoomRotate.disableRotation(); map.keyboard?.disableRotation?.();
  map.addControl(new m.AttributionControl({ compact: true })); map.addControl(new m.NavigationControl({ showCompass: false }), 'top-right');
  const shut = () => box.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); shut(); map.once('styledata', shut);
  map.once('dragstart', () => box.parentNode.classList.add('moved'));
  const tell = () => { const c = map.getCenter(); moved(c.lat, ((c.lng + 540) % 360) - 180); };
  map.on('move', tell);
  // a press brings that spot under the pin; a second one right after it comes closer there
  let pressed = 0, spot = null;
  map.on('click', e => { const two = e.originalEvent.timeStamp - pressed < 350; if (!two) spot = e.lngLat; pressed = two ? 0 : e.originalEvent.timeStamp; map.easeTo({ center: spot, ...(two ? { zoom: map.getZoom() + 1.5 } : {}), duration: calm ? 0 : 450 }); });
  map.once('idle', () => { shut(); box.parentNode.classList.add('ready'); }); map.once('load', () => { if (!calm) setTimeout(() => { if (!map.isMoving()) map.flyTo({ center: [lon, lat], zoom: 10, duration: 3200 }); }, 700); });
  tell();
  return map;
}
