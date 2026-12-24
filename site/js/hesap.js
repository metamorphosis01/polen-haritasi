// Kendi günlük hesabımız: ilçedeki bitkiler x açma dönemi x günün havası. Dosyaları data/ altındaki günlük iş üretir.
import { yerel } from './veri.js';
import { tonla } from './seviye.js';
const YOK = 255;
const bayt = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function hazirla(yer, kural, g) {
  if (!yer || yer.v !== 1 || !kural || !g || g.v !== 1 || !g.gunler?.length || !g.puan) throw new Error('hesap bozuk');
  const n = yer.ilceler.length, G = g.gunler.length, d = (s) => { const a = bayt(s); if (a.length !== n * G) throw new Error('hesap boyu'); return a; };
  const cozul = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, v && d(v)]));
  return { yer: yer.ilceler, gunler: g.gunler, uretim: g.uretim, sinif: kural.sinif || [20, 50, 80], kural: Object.fromEntries((kural.bitkiler || []).map((b) => [b.id, b])), puan: d(g.puan), polen: cozul(g.polen), hava: cozul(g.hava), kanit: Object.fromEntries(Object.entries(g.kanit || {}).map(([k, v]) => [k, bayt(v)])) };
}
const al = (h, a, il, gun) => { const v = a?.[il * h.gunler.length + gun]; return v === undefined || v === YOK ? null : v; };
export const puan = (h, i, g) => al(h, h.puan, i, g);
export const deger = (h, k, i, g) => al(h, h.polen[k], i, g);
/** O gün ilçede uçanlar, çoktan aza: [{id, v, kanit}] */
export const ucanlar = (h, i, g) => Object.keys(h.polen).map((id) => ({ id, v: deger(h, id, i, g), kanit: h.kanit[id]?.[i] ?? 0 })).filter((x) => x.v !== null && x.v >= 1).sort((a, b) => b.v - a.v);
export function hava(h, i, g) {
  const f = (k, c) => { const v = al(h, h.hava[k], i, g); return v === null ? null : c(v); };
  return { yagmur: f('yagmur', (v) => v / 4), kar: f('kar', (v) => v / 4), ruzgar: f('ruzgar', (v) => (v / 8) * 3.6), sicaklik: f('sicaklik', (v) => v - 60) };
}
export const sinif = (h, v) => (v < h.sinif[0] ? 0 : v < h.sinif[1] ? 1 : v < h.sinif[2] ? 2 : 3);
export const basamaklar = (h) => [0, h.sinif[0] * 0.75, (h.sinif[0] + h.sinif[1]) / 2, h.sinif[2], 100];
export const puanRengi = (h, v) => (v === null ? '#E3E8EA' : `rgb(${tonla(basamaklar(h), v).map(Math.round)})`);
/** Bugünün sırası; dosya bugünü kapsamıyorsa -1. */
export const bugunSira = (h, now) => h.gunler.indexOf(yerel(now).anahtar);
export function enYakin(h, la, lo) { let en = 1e9, n = 0; h.yer.forEach((c, i) => { const d = Math.hypot(c[2] - la, (c[3] - lo) * 0.77); if (d < en) { en = d; n = i; } }); return n; }
const acik = async (s) => new Uint8Array(await new Response(new Blob([bayt(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
/** Yılın her günü. Dosyada sıkıştırılmış durur: polen (ilçe*bitki+sıra)*gün, 2'ye bölünmüş. Sonuç hazirla() ile aynı biçimde. */
export async function yilHazirla(gun, y) {
  if (!y || y.v !== 2 || !y.gun || !y.puan || !y.polen) throw new Error('yıl dosyası bozuk');
  const n = gun.yer.length, G = y.gun, K = y.bitkiler.length, [p, q, ...hv] = await Promise.all([y.puan, y.polen, y.hava.yagmur, y.hava.kar, y.hava.ruzgar, y.hava.sicaklik].map(acik));
  if (p.length !== n * G || q.length !== n * K * G || hv.some((x) => x.length !== n * G)) throw new Error('yıl dosyası boyu');
  const polen = {};
  y.bitkiler.forEach((id, k) => { const a = polen[id] = new Uint8Array(n * G), kn = gun.kanit[id]; for (let i = 0; i < n; i++) { if (kn && !kn[i]) { a.fill(YOK, i * G, (i + 1) * G); continue; } const o = (i * K + k) * G; for (let g = 0; g < G; g++) a[i * G + g] = q[o + g] * 2; } });
  const bas = Date.parse(y.bas + 'T00:00:00Z');
  return { ...gun, gunler: Array.from({ length: G }, (_, g) => new Date(bas + g * 864e5).toISOString().slice(0, 10)), puan: p, polen, hava: { yagmur: hv[0], kar: hv[1], ruzgar: hv[2], sicaklik: hv[3] } };
}
const katman = (h, k) => (k === 'puan' ? h.puan : h.polen[k]);
/** O gün ülkede en az "orta" uçan bitkiler, en çok ilçede olandan aza: [{id, ilce}] */
export const yaygin = (h, g) => Object.keys(h.polen).map((id) => { const a = h.polen[id], G = h.gunler.length; let ilce = 0; for (let i = g; i < a.length; i += G) if (a[i] >= h.sinif[0] && a[i] !== YOK) ilce++; return { id, ilce }; }).filter((x) => x.ilce).sort((a, b) => b.ilce - a.ilce);
/** İllerin o günkü ilçe ortalaması, çoktan aza: [{il, v}] */
export function ilSirasi(h, k, g) { const t = new Map(), a = katman(h, k), G = h.gunler.length; h.yer.forEach((c, i) => { const v = a[i * G + g]; const o = t.get(c[1]) || [0, 0]; if (v !== YOK) o[0] += v; o[1]++; t.set(c[1], o); }); return [...t].map(([il, [s, m]]) => ({ il, v: Math.round(s / m) })).filter((x) => x.v >= 1).sort((a, b) => b.v - a.v); }
/** Ülke ortalamasının en yüksek olduğu gün. */
export function tepeGun(h, k) { const a = katman(h, k), G = h.gunler.length, t = new Float64Array(G); for (let i = 0; i < a.length; i++) if (a[i] !== YOK) t[i % G] += a[i]; let n = 0; for (let g = 1; g < G; g++) if (t[g] > t[n]) n = g; return n; }
/** İlçenin bütün günleri; bilinmiyorsa null. */
export const cizgi = (h, k, i) => Array.from({ length: h.gunler.length }, (_, g) => al(h, katman(h, k), i, g));
/** Günün puanını havayla açıklar. */
export function neden(v, x, dun) {
  if (v === null) return 'Bu bitkinin ilçede olup olmadığını bilmiyoruz.';
  if (x.kar >= 0.3) return 'Kar yağışı poleni indiriyor.'; if (v < 2) return 'Bugün uçuş neredeyse yok.';
  if (x.yagmur >= 3) return 'Yağmur poleni yere indiriyor, açan çiçeklerin poleni birikiyor.'; if (dun && dun.yagmur >= 3 && x.yagmur < 0.5) return 'Dün yağmur vardı, bugün kuru: biriken polen havalanıyor.';
  if (x.yagmur >= 0.5) return 'Hafif yağış poleni biraz azaltıyor.'; if (x.ruzgar >= 14.4) return 'Kuru ve rüzgarlı: polen kolayca yayılıyor.'; if (x.sicaklik < 8) return 'Hava serin, polen yavaş çıkıyor.';
  return 'Kuru ve sakin bir gün: polen havada, ama uzağa az taşınıyor.';
}
