// Gruplar, aylar ve türler: "Türkiye'nin en çok polen yapan 100 bitkisi" listesi.
// Ayı doğrulanmamış türler (*) bilerek alınmadı. ay: [ilk, son], tepe: [ilk, son] (1-12; ilk > son ise yıl sonunu aşar).
export const BITKILER = [
  { id: 'zeytin', ad: 'Zeytin', cizim: 'zeytin', tahmin: true, ay: [4, 7], tepe: [5, 6], tur: ['Zeytin'] },
  { id: 'cayir', ad: 'Çayır otları', kisa: 'Çayır', cizim: 'cayir', tahmin: true, ay: [4, 9], tur: ['Domuz ayrığı', 'İngiliz çimi', 'Çayır salkımotu', 'Köpekdişi ayrığı', 'Çayır kelpkuyruğu', 'Çayır yumağı', 'Kokulu çayırotu', 'Büyük tavusotu'] },
  { id: 'servi', ad: 'Servi, ardıç', kisa: 'Servi', cizim: 'servi', ay: [1, 6], tepe: [2, 3], tur: ['Akdeniz servisi', 'Arizona servisi', 'Katran ardıcı', 'Boylu ardıç', 'Kokulu ardıç'] },
  { id: 'cam', ad: 'Çam', cizim: 'cam', ay: [3, 8], tepe: [4, 5], tur: ['Kızılçam', 'Karaçam', 'Sarıçam', 'Fıstık çamı', 'Halep çamı'] },
  { id: 'cinar', ad: 'Çınar', cizim: 'cinar', ay: [3, 5], tur: ['Doğu çınarı', 'Londra çınarı'] },
  { id: 'mese', ad: 'Meşe', cizim: 'mese', ay: [3, 6], tepe: [4, 5], tur: ['Saçlı meşe', 'Tüylü meşe', 'Sapsız meşe', 'Saplı meşe', 'Mazı meşesi', 'Kermes meşesi', 'Palamut meşesi', 'Macar meşesi', 'İran meşesi'] },
  { id: 'hus', ad: 'Huş', cizim: 'hus', tahmin: true, ay: [4, 5], tur: ['Huş'] },
  { id: 'findik', ad: 'Fındık', cizim: 'findik', ay: [12, 4], tepe: [2, 3], tur: ['Fındık'] },
  { id: 'isirgan', ad: 'Isırgan, yapışkan otu', kisa: 'Isırgan', cizim: 'ot', ay: [4, 10], tur: ['Yapışkan otu', 'Büyük ısırgan'] },
  { id: 'kizilagac', ad: 'Kızılağaç', cizim: 'mese', tahmin: true, ay: [2, 6], tepe: [2, 3], tur: ['Adi kızılağaç'] },
  { id: 'pelin', ad: 'Pelin', cizim: 'ot', tahmin: true, ay: [7, 10], tepe: [9, 9], tur: ['Adi pelin', 'Acı pelin'] },
  { id: 'ambrosia', ad: 'Ambrosia', cizim: 'ot', tahmin: true, ay: [8, 10], tur: ['Arsız zaylan'] },
  { id: 'dut', ad: 'Dut', cizim: 'hus', ay: [3, 6], tepe: [4, 5], tur: ['Ak dut', 'Kara dut'] },
  { id: 'horozibigi', ad: 'Sirken, horozibiği', kisa: 'Horozibiği', cizim: 'ot', ay: [6, 10], tepe: [8, 9], tur: ['Sirken', 'Kırmızı köklü horozibiği', 'Soda otu', 'Süpürge otu', 'Karapazı'] },
  { id: 'kavak', ad: 'Kavak', cizim: 'hus', ay: [3, 4], tur: ['Karakavak', 'Akkavak', 'Titrek kavak', 'Fırat kavağı'] },
  { id: 'disbudak', ad: 'Dişbudak', cizim: 'mese', ay: [1, 4], tur: ['Sivri meyveli dişbudak', 'Adi dişbudak'] },
  { id: 'sogut', ad: 'Söğüt', cizim: 'hus', ay: [3, 5], tepe: [4, 4], tur: ['Ak söğüt', 'Salkım söğüt', 'Keçi söğüdü'] },
  { id: 'sinirotu', ad: 'Sinirotu', cizim: 'ot', ay: [4, 8], tepe: [6, 6], tur: ['Dar yapraklı sinirotu', 'Büyük sinirotu'] },
  { id: 'gurgen', ad: 'Gürgen', cizim: 'mese', ay: [2, 6], tur: ['Adi gürgen', 'Doğu gürgeni'] },
  { id: 'pitrak', ad: 'Pıtrak', cizim: 'ot', ay: [7, 11], tepe: [8, 10], tur: ['Domuz pıtrağı', 'Zincir pıtrağı'] },
  { id: 'akcaagac', ad: 'Akçaağaç', cizim: 'cinar', ay: [3, 5], tur: ['Dişbudak yapraklı akçaağaç', 'Dağ akçaağacı'] },
  { id: 'labada', ad: 'Labada, kuzukulağı', kisa: 'Labada', cizim: 'ot', ay: [3, 7], tur: ['Kuzukulağı', 'Kıvırcık labada'] },
  { id: 'kestane', ad: 'Kestane', cizim: 'findik', ay: [5, 7], tepe: [6, 6], tur: ['Kestane'] },
  { id: 'fistik', ad: 'Antep fıstığı, sakız', kisa: 'Antep fıstığı', cizim: 'findik', ay: [4, 6], tur: ['Antep fıstığı', 'Menengiç', 'Sakız çalısı'] },
];
export const bitki = (id) => BITKILER.find((b) => b.id === id);
export const TAHMINLI = BITKILER.filter((b) => b.tahmin).map((b) => b.id);
