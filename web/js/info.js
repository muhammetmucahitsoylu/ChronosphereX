// Who is that? Object identification (SIMBAD), encyclopedia card (Wikipedia) and
// one-click links that open the same coordinates in independent tools.

import { propagate, epochNow } from './core.js';
import { G, lang } from './lang.js';
import { load as loadSkyNames } from './names.js';
import { fold } from './topics.js';

// Strasbourg first; its mirrors when it is down. Since 18 November 2026 Strasbourg's servers are off after a security
// incident and the old Harvard address (simbad.harvard.edu) no longer answers; CDS names these two mirrors instead
// (cds.unistra.fr, "Momentarily unavailable services"). From Turkey on 30 November the one at IDIA, South Africa,
// answered in 1.5 s with CORS; the one at CfA did not answer within 40 s, so it is tried last.
const SIMBAD_TAP = [
  'https://simbad.cds.unistra.fr/simbad/sim-tap/sync',
  'https://simbad.idia.ac.za/simbad/sim-tap/sync',
  'https://simbad.cfa.harvard.edu/simbad/sim-tap/sync',
];
let simbadBase = null;

async function adql(query) {
  const order = simbadBase ? [simbadBase, ...SIMBAD_TAP.filter(u => u !== simbadBase)] : SIMBAD_TAP;
  let last;
  for (const base of order) {
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(`${base}?request=doQuery&lang=adql&format=json&query=${encodeURIComponent(query)}`, { signal: ctl.signal });
      clearTimeout(timer);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const js = await r.json(), cols = js.metadata.map(c => c.name);
      simbadBase = base;
      return js.data.map(row => Object.fromEntries(row.map((v, i) => [cols[i], v])));
    } catch (e) { last = e; }
  }
  throw last;
}
export const simbadHost = () => (simbadBase || SIMBAD_TAP[0]).replace(/\/simbad\/.*/, '');

const yearNow = epochNow;
const sep = (ra1, dec1, ra2, dec2) => Math.hypot((ra1 - ra2) * Math.cos(dec1 * Math.PI / 180), dec1 - dec2) * 3600;
export const cleanName = id => (id || '').replace(/^(NAME|V\*|\*\*|\*|EM\*|PN|Cl\*?)\s+/, '').replace(/\s+/g, ' ').trim();

const COLS = `b.oid, b.main_id, b.otype, o.label, o.description, b.ra, b.dec, b.pmra, b.pmdec, b.plx_value, b.plx_err, b.sp_type, b.rvz_redshift, f.V, f.J, f.K`;
const FROM = `FROM basic AS b LEFT JOIN otypedef AS o ON o.otype = b.otype LEFT JOIN allfluxes AS f ON f.oidref = b.oid`;
const cone = (ra, dec, rDeg) => `CONTAINS(POINT('ICRS', b.ra, b.dec), CIRCLE('ICRS', ${ra.toFixed(6)}, ${dec.toFixed(6)}, ${rDeg.toFixed(5)})) = 1`;

function shape(row, ra, dec) {
  const year = yearNow();
  const [raNow, decNow] = propagate({ ra: row.ra, dec: row.dec, pmra: row.pmra, pmdec: row.pmdec }, 2000, year);
  return {
    oid: row.oid, mainId: row.main_id, name: cleanName(row.main_id), otype: row.otype,
    type: row.description || row.label || row.otype, ra2000: row.ra, dec2000: row.dec, pmra: row.pmra, pmdec: row.pmdec,
    plx: row.plx_value, plxErr: row.plx_err, sptype: row.sp_type, redshift: row.rvz_redshift, mags: { V: row.V, J: row.J, K: row.K },
    ra: raNow, dec: decNow, epoch: year, dist: ra == null ? 0 : sep(ra, dec, raNow, decNow),
  };
}

/**
 * Identify what is at a sky position *today*.
 * A plain cone search fails for nearby stars: catalogues store where they were in 2000, and
 * Barnard's Star has moved 270 arcseconds since. So fast movers in a wider area are fetched too
 * and every candidate is moved to today's date before matching.
 * `aimArcsec` is how precisely the position was pointed at (a click on a wide map is only good to
 * a few screen pixels): within that distance the brightest object wins, not the nearest.
 */
// How far from a star a click can still mean that star. A faint star can only be told apart from
// close to, so its reach ends at 40 arcseconds however coarse the map. A bright star is what the eye
// sees and clicks from far out, where a few pixels of the map are a minute or two of arc: its reach
// grows with its brightness, up to the pointing tolerance itself.
const pointOf = (m, aim) => Math.min(aim, m == null ? 40 : Math.min(200, Math.max(40, 40 + (8 - m) * 20)));
// And at any zoom, a bright star is a disc of glare in the SPHEREx pictures, not a point: about an
// arcminute across for Antares, nothing for a star of the eighth magnitude. A click inside that disc
// is a click on the star (whatever else catalogues list there is drowned in its light). This holds for
// a position pointed at by hand only (`glare`), never for coordinates that were typed.
const GLARE_MAX = 75;
const glareOf = m => (m == null ? 0 : Math.min(GLARE_MAX, Math.max(0, 10 + (6 - m) * 6)));
const reachOf = (m, aim, glare = false) => Math.max(pointOf(m, aim), glare ? glareOf(m) : 0);
const magOf = c => c.mags.K ?? c.mags.J ?? c.mags.V ?? c.mags.Hp ?? c.mags.G ?? null;          // Hp and G: from the star catalogues (below)
export const identify = (ra, dec, radiusArcsec = 12, aimArcsec = 0, glare = false) => identifyFull(ra, dec, radiusArcsec, aimArcsec, glare).then(x => x.best);

// When SIMBAD cannot be reached at any of its addresses (19 December 2026: Strasbourg off for a month, both its mirrors
// down at once), a tapped star is still found, in the star catalogues VizieR serves: Hipparcos for the brightest (Gaia
// leaves out stars brighter than about the third magnitude, Betelgeuse among them) and Gaia DR3 for the rest. Their
// names come from the list of bright stars the site holds (data/sky.json); a galaxy or a nebula is not found this way.
// SIMBAD is given a head start, and is still asked every time, so that the site goes back to it once it answers again.
const SIMBAD_HEAD = 6000, SIMBAD_DOWN = 5 * 60000;
let simbadFailed = 0;          // when SIMBAD last failed at every address

/**
 * Like identify, and also: `moved`, a star that catalogues list at this spot (where it was in
 * 2000) but that has since moved away. Typing a nearby star's catalogue coordinates lands here.
 */
