// Gruplar, aylar ve türler: "Türkiye'nin en çok polen yapan 100 bitkisi" listesi.
// Ayı doğrulanmamış türler (*) bilerek alınmadı. ay: [ilk, son], tepe: [ilk, son] (1-12; ilk > son ise yıl sonunu aşar).
// pay: grubun havadaki yıllık polen içindeki yüzdesi [Kuzey, Batı, Güney, Orta, Doğu], Bıçakçı ve Tosunoğlu 2019, Tablo I.
export const BITKILER = [
  { id: 'zeytin', ad: 'Zeytin', cizim: 'zeytin', tahmin: true, ay: [4, 7], tepe: [5, 6], pay: [0.01, 7.01, 4.42, 0, 0.67], tur: ['Zeytin'] },
  { id: 'cayir', ad: 'Çayır otları, tahıllar', kisa: 'Çayır', cizim: 'cayir', tahmin: true, ay: [4, 9], pay: [9.43, 10.29, 5.24, 11.72, 20.23], tur: ['Domuz ayrığı', 'İngiliz çimi', 'Çayır salkımotu', 'Köpekdişi ayrığı', 'Çayır kelpkuyruğu', 'Çayır yumağı', 'Kokulu çayırotu', 'Büyük tavusotu', 'Çavdar', 'Yulaf', 'Mısır'] },
  { id: 'servi', ad: 'Servi ve ardıç', kisa: 'Servi ve ardıç', cizim: 'servi', ay: [1, 6], tepe: [2, 3], pay: [13.44, 13.57, 45.77, 13.64, 12.71], tur: ['Akdeniz servisi', 'Arizona servisi', 'Katran ardıcı', 'Boylu ardıç', 'Kokulu ardıç'] },
  { id: 'cam', ad: 'Çam', cizim: 'cam', ay: [3, 8], tepe: [4, 5], pay: [20.28, 28.24, 14.88, 30.97, 11.9], tur: ['Kızılçam', 'Karaçam', 'Sarıçam', 'Fıstık çamı', 'Halep çamı'] },
  { id: 'cinar', ad: 'Çınar', cizim: 'cinar', ay: [3, 5], pay: [3.97, 7.65, 4.58, 6.48, 2.56], tur: ['Doğu çınarı', 'Londra çınarı'] },
  { id: 'mese', ad: 'Meşe', cizim: 'mese', ay: [3, 6], tepe: [4, 5], pay: [5.05, 6.7, 6.54, 5.67, 2.84], tur: ['Saçlı meşe', 'Tüylü meşe', 'Sapsız meşe', 'Saplı meşe', 'Mazı meşesi', 'Kermes meşesi', 'Palamut meşesi', 'Macar meşesi', 'İran meşesi'] },
  { id: 'hus', ad: 'Huş', cizim: 'hus', tahmin: true, ay: [4, 5], pay: [3.85, 0.06, 0.91, 0.75, 2.98], tur: ['Huş'] },
  { id: 'findik', ad: 'Fındık', cizim: 'findik', ay: [12, 4], tepe: [2, 3], pay: [5.7, 0.56, 0.01, 0.13, 0.07], tur: ['Fındık'] },
  { id: 'isirgan', ad: 'Isırgan, yapışkan otu', kisa: 'Isırgan', cizim: 'ot', ay: [4, 10], pay: [2.06, 0.85, 1.42, 1.19, 3.83], tur: ['Yapışkan otu', 'Büyük ısırgan'] },
  { id: 'kizilagac', ad: 'Kızılağaç', cizim: 'mese', tahmin: true, ay: [2, 6], tepe: [2, 3], pay: [5.68, 0.94, 0.35, 0.22, 0.22], tur: ['Adi kızılağaç'] },
  { id: 'pelin', ad: 'Pelin', cizim: 'ot', tahmin: true, ay: [7, 10], tepe: [9, 9], pay: [0.58, 0.45, 0.24, 0.78, 2.33], tur: ['Adi pelin', 'Acı pelin'] },
  { id: 'ambrosia', ad: 'Ambrosia', cizim: 'ot', tahmin: true, ay: [8, 10], pay: [0.5, 0, 0.04, 0, 0.27], tur: ['Arsız zaylan'] },
  { id: 'dut', ad: 'Dut', cizim: 'hus', ay: [3, 6], tepe: [4, 5], pay: [1.13, 1.94, 5.1, 1.67, 9.11], tur: ['Ak dut', 'Kara dut'] },
  { id: 'horozibigi', ad: 'Sirken, horozibiği', kisa: 'Horozibiği', cizim: 'ot', ay: [6, 10], tepe: [8, 9], pay: [2.12, 2.37, 1.27, 4.86, 4.52], tur: ['Sirken', 'Kırmızı köklü horozibiği', 'Soda otu', 'Süpürge otu', 'Karapazı'] },
  { id: 'kavak', ad: 'Kavak', cizim: 'hus', ay: [3, 4], pay: [4.12, 0.78, 0.13, 1.92, 2.43], tur: ['Karakavak', 'Akkavak', 'Titrek kavak', 'Fırat kavağı'] },
  { id: 'disbudak', ad: 'Dişbudak', cizim: 'mese', ay: [1, 4], pay: [1.64, 0.69, 0.9, 0.53, 2.67], tur: ['Sivri meyveli dişbudak', 'Adi dişbudak'] },
  { id: 'sogut', ad: 'Söğüt', cizim: 'hus', ay: [3, 5], tepe: [4, 4], pay: [1.26, 1.3, 0.15, 2.45, 1.07], tur: ['Ak söğüt', 'Salkım söğüt', 'Keçi söğüdü'] },
  { id: 'sinirotu', ad: 'Sinirotu', cizim: 'ot', ay: [4, 8], tepe: [6, 6], pay: [0.61, 1.43, 0.74, 1.04, 1.75], tur: ['Dar yapraklı sinirotu', 'Büyük sinirotu'] },
  { id: 'gurgen', ad: 'Gürgen', cizim: 'mese', ay: [2, 6], pay: [3.42, 0.71, 0.05, 0.18, 0.85], tur: ['Adi gürgen', 'Doğu gürgeni'] },
  { id: 'pitrak', ad: 'Pıtrak', cizim: 'ot', ay: [7, 11], tepe: [8, 10], pay: [1.04, 1.18, 0.16, 0.14, 1.71], tur: ['Domuz pıtrağı', 'Zincir pıtrağı'] },
  { id: 'akcaagac', ad: 'Akçaağaç', cizim: 'cinar', ay: [3, 5], pay: [0.23, 0.89, 0.69, 1.05, 0.8], tur: ['Dişbudak yapraklı akçaağaç', 'Dağ akçaağacı'] },
  { id: 'labada', ad: 'Labada, kuzukulağı', kisa: 'Labada', cizim: 'ot', ay: [3, 7], pay: [0.32, 0.43, 0.21, 0.53, 1.44], tur: ['Kuzukulağı', 'Kıvırcık labada'] },
  { id: 'kestane', ad: 'Kestane', cizim: 'findik', ay: [5, 7], tepe: [6, 6], pay: [1.67, 0.7, 0.07, 0.2, 0.02], tur: ['Kestane'] },
  { id: 'fistik', ad: 'Antep fıstığı, sakız', kisa: 'Antep fıstığı', cizim: 'findik', ay: [4, 6], pay: [1.1, 0.57, 0.47, 0.07, 0.03], tur: ['Antep fıstığı', 'Menengiç', 'Sakız çalısı'] },
  { id: 'ceviz', ad: 'Ceviz', cizim: 'findik', ay: [5, 5], pay: [0.58, 1.04, 0.21, 1.27, 1.32], tur: ['Ceviz'] },
  // Aşağıdakilerin bölge payı yok; iller arıcılık kitapçığında bitkinin geçtiği illerdir (listede olmamak "yok" demek değildir).
  { id: 'elma', ad: 'Elma, kiraz', kisa: 'Elma', cizim: 'hus', ay: [3, 6], iller: 'Antalya,Batman,Denizli,Iğdır,Isparta,İzmir,Kahramanmaraş,Karaman,Kastamonu,Kayseri,Kütahya,Manisa,Niğde,Samsun,Sinop,Şırnak,Tokat,Van,Bilecik,Burdur,Bursa,Konya,Mardin,Sakarya,Uşak', tur: ['Elma', 'Kiraz'] },
  { id: 'ihlamur', ad: 'Ihlamur', cizim: 'mese', ay: [7, 7], iller: 'Balıkesir,Bartın,Bayburt,Bilecik,Bolu,Bursa,Çanakkale,Düzce,Gümüşhane,İstanbul,Karabük,Kastamonu,Kocaeli,Kütahya,Rize,Sakarya,Samsun,Şanlıurfa,Tekirdağ,Tokat,Yalova,Zonguldak', tur: ['Gümüşi ıhlamur'] },
  { id: 'okaliptus', ad: 'Okaliptüs', cizim: 'mese', ay: [7, 9], iller: 'Adana,Antalya,Aydın,Hatay,İzmir,Muğla', tur: ['Okaliptüs'] },
  { id: 'sedir', ad: 'Sedir', cizim: 'cam', ay: [8, 11], iller: 'Adana,Burdur,Isparta,Konya,Kütahya', tur: ['Toros sediri'] },
  { id: 'funda', ad: 'Funda, püren', kisa: 'Funda', cizim: 'ot', ay: [3, 5], iller: 'Adana,Antalya,Aydın,Balıkesir,Bursa,Çanakkale,Diyarbakır,Hatay,İstanbul,İzmir,Kahramanmaraş,Kırklareli,Muğla,Tekirdağ,Trabzon,Yalova', tur: ['Ağaç fundası'] },
];
export const bitki = (id) => BITKILER.find((b) => b.id === id);
export const TAHMINLI = BITKILER.filter((b) => b.tahmin).map((b) => b.id);
