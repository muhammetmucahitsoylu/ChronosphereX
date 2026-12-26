// The spectrum on the whole screen (26 Dec 2026): every measurement with its uncertainty, wider or closer as one likes;
// a press on one shows the exposure it was read from and says whether it can be trusted. The table and the two files
// to save stand below. Opened from the spectrum's own plot (js/app.js, openBig), which goes on feeding it while exposures arrive.
import { Plot } from './plot.js';

const W = {
  en: { title: 'Spectrum', close: 'Close', in: 'Closer', out: 'Wider', all: 'Whole spectrum', prev: 'Previous measurement', next: 'Next measurement', table: 'Table', csv: 'Save the table', png: 'Save the picture',
    good: 'Good', faulty: 'Faulty', faultyWhy: 'The processing on board the telescope failed on these pixels, and NASA marked them. The brightness is not to be trusted: it counts neither for the line nor for the results.', common: 'NASA marked most exposures of this star, because it is bright. They agree with one another, so they count.',
    star: 'A star behind it adds light', broken: 'Faulty pixels in the circle', halo: 'Approximate: too bright for the camera', unknown: 'NASA’s marks were not read', checking: 'NASA’s marks are being read…',
    cols: ['Date', 'Wavelength (µm)', 'Brightness', 'Error', 'Detector', 'State'], low: 'The brightness can come out a little lower than in the tool of NASA’s archive (IRSA).', photo: 'The exposure this measurement was read from; the ring is the circle measured', plot: 'Spectrum: brightness by wavelength' },
  tr: { title: 'Spektrum', close: 'Kapat', in: 'Yakınlaş', out: 'Uzaklaş', all: 'Bütün spektrum', prev: 'Önceki ölçüm', next: 'Sonraki ölçüm', table: 'Tablo', csv: 'Tabloyu indir', png: 'Resmi indir',
    good: 'Sağlam', faulty: 'Hatalı', faultyWhy: 'Teleskop bu pikselleri işlerken hata yapmış, NASA da işaretlemiş. Buradaki parlaklığa güvenilmez, o yüzden çizgiye ve sonuçlara katılmadı.', common: 'NASA bu yıldızın çoğu fotoğrafını işaretlemiş, çünkü parlak. Ölçümler birbirini tuttuğu için sayıldı.',
    star: 'Arkasındaki bir yıldızın ışığı karışıyor', broken: 'Dairenin içinde arızalı pikseller var', halo: 'Yaklaşık: kamera için fazla parlak', unknown: 'NASA’nın işaretleri okunamadı', checking: 'NASA’nın işaretleri okunuyor…',
    cols: ['Tarih', 'Dalga boyu (µm)', 'Parlaklık', 'Hata payı', 'Dedektör', 'Durum'], low: 'Parlaklıklar NASA arşivinin (IRSA) kendi aracındakinden biraz düşük çıkabilir.', photo: 'Bu ölçümün çıktığı fotoğraf; halka, ölçülen daire', plot: 'Spektrum: dalga boyuna göre parlaklık' },
  es: { title: 'Espectro', close: 'Cerrar', in: 'Acercar', out: 'Alejar', all: 'Todo el espectro', prev: 'Medida anterior', next: 'Medida siguiente', table: 'Tabla', csv: 'Guardar la tabla', png: 'Guardar la imagen',
    good: 'Buena', faulty: 'Defectuosa', faultyWhy: 'El procesado a bordo del telescopio falló en estos píxeles y la NASA los marcó. Este brillo no es fiable: no cuenta para la línea ni para los resultados.', common: 'La NASA marcó la mayoría de las exposiciones de esta estrella porque es brillante. Concuerdan entre sí, así que cuentan.',
    star: 'Una estrella de fondo suma luz', broken: 'Hay píxeles defectuosos en el círculo', halo: 'Aproximada: demasiado brillante para la cámara', unknown: 'No se leyeron las marcas de la NASA', checking: 'Leyendo las marcas de la NASA…',
    cols: ['Fecha', 'Longitud de onda (µm)', 'Brillo', 'Error', 'Detector', 'Estado'], low: 'El brillo puede salir algo más bajo que en la herramienta del archivo de la NASA (IRSA).', photo: 'La exposición de la que salió esta medida; el anillo es el círculo medido', plot: 'Espectro: brillo según la longitud de onda' },
  de: { title: 'Spektrum', close: 'Schließen', in: 'Näher', out: 'Weiter', all: 'Ganzes Spektrum', prev: 'Vorige Messung', next: 'Nächste Messung', table: 'Tabelle', csv: 'Tabelle speichern', png: 'Bild speichern',
    good: 'In Ordnung', faulty: 'Fehlerhaft', faultyWhy: 'Die Verarbeitung an Bord des Teleskops ist bei diesen Pixeln fehlgeschlagen, und die NASA hat sie markiert. Dieser Helligkeit ist nicht zu trauen: Sie zählt weder für die Linie noch für die Ergebnisse.', common: 'Die NASA hat die meisten Aufnahmen dieses Sterns markiert, weil er hell ist. Sie stimmen miteinander überein und zählen deshalb.',
    star: 'Ein Stern dahinter gibt Licht dazu', broken: 'Fehlerhafte Pixel im Kreis', halo: 'Ungefähr: zu hell für die Kamera', unknown: 'Die Markierungen der NASA wurden nicht gelesen', checking: 'Die Markierungen der NASA werden gelesen…',
    cols: ['Datum', 'Wellenlänge (µm)', 'Helligkeit', 'Fehler', 'Detektor', 'Zustand'], low: 'Die Helligkeit kann etwas niedriger ausfallen als im Werkzeug des NASA-Archivs (IRSA).', photo: 'Die Aufnahme, aus der diese Messung stammt; der Ring ist der gemessene Kreis', plot: 'Spektrum: Helligkeit nach Wellenlänge' },
  fr: { title: 'Spectre', close: 'Fermer', in: 'Plus près', out: 'Plus large', all: 'Tout le spectre', prev: 'Mesure précédente', next: 'Mesure suivante', table: 'Tableau', csv: 'Enregistrer le tableau', png: 'Enregistrer l’image',
    good: 'Bonne', faulty: 'Défectueuse', faultyWhy: 'Le traitement à bord du télescope a échoué sur ces pixels et la NASA les a marqués. Cette luminosité n’est pas fiable : elle ne compte ni pour la courbe ni pour les résultats.', common: 'La NASA a marqué la plupart des poses de cette étoile parce qu’elle est brillante. Elles concordent entre elles, elles comptent donc.',
    star: 'Une étoile derrière ajoute de la lumière', broken: 'Pixels défectueux dans le cercle', halo: 'Approximative : trop brillante pour la caméra', unknown: 'Les marques de la NASA n’ont pas été lues', checking: 'Lecture des marques de la NASA…',
    cols: ['Date', 'Longueur d’onde (µm)', 'Luminosité', 'Erreur', 'Détecteur', 'État'], low: 'La luminosité peut être un peu plus basse que dans l’outil des archives de la NASA (IRSA).', photo: 'La pose d’où vient cette mesure ; l’anneau est le cercle mesuré', plot: 'Spectre : luminosité selon la longueur d’onde' },
  pl: { title: 'Widmo', close: 'Zamknij', in: 'Bliżej', out: 'Szerzej', all: 'Całe widmo', prev: 'Poprzedni pomiar', next: 'Następny pomiar', table: 'Tabela', csv: 'Zapisz tabelę', png: 'Zapisz obraz',
    good: 'Dobry', faulty: 'Błędny', faultyWhy: 'Przetwarzanie na pokładzie teleskopu zawiodło na tych pikselach i NASA je oznaczyła. Tej jasności nie można ufać: nie liczy się ani do linii, ani do wyników.', common: 'NASA oznaczyła większość ekspozycji tej gwiazdy, bo jest jasna. Zgadzają się ze sobą, więc się liczą.',
    star: 'Gwiazda w tle dodaje światła', broken: 'Wadliwe piksele w okręgu', halo: 'Przybliżony: zbyt jasna dla kamery', unknown: 'Nie odczytano oznaczeń NASA', checking: 'Odczytywanie oznaczeń NASA…',
    cols: ['Data', 'Długość fali (µm)', 'Jasność', 'Błąd', 'Detektor', 'Stan'], low: 'Jasność może wyjść nieco niższa niż w narzędziu archiwum NASA (IRSA).', photo: 'Ekspozycja, z której pochodzi ten pomiar; pierścień to mierzony okrąg', plot: 'Widmo: jasność w zależności od długości fali' },
};
const CSS = `
#bigspec { width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: var(--sat, env(safe-area-inset-top, 0px)) var(--sar, env(safe-area-inset-right, 0px)) var(--sab, env(safe-area-inset-bottom, 0px)) var(--sal, env(safe-area-inset-left, 0px)); border: 0; background: var(--bg, #0a0d13); color: var(--ink, #eef2f7); overflow: hidden; }
#bigspec .in { height: 100%; display: grid; grid-template: "head head" auto "plot side" minmax(0, 1fr) "one side" auto "acts acts" auto / minmax(0, 1fr) 0; }
#bigspec .in.tab { grid-template-columns: minmax(0, 1fr) min(560px, 46vw); }
#bigspec header { grid-area: head; display: flex; align-items: center; gap: 12px; padding: 12px 16px 6px 22px; }
#bigspec h2 { flex: 1; min-width: 0; margin: 0; font: 400 27px/1.15 var(--serif); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #bigspec h2 small { font: 400 14px var(--sans); color: var(--ink-2); margin-left: 10px; }
#bigspec:focus { outline: none; } #bigspec button { touch-action: manipulation; } #bigspec :is(button, tr, canvas):focus-visible { outline: 2px solid var(--ember); outline-offset: 2px; }
#bigspec .rnd { flex: none; width: 42px; height: 42px; border: 1px solid var(--line-2); border-radius: 50%; font: 400 21px/1 var(--sans); color: var(--ink); background: var(--surface); } #bigspec .rnd:hover { border-color: var(--ink-2); }
#bigspec .plot { grid-area: plot; position: relative; min-height: 0; margin: 0 16px 0 10px; } #bigspec .plot canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; } #bigspec .plot.closer canvas { cursor: grab; }
#bigspec .zoom3 { display: flex; gap: 6px; margin-right: 10px; } #bigspec .zoom3 svg { width: 18px; height: 18px; display: block; margin: auto; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
#bigspec .one { grid-area: one; display: flex; align-items: center; gap: 18px; margin: 8px 16px 0; padding: 12px 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); }
#bigspec .one canvas { flex: none; width: 132px; height: 132px; border-radius: 10px; image-rendering: pixelated; }
#bigspec .said { flex: 1; min-width: 0; } #bigspec .said b.v { display: block; font: 400 27px/1.15 var(--serif); } #bigspec .said p { margin: 4px 0 0; font-size: 14px; line-height: 1.45; color: var(--ink-2); max-width: 74ch; }
#bigspec .st { color: var(--mint); } #bigspec .st.bad { color: #ff8a7f; } #bigspec .st.q { color: var(--ink-3); }
#bigspec .step { display: flex; gap: 8px; }
#bigspec .acts { grid-area: acts; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 16px 14px; } #bigspec .acts .legend { margin: 0 auto 0 8px; }
#bigspec .acts .ghost { display: inline-flex; align-items: center; font-size: 14.5px; } #bigspec .acts .ghost[aria-pressed=true] { border-color: var(--ember); background: var(--surface-2); }
#bigspec .side { grid-area: side; min-width: 0; overflow: auto; overscroll-behavior: contain; margin: 0 16px 0 0; border: 1px solid var(--line); border-radius: 16px; }
#bigspec .side p { position: sticky; bottom: 0; background: var(--surface-2); margin: 0; padding: 8px 14px; font-size: 13px; color: var(--ink-2); }
#bigspec table { width: 100%; border-collapse: collapse; font: 400 13px var(--mono); } #bigspec th { position: sticky; top: 0; z-index: 1; background: var(--surface-2); font: 500 12px/1.25 var(--sans); color: var(--ink-2); }
#bigspec :is(th, td) { padding: 8px 8px; text-align: right; white-space: nowrap; border-bottom: 1px solid var(--line); } #bigspec th { white-space: normal; } #bigspec :is(th, td):first-child { text-align: left; padding-left: 14px; } #bigspec :is(th, td):last-child { text-align: left; font-family: var(--sans); padding-right: 14px; }
#bigspec tbody tr { cursor: pointer; } #bigspec tbody tr:hover { background: var(--surface); } #bigspec tbody tr[aria-selected=true] { background: #ff7b3926; } #bigspec tr.bad td { color: var(--ink-3); } #bigspec tr.bad td:last-child { color: #ff8a7f; }
@media (max-width: 760px) {
  #bigspec .in, #bigspec .in.tab { grid-template: "head" auto "plot" minmax(0, 1fr) "one" auto "acts" auto / minmax(0, 1fr); } #bigspec .in.tab { grid-template: "head" auto "plot" minmax(0, .8fr) "one" auto "side" minmax(0, 1fr) "acts" auto / minmax(0, 1fr); }
  #bigspec header { padding: 8px 10px 4px 16px; } #bigspec h2 { font-size: 20px; } #bigspec .rnd { width: 38px; height: 38px; } #bigspec .zoom3 { gap: 4px; margin-right: 2px; } #bigspec header { gap: 6px; } #bigspec h2 small { display: none; } #bigspec .plot { margin: 0 6px 0 2px; }
  #bigspec .one { margin: 6px 10px 0; padding: 9px; gap: 11px; } #bigspec .one canvas { width: 92px; height: 92px; } #bigspec .said b.v { font-size: 20px; } #bigspec .said p { font-size: 13px; line-height: 1.35; margin-top: 2px; } #bigspec .step { flex-direction: column; }
  #bigspec .side { margin: 6px 10px 0; } #bigspec table { font-size: 11.5px; } #bigspec th { font-size: 11px; } #bigspec :is(th, td) { padding: 9px 4px; } #bigspec td:last-child { white-space: normal; } #bigspec :is(th, td):first-child { padding-left: 10px; }
  #bigspec .acts { padding: 8px 10px 12px; gap: 8px; } #bigspec .acts .legend { order: -1; flex-basis: 100%; margin: 0; } #bigspec .acts .ghost { flex: 1 1 0; justify-content: center; padding: 6px 8px; font-size: 13.5px; min-height: 44px; } #bigspec .acts .ghost.ic::before { margin-right: .35em; }
}
@media (max-height: 520px) and (min-width: 561px) { #bigspec header { padding-top: 4px; padding-bottom: 0; } #bigspec .in, #bigspec .in.tab { grid-template: "head head" auto "plot one" minmax(0, 1fr) "acts acts" auto / minmax(0, 1fr) 270px; } #bigspec .in.tab { grid-template: "head head" auto "one side" minmax(0, 1fr) "acts acts" auto / minmax(0, 1fr) 58vw; } #bigspec .in.tab .plot { display: none; } #bigspec .in.tab .one { margin-left: 12px; }
  #bigspec .one { flex-wrap: wrap; align-content: start; overflow: auto; margin: 0 12px 0 0; } #bigspec .one { gap: 10px; } #bigspec .one canvas { width: 104px; height: 104px; } #bigspec .step { flex-direction: row; margin-left: auto; } #bigspec .said { order: 3; flex: 1 0 100%; } #bigspec .acts { padding: 4px 12px 6px; } }`;