export async function identifyFull(ra, dec, radiusArcsec = 12, aimArcsec = 0, glare = false) {
  const r = Math.max(radiusArcsec, 4), aim = Math.min(aimArcsec, 200);
  const simbad = fromSimbad(ra, dec, r, aim, glare);
  simbad.then(() => { simbadFailed = 0; }, () => { simbadFailed = Date.now(); });
  // SIMBAD failed a moment ago: the star catalogues are asked at once, not after its head start
  const head = Date.now() - simbadFailed < SIMBAD_DOWN ? 0 : SIMBAD_HEAD;
  const first = await Promise.race([simbad.then(x => ({ x }), e => ({ e })), new Promise(res => setTimeout(res, head, null))]);
  if (first?.x) return first.x;
  // Nothing found in the star catalogues is no answer: SIMBAD might list a galaxy or a nebula there. So it is SIMBAD's
  // answer, or its failure (the page then says that the catalogue could not be reached), not "nothing catalogued here".
  const stars = fromStarCatalogues(ra, dec, r, aim, glare).then(x => (x.best || x.moved ? x : null));
  if (first?.e) return stars.then(x => { if (!x) throw first.e; return x; }, () => { throw first.e; });
  // SIMBAD is slow: whichever of the two answers first
  return Promise.any([simbad, stars.then(x => x || simbad)]).catch(e => { throw e.errors[0]; });
}

async function fromSimbad(ra, dec, r, aim, glare) {
  const here = `POINT('ICRS', ${ra.toFixed(6)}, ${dec.toFixed(6)})`, away = `DISTANCE(POINT('ICRS', b.ra, b.dec), ${here})`;
  // The sky is crowded: a minute of arc around the centre of the Milky Way holds three thousand
  // catalogued objects. So the catalogue is asked for the nearest ones, and for the bright ones
  // within the pointing tolerance, never for "any".
  const [near, bright, movers] = await Promise.all([
    adql(`SELECT TOP 30 ${COLS}, ${away} AS d ${FROM} WHERE ${cone(ra, dec, (r + 6) / 3600)} ORDER BY d`),
    // Bright objects within reach, without asking the catalogue to sort them: sorted, the same question
    // takes it a quarter of a minute in a crowded field (and "ORDER BY f.K" it does not accept at all).
    aim > 4 || glare ? Promise.all([
      adql(`SELECT TOP 40 ${COLS} ${FROM} WHERE ${cone(ra, dec, (Math.max(aim, glare ? GLARE_MAX : 0) + 6) / 3600)} AND f.K < 3`).catch(() => []),
      adql(`SELECT TOP 60 ${COLS} ${FROM} WHERE ${cone(ra, dec, (Math.max(aim, glare ? 30 : 0) + 6) / 3600)} AND f.K < 8`).catch(() => []),
      adql(`SELECT TOP 60 ${COLS} ${FROM} WHERE ${cone(ra, dec, (Math.min(aim, 40) + 6) / 3600)} AND f.K < 12.5`).catch(() => []),
    ]).then(a => a.flat()) : [],
    adql(`SELECT TOP 40 ${COLS} ${FROM} WHERE ${cone(ra, dec, 0.13)} AND (b.pmra*b.pmra + b.pmdec*b.pmdec) > 40000`).catch(() => []),
  ]);
  return choose([...near, ...bright, ...movers].filter(row => row.ra != null).map(row => shape(row, ra, dec)), ra, dec, r, aim, glare);
}

const GAIA_COLS = ['Source', 'RA_ICRS', 'DE_ICRS', 'pmRA', 'pmDE', 'Plx', 'e_Plx', 'Gmag', 'PGal', 'PQSO'];
const HIP_COLS = ['HIP', 'RArad', 'DErad', 'pmRA', 'pmDE', 'Plx', 'e_Plx', 'Hpmag'];
/** The same question asked of the star catalogues: Hipparcos (positions of 1991.25) and Gaia DR3 (of 2016.0). */
async function fromStarCatalogues(ra, dec, r, aim, glare) {
  const gaia = (radiusArcsec, sortBy, max, extra) => vizier('I/355/gaiadr3', ra, dec, radiusArcsec / 60, GAIA_COLS, sortBy, max, { text: ['Source'], extra });
  const [near, hip, bright, movers, sky] = await Promise.all([
    gaia(r + 6, '_r', 30, '&-out.add=_r'),
    // Hipparcos is sparse (a star in a third of a square degree): all of it within 8′, which also holds its fastest movers
    vizier('I/311/hip2', ra, dec, 8, HIP_COLS, 'Hpmag', 60).catch(() => []),
    aim > 4 || glare ? gaia(Math.max(aim, glare ? GLARE_MAX : 0) + 6, 'Gmag', 60, '&Gmag=%3C13').catch(() => []) : [],
    gaia(0.13 * 3600, 'Gmag', 40, '&PM=%3E200').catch(() => []),
    loadSkyNames().catch(() => null),
  ]);
  const star = (id, x, epoch, mags, src) => {
    const [ra2000, dec2000] = propagate({ ra: x.ra, dec: x.dec, pmra: x.pmra, pmdec: x.pmdec }, epoch, 2000);
    const c = shape({ oid: null, main_id: id, otype: '*', description: 'Star', ra: ra2000, dec: dec2000, pmra: x.pmra, pmdec: x.pmdec,
      plx_value: x.plx, plx_err: x.plxErr }, ra, dec);
    c.mags = mags; c.src = src; c.wiki = [];
    c.gloss = G`A star. The catalogue that describes objects could not be reached just now: its place, motion and distance here come from the ${src} star catalogue.`;
    // one of the brightest stars, by its name: at its place, and about as bright (not a faint star beside it)
    const named = sky?.stars?.find(s => Math.abs(s[3] - (mags.Hp ?? mags.G ?? 99)) < 2 && sep(ra2000, dec2000, s[1], s[2]) < 20);
    if (named) { c.name = named[0]; c.mainId = `* ${named[4]}`; c.wiki = [named[0], ...wikiTitles([c.mainId])]; }
    return c;
  };
  const hips = hip.filter(h => h.RArad != null).map(h => star(`HIP ${h.HIP}`, { ra: h.RArad, dec: h.DErad, pmra: h.pmRA, pmdec: h.pmDE, plx: h.Plx, plxErr: h.e_Plx }, 1991.25, { Hp: h.Hpmag }, 'Hipparcos'));
  const gaias = [...near, ...bright, ...movers].filter(g => g.RA_ICRS != null)
    .map(g => Object.assign(star(`Gaia DR3 ${g.Source}`, { ra: g.RA_ICRS, dec: g.DE_ICRS, pmra: g.pmRA, pmdec: g.pmDE, plx: g.Plx, plxErr: g.e_Plx }, 2016.0, { G: g.Gmag }, 'Gaia DR3'),
      { notStar: g.PGal > 0.5 || g.PQSO > 0.5 }))          // Gaia's own guess from its colours: the heart of a galaxy (M87's), a quasar
    .filter(g => !hips.some(h => sep(g.ra2000, g.dec2000, h.ra2000, h.dec2000) < 2));          // a Hipparcos star is listed once, under its Hipparcos number
  const found = choose([...hips, ...gaias], ra, dec, r, aim, glare), b = found.best;
  // Only what is surely a star is told. Not a point Gaia takes for a galaxy or a quasar, nor one in the middle of a famous
  // galaxy, nebula or cluster (a quarter of its width, at most 2′), where SIMBAD would name that: in the middle of M31,
  // Gaia lists only the points it resolves around the core. A Hipparcos star is a star wherever it is (the Trapezium).
  if (b?.src === 'Gaia DR3' && (b.notStar || sky?.deep?.some(d => sep(ra, dec, d[1], d[2]) < Math.min(d[3] * 15, 120)))) return { best: null, moved: null };
  return found;
}

