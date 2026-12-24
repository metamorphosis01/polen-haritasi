import { ILLER } from './iller.js';
import { polen, yel } from './veri.js';
import { renk } from './seviye.js';
// İl sınırları 390 birim genişliğinde hazır bir düzlemde: X/Y derece -> düzlem
const S = 390 / 19.3, SY = S / 0.7771, EN = 390, BOY = 166;
const X = (lo) => (lo - 25.6) * S, Y = (la) => (42.15 - la) * SY, LO = (x) => x / S + 25.6, LA = (y) => 42.15 - y / SY;
const INK = '#17414A', DENIZ = '#CDEBF6', BUYUK = ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Adana', 'Trabzon', 'Samsun', 'Erzurum', 'Diyarbakır', 'Van', 'Konya', 'Kayseri', 'Bursa', 'Gaziantep', 'Sivas'];
const SIRA = ILLER.map((_, i) => i).sort((a, b) => ((BUYUK.indexOf(ILLER[a][0]) + 99) % 99.5) - ((BUYUK.indexOf(ILLER[b][0]) + 99) % 99.5));

export class Harita {
  /** al() -> {T (rüzgar istenmiyorsa null), k (saatlik katman yoksa null), il, saat, dolgu(ilNo) -> renk (aylık katman), ilce: {yol: Path2D[], renk(i), sec, yer} (günlük hesap)}; sec(ilNo veya ilçeNo) */
  constructor(kutu, al, sec, uzerinde) {
    this.uzerinde = uzerinde; this.kutu = kutu; this.al = al; this.sec = sec;
    this.a = document.createElement('canvas'); this.b = document.createElement('canvas'); this.b.className = 'ruzgar'; this.b.setAttribute('aria-hidden', 'true'); this.a.setAttribute('role', 'img');
    kutu.prepend(this.a, this.b);
    this.ily = ILLER.map((i) => new Path2D(i[3])); this.yol = new Path2D(); for (const y of this.ily) this.yol.addPath(y);
    this.pt = []; this.az = matchMedia('(prefers-reduced-motion: reduce)'); this.canli = true;
    this.bagla();
    this.ro = new ResizeObserver(() => this.boyut()); this.ro.observe(kutu); this.boyut();
    const f = (z) => { if (!this.canli) return; const dt = Math.min(60, z - (this.son || z)); this.son = z; if (!document.hidden) { if (this.az.matches) { if (!this.sabit) { this.sabit = true; this.oklar(); } } else this.es(dt); } requestAnimationFrame(f); };
    requestAnimationFrame(f);
    document.fonts?.ready.then(() => this.canli && this.ciz());
  }
  kapat() { this.canli = false; this.ro.disconnect(); }
  boyut() {
    const r = this.kutu.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.W = r.width; this.H = r.height; this.dp = Math.min(2, devicePixelRatio || 1);
    for (const c of [this.a, this.b]) { c.width = Math.round(this.W * this.dp); c.height = Math.round(this.H * this.dp); }
    this.fit = Math.min(this.W / EN, this.H / BOY) * 0.96;
    if (!this.v) { this.v = { x: EN / 2, y: BOY / 2, s: this.fit }; if (this.W < 600 && !this.al().tum) { this.v.s = 2.5 * this.W / EN; this.git(this.al().il, false); } }
    this.pt = Array.from({ length: Math.round(Math.min(650, this.W * this.H / 580)) }, () => ({ o: 9e9 }));
    this.ciz();
  }
  odak() { const { ilce, il } = this.al(), c = ilce ? ilce.yer[ilce.sec].slice(1) : ILLER[il]; return [X(c[2]), Y(c[1])]; }
  git(il, ciz = true) { if (this.v.s > this.fit * 1.05) { const [x, y] = this.odak(); this.v.x = x; this.v.y = y - (this.ust || 0) / 2 / this.v.s; } if (ciz) this.oynadi(); }
  yakin(kat) { if (kat > 1 && this.v.s <= this.fit * 1.05) { const [x, y] = this.odak(); this.v.x = x; this.v.y = y; } this.v.s *= kat; this.oynadi(); }
  oynadi() { this.b.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); this.b.getContext('2d').clearRect(0, 0, this.b.width, this.b.height); for (const p of this.pt) p.o = 9e9; this.ciz(); }
  ek(x, y) { return [(x - this.v.x) * this.v.s + this.W / 2, (y - this.v.y) * this.v.s + this.H / 2]; }
  sinir() {
    const v = this.v; v.s = Math.max(this.fit, Math.min(this.fit * 7, v.s)); const w = this.W / 2 / v.s, h = this.H / 2 / v.s, p = 12;
    v.x = w * 2 >= EN ? EN / 2 : Math.max(w - p, Math.min(EN - w + p, v.x)); v.y = h * 2 >= BOY ? BOY / 2 : Math.max(h - p - (this.ust || 0) / v.s, Math.min(BOY - h + p, v.y));
  }
  ilceBul(n) { const { ilce } = this.al(), g = this.b.getContext('2d'), px = (n[0] - this.W / 2) / this.v.s + this.v.x, py = (n[1] - this.H / 2) / this.v.s + this.v.y; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const no = ilce.yol.findIndex((y) => g.isPointInPath(y, px, py)); g.restore(); return no; }
  bagla() {
    const e = this.a, bas = new Map(); let m = 0, d0 = 0, s0 = 0;
    const yer = (a) => { const r = e.getBoundingClientRect(); return [a.clientX - r.left, a.clientY - r.top]; };
    e.addEventListener('pointerdown', (a) => { e.setPointerCapture?.(a.pointerId); bas.set(a.pointerId, yer(a)); if (bas.size === 1) m = 0; else { m = 99; const [p, q] = [...bas.values()]; d0 = Math.hypot(p[0] - q[0], p[1] - q[1]); s0 = this.v.s; } });
    e.addEventListener('pointermove', (a) => {
      const o = bas.get(a.pointerId); if (!o) { if (this.uzerinde && a.pointerType === 'mouse') { const n = yer(a); this.uzerinde(this.ilceBul(n), n); } return; } const n = yer(a);
      if (bas.size === 1) { m += Math.hypot(n[0] - o[0], n[1] - o[1]); if (m < 6) return; this.v.x -= (n[0] - o[0]) / this.v.s; this.v.y -= (n[1] - o[1]) / this.v.s; bas.set(a.pointerId, n); this.oynadi(); }
      else { bas.set(a.pointerId, n); const [p, q] = [...bas.values()]; if (d0 > 10) { this.v.s = s0 * Math.hypot(p[0] - q[0], p[1] - q[1]) / d0; this.oynadi(); } }
    });
    e.addEventListener('pointerleave', () => this.uzerinde?.(-1));
    const son = (a) => { const n = bas.get(a.pointerId); if (!n) return; if (a.type === 'pointerup' && bas.size === 1 && m < 6) { let en = 44, no = -1; const { ilce } = this.al(); if (ilce) no = this.ilceBul(n); else ILLER.forEach((c, i) => { const p = this.ek(X(c[2]), Y(c[1])), d = Math.hypot(p[0] - n[0], p[1] - n[1]); if (d < en) { en = d; no = i; } }); if (no >= 0) this.sec(no); } bas.delete(a.pointerId); };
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
  ciz() {
    if (!this.W || !this.v) return; this.sinir(); this.sabit = false;
    const { T, k, il, saat, dolgu, ilce } = this.al(), g = this.a.getContext('2d'), v = this.v, dp = this.dp;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = DENIZ; g.fillRect(0, 0, this.a.width, this.a.height);
    g.setTransform(dp * v.s, 0, 0, dp * v.s, dp * (this.W / 2 - v.x * v.s), dp * (this.H / 2 - v.y * v.s)); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 5 / v.s; g.stroke(this.yol);
    g.save(); g.clip(this.yol); g.fillStyle = '#EEF8E0'; g.fillRect(0, 0, EN, BOY);
    if (T && k) { const G = T.g; g.imageSmoothingEnabled = true; g.drawImage(this.alan(T, k, saat), X(G.lon0), Y(G.lat0), G.nx * G.d * S, G.ny * G.d * SY); }
    if (ilce) { ilce.yol.forEach((y, i) => { g.fillStyle = ilce.renk(i); g.fill(y); }); g.strokeStyle = 'rgba(70,120,110,.28)'; g.lineWidth = 0.5 / v.s; if (v.s > this.fit * 1.6) ilce.yol.forEach((y) => g.stroke(y)); }
    if (dolgu) this.ily.forEach((y, i) => { g.fillStyle = dolgu(i); g.fill(y); });
    g.restore(); g.strokeStyle = 'rgba(70,120,110,.42)'; g.lineWidth = 0.8 / v.s; g.stroke(this.yol); if (ilce) { g.strokeStyle = INK; g.lineWidth = 2 / v.s; g.stroke(ilce.yol[ilce.sec]); }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 400 13px "IBM Plex Sans", sans-serif'; g.fillStyle = '#2F6C80';
    for (const q of [['Karadeniz', 34.2, 42.6], ['Akdeniz', 31.4, 35.6], ['Ege', 26.15, 38.95]]) { const p = this.ek(X(q[1]), Y(q[2])); if (p[0] > 26) g.fillText(q[0], p[0], p[1]); }
    const dolu = [], y0 = this.ust || 0;
    for (const i of [il, ...SIRA.filter((i) => ilce || i !== il)].map((q, n) => (ilce && !n ? -1 : q))) {
      const c = i < 0 ? [ilce.yer[ilce.sec][0], ilce.yer[ilce.sec][2], ilce.yer[ilce.sec][3]] : ILLER[i], p = this.ek(X(c[2]), Y(c[1])), s = ilce ? i < 0 : i === il; if (p[0] < 14 || p[0] > this.W - 14 || p[1] < (s ? 14 : y0) || p[1] > this.H - (s ? 6 : 46)) continue;
      if (!s && p[0] > this.W - 66 && p[1] < y0 + 116) continue;
      g.font = (s ? '700 15px' : '600 12px') + ' "IBM Plex Sans", sans-serif'; const w = g.measureText(c[0]).width + 10, ky = p[1] - (s ? 40 : 14), b = [p[0] - w / 2, ky - 10, w, s ? 52 : 26];
      if (!s && dolu.some((d) => b[0] < d[0] + d[2] && d[0] < b[0] + b[2] && b[1] < d[1] + d[3] && d[1] < b[1] + b[3])) continue; dolu.push(b);
      if (s) { g.save(); g.translate(p[0], p[1] - 13); g.strokeStyle = INK; g.lineWidth = 1.2; for (let a = 0; a < 8; a++) { g.save(); g.rotate(a * Math.PI / 4); g.beginPath(); g.ellipse(0, -8.5, 4.2, 6.5, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.restore(); } g.fillStyle = '#FFD23F'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.stroke(); g.restore(); }
      else { g.fillStyle = INK; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 4; g.strokeText(c[0], p[0], ky); g.fillStyle = INK; g.fillText(c[0], p[0], ky);
    }
  }
  hiz(x, y, T, t) { return yel(T, LA((y - this.H / 2) / this.v.s + this.v.y), LO((x - this.W / 2) / this.v.s + this.v.x), t); }
  es(dt) {
    const { T, saat } = this.al(); if (!T || !this.W) return; const g = this.b.getContext('2d'), dp = this.dp;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, this.b.width, this.b.height); g.globalCompositeOperation = 'source-over';
    g.setTransform(dp, 0, 0, dp, 0, 0); g.strokeStyle = 'rgba(30,105,130,.62)'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath();
    for (const p of this.pt) {
      if (!(p.o < p.m)) { p.x = Math.random() * this.W; p.y = Math.random() * this.H; p.o = 0; p.m = 900 + Math.random() * 2200; }
      const w = this.hiz(p.x, p.y, T, saat), q = dt * 0.0085, x = p.x + w[0] * q, y = p.y - w[1] * q; g.moveTo(p.x, p.y); g.lineTo(x, y); p.x = x; p.y = y; p.o = x < 0 || y < 0 || x > this.W || y > this.H ? 9e9 : p.o + dt;
    }
    g.stroke();
  }
  oklar() {
    const { T, saat } = this.al(); if (!T || !this.W) return; const g = this.b.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.b.width, this.b.height); g.setTransform(this.dp, 0, 0, this.dp, 0, 0); g.strokeStyle = g.fillStyle = 'rgba(30,105,130,.65)'; g.lineWidth = 1.6;
    for (let x = 30; x < this.W; x += 46) for (let y = 30; y < this.H; y += 44) { const w = this.hiz(x, y, T, saat), a = x + w[0] * 3.5, b = y - w[1] * 3.5; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); g.beginPath(); g.arc(a, b, 2, 0, 7); g.fill(); }
  }
  etiket(s) { this.a.setAttribute('aria-label', s); }
}
