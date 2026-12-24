// The four information pages in German. The English text is in ../pages.js: keep the two in step.
export default {
  nav: { spherex: 'Was ist SPHEREx?', how: 'So funktioniert es', about: 'Über uns' },
  figure: {
    label: 'Ein Filter, dessen Farbe sich von einem Rand zum anderen ändert; derselbe Stern fällt in jeder Aufnahme auf eine andere Farbe',
    exposure: 'Aufnahme',
    caption: 'Das Teleskop rückt schrittweise über den Himmel, sodass derselbe Stern in jeder Aufnahme auf eine neue Farbe des Filters fällt.',
  },
  sheets: ({ TEAM, figure, team, to }) => ({
    spherex: () => `
    <p class="eyebrow">Die Mission</p>
    <h1>Was ist SPHEREx?</h1>
    <p class="lead">SPHEREx ist ein Weltraumteleskop der NASA, das den gesamten Himmel in 102 Farben des infraroten Lichts fotografiert. Und dann wieder, alle sechs Monate.</p>
    <div class="statgrid">
      <div><b>102</b><span>Farben, von 0,75 bis 5 Mikrometer</span></div>
      <div><b>6 Monate</b><span>für eine Karte des ganzen Himmels</span></div>
      <div><b>2025</b><span>gestartet am 11. März</span></div>
      <div><b>6,15″</b><span>das Himmelsstück, das ein Pixel abdeckt</span></div>
    </div>
    <h2>Warum Infrarot?</h2>
    <p>Infrarot ist Licht mit einer längeren Wellenlänge, als unsere Augen sehen können. Kühle Dinge leuchten darin: Braune Zwerge, Staubwolken, Riesensterne kurz vor dem Ende ihres Lebens. Das Licht sehr ferner Galaxien kommt bis ins Infrarote gedehnt bei uns an. Und Moleküle wie Wasser, Kohlendioxid und Methan absorbieren infrarotes Licht jeweils bei ihren eigenen Wellenlängen, sodass die infraroten Farben eines Objekts verraten, woraus es besteht.</p>
    <h2>102 Farben ohne Filterrad</h2>
    <p>Die meisten Kameras nehmen eine Farbe nach der anderen auf. SPHEREx blickt durch Filter, deren Farbe sich von einem Rand zum anderen gleichmäßig ändert. Während das Teleskop über den Himmel rückt, fällt jeder Stern in jeder Aufnahme auf eine andere Stelle des Filters und wird in einer anderen Farbe aufgezeichnet.</p>
    ${figure}
    <p>Wer genug Aufnahmen eines Sterns sammelt, hat sein ganzes Spektrum. Deshalb sind in ChronosphereX das Voranschreiten in der Zeit und der Aufbau eines Spektrums ein und derselbe Vorgang.</p>
    <h2>Wofür es gebaut wurde</h2>
    <ul>
      <li><b>Der erste Augenblick des Universums.</b> Mit einer dreidimensionalen Karte von mehr als 450 Millionen Galaxien prüft es Vorstellungen davon, was im ersten Moment nach dem Urknall geschah.</li>
      <li><b>Die Geschichte der Galaxien.</b> Es misst das gemeinsame Leuchten aller Galaxien, auch jener, die zu schwach sind, um einzeln gesehen zu werden.</li>
      <li><b>Wasser und die Zutaten des Lebens.</b> Es erfasst gefrorenes Wasser, Kohlendioxid und andere Eise in den Wolken, in denen Sterne und Planeten entstehen.</li>
    </ul>
    <h2>Und was es nebenbei tut</h2>
    <p>Weil SPHEREx immer wieder zu jeder Stelle des Himmels zurückkehrt, zeichnet es auch alles auf, was sich <b>bewegt oder verändert</b>: Asteroiden, Kometen, vorbeiziehende nahe Sterne, Braune Zwerge, Sterne, die pulsieren oder aufflackern. Es fotografiert Hunderte Millionen Sterne und Galaxien, weit mehr, als ein einzelnes Team prüfen kann. Dieses Werkzeug gibt es, damit mehr Menschen hinsehen können.</p>
    <details class="from"><summary>Quellen</summary><p class="fine"><a href="https://www.jpl.nasa.gov/missions/spherex/" target="_blank" rel="noopener">Missionsseite von NASA/JPL</a> · <a href="https://science.nasa.gov/mission/spherex/" target="_blank" rel="noopener">NASA Science</a> · <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener">SPHEREx im Archiv von NASA/IPAC</a></p></details>`,

    how: () => `
    <p class="eyebrow">Unter der Haube</p>
    <h1>So funktioniert es</h1>
    <p class="lead">Sie klicken auf einen Punkt am Himmel. Wenige Sekunden später sehen Sie jedes Bild, das SPHEREx von ihm aufgenommen hat, ausgerichtet, dazu ein paar klare Sätze darüber, was sich bewegt oder verändert hat. Das Spektrum und alle weiteren Messungen sind einen Klick entfernt. Das geschieht dazwischen.</p>
    <ol>
      <li><b>Im Himmelsindex nachschlagen.</b> Ein kompakter Index aller öffentlichen SPHEREx-Aufnahmen, rund 1,6 Millionen, sagt, welche davon in die Nähe Ihrer Stelle gerichtet waren. Der Index wird regelmäßig aus dem Archiv der NASA neu aufgebaut, sodass neue Datenveröffentlichungen erscheinen, ohne dass jemand den Code anfasst.</li>
      <li><b>Nur die Pixel lesen, auf die es ankommt.</b> Eine vollständige Aufnahme ist eine Datei von mehr als 60 Megabyte. Ihr Browser liest ihren Kopf und nur den kleinen Pixelblock um Ihre Stelle, einige Hundert Kilobyte, direkt aus den offenen Daten der NASA in der Cloud.</li>
      <li><b>Die Bilder ausrichten.</b> Jede Aufnahme entstand unter einem anderen Winkel. Jeder Block wird mithilfe der in der Datei gespeicherten Positionsangaben auf ein gemeinsames Raster neu gezeichnet, Norden oben, und das Leuchten des Himmelshintergrunds wird abgezogen.</li>
      <li><b>Die Farbe jedes Pixels bestimmen.</b> Jede Aufnahme zeichnet Ihre Stelle bei einer anderen Wellenlänge auf. Diese Wellenlänge wird aus einer Tabelle in jeder Datei gelesen.</li>
      <li><b>Auf Ihrem Gerät rechnen.</b> Helligkeit, Aufsummieren, Abziehen, Farbbilder, Messungen und Diagramme werden in Ihrem Browser berechnet; deshalb reagiert jedes Bedienelement sofort.</li>
      <li><b>Sagen, was es ist.</b> Der SIMBAD-Katalog wird gefragt, was an dieser Position liegt. Kataloge speichern, wo ein Stern im Jahr 2000 stand; nahe Sterne, die seitdem weitergewandert sind, werden deshalb vor dem Abgleich auf das heutige Datum gebracht.</li>
    </ol>
    <h2>Kein Server, und es funktioniert offline</h2>
    <p>ChronosphereX hat keinen eigenen Server. Die Seite ist ein Satz statischer Dateien; alles andere ist Ihr Browser, der direkt mit den offenen Daten der NASA spricht. Auf unserer Seite gibt es also nichts, was laufen muss, und nichts, was ausfallen kann. Ihr Gerät behält die letzten fünf Orte, die Sie geöffnet haben, und ein Knopf auf der Startseite speichert die ganze Führung für die Nutzung ohne Verbindung.</p>
    <h2>Wie man liest, was man sieht</h2>
    <ul>
      <li><b>Beobachtungen.</b> SPHEREx kehrt zu den meisten Teilen des Himmels etwa alle sechs Monate zurück, und jede Beobachtung dauert einige Tage bis einige Wochen. Ein aufsummiertes Bild pro Beobachtung, nacheinander gezeigt, macht eine kleine Verschiebung leicht sichtbar. Nahe den Polen der Ebene des Sonnensystems schaut es fast bei jedem Umlauf hin; dort werden die Bilder deshalb nach Monaten gruppiert.</li>
      <li><b>Die Verschiebungstabelle.</b> Bei einem bewegten Objekt wird die in jeder Beobachtung gemessene Position mit der Vorhersage des Katalogs verglichen: seine gleichmäßige Bewegung über den Himmel und, bei den nächsten Sternen, die jährliche Parallaxe durch die Bahn der Erde selbst. Die Bewegung wird in jedem Detektor, der das Objekt sieht, getrennt gemessen, und die Detektoren werden miteinander verglichen.</li>
      <li><b>Das Spektrum.</b> Jeder Punkt ist eine Aufnahme: ihre Wellenlänge und wie hell die eingekreiste Stelle war. Die Punkte sind nach Beobachtung gefärbt.</li>
      <li><b>Molekülbänder.</b> Schattierte Streifen zeigen, wo häufige Moleküle Licht absorbieren. Die Tabelle gibt an, wie tief die dort gemessene Senke ist.</li>
      <li><b>Mit den Nachbarn verglichen.</b> Unter der Helligkeitskurve wird die Änderung der eingekreisten Stelle zwischen den Beobachtungen gewöhnlichen Sternen in denselben Bildern gegenübergestellt. Blieben sie konstant und die Stelle nicht, ist die Änderung echt und keine Eigenheit der Kamera. Dasselbe geschieht für ihre Position.</li>
      <li><b>Jeder Stern, geprüft.</b> Unter den Bildern wird jeder klare Stern des Feldes auf Bewegung und auf Helligkeitsänderungen getestet, ohne irgendeinen Katalog zu benutzen. Die wenigen, die auffallen, werden aufgelistet und mit einer Raute markiert. Eine Markierung ist ein Grund hinzusehen, kein Befund.</li>
      <li><b>Jahre.</b> SPHEREx beobachtet den Himmel erst seit anderthalb Jahren: zu kurz, als dass sich die meisten Sterne bewegen. Die Ansicht „Jahre“ nimmt ältere Teleskope hinzu: 2MASS, das jeden Ort in einer Nacht zwischen 1997 und 2001 aufnahm, WISE 2010 und, als NEOWISE, jedes halbe Jahr von 2014 bis 2024. Bei den fünf Testobjekten werden ihre eigenen Aufnahmen auf das Raster der SPHEREx-Bilder gelegt, an jedem anderen Ort die Himmelskarten von 2MASS und AllWISE. Ein Stern aus dem Katalog wird in jedem Bild gefunden und seine Bewegung über die ganze Spanne gemessen: Barnards Stern 10,42 Bogensekunden im Jahr, im Katalog 10,39. Ein Objekt, das nur bei den längsten Wellenlängen erscheint, wie WISE 0855, ist kalt: So werden solche Welten gefunden.</li>
    </ul>
    <h2>Der Himmel über Ihrem Ort</h2>
    <p>„Heute Nacht“, „Der Himmel jener Nacht“ und das zum Himmel gehaltene Telefon werden auf Ihrem Gerät berechnet: Aus Ort, Datum und Uhrzeit ergibt sich, wo Sonne, Mond, Planeten und Sterne stehen. Geladen werden nur die Wolkenvorhersage und die Bahnen der Satelliten. Die Vorhersage kommt in Quadraten von zehn Grad, Ihr genauer Ort wird also nicht gesendet.</p>
    <h2 id="limits">Was es Ihnen nicht sagen kann</h2>
    <ul>
      <li>Eine hier gemessene Bewegung ist die eigene Schätzung dieser Seite aus wenigen Bildern, zum Lernen und Entdecken gedacht. Wo ein Katalog (Gaia, SIMBAD) einen Wert angibt, ist dieser maßgeblich: Die Seite zeigt ihn neben ihrer eigenen Zahl und sagt, wie weit die eigene danebenliegen kann.</li>
      <li>Das ± neben der eigenen Zahl der Seite sagt, wie weit diese Zahl danebenliegen kann. Über die Jahre (2MASS, WISE, SPHEREx) legt die Seite eine Gerade durch den Ort des Sterns in jedem Bild: Das ± ist die Unsicherheit der Steigung dieser Geraden und nie kleiner als die Streuung des Orts in einem einzelnen Bild, verteilt auf die Jahre zwischen dem ersten und dem letzten Bild. Bei den eigenen Beobachtungen von SPHEREx zeigt es, wie gut sich Orte zwischen der ersten und der letzten Beobachtung wiederholen, verteilt auf die Zeit dazwischen, und es ist nie kleiner als der Unterschied zwischen den Detektoren. Es ist eine einfache Schätzung aus der Streuung, keine vollständige Fehleranalyse: Sie kennt nicht jeden Fehler, den ein Bild haben kann.</li>
      <li>Ein SPHEREx-Pixel deckt 6,15 Bogensekunden ab. Selbst der Stern, dessen Ort am Himmel sich am schnellsten ändert, bewegt sich weniger als zwei Pixel pro Jahr; Bewegung ist deshalb ein kleiner Sprung zwischen den Beobachtungen, nie eine Spur.</li>
      <li>Die Messungen verwenden einen einfachen festen Kreis und sind zum Erkunden gedacht, nicht zur Veröffentlichung. Sehr helle Sterne übersteuern den Detektor; bei ihnen wird stattdessen das schwache äußere Leuchten des Sterns gemessen und jeder Detektor an seinen Nachbarn angeschlossen: Die Gesamtform des Spektrums stimmt, sein Niveau und die feinen Einzelheiten sind Näherungen.</li>
      <li>Eine Senke bei der Wellenlänge eines Moleküls ist ein Hinweis, kein Nachweis.</li>
      <li>Positionen wiederholen sich bei gewöhnlichen Sternen auf wenige Zehntel Bogensekunden, aber ein Stern nahe der Übersteuerung der Kamera kann in einer einzelnen Beobachtung um eine Bogensekunde oder mehr abweichen.</li>
      <li>Nichts hier erhebt den Anspruch einer Entdeckung. Etwas, das neu aussieht, ist ein Grund, es in den anderen Werkzeugen zu prüfen, die bei jedem Objekt verlinkt sind.</li>
    </ul>`,

    about: () => `
    <p class="eyebrow">Über uns</p>
    <h1>Gemacht, damit mehr Menschen hinsehen können</h1>
    <p class="lead">ChronosphereX wird vom Team ${TEAM.name} entwickelt. Unsere Animation des galaktischen Zentrums aus SPHEREx-Daten erschien am 25. November 2026 als <a href="https://science.nasa.gov/image-article/apod-2026-november-25-spherex-seeing-through-dust/" target="_blank" rel="noopener">Astronomy Picture of the Day</a> (APOD) der NASA.</p>
    <h2>Was es auf der Seite gibt</h2>
    <ul>
      <li><b><a href="${to('tonight.html')}">Heute Nacht</a>:</b> der Mond, die Planeten und ihre Uhrzeiten, die Wolken der Nacht, Überflüge der Raumstation, die nächsten Sternschnuppennächte und Finsternisse, für Ihren Ort.</li>
      <li><b><a href="${to('./?point=1')}">Das Telefon zum Himmel halten</a>:</b> die Sterne, Sternbilder, Planeten und Satelliten in der Richtung, in die Sie es halten, auf Wunsch mit dem Kamerabild dahinter. Die Uhrzeit lässt sich um bis zu einen Tag vorstellen.</li>
      <li><b><a href="${to('that-night.html')}">Der Himmel jener Nacht</a>:</b> der Himmel über jedem Ort an jedem Datum von 1900 bis 2050. Er lässt sich als Bild, Poster oder kurzer Film speichern.</li>
      <li><b><a href="${to('./')}">Die Karte des ganzen Himmels</a>:</b> jeder Punkt öffnet sich in den 102 Farben von SPHEREx und in Bildern aus 27 Jahren.</li>
      <li><b><a href="${to('games.html')}">Spiele</a>:</b> den Punkt finden, der sich bewegt hat, und am Licht ablesen, woraus ein Objekt besteht.</li>
    </ul>
    <p>Es gibt auch <a href="https://play.google.com/store/apps/details?id=com.chronospherex.app" target="_blank" rel="noopener">eine App für Android</a>. Seite und App sind kostenlos, in sechs Sprachen.</p>
    ${team('Das Team')}
    <h2>Warum wir es gebaut haben</h2>
    <p>Pluto wurde 1930 von einem Menschen gefunden, der zwei Fotografien verglich. Noch heute werden neue Welten auf diese Weise gefunden. Freiwillige haben die meisten der mehr als 5000 Kometen entdeckt, die in Bildern der Raumsonde SOHO gefunden wurden, und rund 3000 Kandidaten für Braune Zwerge in Bildern des NASA-Teleskops WISE. SPHEREx fotografiert nun Hunderte Millionen Objekte, immer wieder: mehr, als irgendeine Gruppe von Fachleuten durchsehen kann.</p>
    <p>Wir wollten ein Werkzeug, mit dem jeder ohne Vorkenntnisse einen Punkt am Himmel wählen und selbst sehen kann, ob sich dort etwas bewegt oder verändert hat, und es dann mit einem Klick an unabhängigen Quellen prüfen kann.</p>
    <p>Planet X, der hypothetische, noch unentdeckte Planet im äußeren Sonnensystem, würde genauso gefunden. Ob SPHEREx ihn sehen kann oder nicht: Jedes unbekannte nahe Objekt würde sich so verraten wie einst Pluto, als ein Punkt, der sich bewegt.</p>
    <h2>Für wen es gedacht ist</h2>
    <ul>
      <li><b>Alle, die neugierig sind.</b> Ohne Konto und ohne Vorkenntnisse: Die Tour dauert zwei Minuten, und jedes Objekt öffnet sich mit ein paar einfachen Sätzen darüber, was die Messungen zeigen.</li>
      <li><b>Lehrkräfte und Lernende.</b> Eine Klasse kann einen wandernden Stern so finden, wie Pluto gefunden wurde, auf echten NASA-Bildern. Die Tour wird auf dem Gerät gespeichert und läuft ohne Verbindung, in sechs Sprachen.</li>
      <li><b>Amateurastronomen und Forschende.</b> Die Messungen jeder Stelle lassen sich als Tabelle (CSV) herunterladen, jede Aufnahme führt zu ihrer Originaldatei im NASA-Archiv, und jede Ansicht lässt sich als Link teilen oder in eine andere Seite einbetten.</li>
    </ul>
    <h2>Woher die Daten kommen</h2>
    <ul>
      <li><b>SPHEREx-Bilder und Karte des ganzen Himmels:</b> NASA/JPL-Caltech, bereitgestellt vom NASA/IPAC Infrared Science Archive (IRSA).</li>
      <li><b>Andere Himmelskarten:</b> 2MASS, WISE und DSS, als HiPS vom CDS erstellt und von IRSA bereitgestellt.</li>
      <li><b>Ältere Bilder desselben Himmels (die Ansicht Jahre):</b> Atlasbilder von 2MASS (1997 bis 2001) sowie Einzelaufnahmen von WISE und NEOWISE (2010 bis 2024), bereitgestellt von IRSA.</li>
      <li><b>Das Zentrum unserer Galaxie und das Herz des Orionnebels, ganz nah, und die Orte, die Roman beobachtet hat:</b> Nancy Grace Roman Space Telescope (NASA, STScI), öffentliche Beobachtungen vom Oktober 2026; die leeren Kerne sehr heller Sterne sind aufgefüllt. <span lang="en">This work is based in part on observations made with the NASA Nancy Grace Roman Space Telescope. Roman is supported by NASA’s Science Mission Directorate. The data were obtained from the Mikulski Archive for Space Telescopes at the Space Telescope Science Institute, which is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5-26555 for Roman. These observations are associated with programs 1054, 1055, 1059, 1083 and 1089.</span> <b>Die Bildpaare berühmter Objekte:</b> vorn die SPHEREx-Karte dieser Seite bei 1,35 µm, dahinter Romans eigene Aufnahmen; das Leuchten des Himmels ist abgezogen, Helligkeit und Farben haben wir eingestellt, fehlerhafte Pixel und die leeren Kerne heller Sterne sind von ihren Rändern her aufgefüllt, sonst ist nichts hinzugefügt. Die Umrisse auf der Karte stammen aus der Beobachtungsliste desselben Archivs und werden jede Woche erneuert.</li>
      <li><b>Kataloge:</b> Gaia DR3, DR4 (ESA/Gaia/DPAC; DR4: CC BY-NC 3.0 IGO), CatWISE2020, SIMBAD (CDS, Straßburg).</li>
      <li><b>Himmelsatlas-Komponente:</b> Aladin Lite (CDS).</li>
      <li><b>Der Himmel, wenn Sie das Telefon hochhalten:</b> Entfernungen der Sterne von Hipparcos (ESA; van Leeuwen 2007), Linien der Sternbilder von d3-celestial (Olaf Frohn), Bilder von Mond, Sonne und Planeten von der NASA, Bahnen der Raumstation, der chinesischen Station und des Hubble-Teleskops von CelesTrak. Die Sternbilder in Trachten und Mustern der Steppe wurden für diese Website mit künstlicher Intelligenz (Nano Banana von Google) nach unseren eigenen Beschreibungen erstellt. Die übrigen beruhen auf Johan Meuris’ Zeichnungen für Stellarium (<a href="https://artlibre.org/licence/lal/en/">Free Art License 1.3</a>), aus denen wir Lichtlinien gemacht haben.</li>
      <li><b>Die Wolken der Nacht:</b> die offene Vorhersage des europäischen Wetterzentrums ECMWF (CC BY 4.0), viermal am Tag neu geholt und für diese Seite bearbeitet.</li>
      <li><b>Lexikonkarten:</b> Wikipedia, mit einem Link zum Artikel gezeigt.</li>
    </ul>
    <h2>Der Code</h2>
    <p>Alle Rechte am Code der Seite vorbehalten: Ohne Erlaubnis des Teams darf er nicht kopiert, weiterverwendet oder anderswo veröffentlicht werden.</p>
    <p>Neue Bilder und kurze Filme gibt es auf Instagram: <a href="${TEAM.instagram}" target="_blank" rel="noopener">@chronospherex_official</a>.</p>
    <h2>Besucherzahlen</h2>
    <p>Wir zählen Besuche mit <a href="https://www.goatcounter.com/" target="_blank" rel="noopener">GoatCounter</a>, um zu wissen, wie viele Menschen kommen und von welchen Seiten. Es setzt keine Cookies und speichert keine IP-Adressen; wir sehen nur Summen: Seiten, Herkunftsseiten, Browser und Länder. Wenn Ihr Werbeblocker es aufhält, ist das in Ordnung.</p>
    <details class="from"><summary>Quellen für die Zahlen oben</summary><p class="fine"><a href="https://svs.gsfc.nasa.gov/14552/" target="_blank" rel="noopener">NASA zum 5000. Kometen von SOHO</a> · <a href="https://www.backyardworlds.org/" target="_blank" rel="noopener">Backyard Worlds: Planet 9</a></p></details>`,
  }),
};
