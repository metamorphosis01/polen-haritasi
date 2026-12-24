import { polen } from './veri.js';
import { seviye } from './seviye.js';
// Güzergah: {ad: [başlangıç, bitiş], saat, nokta: [[yer, enlem, boylam]]}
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