const FULL = [0.7, 5.1], CLOSEST = 0.12;          // microns

/**
 * `api`: { now() → { pts, opt, name, grid, pos(mjd), legend, own, waiting(measurement) }, the measurements as the panel's plot has
 * them; fx, date: how numbers and dates are written; csv(), save(blob), closed() }. `src`: the measurement pressed.
 */
export function open(lang, api, src = null) {
  const T = W[lang] || W.en, fx = api.fx;
  if (!document.getElementById('bigspeccss')) { const s = document.createElement('style'); s.id = 'bigspeccss'; s.textContent = CSS; document.head.append(s); }
  const box = document.createElement('dialog'); box.id = 'bigspec'; box.setAttribute('aria-labelledby', 'bigspecname');
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, rnd = (k, label, inner) => `<button type="button" class="rnd" data-k="${k}" aria-label="${label}" title="${label}">${inner}</button>`;
  box.innerHTML = `<div class="in"><header><h2 id="bigspecname"></h2><div class="zoom3">${rnd('out', T.out, svg('M6 12h12'))}${rnd('in', T.in, svg('M6 12h12M12 6v12'))}${rnd('all', T.all, svg('M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4'))}</div>${rnd('close', T.close, '×')}</header>
    <div class="plot"><canvas role="img" aria-label="${T.plot}"></canvas><div class="tip" hidden></div></div>
    <div class="one"><canvas width="264" height="264" role="img" aria-label="${T.photo}" title="${T.photo}"></canvas><div class="said" aria-live="polite"></div><div class="step">${rnd('prev', T.prev, '‹')}${rnd('next', T.next, '›')}</div></div>
    <div class="side" hidden></div>
    <div class="acts"><button type="button" class="ghost" data-k="table" aria-pressed="false">${T.table}</button><button type="button" class="ghost ic ic-csv" data-k="csv">${T.csv}</button><button type="button" class="ghost ic ic-saveimg" data-k="png">${T.png}</button><div class="legend"></div></div></div>`;
  document.body.append(box); box.tabIndex = -1; box.showModal(); box.focus();          // no button looks chosen when it opens
  const q = s => box.querySelector(s), cv = q('.plot canvas'), plot = new Plot(cv, q('.tip'));
  let D = api.now(), view = [...FULL], pick = null, dragged = false;

  const same = (a, b) => a && b && a.frame === b.frame;
  const state = p => (p.faulty ? ['bad', T.faulty] : p.spoiled ? ['bad', p.spoiled === 'star' ? T.star : T.broken] : p.halo ? ['q', T.halo] : p.faulty === false || D.own ? ['', T.good] : ['q', D.waiting(p) ? T.checking : T.unknown]);
  const unit = () => (/\(([^)]*)\)/.exec(D.opt.ylabel || '') || [])[1] || '';
  const list = () => [...D.pts].sort((a, b) => a.x - b.x);
  /** The scale up the side: what can be trusted in view fits; the rest stands as an arrow on the edge. */
  function reach() {
    if (D.opt.logY) return D.opt.ylim;
    const inside = x => x >= view[0] && x <= view[1], line = (D.opt.lines || []).flatMap(l => l.xy).filter(p => inside(p[0]) && p[1] === p[1]).map(p => p[1]);
    const cap = line.length ? 1.7 * Math.max(...line) : Infinity, v = D.pts.filter(p => inside(p.x) && !p.src.faulty && !p.src.spoiled && p.y <= cap).map(p => p.y).concat(line);
    if (!v.length) return D.opt.ylim;
    const lo = Math.min(0, ...v), hi = Math.max(...v), pad = (hi - lo || 1) * 0.07;
    return [view[1] - view[0] > 4 ? lo - pad / 2 : Math.max(lo - pad / 2, Math.min(...v) - pad), hi + 1.6 * pad];
  }
  const drawn = () => {
    const few = (view[1] - view[0]) < 1.6;
    plot.set(D.pts.map(p => ({ ...p, faint: false, big: same(p.src, pick) })), { ...D.opt, onPress: null, onPick: p => { if (!dragged) choose(p.src); }, xlim: view, ylim: reach(), edges: true, errors: true, shade: (D.opt.shade || []).filter(s => s.label && s.x1 > view[0] && s.x0 < view[1]).map(s => ({ ...s, row: few ? 0 : s.row })) });
    q('.plot').classList.toggle('closer', view[1] - view[0] < 4.3);
  };
  function photo(p) {
    const c = q('.one canvas'), x = c.getContext('2d'), n = D.grid?.n, at = p && D.pos(p.mjd), img = p?.frame.data;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); if (!img || !at) return;
    const half = Math.min(18, n / 2), side = 2 * half, k = c.width / side, x0 = at[0] - half, y0 = at[1] - half, sig = p.frame.sig;
    let top = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const v = img[(Math.round(at[1]) + j) * n + Math.round(at[0]) + i]; if (v > top) top = v; }
    const lo = -2 * sig, soft = 3 * sig, span = Math.asinh((Math.max(top, 8 * sig) - lo) / soft);
    for (let j = Math.floor(y0); j <= y0 + side; j++) for (let i = Math.floor(x0); i <= x0 + side; i++) {
      const v = i >= 0 && j >= 0 && i < n && j < n ? img[j * n + i] : NaN, t = v === v ? Math.min(1, Math.max(0, Math.asinh((v - lo) / soft) / span)) * 255 : 0;
      x.fillStyle = v === v ? `rgb(${t},${t},${t})` : '#3a1518'; x.fillRect(Math.floor((i - .5 - x0) * k), Math.floor(c.height - (j + .5 - y0) * k), Math.ceil(k) + 1, Math.ceil(k) + 1);          // north up
    }
    x.strokeStyle = p.faulty || p.spoiled ? '#ff6b5e' : '#5fe0b0'; x.lineWidth = 3; x.beginPath(); x.arc(c.width / 2, c.height / 2, 9.2 / D.grid.scale * k, 0, 7); x.stroke();
  }
  function say() {
    const p = pick && D.pts.find(r => same(r.src, pick)); photo(p?.src);
    if (!p) { q('.said').innerHTML = ''; return; }
    const [cls, word] = state(p.src), u = unit(), d = Math.abs(p.y) >= 100 ? 0 : 2;
    q('.said').innerHTML = `<b class="v">${u ? `${p.src.halo ? '≈ ' : ''}${fx(p.y, d)}${p.src.halo ? '' : ` ± ${fx(p.err, d)}`} ${u}` : `×${fx(p.y, 2)}`}</b><p>${fx(p.x, 3)} µm · ${api.date(p.src.mjd)} · D${p.src.det} · <span class="st ${cls}">${word}</span></p>${p.src.faulty ? `<p>${T.faultyWhy}</p>` : p.src.common ? `<p>${T.common}</p>` : ''}`;
  }
  function table() {
    const side = q('.side'); if (side.hidden) return;
    const at = side.scrollTop, u = unit();
    side.innerHTML = `<table><thead><tr>${T.cols.map((c, i) => `<th scope="col">${c}${i === 2 && u ? ` (${u})` : ''}</th>`).join('')}</tr></thead><tbody>${list().map(p => {
      const [cls, word] = state(p.src); return `<tr tabindex="0" class="${cls}" data-i="${D.pts.indexOf(p)}" aria-selected="${same(p.src, pick)}"><td>${api.date(p.src.mjd)}</td><td>${fx(p.x, 3)}</td><td>${fx(p.y, 2)}</td><td>${fx(p.err, 2)}</td><td>D${p.src.det}</td><td>${word.split(/\s*:/)[0]}</td></tr>`; }).join('')}</tbody></table><p>${T.low}</p>`;
    side.scrollTop = at;
  }
  /** `show`: bring its row into view, and the plot to it when it lies outside. */
  function choose(s, show = true) {
    pick = s; const p = D.pts.find(r => same(r.src, s));
    if (p && (p.x < view[0] || p.x > view[1])) { const w = view[1] - view[0]; look(p.x - w / 2, p.x + w / 2); } else drawn();
    say(); for (const r of box.querySelectorAll('tbody tr')) { const on = same(D.pts[+r.dataset.i]?.src, pick); r.setAttribute('aria-selected', String(on)); if (on && show) r.scrollIntoView({ block: 'nearest' }); }
  }
  function look(a, b) {
    const w = Math.min(FULL[1] - FULL[0], Math.max(CLOSEST, b - a)); a = (a + b) / 2 - w / 2;
    a = Math.min(FULL[1] - w, Math.max(FULL[0], a)); view = [a, a + w]; drawn();
  }
  const zoomAt = (x, k) => { const t = (x - view[0]) / (view[1] - view[0]), w = Math.min(FULL[1] - FULL[0], Math.max(CLOSEST, (view[1] - view[0]) * k)); look(x - t * w, x - t * w + w); };
  const step = d => { const l = list(), i = l.findIndex(p => same(p.src, pick)); const p = l[(i + d + l.length) % l.length]; if (p) choose(p.src); };
  function picture() {
    const W0 = 1200, H0 = 700, k = 2, top = 74, foot = 40, all = document.createElement('canvas'), sub = document.createElement('canvas'); all.width = W0 * k; all.height = H0 * k;
    const was = plot.pts; plot.pts = was.map(p => ({ ...p, big: false })); plot.draw({ cv: sub, W: W0 - 40, H: H0 - top - foot, dpr: k }); plot.pts = was; plot.draw();
    const x = all.getContext('2d'); x.scale(k, k); x.fillStyle = '#0a0d13'; x.fillRect(0, 0, W0, H0);
    x.drawImage(sub, 20, top, W0 - 40, H0 - top - foot); x.fillStyle = '#eef2f7'; x.font = '400 34px "Instrument Serif", Georgia, serif'; x.fillText(`${D.name} · ${T.title}`, 32, 48, W0 - 64);
    x.font = '400 15px "IBM Plex Sans", system-ui, sans-serif'; x.fillStyle = '#a8b3c3'; x.fillText('NASA/JPL-Caltech SPHEREx', 32, H0 - 14); 
    let at = W0 - 32; x.font = '400 14px "IBM Plex Sans", system-ui, sans-serif';          // which colour is which visit, from the right
    for (const el of [...box.querySelectorAll('.legend span')].reverse()) {
      const t = el.textContent.trim(), c = getComputedStyle(el.querySelector('i')), hollow = el.querySelector('i').classList.contains('hollow'); at -= x.measureText(t).width; x.fillStyle = '#a8b3c3'; x.fillText(t, at, 66);
      x.beginPath(); x.arc(at - 11, 61, hollow ? 3.6 : 4.2, 0, 7); if (hollow) { x.strokeStyle = '#a8b3c3'; x.lineWidth = 1.3; x.stroke(); } else { x.fillStyle = c.backgroundColor; x.fill(); } at -= 34;
    }
    x.font = '400 15px "IBM Plex Sans", system-ui, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#ff7b39'; x.fillText('chronospherex.com', W0 - 32, H0 - 14);
    all.toBlob(b => b && api.save(b), 'image/png');
  }
  function refresh() {
    D = api.now(); if (!D.pts.length) return box.close();
    q('h2').replaceChildren(D.name, Object.assign(document.createElement('small'), { textContent: T.title }));
    if (!pick || !D.pts.some(p => same(p.src, pick))) pick = D.pts.filter(p => !p.src.faulty && !p.src.spoiled && p.y <= reach()[1]).reduce((a, b) => (!a || b.y > a.y ? b : a), null)?.src || D.pts[0].src;
    q('.legend').innerHTML = D.legend;
    drawn(); say(); table();
  }
  // ---- fingers, mouse, wheel, keys
  const downs = new Map(); let from = null;
  const lamAt = clientX => { const r = cv.getBoundingClientRect(); return view[0] + (clientX - r.left - 52) / (r.width - 62) * (view[1] - view[0]); };          // the plot's own margins (plot.js)
  const start = () => { const xs = [...downs.values()]; from = { view: [...view], xs, lams: xs.map(lamAt) }; };
  cv.addEventListener('pointerdown', e => { if (!downs.size) dragged = false; downs.set(e.pointerId, e.clientX); try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ } start(); });
  cv.addEventListener('pointermove', e => {
    if (!downs.has(e.pointerId)) return; downs.set(e.pointerId, e.clientX);
    const xs = [...downs.values()], r = cv.getBoundingClientRect(), pw = r.width - 62;
    if (xs.length === 1) {
      if (!dragged && Math.abs(xs[0] - from.xs[0]) < 6) return;
      dragged = true; const d = (xs[0] - from.xs[0]) / pw * (from.view[1] - from.view[0]); look(from.view[0] - d, from.view[1] - d);
    } else {
      dragged = true; const [a, b] = xs, gap = b - a || 1, w = Math.min(4.4, Math.max(CLOSEST, Math.abs((from.lams[1] - from.lams[0]) / gap * pw)));          // what was under each finger stays under it
      const lo = from.lams[0] - (a - r.left - 52) / pw * w; look(lo, lo + w);
    }
    q('.tip').hidden = true;
  });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { downs.delete(e.pointerId); if (downs.size) start(); });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(lamAt(e.clientX), Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false });
  cv.addEventListener('dblclick', () => look(...FULL));
  box.addEventListener('keydown', e => {
    e.stopPropagation();          // the panel's own keys (play, step) stay out of it
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === '+' || e.key === '=') zoomAt((view[0] + view[1]) / 2, 0.6); else if (e.key === '-') zoomAt((view[0] + view[1]) / 2, 1 / 0.6); else if (e.key === '0') look(...FULL);
    else if (e.key === 'Enter' && e.target.dataset?.i) choose(D.pts[+e.target.dataset.i].src, false);
  });
  box.addEventListener('click', e => {
    const row = e.target.closest('tbody tr'); if (row) return choose(D.pts[+row.dataset.i].src, false);
    const k = e.target.closest('[data-k]')?.dataset.k, mid = (view[0] + view[1]) / 2, at = pick && D.pts.find(p => same(p.src, pick))?.x, near = at >= view[0] && at <= view[1] ? at : mid;
    if (k === 'close') box.close(); else if (k === 'in') zoomAt(near, 0.5); else if (k === 'out') zoomAt(near, 2); else if (k === 'all') look(...FULL);
    else if (k === 'prev') step(-1); else if (k === 'next') step(1); else if (k === 'csv') api.csv(); else if (k === 'png') picture();
    else if (k === 'table') { const side = q('.side'); side.hidden = !side.hidden; q('.in').classList.toggle('tab', !side.hidden); e.target.closest('button').setAttribute('aria-pressed', String(!side.hidden)); table(); box.querySelector('tbody tr[aria-selected=true]')?.scrollIntoView({ block: 'center' }); }
  });
  box.addEventListener('close', () => { box.remove(); api.closed(); });
  pick = src; refresh();
  return { refresh, close: () => box.close() };
}
