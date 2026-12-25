// What the sky holds where the phone is aimed: the brightest stars under their names, well-known clusters, nebulae and
// galaxies, the site's own showcase objects, the Sun, the Moon and the planets, and the constellation any place lies
// in. The list is data/sky.json (made by spike/skylabels_build.py: places from SIMBAD, star names as approved by the
// International Astronomical Union, constellation borders from Roman 1987); the Sun, Moon and planets are worked out
// for the moment (ephem.js). Everything stays on the device.

import { wanderers, planet, COMETS, comet } from './ephem.js';

const RAD = Math.PI / 180;
let data = null, loading = null;

/** Fetch the list once. Resolves when it is there; rejects when it cannot be had (the map then shows no names). */
export function load() {
  if (data) return Promise.resolve(data);
  loading ||= fetch('data/sky.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(d => { data = d; return d; }).catch(e => { loading = null; throw e; });
  return loading;
}

const vec = (ra, dec) => { const a = ra * RAD, d = dec * RAD; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };

// Names as each language's own books, planetariums and sky apps give them, not word for word. Star names are the IAU's,
// the same in every language. The list's own names (data/sky.json) are the English ones.
// Constellations: English keeps the Latin names; one not given in a table has the same name there as in Latin.
const CON = {
  tr: { 'Andromeda': 'Andromeda', 'Antlia': 'Hava Pompası', 'Apus': 'Cennet Kuşu', 'Aquarius': 'Kova', 'Aquila': 'Kartal', 'Ara': 'Sunak',
    'Aries': 'Koç', 'Auriga': 'Arabacı', 'Boötes': 'Çoban', 'Caelum': 'Oyma Kalemi', 'Camelopardalis': 'Zürafa', 'Cancer': 'Yengeç',
    'Canes Venatici': 'Av Köpekleri', 'Canis Major': 'Büyük Köpek', 'Canis Minor': 'Küçük Köpek', 'Capricornus': 'Oğlak', 'Carina': 'Karina',
    'Cassiopeia': 'Kassiopeia', 'Centaurus': 'Erboğa', 'Cepheus': 'Kral', 'Cetus': 'Balina', 'Chamaleon': 'Bukalemun', 'Chamaeleon': 'Bukalemun',
    'Circinus': 'Pergel', 'Columba': 'Güvercin', 'Coma Berenices': 'Berenis’in Saçı', 'Corona Australis': 'Güney Tacı', 'Corona Borealis': 'Kuzey Tacı',
    'Corvus': 'Karga', 'Crater': 'Kupa', 'Crux': 'Güney Haçı', 'Cygnus': 'Kuğu', 'Delphinus': 'Yunus', 'Dorado': 'Kılıçbalığı', 'Draco': 'Ejderha',
    'Equuleus': 'Tay', 'Eridanus': 'Irmak', 'Fornax': 'Ocak', 'Gemini': 'İkizler', 'Grus': 'Turna', 'Hercules': 'Herkül', 'Horologium': 'Saat',
    'Hydra': 'Suyılanı', 'Hydrus': 'Küçük Suyılanı', 'Indus': 'Hintli', 'Lacerta': 'Kertenkele', 'Leo': 'Aslan', 'Leo Minor': 'Küçük Aslan',
    'Lepus': 'Tavşan', 'Libra': 'Terazi', 'Lupus': 'Kurt', 'Lynx': 'Vaşak', 'Lyra': 'Çalgı', 'Mensa': 'Masa Dağı', 'Microscopium': 'Mikroskop',
    'Monoceros': 'Tekboynuz', 'Musca': 'Sinek', 'Norma': 'Gönye', 'Octans': 'Oktant', 'Ophiuchus': 'Yılancı', 'Orion': 'Orion', 'Pavo': 'Tavus',
    'Pegasus': 'Pegasus', 'Perseus': 'Perseus', 'Phoenix': 'Anka', 'Pictor': 'Ressam Sehpası', 'Pisces': 'Balıklar', 'Pisces Austrinus': 'Güney Balığı',
    'Piscis Austrinus': 'Güney Balığı', 'Puppis': 'Pupa', 'Pyxis': 'Pusula', 'Reticulum': 'Ağ', 'Sagitta': 'Ok', 'Sagittarius': 'Yay', 'Scorpius': 'Akrep',
    'Sculptor': 'Heykeltıraş', 'Scutum': 'Kalkan', 'Serpens': 'Yılan', 'Sextans': 'Sekstant', 'Taurus': 'Boğa', 'Telescopium': 'Teleskop',
    'Triangulum': 'Üçgen', 'Triangulum Australe': 'Güney Üçgeni', 'Tucana': 'Tukan', 'Ursa Major': 'Büyük Ayı', 'Ursa Minor': 'Küçük Ayı',
    'Vela': 'Yelken', 'Virgo': 'Başak', 'Volans': 'Uçan Balık', 'Vulpecula': 'Tilki' },
  en: { 'Chamaleon': 'Chamaeleon', 'Pisces Austrinus': 'Piscis Austrinus' },          // as the list spells them, and as they are spelled
  de: { 'Antlia': 'Luftpumpe', 'Apus': 'Paradiesvogel', 'Aquila': 'Adler', 'Aquarius': 'Wassermann', 'Ara': 'Altar', 'Aries': 'Widder',
    'Auriga': 'Fuhrmann', 'Boötes': 'Bärenhüter', 'Canis Major': 'Großer Hund', 'Canis Minor': 'Kleiner Hund', 'Canes Venatici': 'Jagdhunde',
    'Caelum': 'Grabstichel', 'Camelopardalis': 'Giraffe', 'Capricornus': 'Steinbock', 'Carina': 'Schiffskiel', 'Cassiopeia': 'Kassiopeia',
    'Centaurus': 'Zentaur', 'Cepheus': 'Kepheus', 'Cetus': 'Walfisch', 'Chamaleon': 'Chamäleon', 'Circinus': 'Zirkel', 'Cancer': 'Krebs',
    'Columba': 'Taube', 'Coma Berenices': 'Haar der Berenike', 'Corona Australis': 'Südliche Krone', 'Corona Borealis': 'Nördliche Krone',
    'Crater': 'Becher', 'Crux': 'Kreuz des Südens', 'Corvus': 'Rabe', 'Cygnus': 'Schwan', 'Delphinus': 'Delphin', 'Dorado': 'Schwertfisch',
    'Draco': 'Drache', 'Equuleus': 'Füllen', 'Fornax': 'Chemischer Ofen', 'Gemini': 'Zwillinge', 'Grus': 'Kranich', 'Hercules': 'Herkules',
    'Horologium': 'Pendeluhr', 'Hydra': 'Wasserschlange', 'Hydrus': 'Kleine Wasserschlange', 'Indus': 'Indianer', 'Leo Minor': 'Kleiner Löwe',
    'Lacerta': 'Eidechse', 'Leo': 'Löwe', 'Lepus': 'Hase', 'Libra': 'Waage', 'Lupus': 'Wolf', 'Lynx': 'Luchs', 'Lyra': 'Leier', 'Mensa': 'Tafelberg',
    'Microscopium': 'Mikroskop', 'Monoceros': 'Einhorn', 'Musca': 'Fliege', 'Norma': 'Winkelmaß', 'Octans': 'Oktant', 'Ophiuchus': 'Schlangenträger',
    'Pavo': 'Pfau', 'Phoenix': 'Phönix', 'Pictor': 'Maler', 'Pisces Austrinus': 'Südlicher Fisch', 'Pisces': 'Fische', 'Puppis': 'Achterdeck',
    'Pyxis': 'Kompass', 'Reticulum': 'Netz', 'Sculptor': 'Bildhauer', 'Scorpius': 'Skorpion', 'Scutum': 'Schild', 'Serpens': 'Schlange',
    'Sextans': 'Sextant', 'Sagitta': 'Pfeil', 'Sagittarius': 'Schütze', 'Taurus': 'Stier', 'Telescopium': 'Teleskop',
    'Triangulum Australe': 'Südliches Dreieck', 'Triangulum': 'Dreieck', 'Tucana': 'Tukan', 'Ursa Major': 'Großer Bär', 'Ursa Minor': 'Kleiner Bär',
    'Vela': 'Segel', 'Virgo': 'Jungfrau', 'Volans': 'Fliegender Fisch', 'Vulpecula': 'Fuchs' },
  fr: { 'Andromeda': 'Andromède', 'Antlia': 'Machine pneumatique', 'Apus': 'Oiseau de paradis', 'Aquila': 'Aigle', 'Aquarius': 'Verseau',
    'Ara': 'Autel', 'Aries': 'Bélier', 'Auriga': 'Cocher', 'Boötes': 'Bouvier', 'Canis Major': 'Grand Chien', 'Canis Minor': 'Petit Chien',
    'Canes Venatici': 'Chiens de chasse', 'Caelum': 'Burin', 'Camelopardalis': 'Girafe', 'Capricornus': 'Capricorne', 'Carina': 'Carène',
    'Cassiopeia': 'Cassiopée', 'Centaurus': 'Centaure', 'Cepheus': 'Céphée', 'Cetus': 'Baleine', 'Chamaleon': 'Caméléon', 'Circinus': 'Compas',
    'Columba': 'Colombe', 'Coma Berenices': 'Chevelure de Bérénice', 'Corona Australis': 'Couronne australe', 'Corona Borealis': 'Couronne boréale',
    'Crater': 'Coupe', 'Crux': 'Croix du Sud', 'Corvus': 'Corbeau', 'Cygnus': 'Cygne', 'Delphinus': 'Dauphin', 'Dorado': 'Dorade', 'Draco': 'Dragon',
    'Equuleus': 'Petit Cheval', 'Eridanus': 'Éridan', 'Fornax': 'Fourneau', 'Gemini': 'Gémeaux', 'Grus': 'Grue', 'Hercules': 'Hercule',
    'Horologium': 'Horloge', 'Hydra': 'Hydre', 'Hydrus': 'Hydre mâle', 'Indus': 'Indien', 'Leo Minor': 'Petit Lion', 'Lacerta': 'Lézard',
    'Leo': 'Lion', 'Lepus': 'Lièvre', 'Libra': 'Balance', 'Lupus': 'Loup', 'Lyra': 'Lyre', 'Mensa': 'Table', 'Microscopium': 'Microscope',
    'Monoceros': 'Licorne', 'Musca': 'Mouche', 'Norma': 'Règle', 'Octans': 'Octant', 'Pavo': 'Paon', 'Pegasus': 'Pégase', 'Perseus': 'Persée',
    'Phoenix': 'Phénix', 'Pictor': 'Peintre', 'Pisces Austrinus': 'Poisson austral', 'Pisces': 'Poissons', 'Puppis': 'Poupe', 'Pyxis': 'Boussole',
    'Reticulum': 'Réticule', 'Sculptor': 'Sculpteur', 'Scorpius': 'Scorpion', 'Scutum': 'Écu', 'Serpens': 'Serpent', 'Sextans': 'Sextant',
    'Sagitta': 'Flèche', 'Sagittarius': 'Sagittaire', 'Taurus': 'Taureau', 'Telescopium': 'Télescope', 'Triangulum Australe': 'Triangle austral',
    'Triangulum': 'Triangle', 'Tucana': 'Toucan', 'Ursa Major': 'Grande Ourse', 'Ursa Minor': 'Petite Ourse', 'Vela': 'Voiles', 'Virgo': 'Vierge',
    'Volans': 'Poisson volant', 'Vulpecula': 'Petit Renard' },
  pl: { 'Antlia': 'Pompa', 'Apus': 'Ptak Rajski', 'Aquila': 'Orzeł', 'Aquarius': 'Wodnik', 'Ara': 'Ołtarz', 'Aries': 'Baran', 'Auriga': 'Woźnica',
    'Boötes': 'Wolarz', 'Canis Major': 'Wielki Pies', 'Canis Minor': 'Mały Pies', 'Canes Venatici': 'Psy Gończe', 'Caelum': 'Rylec',
    'Camelopardalis': 'Żyrafa', 'Capricornus': 'Koziorożec', 'Carina': 'Kil', 'Cassiopeia': 'Kasjopeja', 'Centaurus': 'Centaur', 'Cepheus': 'Cefeusz',
    'Cetus': 'Wieloryb', 'Chamaleon': 'Kameleon', 'Circinus': 'Cyrkiel', 'Cancer': 'Rak', 'Columba': 'Gołąb', 'Coma Berenices': 'Warkocz Bereniki',
    'Corona Australis': 'Korona Południowa', 'Corona Borealis': 'Korona Północna', 'Crater': 'Puchar', 'Crux': 'Krzyż Południa', 'Corvus': 'Kruk',
    'Cygnus': 'Łabędź', 'Delphinus': 'Delfin', 'Dorado': 'Złota Ryba', 'Draco': 'Smok', 'Equuleus': 'Źrebię', 'Eridanus': 'Erydan', 'Fornax': 'Piec',
    'Gemini': 'Bliźnięta', 'Grus': 'Żuraw', 'Hercules': 'Herkules', 'Horologium': 'Zegar', 'Hydrus': 'Wąż Wodny', 'Indus': 'Indianin',
    'Leo Minor': 'Mały Lew', 'Lacerta': 'Jaszczurka', 'Leo': 'Lew', 'Lepus': 'Zając', 'Libra': 'Waga', 'Lupus': 'Wilk', 'Lynx': 'Ryś',
    'Lyra': 'Lutnia', 'Mensa': 'Góra Stołowa', 'Microscopium': 'Mikroskop', 'Monoceros': 'Jednorożec', 'Musca': 'Mucha', 'Norma': 'Węgielnica',
    'Octans': 'Oktant', 'Ophiuchus': 'Wężownik', 'Pavo': 'Paw', 'Pegasus': 'Pegaz', 'Perseus': 'Perseusz', 'Phoenix': 'Feniks', 'Pictor': 'Malarz',
    'Pisces Austrinus': 'Ryba Południowa', 'Pisces': 'Ryby', 'Puppis': 'Rufa', 'Pyxis': 'Kompas', 'Reticulum': 'Sieć', 'Sculptor': 'Rzeźbiarz',
    'Scorpius': 'Skorpion', 'Scutum': 'Tarcza', 'Serpens': 'Wąż', 'Sextans': 'Sekstant', 'Sagitta': 'Strzała', 'Sagittarius': 'Strzelec',
    'Taurus': 'Byk', 'Telescopium': 'Teleskop', 'Triangulum Australe': 'Trójkąt Południowy', 'Triangulum': 'Trójkąt', 'Tucana': 'Tukan',
    'Ursa Major': 'Wielka Niedźwiedzica', 'Ursa Minor': 'Mała Niedźwiedzica', 'Vela': 'Żagiel', 'Virgo': 'Panna', 'Volans': 'Ryba Latająca',
    'Vulpecula': 'Lis' },
  es: { 'Andromeda': 'Andrómeda', 'Antlia': 'Máquina Neumática', 'Apus': 'Ave del Paraíso', 'Aquila': 'Águila', 'Aquarius': 'Acuario', 'Ara': 'Altar',
    'Auriga': 'Cochero', 'Boötes': 'Boyero', 'Canis Major': 'Can Mayor', 'Canis Minor': 'Can Menor', 'Canes Venatici': 'Perros de Caza',
    'Caelum': 'Cincel', 'Camelopardalis': 'Jirafa', 'Capricornus': 'Capricornio', 'Carina': 'Quilla', 'Cassiopeia': 'Casiopea',
    'Centaurus': 'Centauro', 'Cepheus': 'Cefeo', 'Cetus': 'Ballena', 'Chamaleon': 'Camaleón', 'Circinus': 'Compás', 'Cancer': 'Cáncer',
    'Columba': 'Paloma', 'Coma Berenices': 'Cabellera de Berenice', 'Corona Australis': 'Corona Austral', 'Corona Borealis': 'Corona Boreal',
    'Crater': 'Copa', 'Crux': 'Cruz del Sur', 'Corvus': 'Cuervo', 'Cygnus': 'Cisne', 'Delphinus': 'Delfín', 'Draco': 'Dragón',
    'Equuleus': 'Caballito', 'Eridanus': 'Erídano', 'Fornax': 'Horno', 'Gemini': 'Géminis', 'Grus': 'Grulla', 'Hercules': 'Hércules',
    'Horologium': 'Reloj', 'Hydra': 'Hidra', 'Hydrus': 'Hidra Macho', 'Indus': 'Indio', 'Leo Minor': 'León Menor', 'Lacerta': 'Lagarto',
    'Lepus': 'Liebre', 'Lupus': 'Lobo', 'Lynx': 'Lince', 'Lyra': 'Lira', 'Mensa': 'Mesa', 'Microscopium': 'Microscopio', 'Monoceros': 'Unicornio',
    'Musca': 'Mosca', 'Norma': 'Escuadra', 'Octans': 'Octante', 'Ophiuchus': 'Ofiuco', 'Orion': 'Orión', 'Pegasus': 'Pegaso', 'Perseus': 'Perseo',
    'Phoenix': 'Fénix', 'Pictor': 'Pintor', 'Pisces Austrinus': 'Pez Austral', 'Pisces': 'Piscis', 'Puppis': 'Popa', 'Pyxis': 'Brújula',
    'Reticulum': 'Retículo', 'Sculptor': 'Escultor', 'Scorpius': 'Escorpio', 'Scutum': 'Escudo', 'Serpens': 'Serpiente', 'Sextans': 'Sextante',
    'Sagitta': 'Flecha', 'Sagittarius': 'Sagitario', 'Taurus': 'Tauro', 'Telescopium': 'Telescopio', 'Triangulum Australe': 'Triángulo Austral',
    'Triangulum': 'Triángulo', 'Tucana': 'Tucán', 'Ursa Major': 'Osa Mayor', 'Ursa Minor': 'Osa Menor', 'Volans': 'Pez Volador', 'Vulpecula': 'Zorra' },
};
// Clusters, nebulae and galaxies: the list's short English names (e.g. 'North America') in each language's full name.
// A name not given here stays as it is (M13, Omega Centauri, Sgr A*, ...).
const DEEP = {
  tr: { 'M31 Andromeda': 'M31 Andromeda Galaksisi', 'M42 Orion': 'M42 Orion Bulutsusu', 'M45 Pleiades': 'M45 Ülker', 'LMC': 'Büyük Macellan Bulutu',
    'SMC': 'Küçük Macellan Bulutu', 'M1 Crab': 'M1 Yengeç Bulutsusu', 'M8 Lagoon': 'M8 Lagün Bulutsusu', 'M16 Eagle': 'M16 Kartal Bulutsusu',
    'M17 Omega': 'M17 Omega Bulutsusu', 'M20 Trifid': 'M20 Trifid Bulutsusu', 'M57 Ring': 'M57 Halka Bulutsusu', 'M27 Dumbbell': 'M27 Dambıl Bulutsusu',
    'M33 Triangulum': 'M33 Üçgen Galaksisi', 'M51 Whirlpool': 'M51 Girdap Galaksisi', 'M44 Beehive': 'M44 Arı Kovanı Kümesi', 'Carina': 'Karina Bulutsusu',
    'Tarantula': 'Tarantula Bulutsusu', 'Helix': 'Helix Bulutsusu', 'M104 Sombrero': 'M104 Sombrero Galaksisi', 'Rosette': 'Rozet Bulutsusu',
    'North America': 'Kuzey Amerika Bulutsusu', 'Double Cluster': 'Çift Küme' },
  de: { 'M31 Andromeda': 'M31 Andromedagalaxie', 'M42 Orion': 'M42 Orionnebel', 'M45 Pleiades': 'M45 Plejaden', 'LMC': 'Große Magellansche Wolke',
    'SMC': 'Kleine Magellansche Wolke', 'M1 Crab': 'M1 Krebsnebel', 'M8 Lagoon': 'M8 Lagunennebel', 'M16 Eagle': 'M16 Adlernebel',
    'M17 Omega': 'M17 Omeganebel', 'M20 Trifid': 'M20 Trifidnebel', 'M57 Ring': 'M57 Ringnebel', 'M27 Dumbbell': 'M27 Hantelnebel',
    'M33 Triangulum': 'M33 Dreiecksgalaxie', 'M51 Whirlpool': 'M51 Whirlpool-Galaxie', 'M44 Beehive': 'M44 Krippe', 'Carina': 'Carinanebel',
    'Tarantula': 'Tarantelnebel', 'Helix': 'Helixnebel', 'M104 Sombrero': 'M104 Sombrerogalaxie', 'Rosette': 'Rosettennebel',
    'North America': 'Nordamerikanebel', 'Double Cluster': 'h und χ Persei' },
  fr: { 'M31 Andromeda': 'M31 Galaxie d’Andromède', 'M42 Orion': 'M42 Nébuleuse d’Orion', 'M45 Pleiades': 'M45 Pléiades', 'LMC': 'Grand Nuage de Magellan',
    'SMC': 'Petit Nuage de Magellan', 'M1 Crab': 'M1 Nébuleuse du Crabe', 'M8 Lagoon': 'M8 Nébuleuse de la Lagune', 'M16 Eagle': 'M16 Nébuleuse de l’Aigle',
    'M17 Omega': 'M17 Nébuleuse Oméga', 'M20 Trifid': 'M20 Nébuleuse Trifide', 'M57 Ring': 'M57 Nébuleuse de l’Anneau', 'M27 Dumbbell': 'M27 Nébuleuse de l’Haltère',
    'M33 Triangulum': 'M33 Galaxie du Triangle', 'M51 Whirlpool': 'M51 Galaxie du Tourbillon', 'M44 Beehive': 'M44 Amas de la Crèche', 'Carina': 'Nébuleuse de la Carène',
    'Tarantula': 'Nébuleuse de la Tarentule', 'Helix': 'Nébuleuse de l’Hélice', 'M104 Sombrero': 'M104 Galaxie du Sombrero', 'Rosette': 'Nébuleuse de la Rosette',
    'North America': 'Nébuleuse de l’Amérique du Nord', 'Double Cluster': 'Double amas de Persée' },
  pl: { 'M31 Andromeda': 'M31 Galaktyka Andromedy', 'M42 Orion': 'M42 Mgławica Oriona', 'M45 Pleiades': 'M45 Plejady', 'LMC': 'Wielki Obłok Magellana',
    'SMC': 'Mały Obłok Magellana', 'M1 Crab': 'M1 Mgławica Kraba', 'M8 Lagoon': 'M8 Mgławica Laguna', 'M16 Eagle': 'M16 Mgławica Orzeł',
    'M17 Omega': 'M17 Mgławica Omega', 'M20 Trifid': 'M20 Mgławica Trójlistna Koniczyna', 'M57 Ring': 'M57 Mgławica Pierścień', 'M27 Dumbbell': 'M27 Mgławica Hantle',
    'M33 Triangulum': 'M33 Galaktyka Trójkąta', 'M51 Whirlpool': 'M51 Galaktyka Wir', 'M44 Beehive': 'M44 Żłóbek', 'Carina': 'Mgławica Carina',
    'Tarantula': 'Mgławica Tarantula', 'Helix': 'Mgławica Ślimak', 'M104 Sombrero': 'M104 Galaktyka Sombrero', 'Rosette': 'Mgławica Rozeta',
    'North America': 'Mgławica Ameryka Północna', 'Double Cluster': 'Podwójna Gromada Perseusza' },
  es: { 'M31 Andromeda': 'M31 Galaxia de Andrómeda', 'M42 Orion': 'M42 Nebulosa de Orión', 'M45 Pleiades': 'M45 Pléyades', 'LMC': 'Gran Nube de Magallanes',
    'SMC': 'Pequeña Nube de Magallanes', 'M1 Crab': 'M1 Nebulosa del Cangrejo', 'M8 Lagoon': 'M8 Nebulosa de la Laguna', 'M16 Eagle': 'M16 Nebulosa del Águila',
    'M17 Omega': 'M17 Nebulosa Omega', 'M20 Trifid': 'M20 Nebulosa Trífida', 'M57 Ring': 'M57 Nebulosa del Anillo', 'M27 Dumbbell': 'M27 Nebulosa Dumbbell',
    'M33 Triangulum': 'M33 Galaxia del Triángulo', 'M51 Whirlpool': 'M51 Galaxia del Remolino', 'M44 Beehive': 'M44 Cúmulo del Pesebre', 'Carina': 'Nebulosa de Carina',
    'Tarantula': 'Nebulosa de la Tarántula', 'Helix': 'Nebulosa de la Hélice', 'M104 Sombrero': 'M104 Galaxia del Sombrero', 'Rosette': 'Nebulosa Roseta',
    'North America': 'Nebulosa Norteamérica', 'Double Cluster': 'Doble Cúmulo de Perseo' },
};

/** The constellation a place of the sky (degrees, J2000) lies in, in the language given; '' before the list has come. */
export const constellation = (ra, dec, lang) => { const c = latin(ra, dec); return CON[lang]?.[c] || c; };
/** The same by its name in the list (data/sky.json), which is the key of every table. */
export function latin(ra, dec) {
  if (!data) return '';
  const { rows, names, to1875: M } = data.cons, v = vec(ra, dec);
  // the borders were drawn along the coordinates of 1875: turn the place into those first
  const x = M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], y = M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], z = M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2];
  const hours = ((Math.atan2(y, x) / RAD + 360) % 360) / 15, d = Math.asin(Math.max(-1, Math.min(1, z))) / RAD;
  for (const [lo, hi, south, k] of rows) if (d >= south && hours >= lo && hours < hi) return names[k];          // the rows run from north to south: the first that fits
  return '';
}

