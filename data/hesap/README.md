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
Bölge payları (Bıçakçı ve ark. Tablo I), bitki kayıtları (GBIF, 154 bin tekil kayıt), kitapçık, Fenoloji Atlası (zeytin, fındık, meyve dönemleri), 14 şehrin polen dönemleri, ERA5/ECMWF hava verisi.

## Tahmin olan
- Bölge payını ilçeye dağıtma (kayıt yoğunluğu, orman/tarım/yerleşim oranı). "Bölge tahmini" yazan satırlarda ilçede kayıt yok.
- Rüzgar, yağmur, nem, taşınma katsayıları; bitki ağırlıkları (alerji uzmanı onaylamalı).
- Dönemi yalnız listedeki aydan alınanlar: ambrosia, pıtrak, fıstık, ıhlamur, okaliptüs, sedir, funda, kestane.
- Yıllık toplam polen ülke genelinde 21.000 tane·gün/m3 alındı; şehirlerde 9.000-89.000 arası ölçülmüş.

## Sınama (2026, CAMS Avrupa polen modeline karşı; CAMS de bir modeldir)
| Bitki | Mevsim ortası farkı | Günden güne uyum (r) | Hava katılmazsa |
|---|---|---|---|
| Çayır | 4 gün | 0,72 | 0,01 |
| Zeytin | 8 gün | 0,42 | 0,03 |
| Ambrosia | 10 gün | 0,11 | 0,05 |
| Kızılağaç | 20 gün | 0,09 | 0,12 |
| Huş | 25 gün | 0,29 | -0,03 |
| Pelin | 51 gün | 0,04 | 0,08 |

Son dördü zayıf. Atlastan alınan tepe günü, şehir polen sayımlarıyla zeytinde ortalama 6 gün (4 şehir), fındıkta 11 gün (5 şehir) fark verdi. 5 şehrin aylık dağılımıyla örtüşme ortalama %68 (79 bitki-şehir çifti; o şehrin tepe günü çoğu bitkide dışarıda bırakıldı, eğri genişliği bırakılmadı). Günlük gerçek polen sayımıyla henüz sınanmadı.
