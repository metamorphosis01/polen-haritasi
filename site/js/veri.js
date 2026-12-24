// Günlük tahmin dosyasını okur; yer ve saate göre polen ve rüzgar verir.
export const SAAT = 3600e3, TR = 3 * SAAT;

const coz64 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

export function coz(d) {
  if (!d || d.v !== 1) throw new Error('bilinmeyen veri');
  const g = d.izgara, w = d.ruzgarIzgara, polen = {};
  for (const k in d.polen) {
    polen[k] = d.polen[k] ? coz64(d.polen[k]) : null;
    if (polen[k] && polen[k].length !== d.kare * g.ny * g.nx) throw new Error('eksik polen verisi');
  }
  const ruzgar = coz64(d.ruzgar), bas = Date.parse(d.bas), kosu = Date.parse(d.kosu);
  if (ruzgar.length !== d.kare * 2 * w.ny * w.nx || !(bas > 0) || !(kosu > 0)) throw new Error('eksik veri');
  let yagis = null, y = d.yagisIzgara;
  if (d.yagis) { yagis = coz64(d.yagis); if (!y || yagis.length !== d.kare * y.ny * y.nx) throw new Error('eksik yağış verisi'); }
  return { yagis, y, bas, kosu, adim: d.adim, kare: d.kare, g, w, polen, ruzgar, saatler: (d.kare - 1) * d.adim };
}

/** Uygulama paketi (APK) günlük dosyaları yayındaki siteden alır; sitede hep kendi adresi kullanılır. */
export const YAYIN = 'https://metamorphosis01.github.io/polen-haritasi/';
const paket = () => globalThis.location?.origin === 'https://localhost';
const DEPO = 'polen-gunluk';
const tamam = async (r) => { if (!r.ok) throw new Error('indirilemedi ' + r.status); return r.json(); };
/** Her gün yenilenen dosya. Pakette sıra: yayındaki, son indirilen, paketin içindeki. */
export async function gunlukAl(yol) {
  if (paket()) {
    try {
      const r = await fetch(YAYIN + yol, { cache: 'no-cache', signal: AbortSignal.timeout(12000) }), d = await tamam(r.clone());
      try { await (await caches.open(DEPO)).put(YAYIN + yol, r); } catch { /* depo kapalıysa yalnızca saklanmaz */ }
      return d;
    } catch { /* internet yok ya da site kapalı */ }
    try { const r = await (await caches.open(DEPO)).match(YAYIN + yol); if (r) return await tamam(r); } catch { /* depo kapalı */ }
  }
  return tamam(await fetch(yol, { cache: 'no-cache' }));
}
/** sabit: pakette de içeriden okunan, değişmeyen dosya. */
export const indir = async (yol, sabit) => coz(sabit ? await tamam(await fetch(yol)) : await gunlukAl(yol));

function iki(a, o, g, r, c, f) {
  r = Math.max(0, Math.min(g.ny - 1, r)); c = Math.max(0, Math.min(g.nx - 1, c));
  const i = Math.min(g.ny - 2, r | 0), j = Math.min(g.nx - 2, c | 0), y = r - i, x = c - j, b = o + i * g.nx + j;
  return (f(a[b]) * (1 - x) + f(a[b + 1]) * x) * (1 - y) + (f(a[b + g.nx]) * (1 - x) + f(a[b + g.nx + 1]) * x) * y;
}
const pf = (q) => q * q / 16, wf = (q) => (q - 128) / 4;
const zaman = (T, saat) => { const h = Math.max(0, Math.min(T.saatler, saat)) / T.adim, i = Math.min(T.kare - 2, h | 0); return [i, h - i]; };

export function polen(T, k, la, lo, saat) {
  const a = T.polen[k]; if (!a) return 0;
  const [i, m] = zaman(T, saat), g = T.g, n = g.ny * g.nx, r = (g.lat0 - la) / g.d, c = (lo - g.lon0) / g.d;
  return iki(a, i * n, g, r, c, pf) * (1 - m) + iki(a, (i + 1) * n, g, r, c, pf) * m;
}
/** [doğuya, kuzeye] m/s */
export function yel(T, la, lo, saat) {
  const [i, m] = zaman(T, saat), g = T.w, n = g.ny * g.nx, r = (g.lat0 - la) / g.d, c = (lo - g.lon0) / g.d;
  return [0, 1].map((q) => iki(T.ruzgar, (2 * i + q) * n, g, r, c, wf) * (1 - m) + iki(T.ruzgar, (2 * i + 2 + q) * n, g, r, c, wf) * m);
}

const rf = (q) => (q / 24) ** 2;
/** mm / 3 saat; dosyada yağış yoksa null */
export function yagis(T, la, lo, saat) {
  if (!T.yagis) return null;
  const [i, m] = zaman(T, saat), g = T.y, n = g.ny * g.nx, r = (g.lat0 - la) / g.d, c = (lo - g.lon0) / g.d;
  return iki(T.yagis, i * n, g, r, c, rf) * (1 - m) + iki(T.yagis, (i + 1) * n, g, r, c, rf) * m;
}

/** Verinin şu anki durumu. simdi: bas'tan bu yana geçen saat. */
export function durum(T, now) {
  const simdi = (now - T.bas) / SAAT, yas = Math.floor((now - T.kosu) / (24 * SAAT));
  return { simdi, bitti: simdi > T.saatler, eski: now - T.kosu > 42 * SAAT, yas };
}

const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/** Telefonun saat dilimi ne olursa olsun Türkiye saati. */
export function yerel(ms) {
  const d = new Date(ms + TR);
  return { yil: d.getUTCFullYear(), ay: d.getUTCMonth(), gun: d.getUTCDate(), saat: d.getUTCHours(), dk: d.getUTCMinutes(), ad: GUN[d.getUTCDay()],
    tarih: d.getUTCDate() + ' ' + AY[d.getUTCMonth()], anahtar: d.toISOString().slice(0, 10) };
}
export const ss = (saat) => { const m = Math.round(saat * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

/** Günün en rahat saati (07-21 arası). gun: 0 = verinin ilk günü. En erken: o an. */
export function rahatSaat(T, k, la, lo, gun, enErken = 0) {
  let en = Infinity, s = null;
  for (let h = 7; h <= 21; h++) { const t = gun * 24 + h; if (t < enErken || t > T.saatler) continue; const v = polen(T, k, la, lo, t); if (v < en) { en = v; s = h; } }
  return s;
}
