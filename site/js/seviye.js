// Sınırlar (tane/m3) ABD Ulusal Alerji Bürosu (NAB) ölçeğidir ve data/hesap/kural.json ile AYNI olmalıdır; tests/mantik.test.mjs denetler.
// Günlük ortalama sayım için yapılmıştır, Türkiye için alerji uzmanı onayı bekler. Kaynak: https://pollenandmold.stlouisco.com/html/PollenLevels.html
const AGAC = [15, 90, 1500], CIMEN = [5, 20, 200], OT = [10, 50, 500];
export const ESIK = { zeytin: AGAC, cayir: CIMEN, hus: AGAC, kizilagac: AGAC, pelin: OT, ambrosia: OT };
export const AD = ['Düşük', 'Orta', 'Yüksek', 'Çok yüksek'];
export const KART = ['#DDF3C8', '#FFF0B3', '#FFDCA8', '#FFC9B3'];
export const SOZ = ['Çık, havanın tadını çıkar.', 'Güneş gözlüğün yanında olsun.', 'Kısa kal, dönünce yüzünü yıka.', 'Mümkünse işini rahat saate bırak.'];
export const seviye = (k, v) => { const e = ESIK[k]; return v < e[0] ? 0 : v < e[1] ? 1 : v < e[2] ? 2 : 3; };
export const seviyeAdi = (k, v) => (v < 0.5 ? 'Neredeyse yok' : AD[seviye(k, v)]);
const RGB = [[238, 248, 224], [221, 243, 200], [255, 226, 122], [255, 174, 66], [229, 96, 43]];
/** Değerin beş basamaklı ölçekteki yeri, 0-1. */
export function konum(b, v) { let i = 0; while (i < 3 && v > b[i + 1]) i++; return (i + Math.max(0, Math.min(1, (v - b[i]) / (b[i + 1] - b[i])))) / 4; }
export function tonla(b, v) { const p = konum(b, v) * 4, i = Math.min(3, Math.floor(p)); return RGB[i].map((q, j) => q + (RGB[i + 1][j] - q) * (p - i)); }
/** Rüzgar (km/s) ve yağış (mm) renkleri: tek ton, açıktan koyuya. */
const tek = (R, b) => { const f = (v) => { let i = 0; while (i < R.length - 2 && v > b[i + 1]) i++; const p = Math.max(0, Math.min(1, (v - b[i]) / (b[i + 1] - b[i]))); return R[i].map((q, j) => q + (R[i + 1][j] - q) * p); }; f.b = b; f.serit = (ad, d) => `${ad}<div class="r" style="background:linear-gradient(90deg,${R.map((c) => `rgba(${c[0]},${c[1]},${c[2]},${c[3] / 255})`).join()}),#fff"></div><div class="t">${d.map((v) => { let i = 0; while (i < b.length - 2 && v > b[i + 1]) i++; return `<span style="left:${(((i + (v - b[i]) / (b[i + 1] - b[i])) / (b.length - 1)) * 100).toFixed(1)}%">${String(v).replace('.', ',')}</span>`; }).join('')}</div>`; return f; };
export const ruzgarRengi = tek([[246, 251, 252, 200], [196, 228, 238, 215], [126, 189, 212, 225], [62, 142, 178, 230], [24, 88, 126, 235]], [0, 10, 25, 45, 70]);
export const yagisRengi = tek([[255, 255, 255, 0], [206, 224, 250, 170], [132, 170, 236, 215], [66, 108, 206, 230], [38, 52, 142, 240]], [0, 0.3, 2, 6, 15]);
/** Yıllık takvim: az uçuş da seçilsin diye alt değerlerde daha sık basamaklı, 0 beyaz. */
export const takvimRengi = tek([[255, 255, 255, 255], [222, 238, 203, 255], [166, 207, 128, 255], [250, 214, 84, 255], [236, 135, 38, 255], [168, 40, 20, 255]], [0, 2, 8, 20, 50, 100]);
export const basamak = (k) => { const e = ESIK[k]; return [0, e[0] * 0.6, e[0] * 1.7, e[1] * 1.5, e[2] * 1.4]; };
export const renk = (k, v) => tonla(basamak(k), v);
/** Ölçek kutusu: başlık, renk şeridi ve gerçek yerlerinde değerler. */
export const olcek = (baslik, b, degerler) => `${baslik}<div class="r" style="background:linear-gradient(90deg,${RGB.map((c) => `rgb(${c})`).join()})"></div><div class="t">${degerler.map((v) => `<span style="left:${(konum(b, v) * 100).toFixed(1)}%">${v}</span>`).join('')}</div>`;
