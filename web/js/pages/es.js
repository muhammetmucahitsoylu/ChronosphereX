// The four information pages in Spanish. The English text is in ../pages.js: keep the two in step.
export default {
  nav: { hunt: 'Caza de asteroides', spherex: '¿Qué es SPHEREx?', how: 'Cómo funciona', about: 'Acerca de' },
  figure: {
    label: 'Un filtro cuyo color cambia de un borde al otro; la misma estrella cae sobre un color distinto en cada exposición',
    exposure: 'exposición',
    caption: 'El telescopio avanza paso a paso por el cielo, de modo que la misma estrella cae sobre un color nuevo del filtro en cada exposición.',
  },
  sheets: ({ TEAM, figure, team }) => ({
    spherex: () => `
    <p class="eyebrow">La misión</p>
    <h1>¿Qué es SPHEREx?</h1>
    <p class="lead">SPHEREx es un telescopio espacial de la NASA que fotografía todo el cielo en 102 colores de luz infrarroja. Y después lo vuelve a hacer, cada seis meses.</p>
    <div class="statgrid">
      <div><b>102</b><span>colores, de 0,75 a 5 micras</span></div>
      <div><b>6 meses</b><span>para cartografiar todo el cielo una vez</span></div>
      <div><b>2025</b><span>lanzado el 11 de marzo</span></div>
      <div><b>6,15″</b><span>el trozo de cielo que cubre un píxel</span></div>
    </div>
    <h2>¿Por qué infrarrojo?</h2>
    <p>El infrarrojo es luz de una longitud de onda mayor que la que ven nuestros ojos. Las cosas frías brillan en él: enanas marrones, nubes de polvo, estrellas gigantes cerca del final de su vida. La luz de las galaxias muy lejanas nos llega estirada hasta el infrarrojo. Y moléculas como el agua, el dióxido de carbono y el metano absorben luz infrarroja cada una en sus propias longitudes de onda, de modo que los colores infrarrojos de un objeto revelan de qué está hecho.</p>
    <h2>102 colores sin rueda de filtros</h2>
    <p>La mayoría de las cámaras toman un color cada vez. SPHEREx mira a través de filtros cuyo color cambia suavemente de un borde al otro. A medida que el telescopio avanza por el cielo, cada estrella cae en una parte distinta del filtro en cada exposición y queda registrada en un color distinto.</p>
    ${figure}
    <p>Reúne suficientes exposiciones de una estrella y tendrás su espectro completo. Por eso, en ChronosphereX, avanzar en el tiempo y construir un espectro son el mismo acto.</p>
    <h2>Para qué se construyó</h2>
    <ul>
      <li><b>El primer instante del universo.</b> Al cartografiar más de 450 millones de galaxias en tres dimensiones, pone a prueba las ideas sobre lo que ocurrió en el primer momento después del Big Bang.</li>
      <li><b>La historia de las galaxias.</b> Mide el resplandor conjunto de todas las galaxias, incluidas las que son demasiado débiles para verse una a una.</li>
      <li><b>El agua y los ingredientes de la vida.</b> Estudia el agua helada, el dióxido de carbono y otros hielos en las nubes donde se forman estrellas y planetas.</li>
    </ul>
    <h2>Y lo que hace de paso</h2>
    <p>Como SPHEREx vuelve una y otra vez a cada punto del cielo, también registra todo lo que <b>se mueve o cambia</b>: asteroides, cometas, estrellas cercanas que pasan, enanas marrones, estrellas que laten o tienen fulguraciones. Fotografía cientos de millones de estrellas y galaxias, muchas más de las que ningún equipo puede revisar. Esta herramienta existe para que más gente pueda mirar.</p>
    <details class="from"><summary>Fuentes</summary><p class="fine"><a href="https://www.jpl.nasa.gov/missions/spherex/" target="_blank" rel="noopener">página de la misión de NASA/JPL</a> · <a href="https://science.nasa.gov/mission/spherex/" target="_blank" rel="noopener">NASA Science</a> · <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener">SPHEREx en el archivo de NASA/IPAC</a></p></details>`,

    how: () => `
    <p class="eyebrow">Por dentro</p>
    <h1>Cómo funciona</h1>
    <p class="lead">Haces clic en un punto del cielo. Unos segundos después estás viendo todas las imágenes que SPHEREx ha tomado de él, alineadas, con unas frases sencillas sobre lo que se movió o cambió. El espectro y todas las demás medidas están a un clic. Esto es lo que ocurre entre medias.</p>
    <ol>
      <li><b>Buscarlo en el índice del cielo.</b> Un índice compacto de todas las exposiciones públicas de SPHEREx, alrededor de 1,6 millones, indica cuáles apuntaron cerca de tu punto. El índice se reconstruye periódicamente a partir del archivo de la NASA, así que las nuevas versiones de datos aparecen sin que nadie toque el código.</li>
      <li><b>Leer solo los píxeles que importan.</b> Una exposición completa es un archivo de más de 60 megabytes. Tu navegador lee su cabecera y solo el pequeño bloque de píxeles que rodea tu punto, unos cientos de kilobytes, directamente de los datos abiertos de la NASA en la nube.</li>
      <li><b>Alinear las imágenes.</b> Cada exposición se tomó con un ángulo distinto. Cada bloque se vuelve a dibujar sobre una cuadrícula común, con el norte arriba, usando la información de posición guardada en el archivo, y se resta el resplandor del fondo del cielo.</li>
      <li><b>Hallar el color de cada píxel.</b> Cada exposición registra tu punto en una longitud de onda distinta. Esa longitud de onda se lee de una tabla que va dentro de cada archivo.</li>
      <li><b>Calcular en tu dispositivo.</b> El brillo, las sumas, las restas, las imágenes en color, las medidas y los gráficos se calculan en tu navegador; por eso cada control responde al instante.</li>
      <li><b>Decir qué es.</b> Se pregunta al catálogo SIMBAD qué hay en esa posición. Los catálogos guardan dónde estaba una estrella en el año 2000, así que las estrellas cercanas que se han desplazado desde entonces se llevan a la fecha de hoy antes de compararlas.</li>
    </ol>
    <h2>Sin servidor, y funciona sin conexión</h2>
    <p>ChronosphereX no tiene servidor propio. La página es un conjunto de archivos estáticos; todo lo demás es tu navegador hablando directamente con los datos abiertos de la NASA. Eso significa que no hay nada que mantener en marcha ni nada que pueda caerse por nuestra parte. Tu dispositivo guarda los últimos cinco lugares que abriste, y un botón de la página de inicio guarda la visita guiada completa para usarla sin conexión.</p>
    <h2>Cómo leer lo que ves</h2>
    <ul>
      <li><b>Observaciones.</b> SPHEREx vuelve a la mayor parte del cielo cada seis meses aproximadamente, y cada observación dura de unos días a unas semanas. Una imagen sumada por observación, mostradas una tras otra, hace que un pequeño desplazamiento sea fácil de ver. Cerca de los polos del plano del sistema solar mira casi en cada órbita, así que allí las imágenes se agrupan por meses.</li>
      <li><b>La tabla de desplazamientos.</b> Para un objeto en movimiento, la posición medida en cada observación se compara con lo que predice el catálogo: su movimiento uniforme por el cielo más, en las estrellas más cercanas, la paralaje anual causada por la órbita de la propia Tierra. El movimiento se mide por separado en cada detector que ve el objeto, y los detectores se comparan entre sí.</li>
      <li><b>El espectro.</b> Cada punto es una exposición: su longitud de onda y el brillo que tenía el punto rodeado. Los puntos se colorean según la observación.</li>
      <li><b>Bandas moleculares.</b> Las franjas sombreadas marcan dónde absorben luz las moléculas comunes. La tabla indica qué profundidad tiene la caída medida allí.</li>
      <li><b>Comparado con sus vecinas.</b> Bajo la curva de brillo, el cambio del punto rodeado entre observaciones se compara con las estrellas corrientes de las mismas imágenes. Si ellas se mantuvieron constantes y el punto no, el cambio es real y no una rareza de la cámara. Lo mismo se hace con su posición.</li>
      <li><b>Cada estrella, comprobada.</b> Bajo las imágenes, cada estrella nítida del campo se pone a prueba en movimiento y en cambios de brillo, sin usar ningún catálogo. Las pocas que destacan se listan y se marcan con un rombo. Una marca es un motivo para mirar, no un hallazgo.</li>
      <li><b>Cuerpos de paso.</b> Bajo las imágenes, cada exposición se examina en busca de puntos que están unos minutos en un mismo lugar y que otros días ya no están allí: asteroides, cometas, planetas enanos. En cada toma, SPHEREx se detiene y hace hasta cuatro exposiciones separadas por dos minutos, y dos de sus seis detectores miran siempre la misma zona del cielo en el mismo instante. Por eso un cuerpo real aparece a la vez en varias imágenes independientes; el impacto de un rayo cósmico, solo en una. A cada cuerpo encontrado le pone nombre SkyBoT, un servicio del Observatorio de París que sabe dónde estaba cada cuerpo catalogado en ese momento, y se le puede seguir de toma en toma, con su propio espectro.</li>
      <li><b>Años.</b> SPHEREx lleva año y medio observando el cielo: demasiado poco para que la mayoría de las estrellas se muevan. La vista Años añade telescopios más antiguos: 2MASS, que miró cada lugar una noche entre 1997 y 2001, WISE en 2010 y, como NEOWISE, cada medio año de 2014 a 2024. Para los cinco objetos de prueba, sus propias exposiciones se colocan sobre la cuadrícula de las imágenes de SPHEREx; para cualquier otro lugar, los mapas del cielo de 2MASS y AllWISE. Una estrella del catálogo se localiza en cada imagen y su movimiento se mide a lo largo de todo el periodo: la estrella de Barnard, 10,42 segundos de arco al año, frente a los 10,39 del catálogo. Un objeto que solo aparece en las longitudes de onda más largas, como WISE 0855, es frío: así se encuentran esos mundos.</li>
    </ul>
    <h2 id="limits">Lo que no puede decirte</h2>
    <ul>
      <li>Un movimiento medido aquí es la estimación propia de esta página a partir de unas pocas imágenes, pensada para aprender y explorar. Si un catálogo (Gaia, SIMBAD) da un valor, ese es el de referencia: la página lo muestra junto a su propia cifra y dice cuánto puede desviarse la suya.</li>
      <li>El ± junto a la cifra propia de la página dice cuánto puede desviarse esa cifra. A lo largo de los años (2MASS, WISE, SPHEREx), la página ajusta una recta a la posición de la estrella en cada imagen: el ± es la incertidumbre de la pendiente de esa recta, y nunca menos que la dispersión de la posición en una sola imagen repartida entre los años que separan la primera imagen de la última. En las observaciones del propio SPHEREx dice lo bien que se repiten las posiciones entre la primera observación y la última, repartido en el tiempo que las separa, y nunca menos que la diferencia entre detectores. Es una estimación sencilla a partir de la dispersión, no un análisis de errores completo: no conoce todos los defectos que puede tener una imagen.</li>
      <li>Un píxel de SPHEREx cubre 6,15 segundos de arco. Incluso la estrella que cambia de posición en el cielo más deprisa se mueve menos de dos píxeles al año, así que el movimiento es un pequeño salto entre observaciones, nunca un trazo.</li>
      <li>Las medidas usan un círculo fijo sencillo y sirven para explorar, no para publicar. Las estrellas muy brillantes saturan el detector; en ellas se mide en su lugar el débil resplandor exterior de la estrella y cada detector se une a su vecino: la forma general del espectro es correcta, su nivel y el detalle fino son aproximados.</li>
      <li>Una caída en la longitud de onda de una molécula es un indicio, no una detección.</li>
      <li>Las posiciones se repiten con una precisión de unas décimas de segundo de arco en las estrellas corrientes, pero una estrella cerca de saturar la cámara puede desviarse un segundo de arco o más en una sola observación.</li>
      <li>La búsqueda de cuerpos de paso llega hasta la magnitud 18 aproximadamente. En ocho campos de prueba a lo largo del plano del sistema solar señaló veinte cuerpos, de magnitud 14 a 18,8, y SkyBoT los conocía todos; en ocho campos alejados de ese plano o alrededor de estrellas no señaló ninguno. Un punto que ningún catálogo conoce puede ser aun así un defecto de la imagen: es un motivo para volver a mirar.</li>
      <li>Nada de lo que hay aquí pretende ser un descubrimiento. Algo que parece nuevo es un motivo para comprobarlo en las otras herramientas enlazadas desde cada objeto.</li>
    </ul>`,

    hunt: () => `
    <p class="eyebrow">Caza de asteroides</p>
    <h1>Encuentra un asteroide en las imágenes de SPHEREx</h1>
    <p class="lead">Asteroides, cometas y planetas enanos cruzan sin cesar las imágenes de SPHEREx: puntos que están unos minutos en un mismo lugar y al día siguiente ya no. Aquí se explica cómo encontrar uno, qué obtienes al hacerlo y dónde se comunica un hallazgo.</p>
    <p class="docgo"><a class="cta" href="./?hunt" data-do="hunt">Empezar una caza</a></p>
    <h2>Tres maneras de encontrar uno</h2>
    <ul>
      <li><b>Deja que la herramienta elija el campo.</b> «Buscar un asteroide» toma al azar uno de los tres mil primeros asteroides numerados y abre una zona del cielo que cruzó mientras SPHEREx miraba. A la búsqueda no se le dice ni qué asteroide es ni dónde estaba. Lee todas las exposiciones de esa zona, unas trescientas, e indica qué pasó por allí. Tarda de dos a cuatro minutos.</li>
      <li><b>Pídelo por su nombre.</b> Escribe un nombre o un número en la casilla de búsqueda: Ceres, 433 Eros, Plutón, Urano, 2P/Encke. La herramienta consulta la órbita, encuentra los días en que SPHEREx tuvo el cuerpo a la vista y abre esa zona del cielo con el anillo ya sobre él.</li>
      <li><b>Mira en cualquier parte.</b> Abras el lugar que abras, en sus exposiciones se buscan cuerpos de paso, y lo encontrado se enumera bajo las imágenes. La mayoría de los cuerpos viaja cerca de la eclíptica, la franja del cielo por la que se mueven los planetas.</li>
    </ul>
    <h2>Cómo se distingue un cuerpo de un defecto</h2>
    <p>En cada toma, SPHEREx se detiene y hace hasta cuatro exposiciones con dos minutos de diferencia, y dos de sus seis detectores miran siempre la misma zona del cielo en el mismo momento. Por eso un cuerpo aparece en varias imágenes independientes en un mismo lugar, y ya no está allí cuando el telescopio vuelve horas después. Una estrella está siempre. El impacto de un rayo cósmico aparece en una sola imagen.</p>
    <p>La búsqueda se probó en campos cuya respuesta se conoce. En ocho campos a lo largo de la eclíptica señaló veinte cuerpos, y cada uno era un cuerpo catalogado en el lugar correcto. En otros ocho campos, lejos de la eclíptica o alrededor de estrellas, no señaló ninguno. Llega hasta la magnitud 18, aproximadamente.</p>
    <h2>Qué obtienes</h2>
    <ul>
      <li><b>Un nombre.</b> Cada cuerpo encontrado se consulta en SkyBoT, un servicio del Observatorio de París que sabe dónde estaba cada cuerpo catalogado en ese momento.</li>
      <li><b>Su movimiento.</b> Pulsa un cuerpo para seguirlo: una imagen por cada toma del telescopio, el anillo moviéndose con él, y cuánto y con qué rapidez se desplazó.</li>
      <li><b>Su espectro.</b> Cada exposición lo captó en un color infrarrojo distinto, de 0,75 a 5 micras. Los estudios de los colores de los asteroides hechos desde tierra terminan cerca de las 2,5 micras; SPHEREx sigue hasta donde dejan su huella los minerales con agua y los hielos. El espectro de Plutón muestra hielo de metano.</li>
      <li><b>Archivos para guardar.</b> Su brillo en cada longitud de onda en forma de tabla (CSV) y sus posiciones medidas en el formato del Minor Planet Center (ADES), con el lugar donde estaba el satélite en cada exposición.</li>
    </ul>
    <h2>¿Es nuevo?</h2>
    <p>Casi seguro que no, y es mejor saberlo antes de la caza que después. Una sola exposición de SPHEREx alcanza asteroides de magnitud 18, aproximadamente. Los sondeos que buscan asteroides nuevos cada noche han catalogado el cinturón principal hasta cuerpos muchas veces más débiles, de modo que los que SPHEREx puede ver se encontraron hace tiempo. En nuestras pruebas, todos los cuerpos que señaló la búsqueda eran conocidos.</p>
    <p>Un punto al que SkyBoT no puede poner nombre es, casi siempre, un defecto de una imagen. Antes de creerlo:</p>
    <ol>
      <li><b>Síguelo.</b> Un cuerpo real se encuentra en tres tomas o más, en línea recta y a un ritmo constante.</li>
      <li><b>Míralo.</b> En «Exposiciones» debería parecerse a las estrellas que lo rodean y estar en todas las imágenes de una toma.</li>
      <li><b>Pregunta al Minor Planet Center.</b> El recuadro de un punto sin nombre enlaza con MPChecker, la comprobación del Centro, con el lugar y el momento ya rellenados. Enumera todos los cuerpos conocidos cerca de allí, también los hallados la semana pasada.</li>
    </ol>
    <h2>Dónde se comunica un hallazgo</h2>
    <p>Los asteroides y cometas nuevos se comunican al Centro de Planetas Menores (Minor Planet Center, MPC). Recibe las posiciones que miden los observatorios de todo el mundo y calcula las órbitas, bajo los auspicios de la Unión Astronómica Internacional. Lo que hace falta:</p>
    <ul>
      <li><b>Posiciones en su formato.</b> Al menos dos posiciones del cuerpo de una misma noche, en el formato llamado ADES. «Posiciones (ADES)» escribe ese archivo: las horas, las posiciones, con qué precisión se conocen y, para cada exposición, dónde estaba SPHEREx, porque un telescopio en órbita ve un cuerpo cercano desde un ángulo algo distinto del que tendría el centro de la Tierra. SPHEREx es el observatorio 288 de la lista del MPC.</li>
      <li><b>Hablar antes con el MPC.</b> Las imágenes de SPHEREx son datos de archivo del telescopio de otros. Para esos datos, el MPC pide que se le escriba, a través de su servicio de ayuda, antes de enviar nada. El archivo es lo que hay que adjuntar.</li>
      <li><b>Paciencia.</b> Un cuerpo visto una sola noche espera en un fichero de trazas sin confirmar hasta que se le enlazan otras observaciones. Con una órbita recibe una designación provisional. El número llega cuando la órbita es segura; para un asteroide del cinturón principal, tras unos cuatro retornos. Entonces se decide a quién corresponde el descubrimiento, y solo entonces puede el descubridor proponer un nombre, que decide un grupo de trabajo de la Unión Astronómica Internacional.</li>
    </ul>
    <p>Si lo que buscas es descubrir un asteroide nuevo: la International Astronomical Search Collaboration (IASC), de la NASA, da a los voluntarios imágenes recientes del telescopio Pan-STARRS para que las examinen, y comunica sus hallazgos al MPC.</p>
    <h2>Lo que aporta SPHEREx</h2>
    <p>Lo nuevo en estas imágenes no es el asteroide, sino su luz. Se espera que SPHEREx registre más de cien mil asteroides y cometas en 102 colores infrarrojos, y una colaboración en torno a la misión prepara un catálogo de sus espectros. Con esta herramienta puedes mirar cualquiera de ellos hoy mismo, toma a toma.</p>
    <details class="from"><summary>Fuentes</summary><p class="fine"><a href="https://www.minorplanetcenter.net/about" target="_blank" rel="noopener">Minor Planet Center</a> · <a href="https://docs.minorplanetcenter.net/mpc-ops-docs/astrometry/" target="_blank" rel="noopener">MPC: guía para comunicar posiciones</a> · <a href="https://docs.minorplanetcenter.net/mpc-ops-docs/data-and-services/sarc/" target="_blank" rel="noopener">MPC: observaciones de archivo</a> · <a href="https://docs.minorplanetcenter.net/mpc-ops-docs/astrometry/discoveries-and-credit/" target="_blank" rel="noopener">MPC: descubrimientos, autoría y nombres</a> · <a href="https://minorplanetcenter.net/cgi-bin/checkmp.cgi" target="_blank" rel="noopener">MPChecker</a> · <a href="https://ssp.imcce.fr/webservices/skybot/" target="_blank" rel="noopener">SkyBoT</a>, <a href="https://ssp.imcce.fr/webservices/miriade/" target="_blank" rel="noopener">Miriade</a> (IMCCE, Observatorio de París) · <a href="https://irsa.ipac.caltech.edu/data/SPHEREx/docs/SPHEREx_Expsupp_QR.pdf" target="_blank" rel="noopener">SPHEREx Explanatory Supplement</a> · <a href="https://meetingorganizer.copernicus.org/EPSC2026/EPSC2026-797.html" target="_blank" rel="noopener">Mahlke et al. 2026</a> · <a href="https://arxiv.org/abs/2010.07822" target="_blank" rel="noopener">Hendler &amp; Malhotra 2020</a> · <a href="https://science.nasa.gov/get-involved/citizen-science/new-way-you-can-discover-asteroids/" target="_blank" rel="noopener">NASA: IASC</a></p></details>`,

    about: () => `
    <p class="eyebrow">Acerca de</p>
    <h1>Hecho para que más gente pueda mirar</h1>
    <p class="lead">ChronosphereX lo construye el equipo ${TEAM.name}. Nuestra animación del centro galáctico, hecha con datos de SPHEREx, se publicó el 25 de noviembre de 2026 como <a href="https://science.nasa.gov/image-article/apod-2026-november-25-spherex-seeing-through-dust/" target="_blank" rel="noopener">Astronomy Picture of the Day</a> (APOD) de la NASA. En el sitio puedes mirar cualquier punto del cielo en los 102 colores de SPHEREx y en 27 años de imágenes, cazar asteroides o jugar a «Encuentra el punto que se movió».</p>
    ${team('El equipo')}
    <h2>Por qué lo hicimos</h2>
    <p>Plutón fue encontrado en 1930 por una persona que comparaba dos fotografías. Todavía hoy se encuentran mundos nuevos de esa manera. Voluntarios han localizado la mayoría de los más de 5000 cometas descubiertos en las imágenes de la nave SOHO, y unas 3000 candidatas a enana marrón en las imágenes del telescopio WISE de la NASA. SPHEREx está fotografiando ahora cientos de millones de objetos, una y otra vez: más de lo que cualquier grupo de profesionales puede inspeccionar.</p>
    <p>Queríamos una herramienta con la que cualquiera, sin formación previa, pudiera elegir un punto del cielo y ver por sí mismo si algo allí se ha movido o ha cambiado, y después comprobarlo con fuentes independientes en un clic.</p>
    <p>El Planeta X, el hipotético planeta aún no descubierto del sistema solar exterior, se encontraría igual. Pueda verlo SPHEREx o no, cualquier objeto cercano desconocido se delataría igual que lo hizo Plutón: como un punto que se mueve.</p>
    <h2>Para quién es</h2>
    <ul>
      <li><b>Cualquier persona curiosa.</b> Sin cuenta y sin formación previa: la visita guiada dura dos minutos y cada objeto se abre con unas frases sencillas sobre lo que muestran las mediciones.</li>
      <li><b>Docentes y estudiantes.</b> Una clase puede encontrar una estrella que se mueve tal como se encontró Plutón, en imágenes reales de la NASA. La visita guiada se guarda en el dispositivo y funciona sin conexión, en seis idiomas.</li>
      <li><b>Aficionados a la astronomía e investigadores.</b> Las mediciones de cualquier punto se pueden descargar como tabla (CSV), cada exposición enlaza con su archivo original en el archivo de la NASA, y cualquier vista se puede compartir como enlace o insertar en otra página.</li>
    </ul>
    <h2>De dónde vienen los datos</h2>
    <ul>
      <li><b>Imágenes y mapa de todo el cielo de SPHEREx:</b> NASA/JPL-Caltech, servidos por el Archivo de Ciencia Infrarroja de NASA/IPAC (IRSA).</li>
      <li><b>Otros mapas del cielo:</b> 2MASS, WISE y DSS, como HiPS elaborados por el CDS y servidos por IRSA.</li>
      <li><b>Imágenes antiguas del mismo cielo (la vista Años):</b> imágenes del atlas de 2MASS (de 1997 a 2001) y exposiciones individuales de WISE y NEOWISE (de 2010 a 2024), servidas por IRSA.</li>
      <li><b>El centro de nuestra galaxia y el corazón de la nebulosa de Orión, de cerca, y los lugares que ha observado Roman:</b> telescopio espacial Nancy Grace Roman (NASA, STScI), observaciones públicas de octubre de 2026; los centros vacíos de las estrellas muy brillantes están rellenados. <span lang="en">This work is based in part on observations made with the NASA Nancy Grace Roman Space Telescope. Roman is supported by NASA’s Science Mission Directorate. The data were obtained from the Mikulski Archive for Space Telescopes at the Space Telescope Science Institute, which is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5-26555 for Roman. These observations are associated with programs 1054, 1055, 1059, 1083 and 1089.</span> <b>Los pares de imágenes de objetos famosos:</b> delante, el mapa de SPHEREx de este sitio a 1,35 µm; detrás, las exposiciones de Roman; se ha restado el brillo del cielo, el brillo y los colores los hemos ajustado nosotros, los píxeles defectuosos y los centros vacíos de las estrellas brillantes se han rellenado desde sus bordes, y no se ha añadido nada más. Los contornos del mapa proceden de la lista de observaciones del mismo archivo y se renuevan cada semana.</li>
      <li><b>Catálogos:</b> Gaia DR3, DR4 (ESA/Gaia/DPAC; DR4: CC BY-NC 3.0 IGO), CatWISE2020, SIMBAD (CDS, Estrasburgo).</li>
      <li><b>Componente de atlas del cielo:</b> Aladin Lite (CDS).</li>
      <li><b>Fichas de enciclopedia:</b> Wikipedia, mostradas con un enlace al artículo.</li>
    </ul>
    <h2>El código</h2>
    <p>Todos los derechos del código del sitio están reservados: no puede copiarse, reutilizarse ni publicarse en otro sitio sin permiso del equipo.</p>
    <p>Imágenes nuevas y películas cortas, en Instagram: <a href="${TEAM.instagram}" target="_blank" rel="noopener">@chronospherex_official</a>.</p>
    <h2>Recuento de visitas</h2>
    <p>Contamos las visitas con <a href="https://www.goatcounter.com/" target="_blank" rel="noopener">GoatCounter</a> para saber cuántas personas llegan y desde qué sitios. No usa cookies ni guarda direcciones IP; solo vemos totales: páginas, sitios de procedencia, navegadores y países. Si tu bloqueador de anuncios lo detiene, no pasa nada.</p>
    <details class="from"><summary>Fuentes de las cifras anteriores</summary><p class="fine"><a href="https://svs.gsfc.nasa.gov/14552/" target="_blank" rel="noopener">la NASA sobre el cometa número 5000 de SOHO</a> · <a href="https://www.backyardworlds.org/" target="_blank" rel="noopener">Backyard Worlds: Planet 9</a></p></details>`,
  }),
};
