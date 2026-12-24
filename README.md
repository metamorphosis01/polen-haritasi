# Polen haritası

Türkiye için ücretsiz polen haritası. Reklam, üyelik ve takip yok.

- `data/build_data.py`: günlük işi yapar, `site/data/tahmin.json` dosyasını üretir (`pip install -r data/requirements.txt`). Kaynak veri her gün yaklaşık 11.40 UTC'de yenilenir.
- `site/`: uygulamanın kendisi, derleme gerektirmez.
- `node scripts/surum.mjs`: yayımlanacak `dist/` klasörünü hazırlar.
- Denemeler: `python -m pytest tests`, `npm test`, `node tests/e2e.mjs`.

Düşük, orta ve yüksek sınırları örnektir; yayından önce alerji uzmanı onayı gerekir.