/** Of the catalogued objects around a spot (each as `shape` gives it), the one meant, or the star that was here in 2000. */
function choose(all, ra, dec, r, aim, glare) {
  // Planets and sub-components share their host's coordinates: prefer the host.
  const minor = c => /^(Pl|Pl\?|ev|err|reg|\?)$/.test(c.otype) ? 1 : 0;
  const seen = new Set(), cands = [], gone = [];
  for (const c of all) {
    const key = c.oid ?? c.mainId;
    if (seen.has(key)) continue;
    seen.add(key);
    if (c.dist <= Math.max(r, reachOf(magOf(c), aim, glare))) cands.push(c);
    else if (c.dist > 15 && sep(ra, dec, c.ra2000, c.dec2000) <= r + 3 && Math.hypot(c.pmra || 0, c.pmdec || 0) >= 100) gone.push(c);
  }
  gone.sort((a, b) => minor(a) - minor(b) || Math.hypot(b.pmra, b.pmdec) - Math.hypot(a.pmra, a.pmdec) || (a.mags.K ?? 99) - (b.mags.K ?? 99));
  const moved = gone[0] || null;
  if (!cands.length) return { best: null, moved };
  const mag = magOf;
  cands.sort((a, b) => minor(a) - minor(b) || a.dist - b.dist || (mag(a) ?? 99) - (mag(b) ?? 99));
  let best = cands[0];
  // Pointed at by hand: the brightest thing within reach of the pointer is what was meant. Distance
  // still counts (a full tolerance away costs as much as 2.5 magnitudes), so that the fainter of two
  // stars can be picked by clicking right on it.
  const cost = c => mag(c) + 2.5 * c.dist / reachOf(mag(c), aim, glare);
  const reach = cands.filter(c => !minor(c) && mag(c) !== null && c.dist <= reachOf(mag(c), aim, glare));
  if (reach.length) best = reach.sort((a, b) => cost(a) - cost(b))[0];
  else if (best.dist > r) best = cands.find(c => c.dist <= r) || best;      // a bright star out of its reach does not stand in for what is here
  best.others = cands.filter(c => c !== best).slice(0, 4).map(c => ({ name: c.name, type: c.type, dist: c.dist }));
  return { best, moved: null };
}

