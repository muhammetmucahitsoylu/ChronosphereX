// The four information pages in French. The English text is in ../pages.js: keep the two in step.
export default {
  nav: { spherex: 'Qu’est-ce que SPHEREx ?', how: 'Comment ça marche', about: 'À propos' },
  figure: {
    label: 'Un filtre dont la couleur change d’un bord à l’autre ; la même étoile tombe sur une couleur différente à chaque pose',
    exposure: 'pose',
    caption: 'Le télescope avance pas à pas sur le ciel : la même étoile tombe donc sur une nouvelle couleur du filtre à chaque pose.',
  },
  sheets: ({ TEAM, figure, team, to }) => ({
    spherex: () => `
    <p class="eyebrow">La mission</p>
    <h1>Qu’est-ce que SPHEREx ?</h1>
    <p class="lead">SPHEREx est un télescope spatial de la NASA qui photographie le ciel entier dans 102 couleurs de lumière infrarouge. Puis il recommence, tous les six mois.</p>
    <div class="statgrid">
      <div><b>102</b><span>couleurs, de 0,75 à 5 microns</span></div>
      <div><b>6 mois</b><span>pour cartographier tout le ciel une fois</span></div>
      <div><b>2025</b><span>lancé le 11 mars</span></div>
      <div><b>6,15″</b><span>la portion de ciel que couvre un pixel</span></div>
    </div>
    <h2>Pourquoi l’infrarouge ?</h2>
    <p>L’infrarouge est une lumière de longueur d’onde plus grande que celle que voient nos yeux. Les objets froids y brillent : naines brunes, nuages de poussière, étoiles géantes proches de la fin de leur vie. La lumière des galaxies très lointaines nous arrive étirée jusque dans l’infrarouge. Et des molécules comme l’eau, le dioxyde de carbone et le méthane absorbent chacune la lumière infrarouge à leurs propres longueurs d’onde : les couleurs infrarouges d’un objet révèlent donc de quoi il est fait.</p>
    <h2>102 couleurs sans roue à filtres</h2>
    <p>La plupart des caméras prennent une couleur à la fois. SPHEREx regarde à travers des filtres dont la couleur change progressivement d’un bord à l’autre. À mesure que le télescope avance sur le ciel, chaque étoile tombe sur une partie différente du filtre à chaque pose et est enregistrée dans une couleur différente.</p>
    ${figure}
    <p>Rassemblez assez de poses d’une étoile et vous avez son spectre entier. C’est pourquoi, dans ChronosphereX, avancer dans le temps et construire un spectre sont un seul et même geste.</p>
    <h2>Pour quoi il a été construit</h2>
    <ul>
      <li><b>Le premier instant de l’Univers.</b> En cartographiant plus de 450 millions de galaxies en trois dimensions, il met à l’épreuve les idées sur ce qui s’est passé au premier moment après le Big Bang.</li>
      <li><b>L’histoire des galaxies.</b> Il mesure la lueur cumulée de toutes les galaxies, y compris celles qui sont trop faibles pour être vues une à une.</li>
      <li><b>L’eau et les ingrédients de la vie.</b> Il recense la glace d’eau, de dioxyde de carbone et d’autres glaces dans les nuages où se forment les étoiles et les planètes.</li>
    </ul>
    <h2>Et ce qu’il fait au passage</h2>
    <p>Comme SPHEREx revient sans cesse sur chaque point du ciel, il enregistre aussi tout ce qui <b>bouge ou change</b> : astéroïdes, comètes, étoiles proches qui défilent, naines brunes, étoiles qui pulsent ou qui ont des éruptions. Il photographie des centaines de millions d’étoiles et de galaxies, bien plus qu’une seule équipe ne peut en vérifier. Cet outil existe pour que davantage de gens puissent regarder.</p>
    <details class="from"><summary>Sources </summary><p class="fine"><a href="https://www.jpl.nasa.gov/missions/spherex/" target="_blank" rel="noopener">page de la mission, NASA/JPL</a> · <a href="https://science.nasa.gov/mission/spherex/" target="_blank" rel="noopener">NASA Science</a> · <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener">SPHEREx dans les archives NASA/IPAC</a></p></details>`,

    how: () => `
    <p class="eyebrow">Sous le capot</p>
    <h1>Comment ça marche</h1>
    <p class="lead">Vous cliquez sur un point du ciel. Quelques secondes plus tard, vous regardez toutes les images que SPHEREx en a prises, alignées, avec quelques phrases simples sur ce qui a bougé ou changé. Le spectre et toutes les autres mesures sont à un clic. Voici ce qui se passe entre les deux.</p>
    <ol>
      <li><b>Le chercher dans l’index du ciel.</b> Un index compact de toutes les poses publiques de SPHEREx, environ 1,6 million, indique lesquelles étaient pointées près de votre point. L’index est reconstruit régulièrement à partir des archives de la NASA : les nouvelles publications de données apparaissent sans que personne ne touche au code.</li>
      <li><b>Ne lire que les pixels utiles.</b> Une pose complète est un fichier de plus de 60 mégaoctets. Votre navigateur lit son en-tête et seulement le petit bloc de pixels autour de votre point, quelques centaines de kilooctets, directement dans les données ouvertes de la NASA sur le cloud.</li>
      <li><b>Aligner les images.</b> Chaque pose a été prise sous un angle différent. Chaque bloc est redessiné sur une grille commune, le nord en haut, à l’aide des informations de position enregistrées dans le fichier, et la lueur du fond de ciel est retirée.</li>
      <li><b>Trouver la couleur de chaque pixel.</b> Chaque pose enregistre votre point à une longueur d’onde différente. Cette longueur d’onde est lue dans une table contenue dans chaque fichier.</li>
      <li><b>Calculer sur votre appareil.</b> Luminosité, sommes, soustractions, images en couleur, mesures et graphiques sont calculés dans votre navigateur ; c’est pourquoi chaque commande répond instantanément.</li>
      <li><b>Dire ce que c’est.</b> On demande au catalogue SIMBAD ce qui se trouve à cette position. Les catalogues enregistrent où se trouvait une étoile en l’an 2000 ; les étoiles proches qui se sont déplacées depuis sont donc amenées à la date d’aujourd’hui avant la comparaison.</li>
    </ol>
    <h2>Pas de serveur, et il fonctionne hors ligne</h2>
    <p>ChronosphereX n’a pas de serveur à lui. La page est un ensemble de fichiers statiques ; tout le reste, c’est votre navigateur qui parle directement aux données ouvertes de la NASA. Il n’y a donc rien à maintenir en marche et rien qui puisse tomber en panne de notre côté. Votre appareil garde les cinq derniers endroits ouverts, et un bouton de la page d’accueil enregistre la visite guidée entière pour s’en servir sans connexion.</p>
    <h2>Comment lire ce que vous voyez</h2>
    <ul>
      <li><b>Observations.</b> SPHEREx revient sur la plupart des régions du ciel environ tous les six mois, et chaque observation dure de quelques jours à quelques semaines. Une image cumulée par observation, montrées l’une après l’autre, rend un petit déplacement facile à voir. Près des pôles du plan du Système solaire, il regarde presque à chaque orbite : là, les images sont regroupées par mois.</li>
      <li><b>La table des déplacements.</b> Pour un objet en mouvement, la position mesurée à chaque observation est comparée à ce que prédit le catalogue : son mouvement régulier sur le ciel plus, pour les étoiles les plus proches, la parallaxe annuelle due à l’orbite de la Terre elle-même. Le mouvement est mesuré séparément dans chaque détecteur qui voit l’objet, et les détecteurs sont comparés entre eux.</li>
      <li><b>Le spectre.</b> Chaque point est une pose : sa longueur d’onde et la luminosité du point entouré. Les points sont colorés selon l’observation.</li>
      <li><b>Bandes moléculaires.</b> Des bandes ombrées marquent les endroits où les molécules courantes absorbent la lumière. Le tableau indique la profondeur du creux mesuré à cet endroit.</li>
      <li><b>Comparé à ses voisines.</b> Sous la courbe de luminosité, le changement du point entouré entre les observations est comparé à celui des étoiles ordinaires des mêmes images. Si elles sont restées stables et pas le point, le changement est réel et non un caprice de la caméra. On fait de même pour sa position.</li>
      <li><b>Chaque étoile, vérifiée.</b> Sous les images, chaque étoile nette du champ est testée en mouvement et en variation de luminosité, sans utiliser aucun catalogue. Les quelques-unes qui ressortent sont listées et marquées d’un losange. Un signalement est une raison de regarder, pas un résultat.</li>
      <li><b>Années.</b> SPHEREx n’observe le ciel que depuis un an et demi : trop peu pour que la plupart des étoiles bougent. La vue Années ajoute des télescopes plus anciens : 2MASS, qui a observé chaque lieu une nuit entre 1997 et 2001, WISE en 2010 puis, sous le nom de NEOWISE, tous les six mois de 2014 à 2024. Pour les cinq objets de test, leurs propres poses sont posées sur la grille des images de SPHEREx ; ailleurs, ce sont les cartes du ciel de 2MASS et d’AllWISE. Une étoile du catalogue est retrouvée sur chaque image et son mouvement mesuré sur toute la période : l’étoile de Barnard, 10,42 secondes d’arc par an, contre 10,39 dans le catalogue. Un objet qui n’apparaît qu’aux plus grandes longueurs d’onde, comme WISE 0855, est froid : c’est ainsi que l’on trouve de tels mondes.</li>
    </ul>
    <h2>Le ciel au-dessus de chez vous</h2>
    <p>« Cette nuit », « Le ciel de cette nuit-là » et le téléphone levé vers le ciel sont calculés sur votre appareil : le lieu, la date et l’heure donnent la place du Soleil, de la Lune, des planètes et des étoiles. Seules la prévision des nuages et les orbites des satellites sont téléchargées. La prévision vient par carrés de dix degrés : votre lieu exact n’est donc pas envoyé.</p>
    <h2 id="limits">Ce qu’il ne peut pas vous dire</h2>
    <ul>
      <li>Un mouvement mesuré ici est l’estimation de cette page, tirée de quelques images, pour apprendre et explorer. Quand un catalogue (Gaia, SIMBAD) donne une valeur, c’est elle qui fait référence : la page l’affiche à côté de son propre chiffre et dit de combien celui-ci peut s’en écarter.</li>
      <li>Le ± à côté du chiffre de la page indique de combien ce chiffre peut s’écarter. Sur les années (2MASS, WISE, SPHEREx), la page fait passer une droite par la position de l’étoile dans chaque image : le ± est l’incertitude sur la pente de cette droite, et jamais moins que la dispersion de la position dans une seule image, répartie sur les années entre la première image et la dernière. Pour les observations de SPHEREx lui-même, il dit à quel point les positions se répètent entre la première observation et la dernière, réparti sur le temps qui les sépare, et jamais moins que l’écart entre les détecteurs. C’est une estimation simple tirée de la dispersion, pas une analyse d’erreur complète : elle ne connaît pas tous les défauts qu’une image peut avoir.</li>
      <li>Un pixel de SPHEREx couvre 6,15 secondes d’arc. Même l’étoile dont la position dans le ciel change le plus vite se déplace de moins de deux pixels par an : le mouvement est donc un petit saut entre les observations, jamais une traînée.</li>
      <li>Les mesures utilisent un simple cercle fixe et servent à explorer, pas à publier. Les étoiles très brillantes saturent le détecteur ; pour elles, on mesure à la place la faible lueur extérieure de l’étoile et chaque détecteur est raccordé à son voisin : la forme générale du spectre est juste, son niveau et le détail fin sont approximatifs.</li>
      <li>Un creux à la longueur d’onde d’une molécule est un indice, pas une détection.</li>
      <li>Les positions se répètent à quelques dixièmes de seconde d’arc pour les étoiles ordinaires, mais une étoile proche de la saturation de la caméra peut s’écarter d’une seconde d’arc ou plus lors d’une seule observation.</li>
      <li>Rien ici ne prétend à une découverte. Quelque chose qui paraît nouveau est une raison de le vérifier dans les autres outils proposés pour chaque objet.</li>
    </ul>`,

    about: () => `
    <p class="eyebrow">À propos</p>
    <h1>Fait pour que davantage de gens puissent regarder</h1>
    <p class="lead">ChronosphereX est développé par l’équipe ${TEAM.name}. Notre animation du centre galactique, réalisée à partir des données de SPHEREx, a été publiée le 25 novembre 2026 comme <a href="https://science.nasa.gov/image-article/apod-2026-november-25-spherex-seeing-through-dust/" target="_blank" rel="noopener">Astronomy Picture of the Day</a> (APOD) de la NASA.</p>
    <h2>Ce que l’on trouve sur le site</h2>
    <ul>
      <li><b><a href="${to('tonight.html')}">Cette nuit</a>:</b> la Lune, les planètes et leurs heures, les nuages de la nuit, les passages de la Station spatiale, les prochaines étoiles filantes et éclipses, pour votre lieu.</li>
      <li><b><a href="${to('./?point=1')}">Le téléphone levé vers le ciel</a>:</b> les étoiles, constellations, planètes et satellites dans la direction visée, avec l’image de la caméra derrière si vous le souhaitez. L’heure peut être avancée d’un jour au plus.</li>
      <li><b><a href="${to('that-night.html')}">Le ciel de cette nuit-là</a>:</b> le ciel au-dessus de tout lieu, à toute date de 1900 à 2050. Il s’enregistre en image, en affiche ou en court film.</li>
      <li><b><a href="${to('./')}">La carte du ciel entier</a>:</b> chaque point s’ouvre dans les 102 couleurs de SPHEREx et dans 27 ans d’images.</li>
      <li><b><a href="${to('games.html')}">Jeux</a>:</b> trouver le point qui a bougé, et lire dans sa lumière de quoi un objet est fait.</li>
    </ul>
    <p>Il existe aussi <a href="https://play.google.com/store/apps/details?id=com.chronospherex.app" target="_blank" rel="noopener">une application pour Android</a>. Le site et l’application sont gratuits, en six langues.</p>
    ${team('L’équipe')}
    <h2>Pourquoi nous l’avons fait</h2>
    <p>Pluton a été trouvée en 1930 par une personne qui comparait deux photographies. On trouve encore de nouveaux mondes de cette façon. Des bénévoles ont repéré la plupart des plus de 5 000 comètes découvertes dans les images de la sonde SOHO, et environ 3 000 candidates naines brunes dans les images du télescope WISE de la NASA. SPHEREx photographie maintenant des centaines de millions d’objets, encore et encore : plus que n’importe quel groupe de professionnels ne peut en inspecter.</p>
    <p>Nous voulions un outil où chacun, sans formation, puisse choisir un point du ciel et voir par lui-même si quelque chose y a bougé ou changé, puis le vérifier auprès de sources indépendantes en un clic.</p>
    <p>La Planète X, planète hypothétique encore non découverte du Système solaire externe, se trouverait de la même façon. Que SPHEREx puisse la voir ou non, tout objet proche inconnu se trahirait comme Pluton l’a fait : par un point qui bouge.</p>
    <h2>À qui il s’adresse</h2>
    <ul>
      <li><b>À tous les curieux.</b> Sans compte et sans formation : la visite guidée dure deux minutes, et chaque objet s’ouvre sur quelques phrases simples qui disent ce que montrent les mesures.</li>
      <li><b>Aux enseignants et aux élèves.</b> Une classe peut trouver une étoile qui se déplace comme on a trouvé Pluton, sur de vraies images de la NASA. La visite guidée est conservée sur l’appareil et fonctionne sans connexion, en six langues.</li>
      <li><b>Aux astronomes amateurs et aux chercheurs.</b> Les mesures de n’importe quel point se téléchargent sous forme de tableau (CSV), chaque pose renvoie à son fichier d’origine dans l’archive de la NASA, et chaque vue se partage par un lien ou s’intègre dans une autre page.</li>
    </ul>
    <h2>D’où viennent les données</h2>
    <ul>
      <li><b>Images et carte du ciel entier de SPHEREx :</b> NASA/JPL-Caltech, servies par le NASA/IPAC Infrared Science Archive (IRSA).</li>
      <li><b>Autres cartes du ciel :</b> 2MASS, WISE et DSS, en HiPS construits par le CDS et servis par l’IRSA.</li>
      <li><b>Images plus anciennes du même ciel (la vue Années) :</b> images de l’atlas de 2MASS (de 1997 à 2001), poses individuelles de WISE et NEOWISE (de 2010 à 2024), diffusées par l’IRSA.</li>
      <li><b>Le centre de notre galaxie et le cœur de la nébuleuse d’Orion, de près, et les endroits observés par Roman :</b> télescope spatial Nancy Grace Roman (NASA, STScI), observations publiques d’octobre 2026 ; les cœurs vides des étoiles très brillantes sont comblés. <span lang="en">This work is based in part on observations made with the NASA Nancy Grace Roman Space Telescope. Roman is supported by NASA’s Science Mission Directorate. The data were obtained from the Mikulski Archive for Space Telescopes at the Space Telescope Science Institute, which is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5-26555 for Roman. These observations are associated with programs 1054, 1055, 1059, 1083 and 1089.</span> <b>Les paires d’images d’objets célèbres :</b> devant, la carte SPHEREx de ce site à 1,35 µm, derrière, les poses de Roman ; la lueur du ciel est retirée, la luminosité et les couleurs sont réglées par nous, les pixels défectueux et les cœurs vides des étoiles brillantes sont comblés à partir de leurs bords, et rien d’autre n’est ajouté. Les contours sur la carte viennent de la liste d’observations des mêmes archives et sont renouvelés chaque semaine.</li>
      <li><b>Catalogues :</b> Gaia DR3, DR4 (ESA/Gaia/DPAC; DR4: CC BY-NC 3.0 IGO), CatWISE2020, SIMBAD (CDS, Strasbourg).</li>
      <li><b>Composant d’atlas du ciel :</b> Aladin Lite (CDS).</li>
      <li><b>Le ciel quand vous levez le téléphone :</b> distances des étoiles d’après Hipparcos (ESA ; van Leeuwen 2007), lignes des constellations de d3-celestial (Olaf Frohn), images de la Lune, du Soleil et des planètes de la NASA, orbites de la Station spatiale, de la station chinoise et du télescope Hubble de CelesTrak. Les images de constellations aux costumes et motifs de la steppe ont été faites pour ce site avec l’intelligence artificielle (Nano Banana de Google), d’après nos propres descriptions. Les autres viennent des dessins de Johan Meuris pour Stellarium (<a href="https://artlibre.org/licence/lal/en/">Free Art License 1.3</a>), que nous avons changés en traits de lumière.</li>
      <li><b>Les nuages de la nuit :</b> la prévision ouverte du centre météorologique européen ECMWF (CC BY 4.0), reprise quatre fois par jour et adaptée pour ce site.</li>
      <li><b>Fiches d’encyclopédie :</b> Wikipédia, affichées avec un lien vers l’article.</li>
    </ul>
    <h2>Le code</h2>
    <p>Tous droits réservés sur le code du site : il ne peut être copié, réutilisé ni publié ailleurs sans l’accord de l’équipe.</p>
    <p>Nouvelles images et courts films sur Instagram : <a href="${TEAM.instagram}" target="_blank" rel="noopener">@chronospherex_official</a>.</p>
    <h2>Nombre de visites</h2>
    <p>Nous comptons les visites avec <a href="https://www.goatcounter.com/" target="_blank" rel="noopener">GoatCounter</a> pour savoir combien de personnes viennent et depuis quels sites. Il ne dépose aucun cookie et ne conserve aucune adresse IP ; nous ne voyons que des totaux : pages, sites d’origine, navigateurs et pays. Si votre bloqueur de publicités l’arrête, ce n’est pas grave.</p>
    <details class="from"><summary>Sources des chiffres ci-dessus </summary><p class="fine"><a href="https://svs.gsfc.nasa.gov/14552/" target="_blank" rel="noopener">la NASA sur la 5 000e comète de SOHO</a> · <a href="https://www.backyardworlds.org/" target="_blank" rel="noopener">Backyard Worlds: Planet 9</a></p></details>`,
  }),
};
