# İlçe ilçe günlük polen hesabı

İlçedeki bitkiler x çiçeklenme zamanı x günün havası. 973 ilçe, 32 bitki grubu. Sayılar **tahmindir, ölçüm değildir**.

| Dosya | İçerik |
|---|---|
| gunluk_hesap.py | Her gün çalışır, açık ECMWF tahmininden gunluk.json yazar (yaklaşık 20 sn). `python gunluk_hesap.py --out ...`; deneme `--tarih 2026-05-10` |
| polen_model.py | Hesabın kendisi (salım, birikme, yağmurla inme, rüzgarla taşınma, puan) |
| sabit.npz, kural.json | İlçe-bitki payları, normal sıcaklıklar; bitki dönemleri, eşikler, kaynaklar |
| ilceler.json | [ad, il, enlem, boylam, sınır]; x=(boylam-25.6)*20.2073, y=(42.15-enlem)*26.0035. © OpenStreetMap katkıcıları, ODbL |
| gunluk.json, yil-2026.json | base64 uint8, sıra ilçe*günSayısı+gün; polen 0-100, 255 = bilinmiyor. yil-2026.json haftada bir gün |
| yil-2026-puan.json | 2026'nın her günü: genel puan ve hava (bitki ayrıntısı yok) |
| ilce_bitki.csv | İlçe x bitki tablosu: kanıt, kayıt sayısı, 2026 çiçeklenme başlangıç/tepe/bitiş |
| ilce_kitapcik_bitkileri.json | ilceler.json sırasıyla, kitapçıkta yazan bitkiler |
| testler/, kurulum/ | Denemeler; tabloları kuran betikler |

## Veriye dayanan
Bölge payları (Bıçakçı ve ark. Tablo I), bitki kayıtları (GBIF, 154 bin tekil kayıt), kitapçık, Fenoloji Atlası (zeytin, fındık, meyve dönemleri), 19 şehrin polen dönemleri, servinin doğal alanları (hrcak 462383), ERA5/ECMWF hava verisi.

## Tahmin olan
- Bölge payını ilçeye dağıtma (kayıt yoğunluğu, orman/tarım/yerleşim oranı). "Bölge tahmini" yazan satırlarda ilçede kayıt yok.
- Rüzgar, yağmur, nem, taşınma katsayıları; bitki ağırlıkları (alerji uzmanı onaylamalı).
- Dönemi yalnız listedeki aydan alınanlar: fıstık, ıhlamur, funda. Az sayıda ölçüme dayananlar: pelin (4 şehir), pıtrak ve ambrosia (2), okaliptüs ve sedir (1).
- Isırgangillerde sıcak ilçelere (ocak-mayıs ortalaması 10-13 derece) mart başında ikinci bir tepe eklendi (`erken` alanı). Aydın ölçümüne dayanır, miktarı tahmindir.
- Çınar payı 0,6 ile çarpıldı: dört şehirde (Aydın, Denizli, Antalya, İstanbul) hesap ölçümün 1,4-3,2 katıydı.
- Yıllık toplam polen ülke genelinde 21.000 tane·gün/m3 alındı; şehirlerde 9.000-89.000 arası ölçülmüş.

## Sınama (2026, CAMS Avrupa polen modeline karşı; CAMS de bir modeldir)
| Bitki | Mevsim ortası farkı | Günden güne uyum (r) | Hava katılmazsa |
|---|---|---|---|
| Çayır | 6 gün | 0,72 | 0,01 |
| Zeytin | 8 gün | 0,42 | 0,01 |
| Ambrosia | 7 gün | -0,03 | 0,07 |
| Huş | 3 gün | 0,08 | 0,11 |
| Kızılağaç | 23 gün | 0,02 | -0,01 |
| Pelin | 27 gün | 0,13 | -0,07 |

Kızılağaç ve pelin zayıf. Huş, kızılağaç ve ambrosiada günlük uyum, bitkinin bulunmadığı ilçeler de sayıldığı için düşük; yalnız bitkinin bulunduğu ilçelerde huş 0,32, ambrosia 0,32, kızılağaç 0,06. CAMS bu üç bitkinin polenini, aşağıdaki listeye göre bitkinin bulunmadığı bölümlerde de gösteriyor.

