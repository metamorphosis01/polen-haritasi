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
