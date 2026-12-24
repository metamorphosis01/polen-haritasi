import { polen } from './veri.js';
import { seviye } from './seviye.js';
// Yaklaşık güzergahlar: [ad, enlem, boylam]
export const YOLLAR = [
  { ad: ['Ankara', 'İzmir'], km: 590, saat: 6.8, nokta: [['Ankara', 39.93, 32.85], ['Polatlı', 39.58, 32.15], ['Sivrihisar', 39.45, 31.54], ['Afyonkarahisar', 38.76, 30.54], ['Uşak', 38.67, 29.41], ['Salihli', 38.48, 28.14], ['İzmir', 38.42, 27.14]] },
  { ad: ['İstanbul', 'Antalya'], km: 700, saat: 8, nokta: [['İstanbul', 41.02, 29.05], ['Gebze', 40.8, 29.43], ['Bilecik', 40.14, 29.98], ['Kütahya', 39.42, 29.98], ['Afyonkarahisar', 38.76, 30.54], ['Burdur', 37.72, 30.29], ['Antalya', 36.9, 30.7]] },
  { ad: ['Trabzon', 'Erzurum'], km: 295, saat: 4.2, nokta: [['Trabzon', 41, 39.72], ['Gümüşhane', 40.46, 39.48], ['Bayburt', 40.26, 40.23], ['Aşkale', 39.92, 40.69], ['Erzurum', 39.9, 41.27]] },
];
export function guzergah(y, ters) { return ters ? { ...y, ad: [y.ad[1], y.ad[0]], nokta: [...y.nokta].reverse() } : y; }
const N = 40;
export function noktalar(y) {
  const p = y.nokta, d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][1] - p[i - 1][1], (p[i][2] - p[i - 1][2]) * Math.cos(p[i][1] * Math.PI / 180)));
  const top = d[d.length - 1], o = []; let j = 0;
  for (let i = 0; i <= N; i++) { const x = i / N * top; while (j < p.length - 2 && x > d[j + 1]) j++; const f = (x - d[j]) / (d[j + 1] - d[j]); o.push({ x: i / N, la: p[j][1] + (p[j + 1][1] - p[j][1]) * f, lo: p[j][2] + (p[j + 1][2] - p[j][2]) * f, yer: f < 0.5 ? p[j][0] : p[j + 1][0] }); }
  return o;
}
/** t: verinin başından bu yana çıkış saati */
export function yolPoleni(T, k, y, t) {
  const v = noktalar(y).map((p) => ({ ...p, t: t + p.x * y.saat, v: polen(T, k, p.la, p.lo, t + p.x * y.saat) }));
  const tepe = v.reduce((a, b) => (b.v > a.v ? b : a)), ort = v.reduce((a, b) => a + b.v, 0) / v.length;
  return { v, tepe, ort, seviye: seviye(k, tepe.v) };
}
/** Aynı gün, 06-21 arası en az polenli çıkış; kayda değer fark yoksa null. */
export function oneri(T, k, y, t, enErken) {
  const gun = Math.floor(t / 24), su = yolPoleni(T, k, y, t); if (su.seviye === 0) return null;
  let en = null;
  for (let h = 6; h <= 21; h++) { const s = gun * 24 + h; if (s < enErken || s + y.saat > T.saatler) continue; const r = yolPoleni(T, k, y, s); if (!en || r.ort < en.ort) en = { t: s, ort: r.ort }; }
  if (!en || en.t === t) return null;
  const fark = Math.round((1 - en.ort / su.ort) * 100); return fark >= 8 ? { t: en.t, fark } : null;
}
