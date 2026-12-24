# Polen haritası

Türkiye için ücretsiz polen haritası. Reklam, üyelik ve takip yok.

- `data/build_data.py`: günlük işi yapar, `site/data/tahmin.json` dosyasını üretir (`pip install -r data/requirements.txt`). Kaynak veri her gün yaklaşık 11.40 UTC'de yenilenir.
- `site/`: uygulamanın kendisi, derleme gerektirmez.
- `node scripts/surum.mjs`: yayımlanacak `dist/` klasörünü hazırlar.
- Denemeler: `python -m pytest tests`, `npm test`, `node tests/e2e.mjs`.

- `data/hesap/`: ilçe ilçe günlük polen hesabı (`gunluk_hesap.py`), yöntem ve sınama kendi README dosyasında.
- `.github/workflows/yayinla.yml`: her gün veriyi yeniler ve siteyi GitHub Pages'e koyar. Veri alınamazsa yayındaki site olduğu gibi kalır.

İlçe sınırları © OpenStreetMap katkıcıları (ODbL). Diğer kaynaklar uygulamanın Hakkında sayfasında.

Düşük, orta ve yüksek sınırları örnektir; yayından önce alerji uzmanı onayı gerekir.

## Sabit dosyalar

- `data/yol_agi.py`: Natural Earth yollarından `site/data/yollar.json` (Yol sayfası)
- `data/komsu.py`: komşu ülke sınırları, `site/js/komsu.js`
- `data/yil_dosyasi.py`: `site/data/hesap/yil-2026.json`
