// Aynı zaman çizgisini paylaşan küçük grafikler: her değişken kendi birimiyle ayrı satırda.
const SOL = 38, EN = 360, SAT = 58, ARA = 36;
const say = (v) => (v >= 10 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(1).replace('.', ','));
/** Üst sınırı okunur bir sayıya yuvarlar. */
export const ust = (m, en) => { const l = [1, 2, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200]; m = Math.max(en, m); return l.find((x) => x >= m) || Math.ceil(m / 100) * 100; };
/** s: [{ad, birim, v: [sayı|null], tip: 'cubuk'|'cizgi', renk (yazı veya (v)->renk), max, yon: [[u, v]|null]}]; gun: [{i, ad}] ayraçlar; sec: seçili sıra */
export function zamanGrafigi(s, gun, sec, etiket) {
  const n = s[0].v.length, w = (EN - SOL - 4) / n, x = (i) => SOL + i * w, H = s.length * (SAT + ARA) + 18; let o = '';
  s.forEach((q, k) => {
    const y0 = k * (SAT + ARA) + ARA, alt = y0 + SAT, yy = (v) => alt - (Math.min(v, q.max) / q.max) * SAT;
    for (const t of [0, q.max / 2, q.max]) o += `<path d="M${SOL} ${yy(t)}H${EN - 4}" class="${t ? 'gc' : 'ge'}"/><text x="${SOL - 5}" y="${yy(t) + 3.5}" text-anchor="end" class="gb">${say(t)}</text>`;
    if (q.tip === 'cubuk') q.v.forEach((v, i) => { if (v > 0) o += `<rect x="${(x(i) + Math.min(1, w * 0.12)).toFixed(2)}" y="${yy(v).toFixed(1)}" width="${(w - Math.min(2, w * 0.24)).toFixed(2)}" height="${Math.max(1, alt - yy(v)).toFixed(1)}" fill="${typeof q.renk === 'function' ? q.renk(v) : q.renk}"/>`; });
    else o += `<path d="${q.v.map((v, i) => `${i && q.v[i - 1] !== null ? 'L' : 'M'}${(x(i) + w / 2).toFixed(1)} ${yy(v ?? 0).toFixed(1)}`).join('')}" fill="none" stroke="${q.renk}" stroke-width="2" stroke-linejoin="round"/>`;
    if (q.yon) { const a = Math.max(1, Math.round(n / 16)); q.yon.forEach((u, i) => { if (!u || i % a) return; const d = (Math.atan2(u[0], u[1]) * 180) / Math.PI; o += `<path d="M0 5V-5M-2.600 -1.800L0 -5L2.600 -1.800" transform="translate(${(x(i) + w / 2).toFixed(1)} ${y0 + 5}) rotate(${d.toFixed(0)})" class="gy"/>`; }); }
  });
  for (const g of gun) o += `<path d="M${x(g.i).toFixed(1)} ${ARA - 4}V${H - 18}" class="gc"/><text x="${(x(g.i) + 3).toFixed(1)}" y="${H - 4}" class="gb">${g.ad}</text>`;
  if (sec >= 0 && sec < n) o += `<path d="M${(x(sec) + w / 2).toFixed(1)} ${ARA - 6}V${H - 16}" class="gs"/>`;
  s.forEach((q, k) => { o += `<text x="0" y="${k * (SAT + ARA) + ARA - 13}" class="ga gz">${q.ad}<tspan class="gb">  ${q.birim}</tspan></text>`; });
  return `<svg class="zg" viewBox="0 0 ${EN} ${H}" role="img" aria-label="${etiket}" data-n="${n}">${o}</svg>`;
}
/** Dokunulan yerin sırası. */
export const sira = (e, svg) => { const r = svg.getBoundingClientRect(), n = +svg.dataset.n, q = ((e.clientX - r.left) / r.width) * EN; return Math.max(0, Math.min(n - 1, Math.floor((q - SOL) / ((EN - SOL - 4) / n)))); };
const RNK = { bitki: '#8FB3A0', arti: '#D9681D', eksi: '#426CCE', son: '#17414A' };
/** Puanın basamakları: her satır öncekinin bittiği yerden başlar, sonuncusu puandır. b: basamakla() çıktısı */
export function nedenGrafigi(b, puan) {
  const en = Math.max(20, ...b.flatMap((x) => [x.a, x.b])), y = (v) => (Math.max(0, v) / en) * 100;
  const satir = (ad, a, c, deger, renk, soz) => `<li><span class="nad">${ad}</span><strong>${deger}</strong><u>${a === c ? '' : `<i style="left:${y(Math.min(a, c)).toFixed(1)}%;width:${Math.max(0.7, y(Math.max(a, c)) - y(Math.min(a, c))).toFixed(1)}%;background:${renk}"></i>`}${ad === 'Puan' ? '' : `<b style="left:${y(c).toFixed(1)}%"></b>`}</u>${soz ? `<small>${soz}</small>` : ''}</li>`;
  return `<ol class="ned">${b.map((x, i) => satir(x.ad, x.a, x.b, i ? (x.fark > 0 ? '+' : x.fark < 0 ? '−' : '') + Math.abs(x.fark) : x.fark, i ? (x.fark > 0 ? RNK.arti : RNK.eksi) : RNK.bitki, x.soz)).join('')}${satir('Puan', 0, puan, puan, RNK.son, '')}</ol>`;
}
