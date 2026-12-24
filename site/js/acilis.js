// Açılış ekranı: 2026 baharının günlük hesabı haritada kendiliğinden oynar. Küçük bir dosyayla çalışır, uygulamanın kalanını beklemez.
import { ILLER } from './iller.js';
import { KOMSU } from './komsu.js';
import { tonla } from './seviye.js';

export const SABLON = document.querySelector('.acilis')?.outerHTML || '';
const S = 390 / 19.3, SY = S / 0.7771, EN = 390, BOY = 166, X = (lo) => (lo - 25.6) * S, Y = (la) => (42.15 - la) * SY;
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'], BUYUK = ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Adana', 'Trabzon', 'Samsun', 'Erzurum', 'Diyarbakır', 'Van', 'Konya', 'Sivas'];
const ADI = { servi: 'servi ve ardıç', findik: 'fındık', kizilagac: 'kızılağaç', cayir: 'çayır', cam: 'çam', mese: 'meşe', cinar: 'çınar', hus: 'huş', disbudak: 'dişbudak', sogut: 'söğüt', gurgen: 'gürgen', isirgan: 'ısırgan', karaagac: 'karaağaç', kayin: 'kayın', akcaagac: 'akçaağaç', sinirotu: 'sinirotu', horozibigi: 'horozibiği' };
// Boyama alanı: harita biriminde kutu ve göze boyu
const A = { x: -12, y: -8, g: 2.4, nx: 174, ny: 77 }, D = { x: -70, y: -60, w: 530, h: 290 };
const bayt = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let veri = null;
const indir = () => (veri ||= fetch('data/acilis.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
  const y = new Uint16Array(bayt(j.yer).buffer), n = y.length / 2, yer = Array.from({ length: n }, (_, i) => [X(25 + y[i * 2 + 1] / 3000), Y(35 + y[i * 2] / 6000)]), p = bayt(j.puan), sat = p.length / n;
  const il = ILLER.map((c) => [X(c[2]), Y(c[1])]), ilNo = yer.map((q) => { let en = 1e9, k = 0; il.forEach((c, i) => { const d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < en) { en = d; k = i; } }); return k; });
  // Her gözenin en yakın ilçesi
  const no = new Uint16Array(A.nx * A.ny); for (let k = 0; k < no.length; k++) { const a = A.x + (k % A.nx + 0.5) * A.g, b = A.y + (Math.floor(k / A.nx) + 0.5) * A.g; let en = 1e9; for (let i = 0; i < n; i++) { const u = yer[i][0] - a, v = yer[i][1] - b, d = u * u + v * v; if (d < en) { en = d; no[k] = i; } } }
  return { ...j, n, no, ilNo, puan: (i, g) => ((g & 1 ? p[i * sat + (g >> 1)] & 15 : p[i * sat + (g >> 1)] >> 4) * 20) / 3, r: bayt(j.ruzgar) };
}).catch((e) => { veri = null; throw e; }));
/** Günün rüzgarı, harita noktasında: [doğuya, güneye] m/s; f iki gün arası. */
function yel(v, x, y, g, f) {
  const z = v.izgara, h = v.gun, la = 42.15 - y / SY, lo = x / S + 25.6, r = Math.max(0, Math.min(z.ny - 1.001, (z.la - la) / z.d)), c = Math.max(0, Math.min(z.nx - 1.001, (lo - z.lo) / z.d)), i = r | 0, j = c | 0, p = r - i, q = c - j, g2 = (g + 1) % h;
  const o = (a) => { const t = (b, e) => { const k = (b * z.nx + e) * h; return v.r[(k + g) * 2 + a] * (1 - f) + v.r[(k + g2) * 2 + a] * f; }; return ((t(i, j) * (1 - q) + t(i, j + 1) * q) * (1 - p) + (t(i + 1, j) * (1 - q) + t(i + 1, j + 1) * q) * p - 128) / 8; };
  return [o(0), -o(1)];
}
const RENK = Array.from({ length: 101 }, (_, v) => tonla([0, 15, 35, 80, 100], v));
const YOL = ILLER.map((i) => new Path2D(i[3])), KOM = KOMSU.map((d) => new Path2D(d));

