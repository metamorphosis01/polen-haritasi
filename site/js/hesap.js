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
  const n = gun.yer.length, G = y.gun, K = y.bitkiler.length, [p, q, ...hv] = await Promise.all([y.puan, y.polen, y.hava.yagmur, y.hava.kar, y.hava.ruzgar, y.hava.sicaklik, ...(y.hava.u ? [y.hava.u, y.hava.v] : [])].map(acik));
  const [tepe, pay] = y.acma ? await Promise.all([y.acma.tepe, y.acma.pay].map(acik)) : [];
  if (p.length !== n * G || q.length !== n * K * G || hv.some((x) => x.length !== n * G)) throw new Error('yıl dosyası boyu');
  const polen = {};
  y.bitkiler.forEach((id, k) => { const a = polen[id] = new Uint8Array(n * G), kn = gun.kanit[id]; for (let i = 0; i < n; i++) { if (kn && !kn[i]) { a.fill(YOK, i * G, (i + 1) * G); continue; } const o = (i * K + k) * G; for (let g = 0; g < G; g++) a[i * G + g] = q[o + g] * 2; } });
  const bas = Date.parse(y.bas + 'T00:00:00Z');
  return { ...gun, acma: tepe ? { ids: y.bitkiler, tepe: new Uint16Array(tepe.buffer), pay } : null, gunler: Array.from({ length: G }, (_, g) => new Date(bas + g * 864e5).toISOString().slice(0, 10)), puan: p, polen, hava: { yagmur: hv[0], kar: hv[1], ruzgar: hv[2], sicaklik: hv[3] }, esinti: hv[4] ? { u: hv[4], v: hv[5] } : null };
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

/** Günün ortalama rüzgarı: ilçe değerlerinden ızgaraya, (enlem, boylam) -> [doğuya, kuzeye] m/s. Yön verisi yoksa null. */
const IZ = { la: 42.4, lo: 25.4, d: 0.4, ny: 18, nx: 50 }; let izAg = null;
export function esinti(h, g) {
  if (!h.esinti) return null; const { la, lo, d, ny, nx } = IZ, G = h.gunler.length;
  if (izAg?.yer !== h.yer) izAg = { yer: h.yer, w: Array.from({ length: ny * nx }, (_, k) => { const y = la - Math.floor(k / nx) * d, x = lo + (k % nx) * d; const l = h.yer.map((c, i) => [Math.hypot(c[2] - y, (c[3] - x) * 0.77) + 0.05, i]).sort((a, b) => a[0] - b[0]).slice(0, 4), t = l.reduce((a, q) => a + 1 / q[0], 0); return l.map(([m, i]) => [i, 1 / m / t]); }) };
  const a = izAg.w.map((l) => { let u = 0, v = 0; for (const [i, w] of l) { u += w * (h.esinti.u[i * G + g] - 128) / 8; v += w * (h.esinti.v[i * G + g] - 128) / 8; } return [u, v]; });
  return (y, x) => { const r = Math.max(0, Math.min(ny - 1.001, (la - y) / d)), c = Math.max(0, Math.min(nx - 1.001, (x - lo) / d)), i = Math.floor(r), j = Math.floor(c), p = r - i, q = c - j, o = (k) => (a[i * nx + j][k] * (1 - q) + a[i * nx + j + 1][k] * q) * (1 - p) + (a[(i + 1) * nx + j][k] * (1 - q) + a[(i + 1) * nx + j + 1][k] * q) * p; return [o(0), o(1)]; };
}

