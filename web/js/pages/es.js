// The four information pages in Spanish. The English text is in ../pages.js: keep the two in step.
export default {
  nav: { spherex: '¿Qué es SPHEREx?', how: 'Cómo funciona', about: 'Acerca de' },
  figure: {
    label: 'Un filtro cuyo color cambia de un borde al otro; la misma estrella cae sobre un color distinto en cada exposición',
    exposure: 'exposición',
    caption: 'El telescopio avanza paso a paso por el cielo, de modo que la misma estrella cae sobre un color nuevo del filtro en cada exposición.',
  },
  sheets: ({ TEAM, figure, team, to }) => ({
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
      <li><b>Años.</b> SPHEREx lleva año y medio observando el cielo: demasiado poco para que la mayoría de las estrellas se muevan. La vista Años añade telescopios más antiguos: 2MASS, que miró cada lugar una noche entre 1997 y 2001, WISE en 2010 y, como NEOWISE, cada medio año de 2014 a 2024. Para los cinco objetos de prueba, sus propias exposiciones se colocan sobre la cuadrícula de las imágenes de SPHEREx; para cualquier otro lugar, los mapas del cielo de 2MASS y AllWISE. Una estrella del catálogo se localiza en cada imagen y su movimiento se mide a lo largo de todo el periodo: la estrella de Barnard, 10,42 segundos de arco al año, frente a los 10,39 del catálogo. Un objeto que solo aparece en las longitudes de onda más largas, como WISE 0855, es frío: así se encuentran esos mundos.</li>
    </ul>
    <h2>El cielo sobre tu lugar</h2>
    <p>“Esta noche”, “El cielo de aquella noche” y el teléfono levantado hacia el cielo se calculan en tu dispositivo: a partir del lugar, la fecha y la hora se sabe dónde están el Sol, la Luna, los planetas y las estrellas. Solo se descargan la previsión de las nubes y las órbitas de los satélites. La previsión llega en cuadrados de diez grados, así que tu lugar exacto no se envía.</p>
    <h2 id="limits">Lo que no puede decirte</h2>
    <ul>
      <li>Un movimiento medido aquí es la estimación propia de esta página a partir de unas pocas imágenes, pensada para aprender y explorar. Si un catálogo (Gaia, SIMBAD) da un valor, ese es el de referencia: la página lo muestra junto a su propia cifra y dice cuánto puede desviarse la suya.</li>
      <li>El ± junto a la cifra propia de la página dice cuánto puede desviarse esa cifra. A lo largo de los años (2MASS, WISE, SPHEREx), la página ajusta una recta a la posición de la estrella en cada imagen: el ± es la incertidumbre de la pendiente de esa recta, y nunca menos que la dispersión de la posición en una sola imagen repartida entre los años que separan la primera imagen de la última. En las observaciones del propio SPHEREx dice lo bien que se repiten las posiciones entre la primera observación y la última, repartido en el tiempo que las separa, y nunca menos que la diferencia entre detectores. Es una estimación sencilla a partir de la dispersión, no un análisis de errores completo: no conoce todos los defectos que puede tener una imagen.</li>
      <li>Un píxel de SPHEREx cubre 6,15 segundos de arco. Incluso la estrella que cambia de posición en el cielo más deprisa se mueve menos de dos píxeles al año, así que el movimiento es un pequeño salto entre observaciones, nunca un trazo.</li>
      <li>Las medidas usan un círculo fijo sencillo y sirven para explorar, no para publicar. Las estrellas muy brillantes saturan el detector; en ellas se mide en su lugar el débil resplandor exterior de la estrella y cada detector se une a su vecino: la forma general del espectro es correcta, su nivel y el detalle fino son aproximados.</li>
      <li>Una caída en la longitud de onda de una molécula es un indicio, no una detección.</li>
      <li>Las posiciones se repiten con una precisión de unas décimas de segundo de arco en las estrellas corrientes, pero una estrella cerca de saturar la cámara puede desviarse un segundo de arco o más en una sola observación.</li>
      <li>Nada de lo que hay aquí pretende ser un descubrimiento. Algo que parece nuevo es un motivo para comprobarlo en las otras herramientas enlazadas desde cada objeto.</li>
    </ul>`,

    about: () => `
    <p class="eyebrow">Acerca de</p>
    <h1>Hecho para que más gente pueda mirar</h1>
    <p class="lead">ChronosphereX lo construye el equipo ${TEAM.name}. Nuestra animación del centro galáctico, hecha con datos de SPHEREx, se publicó el 25 de noviembre de 2026 como <a href="https://science.nasa.gov/image-article/apod-2026-november-25-spherex-seeing-through-dust/" target="_blank" rel="noopener">Astronomy Picture of the Day</a> (APOD) de la NASA.</p>
    <h2>Qué hay en el sitio</h2>
    <ul>
      <li><b><a href="${to('tonight.html')}">Esta noche</a>:</b> la Luna, los planetas y a qué hora verlos, las nubes de la noche, los pasos de la Estación Espacial, las próximas lluvias de meteoros y eclipses, para tu lugar.</li>
      <li><b><a href="${to('./?point=1')}">El teléfono levantado hacia el cielo</a>:</b> las estrellas, constelaciones, planetas y satélites en la dirección en que lo apuntas, con la imagen de la cámara detrás si quieres. La hora se puede adelantar hasta un día.</li>
      <li><b><a href="${to('that-night.html')}">El cielo de aquella noche</a>:</b> el cielo sobre cualquier lugar en cualquier fecha de 1900 a 2050. Se puede guardar como imagen, póster o vídeo corto.</li>
      <li><b><a href="${to('./')}">El mapa de todo el cielo</a>:</b> cada punto se abre en los 102 colores de SPHEREx y en 27 años de imágenes.</li>
      <li><b><a href="${to('games.html')}">Juegos</a>:</b> encontrar el punto que se movió y leer en su luz de qué está hecho un objeto.</li>
    </ul>
    <p>También hay <a href="https://play.google.com/store/apps/details?id=com.chronospherex.app" target="_blank" rel="noopener">una aplicación para Android</a>. El sitio y la aplicación son gratuitos, en seis idiomas.</p>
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
      <li><b>El cielo al levantar el teléfono:</b> distancias de las estrellas de Hipparcos (ESA; van Leeuwen 2007), líneas de las constelaciones de d3-celestial (Olaf Frohn), imágenes de la Luna, el Sol y los planetas de la NASA, órbitas de la Estación Espacial, la estación china y el telescopio Hubble de CelesTrak. Las imágenes de constelaciones con trajes y motivos de la estepa se hicieron para este sitio con inteligencia artificial (Nano Banana de Google), a partir de nuestras propias descripciones. Las demás parten de los dibujos de Johan Meuris para Stellarium (<a href="https://artlibre.org/licence/lal/en/">Free Art License 1.3</a>), que hemos convertido en líneas de luz.</li>
      <li><b>Las nubes de la noche:</b> la previsión abierta del centro meteorológico europeo ECMWF (CC BY 4.0), descargada cuatro veces al día y adaptada para este sitio.</li>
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
