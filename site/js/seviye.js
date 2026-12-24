// Sınırlar ÖRNEKTİR (tane/m3); yayından önce alerji uzmanı onaylamalı.
export const ESIK = { zeytin: [10, 50, 150], cayir: [6, 15, 30], hus: [10, 50, 150], kizilagac: [10, 50, 150], pelin: [5, 15, 30], ambrosia: [5, 15, 30] };
export const AD = ['Düşük', 'Orta', 'Yüksek', 'Çok yüksek'];
export const KART = ['#DDF3C8', '#FFF0B3', '#FFDCA8', '#FFC9B3'];
export const SOZ = ['Çık, havanın tadını çıkar.', 'Güneş gözlüğün yanında olsun.', 'Kısa kal, dönünce yüzünü yıka.', 'Mümkünse işini rahat saate bırak.'];
export const seviye = (k, v) => { const e = ESIK[k]; return v < e[0] ? 0 : v < e[1] ? 1 : v < e[2] ? 2 : 3; };
export const seviyeAdi = (k, v) => (v < 0.5 ? 'Neredeyse yok' : AD[seviye(k, v)]);
const RGB = [[238, 248, 224], [221, 243, 200], [255, 226, 122], [255, 174, 66], [229, 96, 43]];
export function renk(k, v) {
  const e = ESIK[k], b = [0, e[0] * 0.6, e[0] * 1.7, e[1] * 1.5, e[2] * 1.4]; let i = 0;
  while (i < 3 && v > b[i + 1]) i++;
  const f = Math.min(1, (v - b[i]) / (b[i + 1] - b[i]));
  return RGB[i].map((q, j) => q + (RGB[i + 1][j] - q) * f);
}