/** Kökteki açılış ekranını canlandırır. Durduran işlevi verir; hazir: veri geldiğinde (veya gelmediğinde) çözülür. */
export function acilis(kok) {
  const $ = (s) => kok.querySelector(s), kutu = $('.ac-har'), cv = $('canvas'), kay = $('.ac-kay'), dug = $('.ac-oy'), c = cv.getContext('2d'), az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canli = true, oyna = !az, v = null, W = 0, H = 0, dp = 1, s = 1, ks = 1, kat = null, t = 42, son = 0, fz = 0, sec = -1, secT = 0, kam = { x: 150, y: BOY / 2 }, faz = -0.9, gorunur = true, sur = null, gYaz = '', kir = true;
  const alan = document.createElement('canvas'); alan.width = A.nx; alan.height = A.ny; const ac = alan.getContext('2d'), im = ac.createImageData(A.nx, A.ny); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
  let cizg = [], tane = [];
  const boyut = () => {
    const r = kutu.getBoundingClientRect(); if (!r.width || !r.height || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return; W = r.width; H = r.height; dp = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dp); cv.height = Math.round(H * dp);
    s = Math.max(Math.min(W / 400, H / 178), Math.min((H - 60) / 172, W / 165)); ks = Math.min(s * dp, Math.sqrt(4.2e6 / (D.w * D.h)));
    // Ülkenin yeri delik kalan örtü: altından polen alanı görünür
    kat = document.createElement('canvas'); kat.width = Math.round(D.w * ks); kat.height = Math.round(D.h * ks); const g = kat.getContext('2d'); g.fillStyle = '#CDEBF6'; g.fillRect(0, 0, kat.width, kat.height); g.setTransform(ks, 0, 0, ks, -D.x * ks, -D.y * ks); g.lineJoin = 'round';
    g.fillStyle = '#F2F4F1'; g.strokeStyle = 'rgba(40,80,90,.35)'; g.lineWidth = 0.8 / s; for (const y of KOM) { g.fill(y); g.stroke(y); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = 0.5; for (const y of YOL) { g.fill(y); g.stroke(y); } g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(30,75,75,.42)'; g.lineWidth = 0.7 / s; for (const y of YOL) g.stroke(y);
    g.textAlign = 'center'; g.lineJoin = 'round'; const b = 12.5 / s; g.font = `600 ${b}px "IBM Plex Sans", "Segoe UI", sans-serif`;
    for (const i of ILLER) if (BUYUK.includes(i[0])) { const x = X(i[2]), y = Y(i[1]); g.fillStyle = '#17414A'; g.beginPath(); g.arc(x, y, 2.4 / s, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3.4 / s; g.strokeText(i[0], x, y - 6 / s); g.fillText(i[0], x, y - 6 / s); }
    const m = W * H; cizg = Array.from({ length: Math.round(Math.min(420, 70 + m / 1500)) }, () => ({ o: 1, m: 0, iz: [] })); tane = Array.from({ length: Math.round(Math.min(460, 110 + m / 1300)) }, () => ({ o: 1, m: 0 })); kir = true;
  };
  const gor = () => { const w = W / 2 / s, h = H / 2 / s; return { a: kam.x - w, b: kam.y - h, w: 2 * w, h: 2 * h }; };
  const goze = (x, y) => { const i = Math.floor((x - A.x) / A.g), j = Math.floor((y - A.y) / A.g); return i < 0 || j < 0 || i >= A.nx || j >= A.ny ? -1 : j * A.nx + i; };
  let deg = new Float32Array(A.nx * A.ny);
  const boya = () => {
    const g = Math.floor(t) % v.gun, f = t - Math.floor(t), g2 = (g + 1) % v.gun, d = im.data;
    // Rüzgar poleni gün içinde sürükler: önceki günün alanı ileri, sonrakinin alanı geriden gelir
    for (let j = 0, k = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++, k++) {
      if (!(i & 3) || !i) { const w = yel(v, A.x + i * A.g, A.y + j * A.g, g, f); boya.u = Math.max(-2.6, Math.min(2.6, w[0] * 0.55)); boya.v = Math.max(-2.6, Math.min(2.6, w[1] * 0.55)); }
      const al = (e, gg) => { const a = Math.max(0, Math.min(A.nx - 1, Math.round(i - boya.u * e))), b = Math.max(0, Math.min(A.ny - 1, Math.round(j - boya.v * e))); return v.puan(v.no[b * A.nx + a], gg); };
      const q = al(f, g) * (1 - f) + al(f - 1, g2) * f, r = RENK[Math.round(q)]; deg[k] = q; d[k * 4] = r[0]; d[k * 4 + 1] = r[1]; d[k * 4 + 2] = r[2];
    }
    ac.putImageData(im, 0, 0);
  };
  const ilPuan = (i, g) => { let a = 0, n = 0; for (let k = 0; k < v.n; k++) if (v.ilNo[k] === i) { a += v.puan(k, g); n++; } return n ? Math.round(a / n) : 0; };
  const yazi = () => {
    const g = Math.floor(t) % v.gun, a = new Date(Date.parse(v.bas + 'T00:00:00Z') + g * 864e5), ad = v.one[g].filter((x) => x >= 0).map((x) => ADI[v.bitkiler[x]] || v.bitkiler[x]), k = g + ':' + sec; if (k === gYaz) return; gYaz = k;
    $('.ac-tar').textContent = `${a.getUTCDate()} ${AY[a.getUTCMonth()]}`; $('.ac-bit').textContent = ad.length ? 'En yaygın: ' + ad.join(', ') : 'Uçan polen az'; if (sur === null) kay.value = g; kay.setAttribute('aria-valuetext', `${a.getUTCDate()} ${AY[a.getUTCMonth()]} 2026`);
    const e = $('.ac-il'); e.hidden = sec < 0; if (sec >= 0) { const p = ilPuan(sec, g); e.textContent = `${ILLER[sec][0]}: ${p}/100, ${['düşük', 'orta', 'yüksek', 'çok yüksek'][p < 20 ? 0 : p < 50 ? 1 : p < 80 ? 2 : 3]}`; }
  };
  const ciz = (dt) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; const m = (x, y) => [(x - kam.x) * s + W / 2, (y - kam.y) * s + H / 2]; c.setTransform(dp, 0, 0, dp, 0, 0); c.imageSmoothingEnabled = true;
    let [a, b] = m(A.x, A.y); c.fillStyle = '#EEF8E0'; c.fillRect(0, 0, W, H); if (v) c.drawImage(alan, a, b, A.nx * A.g * s, A.ny * A.g * s);
    [a, b] = m(D.x, D.y); c.drawImage(kat, a, b, D.w * s, D.h * s); if (!v) return;
    const g = Math.floor(t) % v.gun, f = t - Math.floor(t), r = gor(), hz = dt * 0.0135 / Math.sqrt(s / 2.2);
    // Rüzgar çizgileri: her birinin kısa bir izi var, ucu koyu
    const kova = [new Path2D(), new Path2D(), new Path2D()];
    for (const p of cizg) {
      if (p.o >= p.m || p.x < r.a - 8 || p.x > r.a + r.w + 8 || p.y < r.b - 8 || p.y > r.b + r.h + 8) { p.x = r.a + Math.random() * r.w; p.y = r.b + Math.random() * r.h; p.o = 0; p.m = 1100 + Math.random() * 2000; p.iz = []; }
      const w = yel(v, p.x, p.y, g, f); p.iz.push(p.x, p.y); if (p.iz.length > 44) p.iz.splice(0, 2); p.x += w[0] * hz; p.y += w[1] * hz; p.o += dt;
      const n = p.iz.length / 2, son_ = p.o > p.m * 0.8 ? 1 : 0; for (let q = 0; q < 3 - son_; q++) { const i0 = Math.floor((n * q) / 3), i1 = Math.floor((n * (q + 1)) / 3); if (i1 <= i0) continue; const K = kova[q]; K.moveTo(...m(p.iz[i0 * 2], p.iz[i0 * 2 + 1])); for (let i = i0 + 1; i <= Math.min(i1, n - 1); i++) K.lineTo(...m(p.iz[i * 2], p.iz[i * 2 + 1])); if (q === 2) K.lineTo(...m(p.x, p.y)); }
    }
    c.lineCap = 'round'; kova.forEach((K, q) => { c.strokeStyle = `rgba(14,74,104,${[0.16, 0.4, 0.78][q]})`; c.lineWidth = [1.2, 1.7, 2.3][q]; c.stroke(K); });
    // Polen taneleri: puanın yüksek olduğu yerde havalanır, rüzgarla gider
    const T = new Path2D(), T2 = new Path2D();
    for (const p of tane) {
      if (p.o >= p.m) { p.x = r.a + Math.random() * r.w; p.y = r.b + Math.random() * r.h; const k = goze(p.x, p.y), q = k < 0 ? 0 : deg[k]; if (q < 12 || Math.random() * 110 > q || kara(p.x, p.y) === false) continue; p.o = 0; p.m = 1300 + Math.random() * 2600; p.b = 1.3 + Math.random() * 1.9; p.f = Math.random() * 7; }
      const w = yel(v, p.x, p.y, g, f); p.o += dt; p.x += (w[0] + Math.sin(p.o / 260 + p.f) * 1.3) * hz * 0.8; p.y += (w[1] + Math.cos(p.o / 310 + p.f) * 1.3) * hz * 0.8;
      const [x, y] = m(p.x, p.y), e = Math.sin(Math.PI * Math.min(1, p.o / p.m)), b_ = p.b * e; if (b_ > 0.2) { T.moveTo(x + b_ + 0.9, y); T.arc(x, y, b_ + 0.9, 0, 7); T2.moveTo(x + b_, y); T2.arc(x, y, b_, 0, 7); }
    }
    c.fillStyle = '#8A3C06'; c.fill(T); c.fillStyle = '#FFE14D'; c.fill(T2);
    if (sec >= 0) { const [x, y] = m(X(ILLER[sec][2]), Y(ILLER[sec][1])), z = (performance.now() % 1500) / 1500; c.strokeStyle = `rgba(23,65,74,${1 - z})`; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 6 + z * 24, 0, 7); c.stroke(); c.fillStyle = '#17414A'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); }
  };
  // Tane yalnızca karadan havalanır: örtüdeki delikten bakılır (bir kez küçük boyda)
  let kr = null; const kara = (x, y) => { if (!kr) { const q = document.createElement('canvas'); q.width = EN; q.height = BOY; const g = q.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; for (const p of YOL) g.fill(p); kr = g.getImageData(0, 0, EN, BOY).data; } x |= 0; y |= 0; return x >= 0 && y >= 0 && x < EN && y < BOY && kr[(y * EN + x) * 4 + 3] > 90; };
  const don = (z) => {
    if (!canli) return; requestAnimationFrame(don); const dt = Math.min(50, z - (son || z)); if (z - son < 15) return; son = z; if (!gorunur || document.hidden || !W) return;
    if (!oyna && !kir && sur === null && sec < 0) return;
    const w = W / 2 / s; if (oyna && sur === null) { faz += dt / 1000 * (Math.PI * 2 / 34); if (v) t = (t + dt / 300) % (v.gun - 0.001); }
    const p = Math.max(0, EN / 2 - w + 6); let hx = EN / 2 + Math.sin(faz) * p; if (sec >= 0) { hx = Math.max(w - 10, Math.min(EN - w + 10, X(ILLER[sec][2]))); if (z > secT) { sec = -1; faz = p ? Math.asin(Math.max(-1, Math.min(1, (kam.x - EN / 2) / p))) : faz; } }
    if (W / s >= EN) hx = EN / 2; if (sur === null || !sur.har) kam.x += (hx - kam.x) * Math.min(1, dt / 500); kam.y = BOY / 2 - 14 / s;
    if (v && (z - fz > 60 || kir)) { fz = z; boya(); yazi(); } kir = false; ciz(oyna ? dt : 0);
  };
  const dugme = () => { dug.innerHTML = oyna ? '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>'; dug.setAttribute('aria-label', oyna ? 'Durdur' : 'Oynat'); };
  dug.onclick = () => { oyna = !oyna; kir = true; dugme(); }; dugme();
  kay.oninput = () => { t = +kay.value; sur = {}; kir = true; if (v) { boya(); yazi(); } }; kay.onchange = () => { sur = null; };
  let bas = null; cv.addEventListener('pointerdown', (e) => { bas = { x: e.clientX, y: e.clientY, k: kam.x, m: 0 }; });
  cv.addEventListener('pointermove', (e) => { if (!bas) return; const d = e.clientX - bas.x; bas.m = Math.max(bas.m, Math.hypot(d, e.clientY - bas.y)); if (bas.m < 7 || W / s >= EN) return; cv.setPointerCapture?.(e.pointerId); sur = { har: true }; const w = W / 2 / s; kam.x = Math.max(w - 10, Math.min(EN - w + 10, bas.k - d / s)); kir = true; });
  const birak = (e) => { if (!bas) return; const m = bas.m; bas = null; if (sur?.har) { sur = null; const p = Math.max(1, EN / 2 - W / 2 / s + 6); faz = Math.asin(Math.max(-1, Math.min(1, (kam.x - EN / 2) / p))); return; }
    if (e.type !== 'pointerup' || m >= 7 || !v) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - W / 2) / s + kam.x, y = (e.clientY - r.top - H / 2) / s + kam.y; let en = 26, n = -1; ILLER.forEach((i, k) => { const d = Math.hypot(X(i[2]) - x, Y(i[1]) - y); if (d < en) { en = d; n = k; } }); sec = n; secT = performance.now() + 7000; gYaz = ''; kir = true; };
  cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
  const ro = new ResizeObserver(boyut); ro.observe(kutu); boyut(); const io = new IntersectionObserver((l) => { gorunur = l[l.length - 1].isIntersecting; }); io.observe(kutu); requestAnimationFrame(don); document.fonts?.ready.then(() => { if (canli) { W = 0; boyut(); } });
  const hazir = indir().then((x) => { if (!canli) return; v = x; kay.max = v.gun - 1; kir = true; kok.classList.add('dolu'); }, () => { if (canli) $('.ac-bit').textContent = 'Harita gelmedi, bağlantını denetle.'; });
  return { hazir, kapat() { canli = false; ro.disconnect(); io.disconnect(); } };
}