// A constellation by its name: its middle and how wide it is, from its borders (sampled once over the sphere in the
// coordinates of 1875, where the borders run along the lines of the grid, and turned back to those of 2000).
let middles = null;
const foldName = s => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');
function conMiddles() {
  if (middles || !data) return middles;
  const { rows, names, to1875: M } = data.cons, n = names.length, sum = Array.from({ length: n }, () => [0, 0, 0, 0]), step = 1.5;
  for (let d = -90 + step / 2; d < 90; d += step) {
    const cd = Math.cos(d * RAD), dh = step / 15 / Math.max(cd, 0.02);
    for (let h = dh / 2; h < 24; h += dh) {
      let k = -1; for (const [lo, hi, south, i] of rows) if (d >= south && h >= lo && h < hi) { k = i; break; }
      if (k < 0) continue;
      const a = h * 15 * RAD, s = sum[k]; s[0] += cd * Math.cos(a); s[1] += cd * Math.sin(a); s[2] += Math.sin(d * RAD); s[3]++;
    }
  }
  const cell = step * step;          // square degrees a sample stands for (equal-area steps)
  middles = sum.map(([x, y, z, c]) => {
    // back from 1875 to 2000: the matrix turns 2000 into 1875, its transpose turns back
    const X = M[0][0] * x + M[1][0] * y + M[2][0] * z, Y = M[0][1] * x + M[1][1] * y + M[2][1] * z, Z = M[0][2] * x + M[1][2] * y + M[2][2] * z, r = Math.hypot(X, Y, Z) || 1;
    return { ra: ((Math.atan2(Y, X) / RAD) + 360) % 360, dec: Math.asin(Z / r) / RAD, radius: Math.sqrt(c * cell / Math.PI) };
  });
  return middles;
}
// What people call things, in the site's six languages, where the lists have another name for it: the North Star, the evening star, the Big Dipper.
// Any name is understood in any language. Uranus and Neptune are not among the names on the map (the eye does not see them): they are found by asking.
const SPOKEN = {
  moon: 'moon, full moon, ay, dolunay, hilal, mond, vollmond, lune, pleine lune, księżyc, pełnia, luna, luna llena',
  sun: 'sun, güneş, sonne, soleil, słońce, sol',
  mercury: 'mercury, merkür, merkur, mercure, merkury, mercurio', mars: 'mars, marte', jupiter: 'jupiter, jüpiter, jowisz, júpiter', saturn: 'saturn, satürn, saturne, saturno',
  venus: 'venus, venüs, vénus, wenus, evening star, morning star, çoban yıldızı, akşam yıldızı, sabah yıldızı, zühre, abendstern, morgenstern, étoile du berger, étoile du soir, étoile du matin, gwiazda wieczorna, gwiazda poranna, jutrzenka, lucero, lucero del alba, lucero de la tarde, lucero de la mañana',
  encke: 'encke, 2p, 2p/encke, comet encke, encke’s comet, encke kuyrukluyıldızı, encke kuyruklu yıldızı, komet encke, comète encke, kometa enckego, cometa encke',
  honda: '45p, honda, honda-mrkos-pajdusakova, 45p/honda-mrkos-pajdusakova, comet 45p, 45p kuyrukluyıldızı, 45p kuyruklu yıldızı, komet 45p, comète 45p, kometa 45p, cometa 45p',
  uranus: 'uranus, uranüs, uran, urano', neptune: 'neptune, neptün, neptun, neptuno',
  iss: 'iss, space station, international space station, uzay istasyonu, uluslararası uzay istasyonu, raumstation, internationale raumstation, station spatiale, station spatiale internationale, stacja kosmiczna, międzynarodowa stacja kosmiczna, estación espacial, estación espacial internacional',
  css: 'tiangong, chinese space station, çin uzay istasyonu, chinesische raumstation, station spatiale chinoise, chińska stacja kosmiczna, estación espacial china',
  hst: 'hst, hubble, hubble teleskobu, hubble uzay teleskobu, hubble space telescope, hubble telescope, hubble-teleskop, télescope hubble, teleskop hubble’a, telescopio hubble',
  '*Polaris': 'north star, pole star, polar star, kutup yıldızı, kuzey yıldızı, demirkazık, polarstern, nordstern, étoile polaire, étoile du nord, gwiazda polarna, estrella polar, estrella del norte',
  '*Sirius': 'dog star, akyıldız, hundsstern, étoile du chien, psia gwiazda, estrella perro',
  '*Alnilam': 'orion’s belt, orions belt, belt of orion, orion kuşağı, orion’un kuşağı, avcının kemeri, oriongürtel, gürtel des orion, ceinture d’orion, pas oriona, cinturón de orión, tres marías',
  '=Ursa Major': 'big dipper, the plough, great bear, büyük kepçe, büyük cezve, cezve, yedigir, großer wagen, großer bär, grande ourse, grand chariot, grande casserole, wielki wóz, wielka niedźwiedzica, osa mayor, carro mayor',
  '=Ursa Minor': 'little dipper, little bear, küçük kepçe, küçük cezve, kleiner wagen, kleiner bär, petite ourse, petit chariot, petite casserole, mały wóz, mała niedźwiedzica, osa menor, carro menor',
  '=Crux': 'southern cross, güney haçı, kreuz des südens, croix du sud, krzyż południa, cruz del sur', '=Orion': 'avcı, the hunter',
  '+M45 Pleiades': 'pleiades, seven sisters, süreyya, ülker, yedi kardeşler, yedi kız kardeş, plejaden, siebengestirn, pléiades, plejady, pléyades, siete hermanas, siete cabritillas',
};
const spoken = {}, foldMore = s => foldName(String(s || '').replace(/[łŁ]/g, 'l').replace(/ß/g, 'ss'));
for (const [what, names] of Object.entries(SPOKEN)) for (const n of names.split(', ')) spoken[foldMore(n)] = what;
/** What an everyday name stands for: { id } the Sun, the Moon, a planet or a station; { star }, { con }, { deep }: a name in the lists. Null for any other text. */
export function meant(text) {
  const bare = String(text || '').trim().replace(/^(the|der|die|das|le|la|el|los|las|les)\s+|^l[’']/i, ''), what = spoken[foldMore(text)] || spoken[foldMore(bare)];
  if (!what) return null;
  const name = what.slice(1); return what[0] === '*' ? { star: name } : what[0] === '=' ? { con: name } : what[0] === '+' ? { deep: name } : { id: what };
}
/** Uranus or Neptune at a moment, as a thing that can be named; null for any other. */
export function farPlanet(id, ms, say) { if (id !== 'uranus' && id !== 'neptune') return null; const p = planet(id, ms); return { id, dim: true, name: say(id), ...p, kind: 'body', rank: -4, v: vec(p.ra, p.dec) }; }
/** A constellation named in the text (its Latin name, or its name in the language's own table, with or without the word
 *  for constellation): { latin, name, ra, dec, fov } (fov: a width of map that holds it), or null. Null before the list has come. */
export function findConstellation(text, lang) {
  if (!data) return null;
  const often = meant(text)?.con, q = foldName(often || text).replace(/takimyildizi|takimyildiz|constellation|sternbild|gwiazdozbior|constelacion/g, '');
  if (q.length < 3) return null;
  const { names } = data.cons;
  const k = names.findIndex(n => foldName(n) === q || Object.values(CON).some(t => t[n] && foldName(t[n]) === q));
  if (k < 0) return null;
  const m = conMiddles()[k], latin = names[k];
  return { latin, name: CON[lang]?.[latin] || latin, ra: m.ra, dec: m.dec, fov: Math.min(80, Math.max(14, 2.8 * m.radius)) };
}

/**
 * Everything that can carry a name, for a moment (ms since 1970) and a place on Earth (for the Moon):
 * [{ name, ra, dec, kind, rank, v, query | target, also }], `rank` the lower the more worth showing, `v` the unit vector,
 * `also` the list's English name of a cluster, nebula or galaxy named otherwise in `lang` (so that it can still be searched for).
 * kind: 'body' (Sun, Moon, planets: named by `say(id)`), 'target' (the site's showcase), 'star', 'deep'.
 */
export function things(ms, lat, lon, targets, say, lang) {
  if (!data) return [];
  const out = [];
  for (const b of wanderers(ms, lat, lon)) out.push({ id: b.id, lit: b.lit, name: say(b.id), ra: b.ra, dec: b.dec, kind: 'body', rank: b.id === 'sun' || b.id === 'moon' ? -6 : -5 });
  for (const c of COMETS) if (ms > c.from && ms < c.to) out.push({ id: c.id, comet: c, name: say(c.id), ...comet(c, ms), kind: 'body', rank: -4 });
  for (const t of targets) out.push({ name: t.label, ra: t.ra, dec: t.dec, kind: 'target', rank: -3, target: t });
  for (const [name, ra, dec, v, query] of data.stars) out.push({ name, ra, dec, kind: 'star', rank: v, query });          // a star's rank is its brightness
  for (const [name, ra, dec, width, query] of data.deep) {          // among the stars of the first magnitude
    const own = DEEP[lang]?.[name];
    out.push({ name: own || name, ra, dec, kind: 'deep', rank: 1.2, query, width, ...(own ? { also: name } : {}) });
  }
  for (const o of out) o.v = vec(o.ra, o.dec);
  // a showcase object that is also on the list of stars or of clusters (the Pleiades, say) is named once, as the showcase
  return out.filter(o => o.kind === 'target' || o.kind === 'body' || !out.some(t => t.kind === 'target' && t.v[0] * o.v[0] + t.v[1] * o.v[1] + t.v[2] * o.v[2] > 0.99996));          // within half a degree
}

// Better seen at 3.3 µm (frame 62 of the map): there these show their clouds and rings, at the 1.35 µm the map opens with hardly more than
// stars (the Helix is an empty field there). Looked at one by one, 25 December 2026; scripts/build_point_pics.py cuts their pictures from that frame.
const DUSTY = new Set(['M 42', 'M 1', 'M 8', 'M 16', 'M 17', 'M 20', 'M 57', 'NGC 3372', 'NGC 2070', 'NGC 7293', 'NGC 2237', 'NGC 7000', 'rho Oph']);
// In most it is their dust that shines there (its hydrocarbon molecules). Not in these: the Crab's light comes from fast electrons, the two shells' mostly from gas.
const DUSTLESS = new Set(['M 1', 'M 57', 'NGC 7293']);
/** Whether a place is the middle of such a nebula; `byDust`: of one whose dust it is that shines. */
export const dusty = (ra, dec, byDust = false) => !!data && data.deep.some(([, r, d, , query]) => DUSTY.has(query) && !(byDust && DUSTLESS.has(query)) && Math.abs(d - dec) < 0.05 && Math.abs(((r - ra + 540) % 360) - 180) * Math.cos(dec * Math.PI / 180) < 0.05);
/** Whether a place is one of the bright stars of the list, whose middle is missing from SPHEREx's map. */
export const brightAt = (ra, dec) => !!data && data.stars.some(([, r, d]) => Math.abs(d - dec) < 0.02 && Math.abs(((r - ra + 540) % 360) - 180) * Math.cos(dec * Math.PI / 180) < 0.02);
/** What keeps its place and has a name: the bright stars, and the well-known clusters, nebulae and galaxies, the brightest first. Empty before the list has come. */
export const fixed = lang => things(0, 0, 0, [], id => id, lang).filter(o => o.kind === 'star' || o.kind === 'deep').sort((a, b) => a.rank - b.rank);

/** The cosine of the angle between a thing and a place of the sky. */
export const cosTo = (thing, ra, dec) => { const c = vec(ra, dec); return thing.v[0] * c[0] + thing.v[1] * c[1] + thing.v[2] * c[2]; };

// checked against the 5,000 stars of data/nightstars.json: Acrux is two stars in the list and one to the eye, Alpheratz and Mirach are
// alike to a hundredth, and the brightest of Vela has no name
let leaders = null;
/** The brightest star of a constellation (by its name in the list) that has a name of its own, or ''. */
export function brightest(con) {
  if (!data) return '';
  if (!leaders) { leaders = { Crux: 'Acrux', Andromeda: 'Alpheratz', Vela: '' }; for (const [name, ra, dec] of [...data.stars].sort((a, b) => a[3] - b[3])) leaders[latin(ra, dec)] ??= name; }
  return leaders[con] || '';
}

/** The names of all the constellations in a language. */
export const constellations = lang => (data ? data.cons.names.map(n => CON[lang]?.[n] || n) : []);