/** İlçenin çiçeklenme takvimi: yıllık payı en yüksek bitkiler [{id, pay (%), bas, son (yılın günü), kanit}] */
export function acmaTakvimi(h, i, say = 12) {
  if (!h.acma) return []; const { ids, tepe, pay } = h.acma, K = ids.length;
  return ids.map((id, k) => { const b = h.kural[id] || {}, t = tepe[i * K + k]; return { id, pay: (pay[i * K + k] / 25) ** 2, bas: Math.max(0, t - 1.6 * (b.s1 || 12)), son: Math.min(365, t + 1.6 * (b.s2 || 12)), kanit: h.kanit[id]?.[i] ?? 0 }; }).filter((x) => x.pay > 0).sort((a, b) => b.pay - a.pay).slice(0, say);
}
/** İlçede o gün en çok uçan bitki, ilçe sırasıyla; hiç yoksa null. */
export function onde(h, g) { const G = h.gunler.length, k = Object.entries(h.polen); return h.yer.map((_, i) => { let en = 0, n = null; for (const [id, a] of k) { const v = a[i * G + g]; if (v !== YOK && v > en) { en = v; n = id; } } return n; }); }
/** Rüzgarın geldiği yanda (15-90 km) en yüksek puanlı ilçe: {i, v, km} veya null. w: [doğuya, kuzeye] m/s */
export function ruzgarUstu(h, i, g, w) {
  const b = Math.hypot(w[0], w[1]); if (b < 0.8) return null; const c = h.yer[i]; let en = null;
  h.yer.forEach((d, k) => { const x = (d[3] - c[3]) * 111.3 * Math.cos(c[2] * Math.PI / 180), y = (d[2] - c[2]) * 111.3, m = Math.hypot(x, y); if (m < 15 || m > 90 || -(x * w[0] + y * w[1]) / m / b < 0.86) return; const v = puan(h, k, g); if (v !== null && (!en || v > en.v)) en = { i: k, v, km: Math.round(m) }; }); return en;
}
/** Yılın bir gününün çevresindeki (±gen gün) ortalama; hava tahmini olmayan tarihler için. ay-gün: 'AA-GG' */
export function donemOrtalamasi(h, k, i, ayGun, gen = 7) { const a = katman(h, k), G = h.gunler.length, m = Math.max(0, h.gunler.findIndex((x) => x.slice(5) >= ayGun)); let t = 0, n = 0; for (let g = Math.max(0, m - gen); g <= Math.min(G - 1, m + gen); g++) { const v = a[i * G + g]; if (v !== undefined && v !== YOK) { t += v; n++; } } return n ? Math.round(t / n) : null; }
/** İlin sırası: il dosyasının adı. */
export const ilSira = (h, il) => [...new Set(h.yer.map((c) => c[1]))].indexOf(il);
/** İl dosyası: hafta(ilçe, bitki veya 'puan') -> 52 değer (null: bilinmiyor), neden(ilçe, gün) -> puanın parçaları veya null */
export async function ilHazirla(j) {
  if (!j || j.v !== 1 || !j.ilce || !j.hafta) throw new Error('il dosyası bozuk');
  const K = j.bitkiler.length + 1, n = j.ilce.length, [w, q] = await Promise.all([acik(j.hafta), j.neden ? acik(j.neden) : null]); if (w.length !== n * K * 52 || (q && q.length !== n * 4 * j.gun)) throw new Error('il dosyası boyu');
  return { bitkiler: j.bitkiler,
    hafta(i, k) { const a = j.ilce.indexOf(i), b = k === 'puan' ? 0 : j.bitkiler.indexOf(k) + 1; if (a < 0 || (k !== 'puan' && !b)) return null; const o = (a * K + b) * 52; return Array.from(w.subarray(o, o + 52), (v) => (v === YOK ? null : v)); },
    neden(i, g) { const a = j.ilce.indexOf(i); if (!q || a < 0 || g < 0 || g >= j.gun) return null; const v = (e) => q[(a * 4 + e) * j.gun + g]; return { tavan: j.tavan[a], acik: v(0), ruzgar: v(1) - 128, yagmur: v(2) - 128 }; } };
}
/** Günlük neden dosyası -> (ilçe, gün anahtarı) -> parçalar veya null */
export function nedenHazirla(j) {
  if (!j || j.v !== 1 || j.gz || !j.gunler?.length) throw new Error('neden bozuk'); const G = j.gunler.length, d = Object.fromEntries(['tavan', 'acik', 'ruzgar', 'yagmur'].map((k) => [k, bayt(j[k])]));
  return (i, gun) => { const g = j.gunler.indexOf(gun), o = i * G + g; return g < 0 || o >= d.acik.length ? null : { tavan: d.tavan[i], acik: d.acik[o], ruzgar: d.ruzgar[o] - 128, yagmur: d.yagmur[o] - 128 }; };
}
/** Parçaları puana toplanan basamaklara çevirir: [{ad, a, b, fark, soz}]. Sıcaklık ve nem, yuvarlama farkını da taşır. */
export function basamakla(puan, p) {
  const isi = puan - p.acik - p.ruzgar - p.yagmur, tavan = Math.max(p.tavan, 1); let y = 0; const o = [];
  const ek = (id, ad, fark, soz) => { o.push({ id, ad, a: y, b: y + fark, fark, soz }); y += fark; };
  ek('bitki', 'Bitkiler', tavan, `Bu ilçenin bitkileriyle, uygun havada yılın en yüksek puanı ${tavan} olur.`);
  ek('cicek', 'Çiçeklenme', p.acik - tavan, p.acik >= tavan * 0.8 ? 'Çiçeklerin çoğu açık.' : p.acik < 3 ? 'Açan çiçek yok denecek kadar az.' : 'Çiçeklerin bir bölümü kapalı veya dönemi geçti.');
  ek('ruzgar', 'Rüzgar', p.ruzgar, Math.abs(p.ruzgar) < 2 ? 'Etkisi az.' : p.ruzgar > 0 ? 'Rüzgar poleni havalandırıyor.' : 'Rüzgar zayıf, polen az havalanıyor.');
  ek('yagmur', 'Yağmur', p.yagmur, Math.abs(p.yagmur) < 2 ? 'Etkisi az.' : p.yagmur > 0 ? 'Yağmurda biriken polen şimdi havalanıyor.' : 'Yağmur poleni yere indiriyor.');
  ek('isi', 'Sıcaklık ve nem', isi, Math.abs(isi) < 2 ? 'Etkisi az.' : isi > 0 ? 'Hava poleni salmaya uygun.' : 'Serin veya nemli hava poleni tutuyor.');
  return o;
}
