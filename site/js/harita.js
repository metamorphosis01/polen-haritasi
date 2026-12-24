import { ILLER } from './iller.js';
import { polen, yel } from './veri.js';
import { renk } from './seviye.js';
import { KOMSU } from './komsu.js';
import { bitkiCiz } from './cizim.js';
const komsu = new Path2D(); for (const d of KOMSU) komsu.addPath(new Path2D(d));
// Bütün alanı kaplayan katmanların kutusu (rüzgar hızı, yağış)
const ZK = { la: 48, lo: 19, d: 0.15, ny: 120, nx: 220 };
const RES = {}; const resim = (c) => { if (!RES[c]) { RES[c] = new Image(); RES[c].src = 'data:image/svg+xml,' + encodeURIComponent(bitkiCiz(c, 72).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); } return RES[c]; };
// İl sınırları 390 birim genişliğinde hazır bir düzlemde: X/Y derece -> düzlem
const S = 390 / 19.3, SY = S / 0.7771, EN = 390, BOY = 166;
const X = (lo) => (lo - 25.6) * S, Y = (la) => (42.15 - la) * SY, LO = (x) => x / S + 25.6, LA = (y) => 42.15 - y / SY;
const INK = '#17414A', DENIZ = '#CDEBF6', BUYUK = ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Adana', 'Trabzon', 'Samsun', 'Erzurum', 'Diyarbakır', 'Van', 'Konya', 'Kayseri', 'Bursa', 'Gaziantep', 'Sivas'];
const SIRA = ILLER.map((_, i) => i).sort((a, b) => ((BUYUK.indexOf(ILLER[a][0]) + 99) % 99.5) - ((BUYUK.indexOf(ILLER[b][0]) + 99) % 99.5));

