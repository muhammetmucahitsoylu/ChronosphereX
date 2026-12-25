// The Android app's first opening: a guide that goes through the app's places one by one. The visitor presses each
// place in the bar themselves, and the guide goes on by itself once that is done. The places are pages of their own,
// so the step is kept on the phone (chrono-appguide) and the next page takes it up. js/tabs.js loads this inside the
// app only. It can be left at any step and is found again in the menu (window.__chronoAppGuide).
(function () {
  var KEY = 'chrono-appguide', page = window.__chronoPage, lang = page.lang;
  var ALL = {
    en: { offer: 'Shall we take a quick look around the app? Four short steps.', no: 'Not now', go: 'Start', next: 'Next', leave: 'Leave the guide', end: 'Done', did: 'Done',
      toTonight: ['What is up in the sky tonight? You can see it here.', 'Press “Tonight” below'], tonight: ['The Moon, the planets and the clouds are shown for the town written here. If you are not there, press “Change place” and pick your town.'],
      toPoint: ['Now let’s point the phone at the sky.', 'Press “Point” below'], point: ['Hold the phone up to the sky and turn slowly. When a star comes into the ring, you see its name below.', 'Find two things'],
      toThat: ['What was the sky like on the night you were born? You can look it up here.', 'Press “That night” below'], that: ['Choose the date and the place. You can save that sky as a picture or a poster.'], thatWall: 'Choose the date and the place. You can save that sky as a picture or make it your wallpaper.',
      toSky: ['The last stop is the map of the sky.', 'Press “Map” below'], open: ['The pictures on this map were taken by NASA’s SPHEREx space telescope.', 'Press “Open the map”'], sky: ['Press anywhere and see the pictures taken there over the years.', 'Press a point on the map'], end1: 'That’s it. You can open this guide again from the menu.' },
    tr: { offer: 'Uygulamayı birlikte gezelim mi? Dört kısa adım.', no: 'Şimdi değil', go: 'Başla', next: 'Devam', leave: 'Rehberden çık', end: 'Bitir', did: 'Oldu',
      toTonight: ['Bu gece gökyüzünde ne var? Buradan bakabilirsin.', 'Aşağıdan “Bu gece”ye bas'], tonight: ['Ay, gezegenler ve bulutlar burada yazan şehre göre. O şehirde değilsen “Yeri değiştir”e bas ve kendi şehrini seç.'],
      toPoint: ['Şimdi telefonu gökyüzüne tutalım.', 'Aşağıdan “Göğe tut”a bas'], point: ['Telefonu gökyüzüne kaldır ve yavaşça çevir. Halkanın içine bir yıldız gelince adını altta görürsün.', 'İki yıldız bul'],
      toThat: ['Doğduğun gece gökyüzü nasıldı? Buradan bakabilirsin.', 'Aşağıdan “O gece”ye bas'], that: ['Tarihi ve yeri seç. O gökyüzünü resim ya da poster olarak kaydedebilirsin.'], thatWall: 'Tarihi ve yeri seç. O gökyüzünü resim olarak kaydedebilir ya da duvar kağıdı yapabilirsin.',
      toSky: ['Son durak gökyüzü haritası.', 'Aşağıdan “Harita”ya bas'], open: ['Bu haritadaki görüntüleri NASA’nın SPHEREx uzay teleskobu çekti.', '“Haritayı gez”e bas'], sky: ['İstediğin yere bas, orada yıllar içinde çekilen fotoğrafları gör.', 'Haritada bir yere bas'], end1: 'Bu kadar. Rehbere menüden yine bakabilirsin.' },
    de: { offer: 'Wollen wir uns die App kurz ansehen? Vier kurze Schritte.', no: 'Nicht jetzt', go: 'Starten', next: 'Weiter', leave: 'Rundgang beenden', end: 'Fertig', did: 'Erledigt',
      toTonight: ['Was steht heute Nacht am Himmel? Hier sehen Sie es.', 'Unten „Heute Nacht“ antippen'], tonight: ['Mond, Planeten und Wolken gelten für den Ort, der hier steht. Sind Sie nicht dort, tippen Sie auf „Ort ändern“ und wählen Sie Ihren Ort.'],
      toPoint: ['Jetzt richten wir das Handy zum Himmel.', 'Unten „Ausrichten“ antippen'], point: ['Halten Sie das Handy zum Himmel und drehen Sie sich langsam. Kommt ein Stern in den Ring, sehen Sie unten seinen Namen.', 'Finden Sie zwei Dinge'],
      toThat: ['Wie sah der Himmel in der Nacht Ihrer Geburt aus? Hier können Sie nachsehen.', 'Unten „Jene Nacht“ antippen'], that: ['Wählen Sie Datum und Ort. Diesen Himmel können Sie als Bild oder Poster speichern.'], thatWall: 'Wählen Sie Datum und Ort. Diesen Himmel können Sie als Bild speichern oder als Hintergrund verwenden.',
      toSky: ['Die letzte Station ist die Himmelskarte.', 'Unten „Karte“ antippen'], open: ['Die Bilder dieser Karte hat das NASA-Weltraumteleskop SPHEREx aufgenommen.', '„Karte öffnen“ antippen'], sky: ['Tippen Sie irgendwohin und sehen Sie die Bilder, die dort über die Jahre entstanden.', 'Einen Punkt auf der Karte antippen'], end1: 'Das war’s. Den Rundgang finden Sie jederzeit im Menü.' },
    fr: { offer: 'On fait un petit tour de l’application ? Quatre étapes courtes.', no: 'Pas maintenant', go: 'Commencer', next: 'Suivant', leave: 'Quitter le guide', end: 'Terminer', did: 'C’est fait',
      toTonight: ['Qu’y a-t-il dans le ciel cette nuit ? C’est ici.', 'Touchez « Cette nuit » en bas'], tonight: ['La Lune, les planètes et les nuages sont montrés pour la ville écrite ici. Si vous n’y êtes pas, touchez « Changer de lieu » et choisissez votre ville.'],
      toPoint: ['Maintenant, pointons le téléphone vers le ciel.', 'Touchez « Viser » en bas'], point: ['Levez le téléphone vers le ciel et tournez lentement. Quand une étoile entre dans l’anneau, son nom apparaît en bas.', 'Trouvez deux choses'],
      toThat: ['À quoi ressemblait le ciel la nuit de votre naissance ? Regardez ici.', 'Touchez « Autre nuit » en bas'], that: ['Choisissez la date et le lieu. Vous pouvez enregistrer ce ciel en image ou en affiche.'], thatWall: 'Choisissez la date et le lieu. Vous pouvez enregistrer ce ciel en image ou en faire votre fond d’écran.',
      toSky: ['Dernière étape : la carte du ciel.', 'Touchez « Carte » en bas'], open: ['Les images de cette carte ont été prises par le télescope spatial SPHEREx de la NASA.', 'Touchez « Ouvrir la carte »'], sky: ['Touchez n’importe où et voyez les images prises là au fil des ans.', 'Touchez un point de la carte'], end1: 'Voilà. Vous retrouverez ce guide dans le menu.' },
    pl: { offer: 'Obejrzymy razem aplikację? Cztery krótkie kroki.', no: 'Nie teraz', go: 'Zacznij', next: 'Dalej', leave: 'Wyjdź z przewodnika', end: 'Gotowe', did: 'Zrobione',
      toTonight: ['Co widać na niebie dziś w nocy? Sprawdzisz to tutaj.', 'Naciśnij „Dziś w nocy” na dole'], tonight: ['Księżyc, planety i chmury są pokazane dla miasta, które tu widzisz. Jeśli jesteś gdzie indziej, naciśnij „Zmień miejsce” i wybierz swoje miasto.'],
      toPoint: ['Teraz skierujmy telefon w niebo.', 'Naciśnij „Wskaż” na dole'], point: ['Unieś telefon ku niebu i powoli się obracaj. Gdy gwiazda wejdzie w pierścień, na dole zobaczysz jej nazwę.', 'Znajdź dwie rzeczy'],
      toThat: ['Jak wyglądało niebo w noc twoich narodzin? Sprawdzisz to tutaj.', 'Naciśnij „Tamta noc” na dole'], that: ['Wybierz datę i miejsce. To niebo możesz zapisać jako obraz lub plakat.'], thatWall: 'Wybierz datę i miejsce. To niebo możesz zapisać jako obraz albo ustawić jako tapetę.',
      toSky: ['Ostatni przystanek to mapa nieba.', 'Naciśnij „Mapa” na dole'], open: ['Zdjęcia na tej mapie wykonał kosmiczny teleskop SPHEREx należący do NASA.', 'Naciśnij „Otwórz mapę”'], sky: ['Naciśnij dowolne miejsce i zobacz zdjęcia zrobione tam przez lata.', 'Naciśnij punkt na mapie'], end1: 'To wszystko. Przewodnik znajdziesz w menu.' },
    es: { offer: '¿Damos una vuelta rápida por la aplicación? Cuatro pasos cortos.', no: 'Ahora no', go: 'Empezar', next: 'Siguiente', leave: 'Salir de la guía', end: 'Listo', did: 'Hecho',
      toTonight: ['¿Qué hay en el cielo esta noche? Míralo aquí.', 'Toca “Esta noche” abajo'], tonight: ['La Luna, los planetas y las nubes se muestran para la ciudad escrita aquí. Si no estás allí, toca “Cambiar lugar” y elige tu ciudad.'],
      toPoint: ['Ahora apuntemos el móvil al cielo.', 'Toca “Apuntar” abajo'], point: ['Levanta el móvil hacia el cielo y gira despacio. Cuando una estrella entra en el anillo, ves su nombre abajo.', 'Encuentra dos cosas'],
      toThat: ['¿Cómo era el cielo la noche en que naciste? Míralo aquí.', 'Toca “Otra noche” abajo'], that: ['Elige la fecha y el lugar. Puedes guardar ese cielo como imagen o póster.'], thatWall: 'Elige la fecha y el lugar. Puedes guardar ese cielo como imagen o ponerlo de fondo de pantalla.',
      toSky: ['La última parada es el mapa del cielo.', 'Toca “Mapa” abajo'], open: ['Las imágenes de este mapa las tomó el telescopio espacial SPHEREx de la NASA.', 'Toca “Abrir el mapa”'], sky: ['Toca donde quieras y mira las fotos tomadas allí a lo largo de los años.', 'Toca un punto del mapa'], end1: 'Eso es todo. Puedes volver a ver esta guía desde el menú.' },
  };
  var W = ALL[lang] || ALL.en; if (window.ChronoApp && typeof window.ChronoApp.wallpaperPicture === 'function') W.that = [W.thatWall];
  var $ = function (id) { return document.getElementById(id); };
  var tab = function (p) { return document.querySelector('#placesbar a[data-place="' + p + '"]'); };
  var here = function () { return page.name === 'sky' && document.body.classList.contains('pointing') ? 'point' : page.name; };
  var seen = [], shown = function (e) { return !!e && e.getClientRects().length > 0; };
  var covered = function () { return ['dust', 'depth'].some(function (id) { return shown($(id)); }); };          // a picture over the whole screen: the card waits behind it
  // in: the place where a step stands; go: the place it leads to; ring: what it is about; done: it has been done
  var STEPS = [
    { id: 'toTonight', n: 1, go: 'tonight' }, { id: 'tonight', n: 1, in: 'tonight', ring: function () { return $('movebtn'); } },
    { id: 'toPoint', n: 2, go: 'point' }, { id: 'point', n: 2, in: 'point', top: true, done: function () { var t = $('aimname') && $('aimname').textContent; if (t && seen.indexOf(t) < 0) seen.push(t); return seen.length > 2; } },
    { id: 'toThat', n: 3, go: 'thatnight' }, { id: 'that', n: 3, in: 'thatnight', ring: function () { var d = $('day'); return d && d.parentNode; } },
    { id: 'toSky', n: 4, go: 'sky' }, { id: 'open', n: 4, in: 'sky', top: true, ring: function () { return shown($('waymap')) ? $('waymap') : $('hidewelcome'); }, over: function () { return !shown($('welcome')); }, done: function () { return !shown($('welcome')); } },
    { id: 'sky', n: 4, in: 'sky', top: true, done: function () { return covered() || $('app') && $('app').dataset.panel === 'open'; } },
  ].filter(function (s) { return tab('point') || s.id !== 'toPoint' && s.id !== 'point'; });
  var CH = STEPS.map(function (s) { return s.n; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
  var read = function () { try { return localStorage.getItem(KEY); } catch (e) { return 'done'; } }, keep = function (v) { try { localStorage.setItem(KEY, String(v)); } catch (e) { /* private mode */ } };
  var css = document.createElement('style');
  css.textContent = '#ag{position:fixed;z-index:76;left:10px;right:10px;max-width:520px;margin:0 auto;bottom:calc(var(--tabs,58px) + 14px);box-sizing:border-box;padding:14px 16px 12px;background:#121722;color:#eef2f7;border:1px solid #ff7b39;border-radius:18px;box-shadow:0 14px 44px #000a;font:400 15.5px/1.45 "IBM Plex Sans",system-ui,sans-serif}' +
    '#ag.agtop{bottom:auto;top:calc(var(--sat,0px) + 60px);right:62px;margin:0}#ag .dots{display:flex;gap:6px;margin:0 0 9px}#ag .dots i{width:22px;height:4px;border-radius:2px;background:#33405a}#ag .dots i.on{background:#ff7b39}' +
    '#ag p{margin:0}#ag .do{display:flex;gap:8px;align-items:center;margin-top:9px;font-weight:600;color:#ffb48a}#ag .do svg{flex:none}#ag .do.did{color:#5fe0b0}#ag footer{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}' +
    '#ag button{min-height:44px;border:0;background:none;color:#a8b3c3;font:500 14.5px "IBM Plex Sans",system-ui,sans-serif;padding:0 4px}#ag button.aggo{flex:none;background:#ff7b39;color:#1a0d05;font-weight:600;border-radius:999px;padding:0 22px}' +
    '.agring{position:relative;outline:2.5px solid #ff7b39!important;outline-offset:3px;border-radius:14px!important;animation:agring 1.5s ease-in-out infinite}.placesbar a.agring{outline-offset:-2px;color:#ff7b39!important}@keyframes agring{50%{outline-color:#ff7b3955}}@media (prefers-reduced-motion:reduce){.agring{animation:none}}' +
    'html.typing #ag{display:none}@media (min-width:901px),(orientation:landscape) and (max-height:500px){#ag{display:none}.agring{outline:none!important;animation:none}}';
  document.head.appendChild(css);
  var box = null, ringed = null, at = -1, timer = 0, held = 0, since = 0;
  var HAND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5V5.2a1.7 1.7 0 0 1 3.4 0v5.3l4.9.9a2 2 0 0 1 1.6 2.3l-.7 3.9a4 4 0 0 1-3.9 3.3h-2.1a4 4 0 0 1-3.2-1.6l-3.2-4.4a1.5 1.5 0 0 1 2.3-1.9z"/></svg>', TICK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function unring() { if (ringed) ringed.classList.remove('agring'); ringed = null; }
  function ring(e) { if (e === ringed) return; unring(); if (!shown(e)) return; ringed = e; e.classList.add('agring'); if (!e.closest('#placesbar')) { var r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 290) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  function card(html, top) {
    if (!box) { box = document.createElement('aside'); box.id = 'ag'; box.setAttribute('role', 'region'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    box.className = top ? 'agtop' : ''; box.innerHTML = html;
  }
  function stop(how) { clearInterval(timer); unring(); if (box) box.remove(); box = null; at = -1; keep(how || 'done'); }
  var dots = function (n) { return '<div class="dots" aria-hidden="true">' + CH.map(function (c) { return '<i class="' + (c <= n ? 'on' : '') + '"></i>'; }).join('') + '</div>'; };
  function show(i) {
    if (i >= STEPS.length) { unring(); clearInterval(timer); at = -1; keep('done'); card(dots(9) + '<p>' + W.end1 + '</p><footer><span></span><button type="button" class="aggo">' + W.end + '</button></footer>', here() === 'sky'); box.querySelector('.aggo').onclick = function () { stop(); }; return; }
    var s = STEPS[i];
    if (s.in && here() !== s.in) { i--; while (i > 0 && !STEPS[i].go) i--; s = STEPS[i]; }          // the visitor has gone elsewhere: led back
    if (s.go && here() === s.go || s.over && s.over()) return show(i + 1);
    at = i; held = 0; since = Date.now(); keep(i); if (s.id === 'point') seen = [];
    var w = W[s.id]; card(dots(s.n) + '<p>' + w[0] + '</p>' + (w[1] ? '<p class="do">' + HAND + '<span>' + w[1] + '</span></p>' : '') + '<footer><button type="button" class="agno">' + W.leave + '</button>' + (s.go ? '' : '<button type="button" class="aggo">' + W.next + '</button>') + '</footer>', s.top);
    box.querySelector('.agno').onclick = function () { stop(); }; var go = box.querySelector('.aggo'); if (go) go.onclick = function () { show(at + 1); };
    unring(); clearInterval(timer); timer = setInterval(look, 300); look();
  }
  function look() {
    var s = STEPS[at]; if (!s) return;
    if (s.go ? here() === s.go : here() !== s.in) return show(at);          // arrived, or gone elsewhere
    ring(s.go ? tab(s.go) : s.ring && s.ring());
    if (s.go && Date.now() - since > 8000 && !box.querySelector('.aggo')) {          // the place does not open (the phone's position is not allowed, say): on to the next one
      var b = document.createElement('button'); b.type = 'button'; b.className = 'aggo'; b.textContent = W.next; box.querySelector('footer').appendChild(b);
      b.onclick = function () { var j = at + 1; while (j < STEPS.length && !STEPS[j].go) j++; show(j); };
    }
    if (held || !s.done || !s.done()) return;
    held = 1; var d = box.querySelector('.do'); if (covered()) return after(s); if (d) { d.classList.add('did'); d.innerHTML = TICK + '<span>' + W.did + '</span>'; }
    setTimeout(function () { if (STEPS[at] === s) show(at + 1); }, 1100);
  }
  function after(s) { if (STEPS[at] !== s) return; if (covered()) return void setTimeout(function () { after(s); }, 400); show(at + 1); }          // the picture has been closed: the last word
  function offer() {
    try { localStorage.setItem('chrono-guide-offered', '1'); } catch (e) { /* private mode */ }          // the map's own guide is not offered on top of this one
    card('<p>' + W.offer + '</p><footer><button type="button" class="agno">' + W.no + '</button><button type="button" class="aggo">' + W.go + '</button></footer>');
    box.querySelector('.agno').onclick = function () { stop(); }; box.querySelector('.aggo').onclick = function () { show(0); };
  }
  window.__chronoAppGuide = function () { show(0); };
  var was = read(); if (was === null) { if (page.name !== 'studio') offer(); } else if (was !== 'done' && STEPS[+was]) show(+was);
})();