/** Look an object up by name in SIMBAD itself. Used when the name resolvers cannot be reached. */
export async function byName(name) {
  const t = name.trim().replace(/\s+/g, ' '), q = s => s.replace(/'/g, "''");
  const spaced = t.replace(/^(M|NGC|IC|HD|HR|HIP|GJ|LHS|TYC|BD|SAO|UGC|PGC|TOI|WASP|2MASS|WISE|WISEA)\s*(?=[\d+J-])/i, (m, c) => `${c.toUpperCase()} `);
  const ids = [...new Set([t, `NAME ${t}`, spaced, `V* ${t}`, `* ${t}`])];
  const rows = await adql(`SELECT TOP 1 ${COLS} ${FROM} JOIN ident AS i ON i.oidref = b.oid WHERE i.id IN (${ids.map(s => `'${q(s)}'`).join(', ')})`);
  if (!rows.length || rows[0].ra == null) return null;
  const c = shape(rows[0], null, null);
  return { name: c.name, ra2000: c.ra2000, dec2000: c.dec2000, pmra: c.pmra, pmdec: c.pmdec, plx: c.plx, ra: c.ra, dec: c.dec };
}

export async function aliases(oid) {
  try {
    const rows = await adql(`SELECT id FROM ident WHERE oidref = ${+oid}`);
    return rows.map(r => r.id);
  } catch { return []; }
}

/** The everyday name of an object, when SIMBAD knows one ("Kapteyn's Star" rather than "HD 33793"). */
export function commonName(ids) {
  const names = ids.filter(id => /^NAME /.test(id)).map(id => id.slice(5).trim()).filter(n => n.length > 2 && !/^[A-Z0-9 +.-]+$/.test(n));
  if (!names.length) return null;
  names.sort((a, b) => b.length - a.length);
  return names[0].replace(/(^|\s)([a-z])(?=[a-z']{2,})/g, (m, sp, c) => sp + c.toUpperCase());
}

// ---------------------------------------------------------------- Wikipedia
const GREEK = { alf: 'Alpha', bet: 'Beta', gam: 'Gamma', del: 'Delta', eps: 'Epsilon', zet: 'Zeta', eta: 'Eta', tet: 'Theta', iot: 'Iota', kap: 'Kappa', lam: 'Lambda', mu: 'Mu', nu: 'Nu', ksi: 'Xi', omi: 'Omicron', pi: 'Pi', rho: 'Rho', sig: 'Sigma', tau: 'Tau', ups: 'Upsilon', phi: 'Phi', chi: 'Chi', psi: 'Psi', ome: 'Omega' };
const GENITIVE = { And: 'Andromedae', Ant: 'Antliae', Aps: 'Apodis', Aqr: 'Aquarii', Aql: 'Aquilae', Ara: 'Arae', Ari: 'Arietis', Aur: 'Aurigae', Boo: 'Boötis', Cae: 'Caeli', Cam: 'Camelopardalis', Cnc: 'Cancri', CVn: 'Canum Venaticorum', CMa: 'Canis Majoris', CMi: 'Canis Minoris', Cap: 'Capricorni', Car: 'Carinae', Cas: 'Cassiopeiae', Cen: 'Centauri', Cep: 'Cephei', Cet: 'Ceti', Cha: 'Chamaeleontis', Cir: 'Circini', Col: 'Columbae', Com: 'Comae Berenices', CrA: 'Coronae Australis', CrB: 'Coronae Borealis', Crv: 'Corvi', Crt: 'Crateris', Cru: 'Crucis', Cyg: 'Cygni', Del: 'Delphini', Dor: 'Doradus', Dra: 'Draconis', Equ: 'Equulei', Eri: 'Eridani', For: 'Fornacis', Gem: 'Geminorum', Gru: 'Gruis', Her: 'Herculis', Hor: 'Horologii', Hya: 'Hydrae', Hyi: 'Hydri', Ind: 'Indi', Lac: 'Lacertae', Leo: 'Leonis', LMi: 'Leonis Minoris', Lep: 'Leporis', Lib: 'Librae', Lup: 'Lupi', Lyn: 'Lyncis', Lyr: 'Lyrae', Men: 'Mensae', Mic: 'Microscopii', Mon: 'Monocerotis', Mus: 'Muscae', Nor: 'Normae', Oct: 'Octantis', Oph: 'Ophiuchi', Ori: 'Orionis', Pav: 'Pavonis', Peg: 'Pegasi', Per: 'Persei', Phe: 'Phoenicis', Pic: 'Pictoris', Psc: 'Piscium', PsA: 'Piscis Austrini', Pup: 'Puppis', Pyx: 'Pyxidis', Ret: 'Reticuli', Sge: 'Sagittae', Sgr: 'Sagittarii', Sco: 'Scorpii', Scl: 'Sculptoris', Sct: 'Scuti', Ser: 'Serpentis', Sex: 'Sextantis', Tau: 'Tauri', Tel: 'Telescopii', Tri: 'Trianguli', TrA: 'Trianguli Australis', Tuc: 'Tucanae', UMa: 'Ursae Majoris', UMi: 'Ursae Minoris', Vel: 'Velorum', Vir: 'Virginis', Vol: 'Volantis', Vul: 'Vulpeculae' };

/** Turn catalogue identifiers into likely Wikipedia titles, most specific first. */
export function wikiTitles(ids) {
  const out = [];
  const push = t => { t = t.trim(); if (t && !out.includes(t)) out.push(t); };
  for (const id of ids) if (/^NAME /.test(id)) push(id.slice(5).replace(/\b([a-z])/g, (m, c, i) => i === 0 ? c.toUpperCase() : m));
  for (const id of ids) {
    let m = id.match(/^\*\s+(\w+?)(\d*)\s+(\w{3})(?:\s+([A-Z]))?$/);          // Bayer: "* eps Ind B"
    if (m && GENITIVE[m[3]]) {
      const base = GREEK[m[1]] ? `${GREEK[m[1]]}${m[2] ? ' ' + m[2] : ''} ${GENITIVE[m[3]]}` : `${m[1]} ${GENITIVE[m[3]]}`;
      if (m[4]) push(`${base} ${m[4]}`);
      push(base);
    }
    m = id.match(/^V\*\s+(\S+)\s+(\w{3})$/);                                   // variable star: "V* RW Aur"
    if (m && GENITIVE[m[2]]) push(`${m[1]} ${GENITIVE[m[2]]}`);
    m = id.match(/^M\s+(\d+)$/); if (m) push(`Messier ${m[1]}`);
    m = id.match(/^(NGC|IC)\s+(\d+)$/); if (m) push(`${m[1]} ${m[2]}`);
    m = id.match(/^(HD|HR|HIP|GJ|Gl|TOI|Kepler|TRAPPIST|WASP|LHS|Wolf|Ross|Luyten)[- ]?\s*(\S+)$/); if (m) push(`${m[1]} ${m[2]}`);
  }
  return out;
}

const ASTRO = /\b(star|stars|galaxy|galaxies|nebula|dwarf|cluster|quasar|supernova|constellation|planet|pulsar|binary|variable|astronom|light-years|parsec|magnitude|asteroid|asteroids|comet|trojan|centaur)\b/i;

async function wikiSummary(title) {
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`);
  if (!r.ok) return null;
  const js = await r.json();
  if (js.type !== 'standard' || !ASTRO.test(`${js.description || ''} ${js.extract || ''}`)) return null;
  return { title: js.title, extract: js.extract, thumb: js.thumbnail?.source || null, url: js.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(js.title)}`, description: js.description || '' };
}

/** The same article in another language (a card found by wikipedia() or kept with a showcase object), or null if that Wikipedia has none. */
export async function wikipediaIn(lang, card) {
  try {
    const title = decodeURIComponent((card.url || '').split('/wiki/')[1] || card.title).replace(/_/g, ' ');
    const r = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=${lang}&redirects=1&titles=${encodeURIComponent(title)}&format=json&origin=*`);
    const local = Object.values((await r.json()).query?.pages || {})[0]?.langlinks?.[0]?.['*'];
    if (!local) return null;
    const s = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(local.replace(/ /g, '_'))}?redirect=true`);
    if (!s.ok) return null;
    const js = await s.json();
    if (js.type !== 'standard' || !js.extract) return null;
    return { title: js.title, extract: js.extract, thumb: card.thumb || js.thumbnail?.source || null, description: js.description || '', lang,
      url: js.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(js.title)}` };
  } catch { return null; }
}

/** Wikipedia card for an object, or null. Only pages that are clearly about astronomy are accepted. */
export async function wikipedia(titles) {
  for (const t of titles.slice(0, 6)) {
    try { const s = await wikiSummary(t); if (s) return s; } catch { /* next */ }
  }
  return null;
}

// ---------------------------------------------------------------- external tools
/** Links that open the same position in independent tools, so anyone can cross-check. */
export function externalLinks(ra, dec, info) {
  const c = `${ra.toFixed(5)}%20${dec >= 0 ? '%2B' : ''}${dec.toFixed(5)}`, host = simbadHost();
  const links = [];
  if (info?.mainId) links.push({ label: 'SIMBAD', title: G`Catalogue entry: names, type, measurements, references`, url: `${host}/simbad/sim-id?Ident=${encodeURIComponent(info.mainId)}` });
  else links.push({ label: 'SIMBAD', title: G`Everything catalogued within 1 arcminute`, url: `${host}/simbad/sim-coo?Coord=${c}&CooFrame=ICRS&Radius=1&Radius.unit=arcmin` });
  links.push(
    { label: 'WiseView', title: G`Backyard Worlds blink tool: the same spot in 15 years of WISE images`, url: `http://byw.tools/wiseview#ra=${ra.toFixed(5)}&dec=${dec.toFixed(5)}&size=300&band=3&speed=20&zoom=9` },
    { label: 'ESASky', title: G`ESA sky viewer, 2MASS infrared`, url: `https://sky.esa.int/esasky/?target=${c}&hips=2MASS+color+JHK&fov=0.15&cooframe=J2000&sci=true` },
    { label: 'Legacy Survey', title: G`unWISE deep infrared image`, url: `https://www.legacysurvey.org/viewer?ra=${ra.toFixed(5)}&dec=${dec.toFixed(5)}&layer=unwise-neo7&zoom=13` },
    { label: 'VizieR', title: G`Published brightness measurements at every wavelength`, url: `https://vizier.cds.unistra.fr/vizier/sed/?submitSimbad=Photometry&-c=${c}&-c.r=5&-c.u=arcsec` },
  );
  return links;
}

// ---------------------------------------------------------------- plain-language types
const GLOSS = [
  [/^(BD\*|BD\?)$/, G`A brown dwarf: too big to be a planet, too small to shine like a star. It glows faintly in infrared from leftover heat.`],
  [/^Mi\*/, G`A Mira variable: a swollen red giant near the end of its life, pulsing brighter and fainter over months.`],
  [/^(TT\*|Or\*|Y\*O|Y\*\?|Ae\*)/, G`A newborn star, still gathering material from the cloud around it. Dust drifting past makes its light flicker.`],
  [/^BY\*/, G`A cool dwarf star with dark spots. As it spins, the spots turn in and out of view and its brightness changes a little.`],
  [/^PM\*/, G`A star close enough to us that its motion across the sky can be seen within a few years.`],
  [/^(LM\*|dM\*)/, G`A low-mass star: small, cool and dim, the most common kind of star in our galaxy.`],
  [/^(RG\*|AB\*|C\*|S\*|LP\*|sr\*|OH\*)/, G`A giant star late in its life: cool, swollen and very bright in infrared, often changing in brightness.`],
  [/^(RR\*|Ce\*|cC\*|dS\*|bC\*|gD\*|Pu\*|SX\*|WV\*|RV\*)/, G`A pulsating star: it swells and shrinks in a regular rhythm, and its brightness follows.`],
  [/^EB\*/, G`Two stars orbiting each other so that one regularly passes in front of the other and dims the pair.`],
  [/^(SB\*|El\*|\*\*)/, G`Two stars bound together, orbiting each other.`],
  [/^WD\*/, G`A white dwarf: the hot, Earth-sized core left behind when a star like the Sun runs out of fuel.`],
  [/^(Er\*|Fl\*|RS\*|Ro\*)/, G`A magnetically active star whose brightness changes through flares or spots.`],
  [/^(No\*|CV\*|Sy\*)/, G`A pair of stars in which one feeds on the other, with occasional outbursts.`],
  [/^(SN\*|SNR)/, G`The site of an exploded star.`],
  [/^(Em\*|Be\*)/, G`A star surrounded by glowing gas.`],
  [/^(V\*|Ir\*)/, G`A variable star: its brightness changes over time.`],
  [/^(QSO|BLL|Bla)/, G`An active galaxy: the surroundings of a giant black hole at its centre shine across billions of light-years.`],
  [/^(AGN|Sy1|Sy2|SyG|LIN)/, G`A galaxy with an active centre: the gas around the giant black hole in its middle glows.`],          // the Andromeda Galaxy's nucleus too: 'across billions of light-years' is a quasar's
  [/^(G|GiG|GiP|GiC|BiC|IG|PaG|LSB|EmG|SBG|H2G|rG|bCG)$/, G`A galaxy: a distant island of billions of stars.`],
  [/^(ClG|GrG|CGG|SCG|PCG)/, G`A group or cluster of galaxies held together by gravity.`],
  [/^GlC/, G`A globular cluster: hundreds of thousands of ancient stars packed into a ball.`],
  [/^(OpC|Cl\*|As\*|MGr)/, G`A cluster of stars born together from the same cloud.`],
  [/^PN/, G`A planetary nebula: the glowing shell thrown off by a dying Sun-like star.`],
  [/^(HII|RNe|GNe|MoC|DNe|Cld|SFR|ISM|HVC|cor|glb|bub|PoC)/, G`A cloud of gas and dust between the stars, often a place where new stars are forming.`],
  [/^Psr/, G`A pulsar: the dense, spinning remnant of an exploded star.`],
  [/^(Pl|Pl\?)$/, G`A planet orbiting another star.`],
  [/^(IR|NIR|MIR|FIR)$/, G`A source first noticed in infrared light; what it is has not been settled.`],
  [/^(s\*r|s\*y|s\*b|s\?r|s\?y|s\?b|sg\*|s\*)$/, G`A supergiant: a huge, very bright star near the end of a short life.`],          // 28 Nov 2026: Betelgeuse had no sentence
  [/^WR\*/, G`A Wolf-Rayet star: a very hot, massive star blowing off its outer layers in a fierce wind.`],
  [/^MS\*$/, G`A star in the prime of its life, shining by turning hydrogen into helium in its core, as the Sun does.`],
  [/^Ev\*/, G`A giant star late in its life: cool, swollen and very bright in infrared, often changing in brightness.`],
  [/^Ma\*/, G`A massive, hot star: it burns through its fuel fast and will end its life as a supernova.`],
  [/^(XB\*|HXB|LXB)/, G`A pair of stars in which a collapsed star, a neutron star or a black hole, pulls gas from its companion and shines in X-rays.`],
  [/^(X|Rad|UV|gam|cm|mm|smm|mR|gB)$/, G`A source first noticed in X-rays or radio waves; what it is has not been settled.`],
  [/^(HH|out)$/, G`A jet of gas shot out by a newborn star, glowing where it runs into the cloud around it.`],
  [/^BH$/, G`A black hole: so dense that not even light gets out. It is seen by what it does to the gas around it.`],
  [/^(HS\*|HV\*)/, G`An old star from the halo of our galaxy, crossing the disc at high speed.`],
  [/^HB\*/, G`An old star, past its giant phase, now quietly burning helium in its core.`],
  [/^(Pe\*|a2\*)/, G`A star with unusual amounts of some elements, such as silicon or strontium, on its surface.`],
  [/^(pA\*)/, G`A dying star like the Sun: it has thrown off its outer layers and is turning into a white dwarf.`],
  [/^(N\*)/, G`A neutron star: the core left by an exploded star, heavier than the Sun and only as wide as a city.`],
  [/^(BS\*)/, G`A star that looks younger than its neighbours, probably because it took gas from another star or merged with one.`],
  [/^(RC\*)/, G`A giant star that now and then disappears behind its own soot and stays faint for months.`],
  [/^(LeI|LeG|LeQ|gLe)/, G`Light from a far galaxy, bent and magnified by the gravity of something in front of it.`],
  [/^\*$/, G`A star.`],
];
/** One plain sentence for a SIMBAD object type code. */
export function gloss(otype, sptype = '') {
  // Spectral classes T and Y are brown dwarfs, whatever heading the catalogue files them under.
  // Class L straddles the line between the smallest stars and brown dwarfs, so it is described as such.
  const sp = (sptype || '').trim(), pair = /\+\s*[LTY]\d/.test(sp);
  if (/^[LTY]\d/.test(sp) && !/^(BD\*|BD\?)$/.test(otype || '')) {
    if (/[TY]\d/.test(sp)) {
      return pair ? G`A pair of brown dwarfs: objects too big to be planets and too small to shine like stars, orbiting each other.`
        : G`A brown dwarf: too big to be a planet, too small to shine like a star. It glows faintly in infrared from leftover heat.`;
    }
    return pair ? G`A pair of very cool dwarfs on the borderline between the smallest stars and brown dwarfs, brightest in infrared.`
      : G`A very cool dwarf on the borderline between the smallest stars and brown dwarfs, brightest in infrared.`;
  }
  const say = code => GLOSS.find(([re]) => re.test(code))?.[1] || '', code = otype || '', found = say(code);
  if (found || !code.endsWith('?')) return found;
  // a candidate ('RR?', 'LP?'): what it would be, and that this is not settled
  const likely = say({ 'AG?': 'AGN', 'Q?': 'QSO', 'G?': 'G' }[code] || code.replace('?', '*'));
  return likely && `${likely} ${G`This is not certain yet.`}`;
}

// ---------------------------------------------------------------- catalogues for the overlays (VizieR)
// Strasbourg first, then the mirrors CDS names. On 3 December 2026 Strasbourg was still off and the Harvard mirror did not
// answer either (the daily health check failed): the one at IDIA, South Africa, answers with CORS too.
const VIZIER = ['https://vizier.cds.unistra.fr/viz-bin/asu-tsv', 'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv', 'https://vizier.idia.ac.za/viz-bin/asu-tsv'];
let vizBase = null;

/** Rows of a VizieR catalogue around a position, brightest first. Tries CDS, then its mirrors at Harvard and at IDIA.
 *  `text`: columns kept as written (Gaia's source numbers have 19 digits, more than a number holds); `extra`: more of
 *  the query, e.g. a condition on a column ("&Gmag=%3C13") or the distance from the centre ("&-out.add=_r"). */
async function vizier(source, ra, dec, radiusArcmin, cols, sortBy, max = 600, { text = [], extra = '' } = {}) {
  const query = `?-source=${encodeURIComponent(source)}&-c=${ra.toFixed(6)}${dec >= 0 ? '%2B' : ''}${dec.toFixed(6)}&-c.rm=${radiusArcmin.toFixed(2)}`
    + `&-out=${cols.join(',')}${extra}&-out.max=${max}&-sort=${sortBy}`;
  return vizierRows(query, text);
}
/** The rows a VizieR query answers (`query` from "?" on), from CDS or its first mirror that answers. */
async function vizierRows(query, text = []) {
  const order = vizBase ? [vizBase, ...VIZIER.filter(u => u !== vizBase)] : VIZIER;
  let last = new Error('VizieR unreachable');
  for (const base of order) {
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(base + query, { signal: ctl.signal });
      clearTimeout(timer);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const lines = (await r.text()).split('\n'), bar = lines.findIndex(l => /^-+(\t-+)*\s*$/.test(l));
      vizBase = base;
      if (bar < 2) return [];                                  // answered, but nothing there
      const names = lines[bar - 2].split('\t').map(s => s.trim()), rows = [];
      for (let i = bar + 1; i < lines.length && lines[i].trim(); i++) {
        const v = lines[i].split('\t');
        rows.push(Object.fromEntries(names.map((k, j) => [k, v[j] === undefined || v[j].trim() === '' ? null : text.includes(k) ? v[j].trim() : +v[j]])));
      }
      return rows;
    } catch (e) { last = e; }
  }
  throw last;
}

/** The day 2MASS looked at a place (MJD): the date of the brightest 2MASS source within a few arcminutes of it. */
export async function twomassNight(ra, dec, radiusArcmin = 3) {
  const rows = await vizier('II/246/out', ra, dec, radiusArcmin, ['JD', 'Kmag'], 'Kmag', 5);
  const r = rows.find(x => x.JD != null);
  return r ? r.JD - 2400000.5 : null;
}

/** Gaia DR3 stars with their proper motions (positions at 2016.0). */
export async function gaiaStars(ra, dec, radiusArcmin) {
  const rows = await vizier('I/355/gaiadr3', ra, dec, radiusArcmin, ['RA_ICRS', 'DE_ICRS', 'pmRA', 'pmDE', 'Gmag', 'Plx'], 'Gmag');
  return { cat: 'gaia', epoch: 2016.0, sources: rows.filter(r => r.RA_ICRS != null).map(r => ({ ra: r.RA_ICRS, dec: r.DE_ICRS, pmra: r.pmRA, pmdec: r.pmDE, plx: r.Plx, g: r.Gmag ?? 21 })) };
}

/** Infrared sources from WISE: CatWISE2020 where it can be reached, AllWISE otherwise. */
export async function wiseSources(ra, dec, radiusArcmin) {
  try {
    const rows = await vizier('II/365/catwise', ra, dec, radiusArcmin, ['RA_ICRS', 'DE_ICRS', 'W1mproPM', 'W2mproPM', 'pmRA', 'pmDE'], 'W2mproPM');
    if (rows.length) {
      return { cat: 'CatWISE2020', epoch: 2015.4, sources: rows.filter(r => r.RA_ICRS != null).map(r => ({ ra: r.RA_ICRS, dec: r.DE_ICRS,
        pmra: r.pmRA == null ? 0 : r.pmRA * 1000, pmdec: r.pmDE == null ? 0 : r.pmDE * 1000, w1: r.W1mproPM, w2: r.W2mproPM ?? 99 })) };
    }
  } catch { /* fall through to AllWISE */ }
  const rows = await vizier('II/328/allwise', ra, dec, radiusArcmin, ['RAJ2000', 'DEJ2000', 'W1mag', 'W2mag'], 'W2mag');
  // AllWISE motions mix real motion with parallax, so the sources are drawn where they were seen (2010.6).
  return { cat: 'AllWISE', epoch: 2010.6, sources: rows.filter(r => r.RAJ2000 != null).map(r => ({ ra: r.RAJ2000, dec: r.DEJ2000, pmra: 0, pmdec: 0, w1: r.W1mag, w2: r.W2mag ?? 99 })) };
}

// ---------------------------------------------------------------- overlay when VizieR cannot be reached
/** Catalogued stars with measured motion in a field (SIMBAD), shaped like the Gaia overlay. */
export async function fieldStars(ra, dec, radiusArcmin) {
  const rows = await adql(`SELECT TOP 300 b.main_id, b.ra, b.dec, b.pmra, b.pmdec, b.plx_value, f.V, f.G FROM basic AS b LEFT JOIN allfluxes AS f ON f.oidref = b.oid `
    + `WHERE CONTAINS(POINT('ICRS', b.ra, b.dec), CIRCLE('ICRS', ${ra.toFixed(6)}, ${dec.toFixed(6)}, ${(radiusArcmin / 60 + 0.05).toFixed(5)})) = 1 AND b.pmra IS NOT NULL`);
  return { cat: 'simbad', epoch: 2000.0, sources: rows.map(r => ({ id: r.main_id, ra: r.ra, dec: r.dec, pmra: r.pmra, pmdec: r.pmdec, plx: r.plx_value,
    g: r.G ?? r.V ?? (Math.hypot(r.pmra || 0, r.pmdec || 0) > 100 ? 10 : 17) })) };
}

// ---------------------------------------------------------------- names when the name resolvers cannot be reached
// On 19 December 2026 Sesame (CDS) answered at neither of its addresses, and SIMBAD, the search's last resort, was down
// too: whatever name was typed, the search said that it could not reach the catalogue. Then a name is looked up in what
// the site holds itself: the brightest stars and the famous clusters, nebulae and galaxies of data/sky.json, and the
// 2414 named stars of data/birthstars.json (Proxima Centauri, Kapteyn's Star, Tau Ceti, ...); and a catalogue number in
// that catalogue, in VizieR: HIP, HD, Gaia DR3, NGC, IC and Messier (through the NGC 2000.0's names). A star's motion
// and parallax come from Hipparcos or Gaia, so that a nearby star opens where it is today, not where it was in 2000.
const nameKey = s => fold(s).replace(/ /g, '');          // "Barnard’s Star", "barnards star", "BARNARD'S STAR"
let births = null;
const loadBirths = () => (births ||= fetch('data/birthstars.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
  .catch(e => { births = null; throw e; }));

/** The search's answer for a place in the sky: { name, ra2000, dec2000, pmra, pmdec, plx, ra, dec } (ra, dec: today). */
function answer(name, ra2000, dec2000, m) {
  const r = { name, ra2000, dec2000, pmra: m?.pmra ?? null, pmdec: m?.pmdec ?? null, plx: m?.plx ?? null };
  [r.ra, r.dec] = propagate({ ra: ra2000, dec: dec2000, pmra: r.pmra, pmdec: r.pmdec }, 2000, yearNow());
  return r;
}

/** A star's proper motion, parallax and exact place in 2000: the Hipparcos star, or else the Gaia DR3 one, that was at
 *  this place in 2000 (within `within`″) and is about as bright as `v` (Gaia's G of a red dwarf is up to two and a half
 *  magnitudes below its V). The nearest such star, when there are several. */
async function motionOf(ra2000, dec2000, v, within = 6) {
  const was = (x, epoch, m) => {
    const [ra, dec] = propagate(x, epoch, 2000), off = sep(ra2000, dec2000, ra, dec);
    return off < within && (v == null || m == null || Math.abs(m - v) < 3) ? { ra, dec, off } : null;
  };
  const nearest = (list, get) => list.map(x => ({ x, at: get(x) })).filter(c => c.at).sort((a, b) => a.at.off - b.at.off)[0] || null;
  // 3′ holds the fastest star in both: Barnard's moved 91″ from 1991.25 to 2000, and 166″ from 2000 to 2016
  const [hip, gaia] = await Promise.all([
    vizier('I/311/hip2', ra2000, dec2000, 3, HIP_COLS, 'Hpmag', 30).catch(() => []),
    vizier('I/355/gaiadr3', ra2000, dec2000, 3, GAIA_COLS, 'Gmag', 40, { text: ['Source'], extra: v != null ? `&Gmag=%3C${(v + 1).toFixed(1)}` : '' }).catch(() => []),
  ]);
  const h = nearest(hip.filter(h => h.RArad != null && h.pmRA != null), h => was({ ra: h.RArad, dec: h.DErad, pmra: h.pmRA, pmdec: h.pmDE }, 1991.25, h.Hpmag));
  if (h) return { pmra: h.x.pmRA, pmdec: h.x.pmDE, plx: h.x.Plx, ra2000: h.at.ra, dec2000: h.at.dec };
  const g = nearest(gaia.filter(g => g.RA_ICRS != null && g.pmRA != null), g => was({ ra: g.RA_ICRS, dec: g.DE_ICRS, pmra: g.pmRA, pmdec: g.pmDE }, 2016.0, g.Gmag));
  return g ? { pmra: g.x.pmRA, pmdec: g.x.pmDE, plx: g.x.Plx, ra2000: g.at.ra, dec2000: g.at.dec } : null;
}
/** A star from a list: its motion found, and its place from the catalogue that gave the motion when the list's is rough. */
async function starHere(name, ra2000, dec2000, v, within = 6) {
  const m = await motionOf(ra2000, dec2000, v, within).catch(() => null);
  return within > 6 && m ? answer(name, m.ra2000, m.dec2000, m) : answer(name, ra2000, dec2000, m);
}

/**
 * A star or an object by its name or catalogue number, without the name resolvers: null when it is not known here.
 * Throws when a catalogue number was to be looked up and VizieR could not be reached.
 */
export async function byNameHere(text) {
  const key = nameKey(text);
  if (!key) return null;
  const [sky, birth] = await Promise.all([loadSkyNames().catch(() => null), loadBirths().catch(() => null)]);
  // the brightest stars: by their name, their Bayer name as SIMBAD writes it ("alf Ori") or written out ("Alpha Orionis")
  for (const [name, ra, dec, v, id] of sky?.stars || []) {
    if ([name, id, ...wikiTitles([`* ${id}`])].some(n => nameKey(n) === key)) return starHere(name, ra, dec, v);
  }
  for (const [name, ra, dec, , , v, , , also] of birth?.stars || []) {
    if (nameKey(name) === key || (also && nameKey(also) === key)) return starHere(name, ra, dec, v);
  }
  // clusters, nebulae and galaxies: "M31 Andromeda" is found as "M31", "M 31" and "Andromeda"
  for (const [name, ra, dec, , id] of sky?.deep || []) {
    if ([name, id, name.replace(/^M\d+\s+/, '')].some(n => nameKey(n) === key)) return answer(name, ra, dec, null);
  }
  return byNumber(text.trim().replace(/\s+/g, ' '));
}

async function byNumber(t) {
  const pad = (n, w) => String(+n).padStart(w);
  let m = t.match(/^hip ?(\d{1,6})$/i);
  if (m) {
    const [h] = await vizierRows(`?-source=I/311/hip2&HIP=${+m[1]}&-out=${HIP_COLS.join(',')}`);
    if (!h || h.RArad == null) return null;
    const [ra, dec] = propagate({ ra: h.RArad, dec: h.DErad, pmra: h.pmRA, pmdec: h.pmDE }, 1991.25, 2000);
    return answer(`HIP ${+m[1]}`, ra, dec, { pmra: h.pmRA, pmdec: h.pmDE, plx: h.Plx });
  }
  if ((m = t.match(/^gaia(?: ?dr3)? ?(\d{6,20})$/i))) {
    const [g] = await vizierRows(`?-source=I/355/gaiadr3&Source=${m[1]}&-out=${GAIA_COLS.join(',')}`, ['Source']);
    if (!g || g.RA_ICRS == null) return null;
    const [ra, dec] = propagate({ ra: g.RA_ICRS, dec: g.DE_ICRS, pmra: g.pmRA, pmdec: g.pmDE }, 2016.0, 2000);
    return answer(`Gaia DR3 ${m[1]}`, ra, dec, { pmra: g.pmRA, pmdec: g.pmDE, plx: g.Plx });
  }
  if ((m = t.match(/^hd ?(\d{1,6})$/i))) {
    const [h] = await vizierRows(`?-source=III/135A&HD=${+m[1]}&-out=HD,_RAJ2000,_DEJ2000,Vmag`);
    // the Henry Draper Catalogue's places are good to a minute of arc or so: the star is the Hipparcos or Gaia one there
    return h && h._RAJ2000 != null ? starHere(`HD ${+m[1]}`, h._RAJ2000, h._DEJ2000, h.Vmag, 90) : null;
  }
  // The NGC 2000.0 (VII/118) writes its numbers right-aligned: "  224", "I 434", and Messier's as "M  31"
  let ngc = null, name = null;
  if ((m = t.match(/^(?:m|messier) ?(\d{1,3})$/i))) {
    const [n] = await vizierRows(`?-source=VII/118/names&Object=${encodeURIComponent('M' + pad(m[1], 4))}&-out=Object,Name`, ['Object', 'Name']);
    if (!n?.Name) return null;
    ngc = n.Name; name = `M${+m[1]}`;
  } else if ((m = t.match(/^(ngc|ic) ?(\d{1,4})$/i))) {
    ngc = (m[1].toLowerCase() === 'ic' ? 'I ' : '') + m[2]; name = `${m[1].toUpperCase()} ${+m[2]}`;
  }
  if (!ngc) return null;
  const ic = ngc.match(/^I ?(\d+)$/);
  const [o] = await vizierRows(`?-source=VII/118/ngc2000&Name=${encodeURIComponent(ic ? 'I' + pad(ic[1], 4) : pad(ngc, 5))}&-out=Name,_RAJ2000,_DEJ2000`, ['Name']);
  return o && o._RAJ2000 != null ? answer(name, o._RAJ2000, o._DEJ2000, null) : null;
}

// ------------------------------------------------------------ bodies of the solar system
const DWARFS = { 1: 'Ceres', 134340: 'Pluto', 136199: 'Eris', 136108: 'Haumea', 136472: 'Makemake' };
/**
 * The catalogued bodies of the solar system near a place at a moment, nearest first: asteroids, comets, planets.
 * From SkyBoT (IMCCE, Paris Observatory), which works out where each of them was, seen from the centre of the Earth.
 * [] when there is none; throws when the service cannot be reached.
 */
export async function skybot(ra, dec, mjd, radiusArcsec = 60, signal) {
  const u = `https://ssp.imcce.fr/webservices/skybot/api/conesearch.php?-ep=${(mjd + 2400000.5).toFixed(5)}&-ra=${ra.toFixed(5)}&-dec=${dec.toFixed(5)}&-rs=${radiusArcsec}&-mime=json&-output=all&-observer=500&-filter=0&-objFilter=111`;
  const r = await fetch(u, { signal });
  if (r.status === 204) return [];                         // nothing there
  if (!r.ok) throw new Error(`SkyBoT ${r.status}`);
  const text = await r.text();
  if (!text.trim()) return [];
  const js = JSON.parse(text);
  if (!Array.isArray(js)) throw new Error('SkyBoT: unexpected answer');
  const num = v => (v === null || v === undefined || v === '' ? NaN : +v);
  return js.map(o => ({ num: o.Num || null, name: String(o.Name || '').trim(), cls: String(o.Class || ''), v: num(o['VMag (mag)']), d: num(o['d (arcsec)']),
    rate: Math.hypot(num(o['dRA (arcsec/h)']), num(o['dDEC (arcsec/h)'])), dg: num(o['dg (ua)']), dh: num(o['dh (ua)']) })).sort((a, b) => a.d - b.d);
}
/** Where to check a body of the solar system: its number, or its name or designation when it has none. */
export function bodyLinks(id) {
  const q = encodeURIComponent(id);
  return [
    { label: 'NASA/JPL', title: G`Its orbit and what is known about it, in NASA's Small-Body Database`, url: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${q}` },
    { label: 'Minor Planet Center', title: G`Its observations and its orbit at the Minor Planet Center, which keeps the record for the world's observatories`, url: `https://www.minorplanetcenter.net/db_search/show_object?object_id=${q}` },
  ];
}
/** A planet or one of its moons: SkyBoT numbers them too (7 is Uranus, 703 Titania), but those are not the numbers of minor planets. */
export const isMajor = o => /^(planet|satellite)/i.test(o?.cls || '');
// The planets and dwarf planets as each language calls them (Wikipedia's titles; order tr, de, fr, es, pl): Miriade and
// SkyBoT answer in English, and SkyBoT names some moons in French ("Europe" is Europa).
const LOCAL_NAMES = { Mercury: ['Merkür', 'Merkur', 'Mercure', 'Mercurio', 'Merkury'], Venus: ['Venüs', 'Venus', 'Vénus', 'Venus', 'Wenus'], Mars: ['Mars', 'Mars', 'Mars', 'Marte', 'Mars'],
  Jupiter: ['Jüpiter', 'Jupiter', 'Jupiter', 'Júpiter', 'Jowisz'], Saturn: ['Satürn', 'Saturn', 'Saturne', 'Saturno', 'Saturn'], Uranus: ['Uranüs', 'Uranus', 'Uranus', 'Urano', 'Uran'],
  Neptune: ['Neptün', 'Neptun', 'Neptune', 'Neptuno', 'Neptun'], Pluto: ['Plüton', 'Pluto', 'Pluton', 'Plutón', 'Pluton'], Ceres: ['Ceres', 'Ceres', 'Cérès', 'Ceres', 'Ceres'] };
const MOON_EN = { Europe: 'Europa', 'Ganymède': 'Ganymede', Encelade: 'Enceladus', 'Téthys': 'Tethys', 'Dioné': 'Dione', 'Rhéa': 'Rhea', Japet: 'Iapetus', 'Hypérion': 'Hyperion', 'Phœbé': 'Phoebe', 'Phébé': 'Phoebe', 'Néréide': 'Nereid' };
const LI = ['tr', 'de', 'fr', 'es', 'pl'].indexOf(lang);
/** A planet's, a dwarf planet's or a moon's name in the language in use; any other name as it is. */
export const localName = n => { const e = MOON_EN[n] || n; return LI >= 0 && LOCAL_NAMES[e] ? LOCAL_NAMES[e][LI] : e; };
/** The name people know a body by: "Pluto" ("Plüton" in Turkish), "(6747) Ozegahara", "2015 TX457", "Titania". */
export const bodyName = o => localName(DWARFS[o.num] ? DWARFS[o.num] : o.num && !isMajor(o) ? `(${o.num}) ${o.name}` : o.name);
/** What kind of body it is, in plain words, from the class SkyBoT gives ("MB>Outer", "KBO>Resonant>3:2", "NEA>Apollo"…). */
export function bodyKindEn(o) {
  const c = o.cls;
  return DWARFS[o.num] ? 'Dwarf planet' : /^MB/.test(c) ? 'Main-belt asteroid' : /^KBO/.test(c) ? 'Kuiper-belt object' : /^NEA/.test(c) ? 'Near-Earth asteroid'
    : /^Trojan/.test(c) ? 'Jupiter trojan' : /^Centaur/.test(c) ? 'Centaur' : /^Mars-Crosser/.test(c) ? 'Mars-crossing asteroid' : /comet|period/i.test(c) ? 'Comet' : /^satellite/i.test(c) ? 'Moon of a planet' : /planet/i.test(c) ? 'Planet' : 'Asteroid';
}
export const bodyKind = o => G(bodyKindEn(o));