/** Konum işareti: açılıştaki papatyanın küçük boyda okunan sade hali. Gölge çağıran yerde ayarlıdır. */
function papatyaPin(g) {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 13.5, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = INK; g.lineWidth = 1;
  for (let a = 0; a < 13; a++) { g.save(); g.rotate((a * Math.PI * 2) / 13); g.beginPath(); g.moveTo(-1.2, -4); g.quadraticCurveTo(-3.6, -11, -1.9, -15.2); g.quadraticCurveTo(0, -16.6, 1.9, -15.2); g.quadraticCurveTo(3.6, -11, 1.2, -4); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#F2BC2E'; g.beginPath(); g.arc(0, 0, 5.6, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#8A5A00';
  for (let i = 1; i < 15; i++) { const r = 4.4 * Math.sqrt(i / 15), a = i * 2.4; g.beginPath(); g.arc(r * Math.cos(a), r * Math.sin(a), 0.5, 0, 7); g.fill(); }
}
export class Harita {
  /** Akış açık mı: kullanıcının seçimi, yoksa cihazın hareket ayarı. */
  static akis = null;
  akar() { return Harita.akis ?? !this.az.matches; }
  /** al() -> {T (rüzgar istenmiyorsa null), k (saatlik katman yoksa null), il, saat, dolgu(ilNo) -> renk (aylık katman), ilce: {yol: Path2D[], renk(i), sec, yer} (günlük hesap)}; sec(ilNo veya ilçeNo) */
  constructor(kutu, al, sec, uzerinde) {
    this.uzerinde = uzerinde; this.kutu = kutu; this.al = al; this.sec = sec;
    this.a = document.createElement('canvas'); this.b = document.createElement('canvas'); this.c = document.createElement('canvas'); for (const q of [this.b, this.c]) { q.className = 'ruzgar'; q.setAttribute('aria-hidden', 'true'); } this.ik = []; this.a.setAttribute('role', 'img');
    kutu.prepend(this.a, this.b, this.c);
    this.ily = ILLER.map((i) => new Path2D(i[3])); this.yol = new Path2D(); for (const y of this.ily) this.yol.addPath(y);
    this.pt = []; this.az = matchMedia('(prefers-reduced-motion: reduce)'); this.canli = true;
    this.bagla();
    this.ro = new ResizeObserver(() => this.boyut()); this.ro.observe(kutu); this.boyut();
    const f = (z) => { if (!this.canli) return; const dt = Math.min(60, z - (this.son || z)); this.son = z; if (!document.hidden) { this.ucus(dt); if (!this.akar()) { if (!this.sabit) { this.sabit = true; this.oklar(); this.simgeler(0); } } else { this.es(dt); this.simgeler(dt); } } requestAnimationFrame(f); };
    requestAnimationFrame(f);
    document.fonts?.ready.then(() => this.canli && this.ciz());
  }
  kapat() { this.canli = false; this.ro.disconnect(); }
  boyut() {
    const r = this.kutu.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.W = r.width; this.H = r.height; this.dp = Math.min(2, devicePixelRatio || 1);
    for (const c of [this.a, this.b, this.c]) { c.width = Math.round(this.W * this.dp); c.height = Math.round(this.H * this.dp); }
    this.fit = Math.min(this.W / EN, this.H / BOY) * 0.96;
    if (!this.v) { this.v = { x: EN / 2, y: BOY / 2, s: this.fit }; if (this.W < 600 && !this.al().tum) { this.v.s = 2.5 * this.W / EN; this.git(this.al().il, false); } }
    this.tz = Array.from({ length: Math.round(Math.min(700, this.W * this.H / 1050)) }, () => ({ o: 9e9 }));
    this.pt = Array.from({ length: Math.round(Math.min(650, this.W * this.H / 720)) }, () => ({ o: 9e9 }));
    this.ciz();
  }
  /** Görünümü verilen [enlem, boylam] noktalarına sığdırır. */
  sigdir(n) { if (!this.W || !n.length) return; const x = n.map((p) => X(p[1])), y = n.map((p) => Y(p[0])), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); this.v = { x: (a + b) / 2, y: (c + d) / 2, s: Math.min(this.W * 0.76 / Math.max(6, b - a), this.H * 0.62 / Math.max(4, d - c)) }; this.oynadi(); }
  /** Görünümü yumuşak kaydırır; hareket kapalıysa hemen gider. */
  uc(x, y, s) { s = Math.max(this.fit, Math.min(this.fit * 7, s)); if (this.az.matches || !this.v) { this.v = { x, y, s }; return this.oynadi(); } this.ucu = { a: { ...this.v }, b: { x, y, s }, t: 0 }; }
  ucus(dt) { const u = this.ucu; if (!u) return; u.t = Math.min(1, u.t + dt / 650); const e = 1 - (1 - u.t) ** 3, k = u.a.s * (u.b.s / u.a.s) ** e, p = Math.abs(u.b.s - u.a.s) < 1e-6 ? e : (1 / u.a.s - 1 / k) / (1 / u.a.s - 1 / u.b.s); this.v = { x: u.a.x + (u.b.x - u.a.x) * p, y: u.a.y + (u.b.y - u.a.y) * p, s: k }; if (u.t >= 1) this.ucu = null; this.oynadi(); }
  /** Dokunulan ilçeye yakınlaşır; aynı ilçeye yeniden dokununca bütün ülkeye döner. */
  yaklas(ayni) { if (ayni && this.v.s > this.fit * 1.6) return this.uc(EN / 2, BOY / 2, this.fit); const [x, y] = this.odak(); this.uc(x, y - (this.ust || 0) / 2 / this.v.s, Math.max(this.v.s, this.fit * 3)); }
  odak() { const { ilce, il } = this.al(), c = ilce ? ilce.yer[ilce.sec].slice(1) : ILLER[il]; return [X(c[2]), Y(c[1])]; }
  git(il, ciz = true) { if (this.v.s > this.fit * 1.05) { const [x, y] = this.odak(); this.v.x = x; this.v.y = y - (this.ust || 0) / 2 / this.v.s; } if (ciz) this.oynadi(); }
  yakin(kat) { if (kat > 1 && this.v.s <= this.fit * 1.05) { const [x, y] = this.odak(); this.v.x = x; this.v.y = y; } this.v.s *= kat; this.oynadi(); }
  oynadi() { this.b.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); this.b.getContext('2d').clearRect(0, 0, this.b.width, this.b.height); for (const p of [...this.pt, ...this.tz]) p.o = 9e9; this.ik = []; this.ciz(); }
  ek(x, y) { return [(x - this.v.x) * this.v.s + this.W / 2, (y - this.v.y) * this.v.s + this.H / 2]; }
  sinir() {
    const v = this.v; v.s = Math.max(this.fit, Math.min(this.fit * 7, v.s)); const w = this.W / 2 / v.s, h = this.H / 2 / v.s, p = 12;
    v.x = w * 2 >= EN ? EN / 2 : Math.max(w - p, Math.min(EN - w + p, v.x)); v.y = h * 2 >= BOY ? BOY / 2 : Math.max(h - p - (this.ust || 0) / v.s, Math.min(BOY - h + p, v.y));
  }
  ilceBul(n) { const { ilce } = this.al(), g = this.b.getContext('2d'), px = (n[0] - this.W / 2) / this.v.s + this.v.x, py = (n[1] - this.H / 2) / this.v.s + this.v.y; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const no = ilce.yol.findIndex((y) => g.isPointInPath(y, px, py)); g.restore(); return no; }
  bagla() {
    const e = this.a, bas = new Map(); let m = 0, d0 = 0, s0 = 0;
    const yer = (a) => { const r = e.getBoundingClientRect(); return [a.clientX - r.left, a.clientY - r.top]; };
    e.addEventListener('pointerdown', (a) => { this.ucu = null; e.setPointerCapture?.(a.pointerId); bas.set(a.pointerId, yer(a)); if (bas.size === 1) m = 0; else { m = 99; const [p, q] = [...bas.values()]; d0 = Math.hypot(p[0] - q[0], p[1] - q[1]); s0 = this.v.s; } });
    e.addEventListener('pointermove', (a) => {
      const o = bas.get(a.pointerId); if (!o) { if (this.uzerinde && a.pointerType === 'mouse') { const n = yer(a); this.uzerinde(this.ilceBul(n), n); } return; } const n = yer(a);
      if (bas.size === 1) { m += Math.hypot(n[0] - o[0], n[1] - o[1]); if (m < 6) return; this.v.x -= (n[0] - o[0]) / this.v.s; this.v.y -= (n[1] - o[1]) / this.v.s; bas.set(a.pointerId, n); this.oynadi(); }
      else { bas.set(a.pointerId, n); const [p, q] = [...bas.values()]; if (d0 > 10) { this.v.s = s0 * Math.hypot(p[0] - q[0], p[1] - q[1]) / d0; this.oynadi(); } }
    });
    e.addEventListener('pointerleave', () => this.uzerinde?.(-1));
    const son = (a) => { const n = bas.get(a.pointerId); if (!n) return; if (a.type === 'pointerup' && bas.size === 1 && m < 6) { let en = 44, no = -1; const { ilce } = this.al(); if (ilce) no = this.ilceBul(n); else ILLER.forEach((c, i) => { const p = this.ek(X(c[2]), Y(c[1])), d = Math.hypot(p[0] - n[0], p[1] - n[1]); if (d < en) { en = d; no = i; } }); if (no >= 0) { const ayni = ilce && no === ilce.sec; this.sec(no); if (ilce) this.yaklas(ayni); } } bas.delete(a.pointerId); };
    e.addEventListener('pointerup', son); e.addEventListener('pointercancel', son);
    e.addEventListener('wheel', (a) => { a.preventDefault(); const [x, y] = yer(a), v = this.v, px = (x - this.W / 2) / v.s + v.x, py = (y - this.H / 2) / v.s + v.y; v.s = Math.max(this.fit, Math.min(this.fit * 7, v.s * Math.exp(-a.deltaY * 0.0015))); v.x = px - (x - this.W / 2) / v.s; v.y = py - (y - this.H / 2) / v.s; this.oynadi(); }, { passive: false });
  }
  alan(T, k, t) {
    const key = T.bas + k + t; if (this.ak === key) return this.im; const g = T.g, w = g.nx * 3, h = g.ny * 3;
    if (!this.im) this.im = document.createElement('canvas'); this.im.width = w; this.im.height = h;
    const c = this.im.getContext('2d'), d = c.createImageData(w, h); let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = renk(k, polen(T, k, g.lat0 - (y + 0.5) / 3 * g.d, g.lon0 + (x + 0.5) / 3 * g.d, t)); d.data[n++] = q[0]; d.data[n++] = q[1]; d.data[n++] = q[2]; d.data[n++] = 255; }
    c.putImageData(d, 0, 0); this.ak = key; return this.im;
  }
  /** Akışı aç, kapat; tercih bütün haritalarda geçerli. */
  akisSec(v) { Harita.akis = v; this.oynadi(); }
  zeminCiz(z) {
    if (this.zk === z.anahtar) return this.zi; if (!this.zi) { this.zi = document.createElement('canvas'); this.zi.width = ZK.nx; this.zi.height = ZK.ny; }
    const c = this.zi.getContext('2d'), d = c.createImageData(ZK.nx, ZK.ny); let n = 0;
    for (let y = 0; y < ZK.ny; y++) for (let x = 0; x < ZK.nx; x++) { const q = z.renk(ZK.la - (y + 0.5) * ZK.d, ZK.lo + (x + 0.5) * ZK.d); for (let i = 0; i < 4; i++) d.data[n++] = q[i]; }
    c.putImageData(d, 0, 0); this.zk = z.anahtar; return this.zi;
  }
  ciz() {
    if (!this.W || !this.v) return; this.sinir(); this.sabit = false;
    const { T, k, il, saat, dolgu, ilce, rota, zemin } = this.al(), g = this.a.getContext('2d'), v = this.v, dp = this.dp;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = DENIZ; g.fillRect(0, 0, this.a.width, this.a.height);
    g.setTransform(dp * v.s, 0, 0, dp * v.s, dp * (this.W / 2 - v.x * v.s), dp * (this.H / 2 - v.y * v.s)); g.lineJoin = 'round'; g.fillStyle = '#F2F4F1'; g.fill(komsu); if (!zemin) { g.strokeStyle = '#fff'; g.lineWidth = 4 / v.s; g.stroke(this.yol); }
    g.save(); g.clip(this.yol); g.fillStyle = '#EEF8E0'; g.fillRect(0, 0, EN, BOY);
    if (T && k) { const G = T.g; g.imageSmoothingEnabled = true; g.drawImage(this.alan(T, k, saat), X(G.lon0), Y(G.lat0), G.nx * G.d * S, G.ny * G.d * SY); }
    if (ilce && !zemin) { ilce.yol.forEach((y, i) => { g.fillStyle = ilce.renk(i); g.fill(y); }); g.strokeStyle = 'rgba(40,80,75,.42)'; g.lineWidth = (v.s > 2.2 ? 0.7 : 0.35) / v.s; ilce.yol.forEach((y) => g.stroke(y)); }
    if (dolgu) this.ily.forEach((y, i) => { g.fillStyle = dolgu(i); g.fill(y); });
    g.restore(); if (zemin) { g.imageSmoothingEnabled = true; const z = this.zeminCiz(zemin), en = ZK.nx * ZK.d * S, boy = ZK.ny * ZK.d * SY, ek = 200; g.drawImage(z, X(ZK.lo), Y(ZK.la), en, boy); g.drawImage(z, 0, 0, ZK.nx, 1, X(ZK.lo), Y(ZK.la) - ek, en, ek + 0.5); g.drawImage(z, 0, ZK.ny - 1, ZK.nx, 1, X(ZK.lo), Y(ZK.la) + boy - 0.5, en, ek); }
    g.strokeStyle = 'rgba(40,80,90,.4)'; g.lineWidth = 0.8 / v.s; g.stroke(komsu); g.strokeStyle = zemin ? 'rgba(20,55,70,.6)' : 'rgba(30,75,75,.62)'; g.lineWidth = 0.9 / v.s; g.stroke(this.yol); if (ilce) { g.strokeStyle = INK; g.lineWidth = 2 / v.s; g.stroke(ilce.yol[ilce.sec]); }
    if (rota) { g.lineCap = 'round'; for (const [r, w] of [['#fff', 6.5], ['#124F6B', 3.4]]) { g.strokeStyle = r; g.lineWidth = w / v.s; g.beginPath(); rota.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[1]), Y(p[0]))); g.stroke(); } }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 400 13px "IBM Plex Sans", sans-serif'; g.fillStyle = '#2F6C80';
    for (const q of [['Karadeniz', 34.2, 42.6], ['Akdeniz', 31.4, 35.6], ['Ege', 26.15, 38.95]]) { const p = this.ek(X(q[1]), Y(q[2])); if (p[0] > 26) g.fillText(q[0], p[0], p[1]); }
    const dolu = [], y0 = this.ust || 0;
    for (const i of [il, ...SIRA.filter((i) => ilce || i !== il)].map((q, n) => (ilce && !n ? -1 : q))) {
      const c = i < 0 ? [ilce.ad || ilce.yer[ilce.sec][0], ilce.yer[ilce.sec][2], ilce.yer[ilce.sec][3]] : ILLER[i], p = this.ek(X(c[2]), Y(c[1])), s = ilce ? i < 0 : i === il; if (p[0] < 14 || p[0] > this.W - 14 || p[1] < (s ? 14 : y0) || p[1] > this.H - (s ? 6 : 46)) continue;
      if (!s && p[0] > this.W - 66 && p[1] < y0 + 116) continue;
      g.font = (s ? '700 15px' : '600 12px') + ' "IBM Plex Sans", sans-serif'; const w = g.measureText(c[0]).width + 10, ky = p[1] - (s ? 40 : 14), b = [p[0] - w / 2, ky - 10, w, s ? 52 : 26];
      if (!s && dolu.some((d) => b[0] < d[0] + d[2] && d[0] < b[0] + b[2] && b[1] < d[1] + d[3] && d[1] < b[1] + b[3])) continue; dolu.push(b);
      if (s) { g.save(); g.translate(p[0], p[1] - 13); g.shadowColor = 'rgba(12,45,55,.5)'; g.shadowBlur = 9 * dp; g.shadowOffsetY = 3 * dp; papatyaPin(g); g.restore(); }
      else { g.fillStyle = INK; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 4; g.strokeText(c[0], p[0], ky); g.fillStyle = INK; g.fillText(c[0], p[0], ky);
    }
  }
  hiz(x, y, T, t, yl) { const la = LA((y - this.H / 2) / this.v.s + this.v.y), lo = LO((x - this.W / 2) / this.v.s + this.v.x); return yl ? yl(la, lo) : yel(T, la, lo, t); }
  /** Ekrandaki noktanın ilçesi; hızlı bakmak için ilçeler bir kez numaralı renklerle boyanır. */
  ilceNo(x, y, yol) {
    if (this.noY !== yol) { const c = document.createElement('canvas'); c.width = EN * 3; c.height = BOY * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(3, 3); yol.forEach((p, i) => { g.fillStyle = `rgb(${(i + 1) >> 8},${(i + 1) & 255},77)`; g.fill(p); }); this.no = g.getImageData(0, 0, c.width, c.height).data; this.noY = yol; }
    const a = Math.floor(((x - this.W / 2) / this.v.s + this.v.x) * 3), b = Math.floor(((y - this.H / 2) / this.v.s + this.v.y) * 3); if (a < 0 || b < 0 || a >= EN * 3 || b >= BOY * 3) return -1;
    const k = (b * EN * 3 + a) * 4, n = this.no[k] * 256 + this.no[k + 1] - 1; return this.no[k + 3] === 255 && this.no[k + 2] === 77 && n < yol.length ? n : -1;
  }
  /** Seçili polenin çok uçtuğu ilçelerde beliren ve kaybolan bitki simgeleri. ikon(ilçe) -> çizim adı veya null */
  simgeler(dt) {
    const { ikon, ilce, deger } = this.al(), g = this.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); if (!ikon || !ilce || !this.W) return; g.setTransform(this.dp, 0, 0, this.dp, 0, 0);
    const say = Math.min(26, Math.max(9, Math.round(this.W / 38))), B = this.W < 600 ? 19 : 24; if (!dt) this.ik = [];
    this.ik = this.ik.filter((p) => p.o < p.m);
    for (let n = 0; n < (dt ? 3 : 260) && this.ik.length < say; n++) {
      const i = Math.floor(Math.random() * ilce.yer.length), v = deger(i) || 0; if (v < 20 || Math.random() * 100 > v) continue; const c = ikon(i); if (!c) continue;
      const w = ilce.yer[i], q = this.ek(X(w[3]), Y(w[2])); if (q[0] < B || q[1] < B + (this.ust || 0) || q[0] > this.W - B || q[1] > this.H - B || this.ik.some((p) => Math.hypot(p.x - q[0], p.y - q[1]) < B * 1.9)) continue;
      this.ik.push({ x: q[0], y: q[1], c, o: dt ? 0 : 1200, m: 2600 + Math.random() * 1800 });
    }
    for (const p of this.ik) { p.o += dt; const a = Math.sin(Math.PI * Math.min(1, p.o / p.m)), r = resim(p.c), b = B * (0.82 + 0.18 * a); if (!r.complete || !r.naturalWidth) { if (!dt) r.onload = () => { this.sabit = false; }; continue; } g.globalAlpha = Math.min(1, a * 1.5); g.fillStyle = 'rgba(255,255,255,.86)'; g.beginPath(); g.arc(p.x, p.y, b * 0.68, 0, 7); g.fill(); g.drawImage(r, p.x - b / 2, p.y - b / 2, b, b); }
    g.globalAlpha = 1;
  }
  es(dt) {
    const { T, saat, yel: yl, deger, ilce, karada } = this.al(); if (!this.W) return; if (!T && !yl) { if (!this.bos) { this.bos = true; const c = this.b.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.b.width, this.b.height); } return; } this.bos = false; const g = this.b.getContext('2d'), dp = this.dp;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.038)'; g.fillRect(0, 0, this.b.width, this.b.height); g.globalCompositeOperation = 'source-over';
    g.setTransform(dp, 0, 0, dp, 0, 0); g.strokeStyle = 'rgba(14,74,104,.82)'; g.lineWidth = 1.9; g.lineCap = 'round'; g.beginPath(); const hz = 0.0125 * Math.max(1, Math.sqrt(this.W / 390));
    for (const p of this.pt) {
      if (!(p.o < p.m)) { p.x = Math.random() * this.W; p.y = Math.random() * this.H; p.o = 0; p.m = 900 + Math.random() * 2200; if (karada && this.ilceNo(p.x, p.y, ilce.yol) < 0) { p.o = 9e9; continue; } }
      const w = this.hiz(p.x, p.y, T, saat, yl), q = dt * hz, x = p.x + w[0] * q, y = p.y - w[1] * q; g.moveTo(p.x, p.y); g.lineTo(x, y); p.x = x; p.y = y; p.o = x < 0 || y < 0 || x > this.W || y > this.H ? 9e9 : p.o + dt;
    }
    g.stroke(); if (!deger) return;
    // Polen taneleri: ilçedeki uçuş ne kadar çoksa orada o kadar çok tane havalanır, rüzgarla sürüklenir.
    g.strokeStyle = 'rgba(166,72,6,.8)'; g.lineWidth = 2.2; g.beginPath();
    for (const p of this.tz) {
      if (!(p.o < p.m)) { p.x = Math.random() * this.W; p.y = Math.random() * this.H; const i = this.ilceNo(p.x, p.y, ilce.yol), v = i < 0 ? 0 : deger(i) || 0; if (v < 5 || Math.random() * 100 > v) { p.o = 9e9; continue; } p.o = 0; p.m = 1200 + Math.random() * 2400; }
      const w = this.hiz(p.x, p.y, T, saat, yl), q = dt * hz, x = p.x + w[0] * q, y = p.y - w[1] * q; g.moveTo(p.x, p.y); g.lineTo(x, y + 0.01); p.x = x; p.y = y; p.o = x < 0 || y < 0 || x > this.W || y > this.H ? 9e9 : p.o + dt;
    }
    g.stroke();
  }
  oklar() {
    const { T, saat, yel: yl, karada, ilce } = this.al(); if (!this.W) return; const g = this.b.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.b.width, this.b.height); if (!T && !yl) return; g.setTransform(this.dp, 0, 0, this.dp, 0, 0); g.strokeStyle = g.fillStyle = 'rgba(30,105,130,.65)'; g.lineWidth = 1.6;
    for (let x = 30; x < this.W; x += 46) for (let y = 30; y < this.H; y += 44) { if (karada && this.ilceNo(x, y, ilce.yol) < 0) continue; const w = this.hiz(x, y, T, saat, yl), a = x + w[0] * 3.5, b = y - w[1] * 3.5; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); g.beginPath(); g.arc(a, b, 2, 0, 7); g.fill(); }
  }
  etiket(s) { this.a.setAttribute('aria-label', s); }
}
