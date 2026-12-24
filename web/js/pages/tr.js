// The four information pages in Turkish. The English text is in ../pages.js: keep the two in step.
export default {
  nav: { spherex: 'SPHEREx nedir?', how: 'Nasıl çalışır?', about: 'Hakkında' },
  figure: {
    label: 'Rengi bir kenarından ötekine değişen bir filtre; aynı yıldız her pozda başka bir renge düşer',
    exposure: 'poz',
    caption: 'Teleskop gökyüzünde adım adım ilerler; böylece aynı yıldız her pozda filtrenin başka bir rengine düşer.',
  },
  sheets: ({ TEAM, figure, team, to }) => ({
    spherex: () => `
    <p class="eyebrow">Görev</p>
    <h1>SPHEREx nedir?</h1>
    <p class="lead">SPHEREx, bütün gökyüzünü kızılötesi ışığın 102 renginde fotoğraflayan bir NASA uzay teleskobudur. Sonra bunu altı ayda bir yeniden yapar.</p>
    <div class="statgrid">
      <div><b>102</b><span>renk, 0,75 ile 5 mikron arasında</span></div>
      <div><b>6 ay</b><span>bütün gökyüzünü bir kez haritalamak için</span></div>
      <div><b>2025</b><span>11 Mart’ta fırlatıldı</span></div>
      <div><b>6,15″</b><span>bir pikselin kapladığı gökyüzü parçası</span></div>
    </div>
    <h2>Neden kızılötesi?</h2>
    <p>Kızılötesi, gözümüzün görebildiğinden daha uzun dalga boylu ışıktır. Soğuk cisimler bu ışıkta parlar: kahverengi cüceler, toz bulutları, ömrünün sonuna yaklaşmış dev yıldızlar. Çok uzak galaksilerin ışığı bize bu dalga boylarına uzamış olarak ulaşır. Su, karbondioksit ve metan gibi moleküllerin her biri kızılötesi ışığı kendine özgü dalga boylarında soğurur; bu yüzden bir cismin kızılötesi renkleri onun neyden oluştuğunu ele verir.</p>
    <h2>Filtre tekerleği olmadan 102 renk</h2>
    <p>Çoğu kamera bir seferde tek bir renk çeker. SPHEREx ise rengi bir kenarından ötekine yumuşakça değişen filtrelerin ardından bakar. Teleskop gökyüzünde adım adım ilerledikçe her yıldız her pozda filtrenin başka bir yerine düşer ve başka bir renkte kaydedilir.</p>
    ${figure}
    <p>Bir yıldızın yeterince pozunu toplayınca bütün spektrumu elinizde olur. ChronosphereX’te zaman çizgisinde ilerlerken spektrumun da oluşması bu yüzden.</p>
    <h2>Ne için yapıldı</h2>
    <ul>
      <li><b>Evrenin ilk anı.</b> 450 milyondan fazla galaksiyi üç boyutlu haritalayarak Büyük Patlama’dan sonraki ilk anda neler olduğuna dair düşünceleri sınar.</li>
      <li><b>Galaksilerin tarihi.</b> Tek tek görülemeyecek kadar sönük olanlar da içinde, bütün galaksilerin toplam ışımasını ölçer.</li>
      <li><b>Su ve yaşamın yapı taşları.</b> Yıldızların ve gezegenlerin oluştuğu bulutlardaki donmuş suyu, karbondioksiti ve öteki buzları tarar.</li>
    </ul>
    <h2>Bu arada yaptığı başka bir şey</h2>
    <p>SPHEREx gökyüzünün her noktasına tekrar tekrar döndüğü için <b>hareket eden ya da değişen</b> her şeyi de kaydeder: asteroitler, kuyruklu yıldızlar, yakından geçen yıldızlar, kahverengi cüceler, şişip büzülen ya da ani parlamalar yapan yıldızlar. Yüz milyonlarca yıldızı ve galaksiyi fotoğraflar. Bu, herhangi bir ekibin tek tek bakabileceğinden çok daha fazladır. Bu araç, daha çok insan bakabilsin diye var.</p>
    <details class="from"><summary>Kaynaklar</summary><p class="fine"><a href="https://www.jpl.nasa.gov/missions/spherex/" target="_blank" rel="noopener">NASA/JPL görev sayfası</a> · <a href="https://science.nasa.gov/mission/spherex/" target="_blank" rel="noopener">NASA Science</a> · <a href="https://irsa.ipac.caltech.edu/Missions/spherex.html" target="_blank" rel="noopener">NASA/IPAC arşivinde SPHEREx</a></p></details>`,

    how: () => `
    <p class="eyebrow">Perde arkası</p>
    <h1>Nasıl çalışır?</h1>
    <p class="lead">Gökyüzünde bir noktaya tıklarsınız. Birkaç saniye sonra SPHEREx’in o noktadan çektiği bütün görüntüler hizalanmış olarak oynar, yanında da neyin yerinden oynadığını ya da değiştiğini anlatan birkaç satır belirir. Spektrum ve diğer bütün ölçümler tek dokunuş ötede. Arada şunlar olur.</p>
    <ol>
      <li><b>Gökyüzü dizininde arama.</b> Herkese açık bütün SPHEREx pozlarının, yaklaşık 1,6 milyon pozun, küçük bir dizini hangilerinin sizin noktanızın yakınına bakmış olduğunu söyler. Dizin belirli aralıklarla NASA’nın arşivinden yeniden kurulur; böylece yeni veri sürümleri kimse koda dokunmadan görünür.</li>
      <li><b>Yalnızca gereken pikselleri okuma.</b> Tam bir poz 60 megabayttan büyük bir dosyadır. Tarayıcınız dosyanın baş kısmını ve yalnızca noktanızın çevresindeki birkaç yüz kilobaytlık küçük piksel bloğunu, doğrudan NASA’nın buluttaki herkese açık verisinden okur.</li>
      <li><b>Görüntüleri hizalama.</b> Her poz başka bir açıyla çekilmiştir. Her blok, dosyada saklanan konum bilgisi kullanılarak kuzey yukarıda olacak biçimde aynı çerçeveye yeniden çizilir ve gökyüzü arka planının ışıması çıkarılır.</li>
      <li><b>Her pikselin rengini bulma.</b> Her poz noktanızı başka bir dalga boyunda kaydeder. Bu dalga boyu her dosyanın içindeki bir tablodan okunur.</li>
      <li><b>Hesabı sizin cihazınızda yapma.</b> Parlaklık, üst üste toplama, çıkarma, renkli görüntüler, ölçümler ve grafikler tarayıcınızda hesaplanır; her düğmenin anında yanıt vermesi bundandır.</li>
      <li><b>Ne olduğunu söyleme.</b> SIMBAD kataloğuna o konumda ne bulunduğu sorulur. Kataloglar bir yıldızın 2000 yılında nerede olduğunu saklar; bu yüzden o zamandan beri yer değiştirmiş yakın yıldızlar eşleştirmeden önce bugünün tarihine taşınır.</li>
    </ol>
    <h2>Sunucu yok, internet olmadan da çalışır</h2>
    <p>ChronosphereX’in kendi sunucusu yoktur. Sayfa bir dizi sabit dosyadan oluşur; geri kalan her şeyi tarayıcınız doğrudan NASA’nın herkese açık verisinden alır. Yani bizim tarafımızda çalışır durumda tutulacak ya da çökebilecek bir şey yok. Cihazınız son açtığınız beş yeri saklar. Rehberli turun tamamını da açılış sayfasındaki düğmeyle kaydedip internet olmadan kullanabilirsiniz.</p>
    <h2>Gördüklerinizi nasıl okumalı</h2>
    <ul>
      <li><b>Gözlemler.</b> SPHEREx gökyüzünün çoğu bölümüne yaklaşık altı ayda bir geri gelir ve her gözlem birkaç günden birkaç haftaya kadar sürer. Her gözlem için üst üste toplanmış tek bir görüntü sırayla gösterilince küçük bir yer değişimi kolayca görülür. Güneş Sistemi düzleminin kutuplarına yakın yerlere neredeyse her yörüngede baktığı için orada görüntüler aylara göre gruplanır.</li>
      <li><b>Yer değişimi tablosu.</b> Hareket eden bir cisim için her gözlemde ölçülen konum, kataloğun öngördüğüyle karşılaştırılır: gökyüzündeki düzgün hareketi ve en yakın yıldızlar için Dünya’nın yörüngesinden kaynaklanan yıllık paralaks kayması. Hareket, cismi gören her dedektörde ayrı ayrı ölçülür ve dedektörler birbiriyle karşılaştırılır.</li>
      <li><b>Spektrum.</b> Her nokta bir pozdur: dalga boyu ve halka içindeki noktanın o pozdaki parlaklığı. Noktalar gözleme göre renklendirilir.</li>
      <li><b>Molekül bantları.</b> Gölgeli şeritler yaygın moleküllerin ışığı soğurduğu yerleri gösterir. Tablo, orada ne kadar soğurma ölçüldüğünü bildirir.</li>
      <li><b>Komşularıyla karşılaştırma.</b> Parlaklık eğrisinin altında, halka içindeki noktanın gözlemler arasındaki değişimi aynı görüntülerdeki sıradan yıldızlarla karşılaştırılır. Onlar sabit kalmış, nokta kalmamışsa değişim gerçektir, kameranın bir kusuru değildir. Aynısı konumu için de yapılır.</li>
      <li><b>Her yıldız kontrol edilir.</b> Görüntülerin altında, alandaki her net yıldız hiçbir katalog kullanılmadan hareket ve parlaklık değişimi açısından sınanır. Öne çıkan birkaçı listelenir ve bir baklava işaretiyle gösterilir. İşaret, bakmak için bir nedendir, bir bulgu değil.</li>
      <li><b>Yıllar.</b> SPHEREx gökyüzünü ancak bir buçuk yıldır izliyor: çoğu yıldızın yer değiştirmesine yetmeyecek kadar kısa. Yıllar görünümü daha eski teleskopları ekler: her yere 1997 ile 2001 arasında bir gece bakan 2MASS, 2010’da WISE ve NEOWISE adıyla 2014’ten 2024’e altı ayda bir. Beş test nesnesinde bu teleskopların kendi pozları SPHEREx görüntüleriyle aynı çerçevede hizalanır; başka her yerde 2MASS ve AllWISE gökyüzü haritaları. Katalogdaki bir yıldız her resimde bulunur ve hareketi bütün süre boyunca ölçülür: Barnard Yıldızı için yılda 10,42 yay saniyesi, katalogda 10,39. Yalnızca en uzun dalga boylarında görünen bir cisim, WISE 0855 gibi, soğuktur: bu tür dünyalar böyle bulunur.</li>
    </ul>
    <h2>Bulunduğunuz yerin gökyüzü</h2>
    <p>“Bu gece”, “O gece gökyüzü” ve “Göğe tut” cihazınızda hesaplanır: yerden, tarihten ve saatten Güneş’in, Ay’ın, gezegenlerin ve yıldızların nerede durduğu bulunur. Yalnızca bulut tahmini ve uyduların yörüngeleri indirilir. Tahmin on derecelik kareler halinde gelir, yani tam yeriniz gönderilmez.</p>
    <h2 id="limits">Size söyleyemeyecekleri</h2>
    <ul>
      <li>Burada ölçülen hareket, bu sayfanın birkaç görüntüden yaptığı kendi tahminidir. Öğrenmek ve keşfetmek içindir. Bir katalog (Gaia, SIMBAD) değer veriyorsa esas alınacak olan odur. Sayfa katalog değerini kendi sayısının yanında gösterir ve kendi sayısının ne kadar şaşabileceğini söyler.</li>
      <li>Sayfanın kendi sayısının yanındaki ±, o sayının ne kadar şaşabileceğini gösterir. Yıllar görünümünde (2MASS, WISE, SPHEREx) sayfa, yıldızın her görüntüdeki konumundan düz bir çizgi geçirir: ± bu çizginin eğimindeki belirsizliktir ve tek bir görüntüdeki konum saçılmasının, ilk ve son görüntü arasındaki yıllara bölünmüş halinden küçük alınmaz. SPHEREx’in kendi gözlemlerinde ise konumların ilk ve son gözlem arasında ne kadar yakın çıktığına bakılır ve bu, aradaki süreye bölünür; birden çok dedektör ölçtüyse pay, dedektörlerin birbirinden farkından küçük alınmaz. Bu, saçılmadan çıkarılan basit bir tahmindir, tam bir hata analizi değildir: bir görüntüdeki her kusuru hesaba katmaz.</li>
      <li>Bir SPHEREx pikseli 6,15 yay saniyesi kaplar. Gökyüzündeki yeri en hızlı değişen yıldız bile yılda iki pikselden az yer değiştirir; bu yüzden hareket, gözlemler arasında küçük bir sıçrama olarak görülür, uzayan bir iz olarak görülmez.</li>
      <li>Ölçümler basit, sabit bir daire kullanır; keşfetmek içindir, bilimsel yayın için değil. Çok parlak yıldızlar dedektörü doyurur; onlarda bunun yerine yıldızın sönük dış ışıması ölçülür ve her dedektör komşusuna eklenir: spektrumun genel biçimi doğrudur, düzeyi ve ince ayrıntısı yaklaşıktır.</li>
      <li>Bir molekülün dalga boyundaki soğurma izi bir ipucudur, kesin bir tespit değil.</li>
      <li>Sıradan yıldızlarda konumlar yay saniyesinin onda birkaçı kadar bir doğrulukla yinelenir; ama kamerayı doyurmaya yakın bir yıldız tek bir gözlemde bir yay saniyesi ya da daha fazla sapabilir.</li>
      <li>Buradaki hiçbir şey bir keşif iddiası değildir. Yeni görünen bir şey, onu her cisimden bağlantısı verilen öteki araçlarda kontrol etmek için bir nedendir.</li>
    </ul>`,

    about: () => `
    <p class="eyebrow">Hakkında</p>
    <h1>Daha çok insan bakabilsin diye yapıldı</h1>
    <p class="lead">ChronosphereX’i ${TEAM.name} takımı geliştiriyor. SPHEREx verisinden hazırladığımız galaksi merkezi animasyonu 25 Kasım 2026’da NASA’nın <a href="https://science.nasa.gov/image-article/apod-2026-november-25-spherex-seeing-through-dust/" target="_blank" rel="noopener">Günün Astronomi Fotoğrafı</a> (APOD) sayfasında yayımlandı.</p>
    <h2>Sitede neler var</h2>
    <ul>
      <li><b><a href="${to('tonight.html')}">Bu gece</a>:</b> bulunduğunuz yer için Ay, gezegenler ve görünecekleri saatler, gecenin bulutları, Uzay İstasyonu’nun geçişleri, sıradaki göktaşı yağmurları ve tutulmalar.</li>
      <li><b><a href="${to('./?point=1')}">Göğe tut</a>:</b> telefonu tuttuğunuz yöndeki yıldızlar, takımyıldızlar, gezegenler ve uydular. İsterseniz arkalarında kameranın görüntüsü olur. Saat bir gün ileriye kadar alınabilir.</li>
      <li><b><a href="${to('that-night.html')}">O gece gökyüzü</a>:</b> 1900’den 2050’ye istediğiniz tarihte, istediğiniz yerin gökyüzü. Resim, poster ya da kısa video olarak kaydedilebilir.</li>
      <li><b><a href="${to('./')}">Bütün gökyüzünün haritası</a>:</b> her nokta SPHEREx’in 102 renginde ve 27 yılın görüntülerinde açılır.</li>
      <li><b><a href="${to('games.html')}">Oyunlar</a>:</b> hareket eden noktayı bulmak ve bir cismin neden yapıldığını ışığından okumak.</li>
    </ul>
    <p><a href="https://play.google.com/store/apps/details?id=com.chronospherex.app" target="_blank" rel="noopener">Android uygulaması</a> da var. Site ve uygulama ücretsizdir, altı dilde çalışır.</p>
    ${team('Ekip')}
    <h2>Neden yaptık</h2>
    <p>Plüton 1930’da iki fotoğrafı karşılaştıran bir insan tarafından bulundu. İnsanlar hala yeni dünyaları bu yolla buluyor. SOHO uzay aracının görüntülerinde keşfedilen 5.000’den fazla kuyruklu yıldızın çoğunu ve NASA’nın WISE teleskobunun görüntülerindeki yaklaşık 3.000 kahverengi cüce adayını gönüllüler fark etti. SPHEREx şimdi yüz milyonlarca cismi tekrar tekrar fotoğraflıyor. Bu, herhangi bir uzman grubunun inceleyebileceğinden çok daha fazlası.</p>
    <p>Hiç astronomi eğitimi almamış birinin gökyüzünde bir nokta seçip orada bir şeyin hareket edip etmediğini ya da değişip değişmediğini kendi gözüyle görebileceği, sonra da bunu tek tıkla bağımsız kaynaklarla karşılaştırabileceği bir araç istedik.</p>
    <p>Güneş Sistemi’nin dış bölgesinde bulunduğu varsayılan, henüz keşfedilmemiş X Gezegeni de böyle bulunabilir. SPHEREx’in onu görüp göremeyeceği belli olmasa da yakındaki bilinmeyen her cisim kendini Plüton’un ele verdiği yolla ele verir: hareket eden bir nokta olarak.</p>
    <h2>Kimler için</h2>
    <ul>
      <li><b>Merak eden herkes.</b> Hesap açmak ya da eğitim almak gerekmez: tur iki dakika sürer ve her cisim, ölçümlerin ne gösterdiğini anlatan birkaç yalın cümleyle açılır.</li>
      <li><b>Öğretmenler ve öğrenciler.</b> Bir sınıf, hareket eden bir yıldızı Plüton’un bulunduğu yöntemle, gerçek NASA görüntülerinde kendisi bulabilir. Tur cihaza kaydedilir ve internet olmadan, altı dilde çalışır.</li>
      <li><b>Amatör gökbilimciler ve araştırmacılar.</b> Seçilen noktanın ölçümleri tablo (CSV) olarak indirilebilir, her poz NASA arşivindeki özgün dosyasına bağlanır, her görünüm bağlantı olarak paylaşılabilir ya da başka bir sayfanın içine yerleştirilebilir.</li>
    </ul>
    <h2>Veriler nereden geliyor</h2>
    <ul>
      <li><b>SPHEREx görüntüleri ve tüm gökyüzü haritası:</b> NASA/JPL-Caltech; NASA/IPAC Kızılötesi Bilim Arşivi (IRSA) sunar.</li>
      <li><b>Öteki gökyüzü haritaları:</b> 2MASS, WISE ve DSS; CDS’in hazırladığı HiPS olarak, IRSA sunar.</li>
      <li><b>Aynı gökyüzünün eski görüntüleri (Yıllar görünümü):</b> 2MASS atlas görüntüleri (1997–2001), WISE ve NEOWISE tekil pozları (2010–2024); IRSA sunar.</li>
      <li><b>Galaksimizin merkezi ve Orion Bulutsusu’nun kalbi, yakından; Roman’ın baktığı yerler:</b> Nancy Grace Roman Uzay Teleskobu (NASA, STScI), Ekim 2026’nın herkese açık gözlemleri; çok parlak yıldızların boş kalan ortası dolduruldu. <span lang="en">This work is based in part on observations made with the NASA Nancy Grace Roman Space Telescope. Roman is supported by NASA’s Science Mission Directorate. The data were obtained from the Mikulski Archive for Space Telescopes at the Space Telescope Science Institute, which is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5-26555 for Roman. These observations are associated with programs 1054, 1055, 1059, 1083 and 1089.</span> <b>Ünlü gök cisimlerinin çift görüntüleri:</b> önde bu sitenin 1,35 µm’deki SPHEREx haritası, arkada Roman’ın kendi pozları; göğün parıltısı çıkarıldı, parlaklığı ve renkleri biz ayarladık, bozuk pikseller ve parlak yıldızların boş kalan ortası kenarlarından dolduruldu, başka hiçbir şey eklenmedi. Haritadaki sınırlar aynı arşivin gözlem listesinden alınır ve her hafta yenilenir.</li>
      <li><b>Kataloglar:</b> Gaia DR3, DR4 (ESA/Gaia/DPAC; DR4: CC BY-NC 3.0 IGO), CatWISE2020, SIMBAD (CDS, Strazburg).</li>
      <li><b>Gökyüzü atlası bileşeni:</b> Aladin Lite (CDS).</li>
      <li><b>Telefonu göğe tutunca görünenler:</b> yıldızların uzaklıkları Hipparcos’tan (ESA; van Leeuwen 2007), takımyıldız çizgileri d3-celestial’dan (Olaf Frohn), Ay’ın, Güneş’in ve gezegenlerin görüntüleri NASA’dan, Uzay İstasyonu’nun, Çin istasyonunun ve Hubble teleskobunun yörüngeleri CelesTrak’tan. Bozkır giysili ve desenli takımyıldız resimleri bu site için, kendi tariflerimizle, yapay zekayla (Google’ın Nano Banana modeli) yapıldı. Ötekiler Johan Meuris’in Stellarium için yaptığı çizimlerdir (<a href="https://artlibre.org/licence/lal/en/">Free Art License 1.3</a>), biz ışıklı çizgilere çevirdik.</li>
      <li><b>Gecenin bulutları:</b> Avrupa’nın hava tahmin merkezi ECMWF’nin açık verisi (CC BY 4.0); günde dört kez yeniden alınır ve bu site için işlenir.</li>
      <li><b>Ansiklopedi kartları:</b> Vikipedi; maddeye bağlantıyla birlikte gösterilir.</li>
    </ul>
    <h2>Kod</h2>
    <p>Sitenin kodunun tüm hakları saklıdır: ekibin izni olmadan kopyalanamaz, başka yerde kullanılamaz ya da yayınlanamaz.</p>
    <p>Yeni görüntüler ve kısa filmler Instagram’da: <a href="${TEAM.instagram}" target="_blank" rel="noopener">@chronospherex_official</a>.</p>
    <h2>Ziyaret sayısı</h2>
    <p>Kaç kişinin geldiğini ve hangi sitelerden geldiğini bilmek için ziyaretleri <a href="https://www.goatcounter.com/" target="_blank" rel="noopener">GoatCounter</a> ile sayıyoruz. Çerez kullanmaz, IP adresi saklamaz; biz yalnızca toplamları görürüz: sayfalar, ziyaretçilerin geldiği siteler, tarayıcılar ve ülkeler. Reklam engelleyiciniz bunu durdurursa sorun değil.</p>
    <details class="from"><summary>Yukarıdaki sayıların kaynakları</summary><p class="fine"><a href="https://svs.gsfc.nasa.gov/14552/" target="_blank" rel="noopener">SOHO’nun 5.000. kuyruklu yıldızı üzerine NASA</a> · <a href="https://www.backyardworlds.org/" target="_blank" rel="noopener">Backyard Worlds: Planet 9</a></p></details>`,
  }),
};
