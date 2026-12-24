import { enYakin } from './hesap.js';
// Yol ağı: Natural Earth ana yolları (kamu malı). Güzergah yaklaşıktır, navigasyon değildir.
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.3 * Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180));
const HIZ = 100, YAN = 1.3, ARA = 1.5; // otoyolda ortalama km/sa; ana yola kadar kuş uçuşunu uzatma payı; ara yolda yavaşlama
export function agKur(d) {
  if (!d || d.v !== 1) throw new Error('yol ağı bozuk'); const n = d.dugum.length / 2, kom = Array.from({ length: n }, () => []);
  d.kenar.forEach(([a, b, L, , y = ARA], i) => { kom[a].push([b, L, i, 0, y]); kom[b].push([a, L, i, 1, y]); });
  return { nokta: Array.from({ length: n }, (_, i) => [d.dugum[i * 2 + 1], d.dugum[i * 2]]), kom, ara: d.kenar.map(([, , , r]) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2 + 1], r[i * 2]])) };
}
/** İki yer ([enlem, boylam]) arasındaki en kısa yol: {km, saat, hat: [[enlem, boylam]]} */
export function rota(ag, bas, son) {
  const N = ag.nokta, duz = km(bas, son) * YAN, u = new Float64Array(N.length + 1).fill(Infinity), uz = new Float64Array(N.length + 1), on = [], bit = N.length, acik = new Set(), kapali = new Uint8Array(N.length + 1);
  // Yola en yakın birkaç kavşaktan girilebilir, birkaçından çıkılabilir.
  const gir = (p) => N.map((q, i) => [km(p, q) * YAN, i]).sort((a, b) => a[0] - b[0]).slice(0, 6), cik = new Map(gir(son).map(([m, i]) => [i, m]));
  for (const [m, i] of gir(bas)) { u[i] = m * ARA; uz[i] = m; acik.add(i); }
  while (acik.size) {
    let a = -1; for (const i of acik) if (a < 0 || u[i] < u[a]) a = i; acik.delete(a); if (a === bit) break; kapali[a] = 1;
    const git = (b, L, k, t, y) => { if (!kapali[b] && u[a] + L * y < u[b]) { u[b] = u[a] + L * y; uz[b] = uz[a] + L; on[b] = [a, k, t]; acik.add(b); } };
    for (const [b, L, k, t, y] of ag.kom[a]) git(b, L, k, t, y); if (cik.has(a)) git(bit, cik.get(a), -1, 0, ARA);
  }
  if (!(uz[bit] < duz * 2.2) || duz < 25) return { km: duz, saat: duz / 55, hat: [bas, son] };
  const hat = [son]; for (let b = bit; on[b]; b = on[b][0]) { const [a, k, t] = on[b]; if (k >= 0) hat.push(...(t ? ag.ara[k] : [...ag.ara[k]].reverse())); hat.push(N[a]); }
  hat.push(bas); hat.reverse(); return { km: uz[bit], saat: u[bit] / HIZ, hat };
}
/** Yol boyunca eşit aralıklı duraklar: [{x: 0-1, la, lo, ilce}] */
export function duraklar(h, r, say = 60) {
  const d = [0]; for (let i = 1; i < r.hat.length; i++) d.push(d[i - 1] + km(r.hat[i - 1], r.hat[i])); const T = d[d.length - 1] || 1; let j = 0;
  return Array.from({ length: say + 1 }, (_, i) => { const x = (i / say) * T; while (j < d.length - 2 && x > d[j + 1]) j++; const f = (x - d[j]) / (d[j + 1] - d[j] || 1), a = r.hat[j], b = r.hat[j + 1] || a, la = a[0] + (b[0] - a[0]) * f, lo = a[1] + (b[1] - a[1]) * f; return { x: i / say, la, lo, ilce: enYakin(h, la, lo) }; });
}