**Hesapta hiç kullanılmamış ölçümlerle sınama (24 Aralık 2026):** İstanbul, Denizli, Aydın, Kırklareli, Posof ve Büyükorhan'dan 45 bitki-şehir çiftinde önceki hesabın çiçeklenme günü ortalama 17, ortanca 15 gün şaştı. Bu ölçümler sonra hesaba katıldı (hata 14 güne indi, ama artık bağımsız sınama değildir).

**Ege Üniversitesi haftalık bülteni, İzmir, 23-29 Mart 2026:** ölçüm servi yüksek, ısırgangiller yüksek, buğdaygiller orta. Hesap aynı haftada servi orta, ısırgangiller düşük, çayır düşük. Yani İzmir'de o hafta düşük kaldı; tek hafta olduğu için ayar yapılmadı.

Atlastan alınan tepe günü şehir sayımlarıyla zeytinde ortalama 7 gün (6 şehir), fındıkta 13 gün (6 şehir) fark verdi. 5 şehrin aylık dağılımıyla örtüşme ortalama %67 (79 çift). Günlük gerçek polen sayımıyla henüz sınanmadı.

## Arıyla tozlaşan bitkiler
Meyve ağaçları, ıhlamur, okaliptüs, funda, söğüt, kestane ve akçaağaç havaya az polen verir ya da hem rüzgar hem arıyla tozlaşır. Hiçbiri 2026'da puanı 20'nin üstünde olan bir ilçe-günde birinci sıraya çıkmadı; en çok 3 puan ekledi (kestane). Ağırlıkları değiştirilmedi.

## 24 Aralık 2026'da eklenen kaynaklar
- Güvensen ve ark. 2013, Turk J Bot 37:74-84 (Denizli)
- Turk J Bot 44(5), 2020 (Aydın); 35(1), 2011 (Kırklareli); 39(1), 2015 (Büyükorhan)
- Zemmer, Dahl, Galán 2022, Aerobiologia 38:195-215 (İstanbul)
- PMC12255752 (Posof)
- hrcak.srce.hr/file/462383, Tablo 1 (doğal servilikler)
- polenalerji.ege.edu.tr (İzmir haftalık bülteni), polenalerji.ankara.edu.tr (Ankara günlük düzeyi)

Resimli Türkiye Florası'nın yayımlanmış ciltlerinde 32 grubun ağaç ve otlarından bölüm yok (yalnız horozibiğigillerden Alternanthera). Davis'in kitabı kullanılmadı.

## Bitki yerlerinin denetimi (Bizimbitkiler)
`kurulum/bolum_yayilis.json`: ilçenin coğrafi bölümü ve o bölümde bulunmadığı yazılan gruplar. Kaynak: Bizimbitkiler (2013). http://www.bizimbitkiler.org.tr, erişim 24.12.2026; Güner ve ark. 2012, Türkiye Bitkileri Listesi. Yalnız 30 grubun yayılış bölümü alındı (cins başına tek istek); çayır ve horozibiğigiller sorulmadı. Sitede toplu kullanım şartı yazmıyor, kaynak gösterme biçimi yazıyor.
Bölüm sınırları sitedeki çizimden haritaya oturtuldu (örtüşme %92), sınırda 12 km pay bırakıldı. Kural: grup o bölümde yoksa, 30 km içinde kayıt yoksa ve 40 km içindeki bir şehirde poleni ölçülmemişse bölge tahmini silinir ("bilinmiyor"). 2.725 ilçe-bitki tahmini silindi, en çok huş, sedir, kayın ve gürgen. Yayılış bilgisi var/yok der, miktar vermez; parklara dikilen ağaçları göstermeyebilir.
Çınar 21 bölümün hepsinde var. Servi (Cupressus sempervirens) 5 bölümde: Çatalca-Kocaeli, Güney Marmara, Asıl Ege, Antalya, Adana. Hesaptaki "servi" grubu ardıçları da içerir, bu yüzden 21 bölümde de görünür.
