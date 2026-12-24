# Polen ilk sürüm Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans (native, tek oturum). Adımlar checkbox ile izlenir.

**Goal:** Türkiye için ücretsiz polen uygulamasının web sürümü, günlük veri işi ve denemelik APK.
**Architecture:** Python işi açık CAMS polen ve ECMWF rüzgar dosyalarını Türkiye kutusuna kesip tek JSON yazar. Statik, bağımlılıksız site (ES modülleri) bu dosyayı okur; service worker çevrimdışı saklar. APK aynı `site/` klasörünü paketler.
**Tech Stack:** Python 3 + numpy + omfiles; vanilla JS; node --test; Chrome ile uçtan uca deneme; Capacitor.
**Spec:** https://claude.ai/artifact/7QkNqww3ymN9SUFAnAxTXv

## Global Constraints
- Ücretsiz, reklamsız, üyeliksiz. Alerji seçimi ve günlük yalnızca telefonda (localStorage); hiçbir istekle gönderilmez.
- Günlük bölümleri: Burun, Göz, Nefes, Cilt, ilaç. Kulak YOK. Bildirim YOK.
- Tasarım: onaylı taslaklar; açık renkler; düğmeler en az 44 px; yazı karşıtlığı en az 4,5:1.
- Atıf: "Copernicus Atmosphere Monitoring Service verisi kullanılarak üretildi [yıl]" + Komisyon/ECMWF sorumluluk reddi; Open-Meteo; Apotheken Umschau.
- Saatler Türkiye saati (UTC+3, sabit).
- Tahmini olan 6 bitki: zeytin, çayır, huş, kızılağaç, pelin, ambrosia. Doğrulanmamış (*) polen ayları takvime girmez.

## Veri biçimi `site/data/tahmin.json`
`{v:1, uretim:ISO, kosu:ISO, bas:ISO (yerel gün başı, UTC yazılır), adim:3, kare:N, izgara:{lat0,lon0,d,ny,nx}, ruzgarIzgara:{...}, polen:{zeytin:base64|null,...}, ruzgar:base64}`
Polen: q=round(sqrt(tane/m3)*4), 0-255; değer=(q/4)^2. null = bütün kareler < 0,5. Rüzgar: q=round(ms*4)+128, kare başına u sonra v.

## Tasks
1. **Veri işi** `data/build_data.py`, `tests/test_build_data.py`. `encode_pollen(a)`, `encode_wind(a)`, `sample(grid,lat0,lon0,d,lats,lons)`, `validate(cube)->None|ValueError`, `build(now, out, sources)`. Bozuk veride dosyaya dokunmaz, sıfırdan farklı çıkış kodu verir; geçici dosya + rename. Kontrol: Jaén/Ankara yön testi (enlem kuzeyden güneye).
2. **Site mantığı** `site/js/{veri,seviye,mevsim,yol,gunluk,iller,bitkiler}.js`, `tests/*.test.mjs`. Saf işlevler, DOM yok.
3. **Ekranlar** `site/index.html`, `css/app.css`, `js/{app,harita,cizim}.js`: yedi ekran + Hakkında.
4. **Çevrimdışı** `sw.js`, `manifest.webmanifest`, ikonlar, yerel yazı tipleri.
5. **Uçtan uca deneme** `tests/e2e.mjs`: gerçek Chrome, 390x844 ve geniş ekran, ekran görüntüleri.
6. **APK** Capacitor ile paketleme.

## Review Focus
- Veri eski (iş birkaç gün çalışmadı): kaç günlük olduğu yazılır, süresi geçmişse seviye gösterilmez. -> Task 2 `durum()`
- Veri hiç yok veya bozuk JSON: anlaşılır mesaj ve yeniden dene düğmesi; günlük çalışmaya devam eder. -> Task 5
- Gece yarısı/telefonun saat dilimi Türkiye değil: gün ve saat Türkiye saatine göre doğru. -> Task 2
- Bütün bitkiler mevsim dışı (kış): boş harita yerine sıradaki dönem. -> Task 2 `siradaki()`, Task 5
- localStorage kapalı/dolu veya bozuk kayıt: uygulama açılır, kayıt yapılamadığını söyler. -> Task 2
