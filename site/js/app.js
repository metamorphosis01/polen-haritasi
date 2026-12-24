import { indir, gunlukAl, polen, yel, yagis, durum, yerel, ss, rahatSaat, AY, SAAT } from './veri.js';
import { ESIK, KART, SOZ, seviye, seviyeAdi, basamak, olcek, ruzgarRengi, yagisRengi, takvimRengi } from './seviye.js';
import { zamanGrafigi, ust, sira as zSira, nedenGrafigi } from './grafik.js';
import { BITKILER, TAHMINLI, bitki, latince } from './bitkiler.js';
import { aktif, arada, siradaki, mevsimYazi, ve, kk } from './mevsim.js';
import { yolPoleni, oneri } from './yol.js';
import { korunmaCiz } from './korunma-ciz.js';
import { depo, sonGunler, ozet, BOLUM, DERECE, HAL } from './gunluk.js';
import { ILLER } from './iller.js';
import { BOLGE, ilBolge, yogun, havada, dolgu, kat, BASAMAK, BASAMAK_HEPSI } from './bolge.js';
import * as GH from './hesap.js';
import { mesaj, KARDES } from './mesaj.js';
import { Harita } from './harita.js';
import { acilis, SABLON } from './acilis.js';
import { bitkiCiz, simge, papatya, papatyaHali, HAP, TIK } from './cizim.js';

let bellek = null; try { bellek = window.localStorage; } catch { /* kapalı olabilir */ }
const D = depo(bellek || { getItem() { throw 0; }, setItem() { throw 0; }, removeItem() { throw 0; } });
const ekran = document.getElementById('ekran'), menu = document.getElementById('menu');
const ay0 = D.ayar();
const A = { akis: typeof ay0.akis === 'boolean' ? ay0.akis : null, ilce: Number.isInteger(ay0.ilce) ? ay0.ilce : null, il: Number.isInteger(ay0.il) && ILLER[ay0.il] ? ay0.il : 33, bitkiler: Array.isArray(ay0.bitkiler) ? ay0.bitkiler.filter(bitki) : [], tanisti: ay0.tanisti === true };
Harita.akis = A.akis; const SERIT = ['#7DB86B', '#F0BE2E', '#F0912B', '#D3501F'];
const ayarYaz = () => D.ayarYaz(A);
const V = { gercek: null, ornek: null, hata: false, bekle: true, mod: 'gercek' }; // yüklenen tahminler
const T = () => (V.mod === 'ornek' ? V.ornek : V.gercek);
/** Tahminin başından bu yana saat; örnekte sabah 09:00. */
const simdi = () => (V.mod === 'ornek' ? 9 : V.gercek ? Math.max(0, Math.min(V.gercek.saatler, Math.floor(durum(V.gercek, Date.now()).simdi))) : 0);
const simdiGercek = () => (V.gercek ? Math.max(0, Math.min(V.gercek.saatler, Math.floor(durum(V.gercek, Date.now()).simdi))) : 0);
const kul = () => T() && (V.mod === 'ornek' || !durum(V.gercek, Date.now()).bitti);
const buAy = () => (V.mod === 'ornek' ? yerel(V.ornek.bas).ay : yerel(Date.now()).ay);
const $ = (s, k = ekran) => k.querySelector(s);
/** İçeriği yalnızca değiştiyse yazar, odaktaki düğmeyi korur. */
function yaz(el, html) {
  if (!el || el._h === html) return; el._h = html; const f = el.contains(document.activeElement) ? document.activeElement.dataset.f : null, sol = el.scrollLeft;
  el.innerHTML = html; el.scrollLeft = sol; if (f) el.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
}
const dugme = (f, bas, ic, sinif = '', ek = '') => `<button type="button" data-f="${f}"${bas === null ? '' : ` aria-pressed="${!!bas}"`} class="${sinif}" ${ek}>${ic}</button>`;
/** data-f değerine göre dokunma: islem(ad, deger) */
const dinle = (el, islem) => el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b && el.contains(b)) { const [a, ...d] = b.dataset.f.split(':'); islem(a, d.join(':')); } });
const kisa = (b) => b.kisa || b.ad;
const cipler = (ids, sec) => ids.map((id) => { const b = bitki(id); return dugme('bitki:' + id, id === sec, bitkiCiz(b.cizim, 30) + kisa(b), 'cip'); }).join('');
const bant = () => (V.mod === 'ornek' ? `<div class="bant"><span>Örnek gün: ${yerel(V.ornek.bas).tarih} ${yerel(V.ornek.bas).yil}</span>${dugme('bugun', null, 'Bugüne dön', 'duz')}</div>` : '');

async function ornekAc() { if (!V.ornek) V.ornek = await indir('data/ornek.json', true); V.mod = 'ornek'; }

/** Günlük ilçe hesabı: yer ve kural bir kez, gün dosyası her seferinde okunur. */
const HS = { yer: null, kural: null, gun: null, yil: null, yol: null };
async function hesapYukle() {
  try {
    if (!HS.yer) [HS.yer, HS.kural] = await Promise.all(['ilceler', 'kural'].map((x) => jsonAl(x)));
    HS.gun = GH.hazirla(HS.yer, HS.kural, await gunlukAl('data/hesap/gunluk.json')); HS.yol ||= HS.gun.yer.map((c) => new Path2D(c[4] || ''));
  } catch { /* dosya yoksa ekran saatlik ve aylık haritayla çalışır */ }
}
const jsonAl = async (x) => { const r = await fetch(`data/hesap/${x}.json`); if (!r.ok) throw new Error(r.status); return r.json(); };
async function yukle() {
  V.bekle = true; V.hata = false;
  await hesapYukle();
  try { V.gercek = await indir('data/tahmin.json'); } catch { V.hata = !V.gercek; }
  V.bekle = false; if (V.mod === 'gercek') simdikiYenile();
}
const yilAc = async () => (HS.yil ||= await GH.yilHazirla(HS.gun, await jsonAl('yil-2026')));
/** İlin yıllık küçük dosyası; aynı il ikinci kez inmez. */
const ilAl = (il) => ((HS.il ||= {})[il] ||= jsonAl('il/' + GH.ilSira(HS.gun, il)).then(GH.ilHazirla).catch((e) => { delete HS.il[il]; throw e; }));
/** "Bu puan nereden geldi?" bölümü: açılınca dosyasını indirir. h ve g hangi günse o günün parçaları. */
const ND = { acik: false };
function nedenBolumu(h, n, g, yil, yenile) {
  const p = GH.puan(h, n, g); if (p === null) return ''; let ic = '';
  if (ND.acik) {
    const k = yil ? h.yer[n][1] : 'gun'; if (ND.k !== k || (yil ? false : ND.ur !== HS.gun.uretim)) { ND.k = k; ND.ur = HS.gun.uretim; ND.v = null; ND.hata = false; (yil ? ilAl(k) : gunlukAl('data/hesap/neden.json').then(GH.nedenHazirla)).then((v) => { if (ND.k === k) { ND.v = v; yenile(); } }, () => { if (ND.k === k) { ND.hata = true; yenile(); } }); }
    const q = ND.v && (yil ? ND.v.neden(n, g) : ND.v(n, h.gunler[g]));
    ic = q ? `${nedenGrafigi(GH.basamakla(p, q), p)}<p class="birim">Çubuklar 0-100 ölçeğinde. Uygun hava: 18 km/s rüzgar, kuru, 15 °C, %50 nem. Her parça, aynı hesap o hava uygun sayılarak yeniden yapılıp bulunur.</p>` : `<p class="kucuk" role="status">${ND.hata ? 'Bu bilgi inmedi. İnternet bağlantına bakıp yeniden aç.' : ND.v ? 'Bu gün için ayrıntı yok.' : 'Geliyor...'}</p>`;
  }
  return `<details class="ndk"${ND.acik ? ' open' : ''}><summary data-neden>${simge('ruz', 20)}Genel puan ${p}, nereden geldi?</summary><div class="ic">${ic}</div></details>`;
}
/** Panelde başlığa dokununca bölümü açar veya kapar. */
const nedenBagla = (el, ciz) => el.addEventListener('click', (e) => { if (!e.target.closest('[data-neden]')) return; e.preventDefault(); ND.acik = !ND.acik; if (ND.hata) ND.k = null; ciz(); });
/** Yazdıkça altında en çok 7 öneri çıkaran yer arama kutusu. Seçilince kutunun change olayı çalışır. */
function oneriBagla(kutu) {
  const l = document.createElement('div'); l.className = 'onr'; l.hidden = true; kutu.after(l); kutu.setAttribute('autocomplete', 'off');
  const ara = () => { const q = kc(kutu.value); if (!q || document.activeElement !== kutu) { l.hidden = true; return; } const il = ILLER.map((c) => c[0]).filter((x) => kc(x).startsWith(q)).sort((a, b) => a.localeCompare(b, 'tr')), ic = HS.gun.yer.filter((c) => kc(c[0]).startsWith(q)).map((c) => `${c[0]}, ${c[1]}`).sort((a, b) => a.localeCompare(b, 'tr')), t = [...(kutu.dataset.il === undefined ? il : []), ...ic].slice(0, 7); l.hidden = !t.length; l.replaceChildren(...t.map((x) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = x; return b; })); };
  kutu.addEventListener('input', ara); kutu.addEventListener('blur', () => { l.hidden = true; }); l.addEventListener('pointerdown', (e) => e.preventDefault()); l.addEventListener('mousedown', (e) => e.preventDefault());
  l.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); kutu.value = b.textContent; l.hidden = true; kutu.dispatchEvent(new Event('change')); kutu.blur(); });
}
let kapat = null, simdikiYenile = () => {};

/* ---------- Karşılama ---------- */
/** Açılış: ilk yüklemede zaten canlı olan ekranı kullanır, sonradan gelinirse yeniden kurar. */
function karsilama() {
  let ac = globalThis.POLEN_ACILIS; globalThis.POLEN_ACILIS = null;
  if (!ac || !$('.acilis')) { ekran.innerHTML = SABLON; ac = acilis($('.acilis')); }
  if (A.tanisti) { const b = $('.acilis .buyuk'); b.href = '#harita'; b.firstChild.textContent = 'Bugünün haritasını aç '; }
  const bug = () => { const g = HS.gun ? GH.bugunSira(HS.gun, Date.now()) : -1; if (g < 0 || !A.tanisti) return; const n = ilceNo(), p = GH.puan(HS.gun, n, g), e = $('.ac-bug'); if (p === null || !e) return; const s = GH.sinif(HS.gun, p); e.hidden = false; e.style.borderLeftColor = SERIT[s]; e.innerHTML = `Bugün <strong>${HS.gun.yer[n][0]}, ${HS.gun.yer[n][1]}: ${p}/100, ${['düşük', 'orta', 'yüksek', 'çok yüksek'][s]}</strong>`; };
  bug(); simdikiYenile = bug; kapat = () => ac.kapat();
}

/* ---------- Alerjenlerim ---------- */
let hepsiAcik = false;
function alerjenlerim() {
  ekran.innerHTML = `<div class="sayfa"><h1>Sana hangi bitki dokunuyor?</h1><p class="sub">Dokunup seç. Haritayı ve takvimi buna göre açarız.</p><div class="izgara" id="iz"></div><div id="dh"></div>
  <div class="kart yan" style="background:#FFF6CF">${papatya(58)}<p><strong>Bilmiyorsan sorun değil.</strong> Hepsini gösteririz. Kesin yanıtı alerji testi verir.</p></div>
  <button type="button" class="buyuk" id="dv"></button><p class="sub kucuk" style="text-align:center">Seçimin yalnızca telefonunda kalır.</p></div>`;
  const ciz = () => {
    const acik = hepsiAcik || A.bitkiler.some((x) => BITKILER.findIndex((b) => b.id === x) > 8);
    yaz($('#iz'), BITKILER.slice(0, acik ? 99 : 9).map((b) => dugme('b:' + b.id, A.bitkiler.includes(b.id), bitkiCiz(b.cizim, 54) + `<span>${b.ad}</span>`)).join(''));
    yaz($('#dh'), acik ? '' : dugme('hepsi', null, `${BITKILER.length - 9} bitki daha göster`, 'ikinci'));
    yaz($('#dv'), A.bitkiler.length ? `${A.bitkiler.length} bitkiyle devam et` : 'Bilmiyorum, hepsini göster');
  };
  dinle($('#iz'), (_, id) => { A.bitkiler = A.bitkiler.includes(id) ? A.bitkiler.filter((x) => x !== id) : [...A.bitkiler, id]; ayarYaz(); ciz(); });
  dinle($('#dh'), () => { hepsiAcik = true; ciz(); });
  $('#dv').onclick = () => { A.tanisti = true; ayarYaz(); location.hash = '#harita'; };
  ciz();
}

/* ---------- Harita ---------- */
const DUR = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>', OYNAT = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const H = { k: null, saat: null, ay: null, oyna: false, mod: null, gun: null, gk: 'puan', yil: false, s: null, kat: null };
const aylik = () => H.mod !== 'saat' || !kul();
const hesapVar = () => !!HS.gun && GH.bugunSira(HS.gun, Date.now()) >= 0;
const mod0 = () => (hesapVar() && V.mod === 'gercek' ? 'gun' : varsayilan() === 'hepsi' ? 'ay' : 'saat');
const modlar = () => [...(HS.gun ? [['kat:polen', 'Polen'], ['kat:ruzgar', 'Rüzgar'], ['kat:yagis', 'Yağış']] : []), ['mod:saat', 'Avrupa'], ['mod:ay', 'Ay ay']];
const modSecici = () => `<div class="mod" id="md" role="group" aria-label="Harita türü">${modlar().map(([k, a]) => dugme(k, k === (H.mod === 'gun' ? 'kat:' + H.kat : 'mod:' + H.mod), a)).join('')}</div>`;
function modSec(m) { H.mod = m; H.dokundu = true; if (m === 'saat' && !TAHMINLI.includes(H.k)) H.k = enCok(TAHMINLI); if (m === 'ay') { H.k = 'hepsi'; H.ay = buAy(); } if (m === 'gun') { V.mod = 'gercek'; H.yil = false; H.gun = null; H.s = null; } git(); }
/** Hepsi, seçilenler, günlük tahmini olanlar, sonra bölgede o ay çok olanlar. */
const haritaBitkileri = () => H.mod === 'saat' ? [...A.bitkiler.filter((x) => TAHMINLI.includes(x)), ...TAHMINLI.filter((x) => !A.bitkiler.includes(x))] : ['hepsi', ...new Set([...A.bitkiler, ...havada(A.il, H.ay ?? buAy()).map((b) => b.id), ...TAHMINLI, ...BITKILER.map((b) => b.id)])];
function enCok(ids) { const t = T(), i = ILLER[A.il]; let en = ids[0], o = -1; if (!kul()) return en; for (const k of ids) { const v = polen(t, k, i[1], i[2], simdi()) / ESIK[k][1]; if (v > o + 1e-9) { o = v; en = k; } } return en; }
/** Bugün gerçekten uçan tahminli bitki varsa o, yoksa bütün bitkiler. */
const varsayilan = () => { if (!kul()) return 'hepsi'; const s = A.bitkiler.filter((x) => TAHMINLI.includes(x)), k = enCok(s.length ? s : TAHMINLI), i = ILLER[A.il]; return polen(T(), k, i[1], i[2], simdi()) >= 1 ? k : 'hepsi'; };
function haritaEkrani() {
  H.mod ||= mod0(); if (H.mod === 'gun' && !hesapVar()) H.mod = varsayilan() === 'hepsi' ? 'ay' : 'saat';
  if (H.mod === 'gun') return gunEkrani();
  const sirali = ILLER.map((c, i) => [c[0], i]).sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  ekran.innerHTML = `<div class="h-ekran"><div id="bant" style="display:contents"></div>
  <header class="h-ust"><label>${simge('map', 28)}<select id="il" aria-label="Şehir seç"><option value="gps">Konumumu bul</option>${sirali.map(([a, i]) => `<option value="${i}">${a}</option>`).join('')}</select></label><div class="h-tarih" id="tarih"></div></header>${modSecici()}
  <div class="h-harita" id="hr"><div class="h-cip serit" id="cip" role="group" aria-label="Bitki seç"></div><div class="h-dug"><button type="button" class="yuv" id="yk" aria-label="Yakınlaş">${simge('plus')}</button><button type="button" class="yuv" id="uz" aria-label="Uzaklaş">${simge('minus')}</button></div>
  <div class="lej" id="lej"></div></div>
  <div class="h-zaman" id="zm"><button type="button" class="oynat" id="oy"></button><input type="range" id="kay" min="0" max="96" step="1"><output id="sa" for="kay"></output></div>
  <section class="h-panel" id="pn"></section></div>`;
  if (!H.k || !haritaBitkileri().includes(H.k)) H.k = H.mod === 'saat' ? enCok(TAHMINLI) : 'hepsi'; if (H.saat === null) H.saat = simdi(); if (H.ay === null) H.ay = buAy();
  let gpsNot = '', sayac = 0, cipSira = haritaBitkileri();
  const h_ = new Harita($('#hr'), () => (aylik() ? { T: kul() && H.ay === buAy() ? T() : null, k: null, il: A.il, saat: simdi(), dolgu: dolgu(H.k, H.ay) } : { T: T(), k: H.k, il: A.il, saat: H.saat }), (i) => ilSec(i, false)); h_.ust = 74;
  const ilSec = (i, git = true) => { A.il = i; gpsNot = ''; ayarYaz(); if (git) h_.git(i); ciz(); };
  const ciz = () => {
    const t = T(), ok = kul(), b = bitki(H.k), i = ILLER[A.il], kay = $('#kay');
    yaz($('#bant'), bant()); $('#il').value = String(A.il); 
    yaz($('#cip'), cipSira.map((id) => (id === 'hepsi' ? dugme('bitki:hepsi', H.k === 'hepsi', bitkiCiz('cayir', 30) + 'Hepsi', 'cip') : cipler([id], H.k))).join(''));
    yaz($('#oy'), H.oyna ? DUR : OYNAT);
    if (aylik()) return aylikCiz(b, i, ok);
    H.saat = Math.max(0, Math.min(t.saatler, H.saat)); kay.max = t.saatler; kay.value = H.saat; kay.setAttribute('aria-label', 'Saat');
    const z = yerel(t.bas + H.saat * SAAT), gun = Math.floor(H.saat / 24), bugun = V.mod === 'gercek' && z.anahtar === yerel(Date.now()).anahtar, du = V.mod === 'gercek' ? durum(t, Date.now()) : null;
    kay.setAttribute('aria-valuetext', `${z.tarih} ${ss(z.saat)}`);
    yaz($('#tarih'), `<strong>${z.tarih}</strong><br>${bugun ? 'Bugün' : z.ad}`); yaz($('#sa'), `${ss(z.saat)}<small>${bugun ? 'Bugün' : z.ad}</small>`);
    $('#oy').setAttribute('aria-label', H.oyna ? 'Durdur' : 'Saatleri oynat');
    const uyari = du && du.eski ? `<p class="kucuk"><strong>Bu tahmin ${du.yas <= 1 ? 'dünden' : du.yas + ' gün önceden'}.</strong> Yenisi gelince değişecek.</p>` : '';
    const v = polen(t, H.k, i[1], i[2], H.saat), l = seviye(H.k, v), w = yel(t, i[1], i[2], H.saat), hiz = Math.hypot(...w) * 3.6, ad = seviyeAdi(H.k, v);
    const yon = ['Kuzeyden', 'Kuzeydoğudan', 'Doğudan', 'Güneydoğudan', 'Güneyden', 'Güneybatıdan', 'Batıdan', 'Kuzeybatıdan'][Math.round(((Math.atan2(-w[0], -w[1]) * 180) / Math.PI + 360) / 45) % 8];
    h_.etiket(`${i[0]} ve çevresinde ${kk(kisa(b))} poleni. ${i[0]}: ${ad}.`); h_.ciz();
    yaz($('#lej'), olcek(`${kisa(b)} poleni, tane/m³`, basamak(H.k), [0, ...ESIK[H.k]]));
    const gunMax = Math.max(...Array.from({ length: 25 }, (_, q) => polen(t, H.k, i[1], i[2], gun * 24 + q)));
    let alan;
    if (gunMax < 0.5) { const s = siradaki(buAy(), A.bitkiler), va = aktif(buAy(), A.bitkiler).filter((x) => !x.tahmin);
      alan = `<div class="iki"><div>${va.length ? 'Şu an mevsimi olan' : s ? 'Sıradaki: ' + kk(AY[s.ay]) : 'Sıradaki'}<strong>${ve((va.length ? va : s ? s.bitkiler : []).slice(0, 3).map(kisa)) || '-'}</strong></div></div>`; }
    else { const r = rahatSaat(t, H.k, i[1], i[2], gun, V.mod === 'gercek' ? du.simdi : 0); alan = `<div class="iki"><div>En rahat saat<strong>${r === null ? 'Yarına bak' : ss(r)}</strong></div><div>Rüzgar<strong>${hiz < 4 ? 'Sakin' : yon}</strong></div></div>`; }
    yaz($('#pn'), `<div class="durum veri" style="border-left-color:${SERIT[l]}"><div class="yan"><div><p style="font-weight:700">${kisa(b)} poleni</p><h1>${ad}</h1><p>${SOZ[l]}</p></div></div>${alan}${uyari}${alt(gunMax < 0.5)}${gpsNot ? `<p role="status" class="kucuk">${gpsNot}</p>` : ''}</div>`);
  };
  /** Ay ay görünüm: bölgenin yıllık polen payı ve bitkinin mevsimi. Günlük tahmin değildir. */
  const aylikCiz = (b, i, ok) => {
    const bol = BOLGE[ilBolge[A.il]], m = H.ay, oku = (x) => '%' + (x < 1 ? 1 : Math.round(x)); let h;
    kay.max = 11; kay.value = m; kay.setAttribute('aria-label', 'Ay'); kay.setAttribute('aria-valuetext', AY[m]); $('#oy').setAttribute('aria-label', H.oyna ? 'Durdur' : 'Ayları oynat');
    yaz($('#tarih'), `<strong>${AY[m]}</strong><br>${m === buAy() ? 'Bu ay' : 'Aylık'}`); yaz($('#sa'), `${AY[m]}<small>${m === buAy() ? 'Bu ay' : 'Aylık'}</small>`);
    if (!b) {
      const l = havada(A.il, m), en = l.slice(0, 6); h = `<div class="yan"><div><p style="font-weight:700">${AY[m]}, ${i[0]} çevresi</p><h1 style="font-size:23px">${l.length ? 'En çok ' + kk(kisa(l[0])) : 'Hava sakin'}</h1><p>${l.length ? `${l.length} bitki polen saçıyor.` : 'Bu ay belirgin polen beklenmiyor.'}</p></div></div>
      ${en.length ? `<p class="birim">${bol} bölgesinde yıllık polendeki pay. Koyu çubuk: en yoğun dönemi. Günlük tahmin değildir.</p><div class="hava">${en.map((x) => { const p = x.pay[ilBolge[A.il]]; return dugme('bitki:' + x.id, null, `<span>${kisa(x)}</span><em>%${p.toFixed(1).replace('.', ',')}</em><u><i class="${kat(x, m) === 1 ? 't' : ''}" style="width:${Math.max(1, (p / 46) * 100)}%"></i></u>`); }).join('')}</div>` : ''}`;
    } else {
      const v = arada(b.ay, m), tp = b.tepe && arada(b.tepe, m), p = b.pay?.[ilBolge[A.il]], var_ = b.iller?.split(',').includes(i[0]);
      h = `<div class="yan"><div><p style="font-weight:700">${kisa(b)} poleni, ${kk(AY[m])}</p><h1 style="font-size:24px">${tp ? 'En yoğun dönemi' : v ? 'Mevsimi' : 'Mevsimi değil'}</h1><p>${mevsimYazi(b).replace(/^./, (q) => q.toLocaleUpperCase('tr'))}</p></div></div>
      <div class="iki"><div>${b.pay ? bol + ' bölgesinin yıllık poleninde payı' : i[0]}<strong>${b.pay ? (p < 0.1 ? 'Yok denecek kadar az' : oku(p)) : var_ ? 'Arıcılık kitapçığında var' : 'Kitapçıkta geçmiyor'}</strong></div></div>`;
    }
    yaz($('#lej'), b && !b.pay ? 'Koyu iller: kitapçıkta geçen' : olcek('Göreli yoğunluk (yıllık pay, %)', b ? BASAMAK : BASAMAK_HEPSI, b ? [0, 3, 10, 30] : [0, 20, 40, 70]));
    const y = b ? 0 : havada(A.il, m).reduce((a, x) => a + yogun(x, A.il, m), 0) / 2.5, d = b ? yogun(b, A.il, m) : y;
    h_.etiket(`${AY[m]} ayında ${b ? kk(kisa(b)) + ' poleni' : 'bütün polenler'}, bölge bölge.`); h_.ciz();
    const eksik = ok ? '' : V.bekle ? '<p class="kucuk" role="status">Bugünün tahmini geliyor...</p>' : `<div role="status" class="kucuk"><strong>${V.gercek ? 'Tahmin eskidi.' : 'Tahmin gelmedi.'}</strong> ${V.gercek ? 'Son tahmin ' + yerel(V.gercek.kosu).tarih + ' gününden. Yanıltmamak için göstermiyoruz.' : 'İnternet bağlantına bak. Aylık harita, takvim ve günlük çalışıyor.'} ${dugme('yeniden', null, 'Yeniden dene', 'duz')}</div>`;
    yaz($('#pn'), `<div class="durum veri" style="border-left-color:${SERIT[d < 1 ? 0 : d < 10 ? 1 : 2]}">${h}${!b && h.includes('birim') ? '' : `<p class="kucuk">${b && !b.pay ? 'Boyalı iller arıcılık kitapçığından; öteki illerde de olabilir.' : 'Ölçümlere dayalı aylık görünüm. Günlük tahmin değildir.'}</p>`}${eksik}${ok && !b && m === buAy() && V.mod === 'gercek' && ![2, 3, 4, 5, 6, 7, 8].includes(buAy()) ? dugme('ornek', null, 'Haziranda günlük tahmini gör', 'ikinci') : ''}${gpsNot ? `<p role="status" class="kucuk">${gpsNot}</p>` : ''}</div>`);
  };
  const alt = (kis) => (kis && V.mod === 'gercek' && ![2, 3, 4, 5, 6, 7, 8].includes(buAy()) ? dugme('ornek', null, 'Haziranda nasıl olur, göster', 'buyuk orta') : `<a class="buyuk orta" href="#korunma">${simge('umb')}Bugün ne yapmalıyım?</a>`);
  const dur = () => { H.oyna = false; clearInterval(sayac); };
  $('#kay').addEventListener('input', (e) => { dur(); if (aylik()) H.ay = +e.target.value; else H.saat = +e.target.value; ciz(); });
  $('#oy').onclick = () => { if (H.oyna) dur(); else { H.oyna = true; clearInterval(sayac); const ad = aylik(); sayac = setInterval(() => { if (ad !== aylik()) { dur(); return ciz(); } if (ad) H.ay = (H.ay + 1) % 12; else H.saat = H.saat >= T().saatler ? 0 : H.saat + 1; ciz(); }, ad ? 900 : 180); } ciz(); };
  $('#yk').onclick = () => h_.yakin(1.5); $('#uz').onclick = () => h_.yakin(1 / 1.5);
  $('#il').onchange = (e) => {
    if (e.target.value !== 'gps') return ilSec(+e.target.value); $('#il').value = String(A.il);
    const yok = () => { gpsNot = 'Konumunu alamadık. Şehrini listeden seçebilirsin.'; ciz(); };
    if (!navigator.geolocation) return yok();
    navigator.geolocation.getCurrentPosition((p) => { if (!h_.canli) return; const { latitude: a, longitude: o } = p.coords; let en = 1e9, n = 0; ILLER.forEach((c, i) => { const d = Math.hypot(c[1] - a, (c[2] - o) * 0.77); if (d < en) { en = d; n = i; } }); if (en > 1.6) { gpsNot = 'Türkiye dışında görünüyorsun. Şehrini listeden seçebilirsin.'; ciz(); } else ilSec(n); }, () => h_.canli && yok(), { timeout: 10000, maximumAge: 600000 });
  };
  dinle(ekran.firstElementChild, async (a, d) => {
    if (a === 'bitki') { if (H.oyna) dur(); H.k = d; ciz(); $('#cip [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } else if (a === 'yeniden') { V.bekle = true; ciz(); yukle(); }
    else if (a === 'ornek') { dur(); try { await ornekAc(); } catch { gpsNot = 'Örnek gün indirilemedi. İnternet bağlantına bak.'; return ciz(); } H.k = 'zeytin'; H.mod = 'saat'; H.saat = simdi(); H.ay = 5; if (h_.canli) git(); }
    else if (a === 'bugun') { V.mod = 'gercek'; H.k = null; H.mod = null; H.saat = simdi(); H.ay = buAy(); git(); } else if (a === 'mod') modSec(d); else if (a === 'kat') { H.kat = d; modSec('gun'); }
  });
  simdikiYenile = () => { H.saat = simdi(); if (!H.elle && !H.dokundu) { H.mod = mod0(); H.k = null; git(); } else ciz(); };
  kapat = () => { dur(); h_.kapat(); };
  ciz();
}

/* ---------- Günlük puan (ilçe hesabı) ---------- */
const KANIT = ['', 'bölge tahmini', 'yakında kayıtlı', 'ilçede kayıtlı'];
function ilceNo() { const y = HS.gun.yer; if (y[A.ilce] && y[A.ilce][1] === ILLER[A.il][0]) return A.ilce; const i = ILLER[A.il]; let en = 1e9, n = 0; y.forEach((c, q) => { if (c[1] !== i[0]) return; const d = Math.hypot(c[2] - i[1], c[3] - i[2]); if (d < en) { en = d; n = q; } }); return en < 1e9 ? n : GH.enYakin(HS.gun, i[1], i[2]); }
const latSatir = (id) => (latince(id) ? `<p class="kucuk"><i class="lat" lang="la">${latince(id)}</i></p>` : '');
const adi = (id) => (id === 'cayir' ? 'Çayır' : id === 'servi' ? 'Servi ve ardıç' : HS.gun.kural[id]?.kisa) || (bitki(id) ? kisa(bitki(id)) : id);
const adUzun = (id) => (id === 'servi' ? adi(id) : HS.gun.kural[id]?.ad || adi(id));
/** Avrupa modeliyle uyumu düşük çıkanlar; kaynak: data/hesap/README.md, sınama tablosu. */
const ZAYIF = ['hus', 'kizilagac', 'pelin', 'ambrosia'];
const gk3 = (a) => ({ Pazartesi: 'Pzt', Cumartesi: 'Cmt' })[a] || a.slice(0, 3);
const YON = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
/** Rüzgarın estiği yön; [u, v] m/s */
const yonAdi = (w) => YON[Math.round(((Math.atan2(-w[0], -w[1]) * 180) / Math.PI + 360) / 45) % 8];
const kms = (w) => Math.hypot(w[0], w[1]) * 3.6;
/** Rüzgarın komşudan ne getirebileceği. */
const getiren = (h, n, g, w) => { const u = w && GH.ruzgarUstu(h, n, g, w); return u && u.v >= 10 ? `<p class="getir">${simge('ruz', 20)}<span>Rüzgar <strong>${kk(yonAdi(w))}</strong> yönünden geliyor. O yanda en yüksek puan ${h.yer[u.i][0]}: <strong>${u.v}/100</strong>, ${u.km} km ötede.</span></p>` : ''; };
const akisDugme = () => `<button type="button" class="akd" id="ak"></button>`;
/** Rüzgar akışını açıp kapatan düğme; cihazda hareket kapalı olsa da elle başlatılabilir. */
function akisBagla(hr) { const e = $('#ak'), ciz = () => { const v = hr.akar(); e.innerHTML = simge('ruz', 20) + (v ? 'Akışı durdur' : 'Rüzgarı akıt'); e.setAttribute('aria-pressed', v); }; e.onclick = () => { hr.akisSec(!hr.akar()); A.akis = Harita.akis; ayarYaz(); ciz(); }; ciz(); }
function gunEkrani() {
  const yil = H.yil && HS.yil, h = yil ? HS.yil : HS.gun; let n = ilceNo(), sayac = 0, not = ''; const bug = () => GH.bugunSira(h, Date.now()), t = V.gercek;
  const tm = t && !durum(t, Date.now()).bitti ? Array.from({ length: t.saatler + 1 }, (_, x) => h.gunler.indexOf(yerel(t.bas + x * SAAT).anahtar)) : null, saatli = !yil && tm && tm[simdiGercek()] >= 0;
  if (H.gun === null || H.gun >= h.gunler.length) H.gun = Math.max(0, bug()); if (H.s === null || !saatli) H.s = saatli ? simdiGercek() : 0;
  const son = saatli ? tm.findLastIndex((x) => x >= 0) : h.gunler.length - 1; H.kat ||= yil || (bug() >= 0 && GH.yaygin(h, bug()).length) ? 'polen' : 'ruzgar'; // hiçbir yerde polen yoksa akan rüzgarla aç
  const iller = [...new Set(h.yer.map((c) => c[1]))].sort((a, b) => a.localeCompare(b, 'tr'));
  ekran.innerHTML = `<div class="h-ekran akis"><header class="h-ust"><label>${simge('map', 24)}<select id="il" class="k" aria-label="İl seç"><option value="gps">Konumumu bul</option>${iller.map((a) => `<option>${a}</option>`).join('')}</select></label><select id="ilce" class="k" aria-label="İlçe seç"></select></header>${modSecici()}
  <div class="h-harita" id="hr"><div class="h-cip serit" id="cip" role="group" aria-label="Puan veya bitki seç"></div><div class="h-dug"><button type="button" class="yuv" id="yk" aria-label="Yakınlaş">${simge('plus')}</button><button type="button" class="yuv" id="uz" aria-label="Uzaklaş">${simge('minus')}</button></div></div>
  <div class="h-alt"><div class="lej" id="lej"></div>${akisDugme()}</div>
  <div class="h-zaman"><button type="button" class="oynat" id="oy"></button><div class="cizgi"><input type="range" id="kay" min="0" max="${son}" step="1" aria-label="${saatli ? 'Saat' : 'Gün'}"><div class="gunc" aria-hidden="true">${zamanAdlari()}</div></div><output id="sa" for="kay"></output></div><section class="h-panel" id="pn"></section></div>`;
  function zamanAdlari() { if (saatli) { const o = []; for (let g = 0; g * 24 <= son; g++) o.push(`<span style="width:${(Math.min(24, son - g * 24) / son) * 100}%">${g * 24 + 12 > son ? '' : gk3(yerel(t.bas + g * 24 * SAAT).ad)}</span>`); return o.join(''); } if (yil) return AY.map((a) => `<span style="width:${100 / 12}%">${a.slice(0, 1)}</span>`).join(''); return h.gunler.map((x) => `<span style="width:${100 / h.gunler.length}%">${gk3(yerel(Date.parse(x + 'T12:00:00+03:00')).ad)}</span>`).join(''); }
  let es = null, esg = -1, on = null, ong = -1; const esin = () => { if (esg !== H.gun) { esg = H.gun; es = yil ? GH.esinti(h, H.gun) : null; } return es; }, onde = () => { if (ong !== H.gun) { ong = H.gun; on = GH.onde(h, H.gun); } return on; };
  const kd = (i) => (H.gk === 'puan' ? GH.puan(h, i, H.gun) : GH.deger(h, H.gk, i, H.gun)), renk = (i) => (H.kat === 'polen' ? GH.puanRengi(h, kd(i)) : H.kat === 'yagis' ? `rgba(${yagisRengi(GH.hava(h, i, H.gun).yagmur ?? 0).map((q, j) => (j < 3 ? Math.round(q) : q / 255))})` : `rgba(${ruzgarRengi(GH.hava(h, i, H.gun).ruzgar ?? 0).map((q, j) => (j < 3 ? Math.round(q) : q / 255))})`);
  const zemin = () => (H.kat === 'polen' || !saatli || (H.kat === 'yagis' && !t.yagis) ? null : { anahtar: H.kat + H.s + t.bas, renk: H.kat === 'ruzgar' ? (la, lo) => ruzgarRengi(kms(yel(t, la, lo, H.s))) : (la, lo) => yagisRengi(yagis(t, la, lo, H.s)) });
  const hr = new Harita($('#hr'), () => ({ tum: true, T: saatli ? t : null, yel: yil ? esin() : null, karada: !!yil, k: null, il: A.il, saat: H.s, zemin: zemin(), deger: H.kat === 'polen' ? kd : null, ikon: H.kat === 'polen' ? (i) => { const b = H.gk === 'puan' ? onde()[i] : H.gk; return b && (bitki(b)?.cizim || 'ot'); } : null, ilce: { yol: HS.yol, renk, sec: n, yer: h.yer } }), (i) => sec(i, false)); hr.ust = 0;
  const sec = (i, git = true) => { n = i; A.ilce = i; const q = ILLER.findIndex((c) => c[0] === h.yer[i][1]); if (q >= 0) A.il = q; ayarYaz(); not = ''; ciz(); if (git) hr.git(); };
  const grafik = () => {
    const c = h.yer[n];
    if (saatli) { const ix = Array.from({ length: Math.floor(son / t.adim) + 1 }, (_, i) => i * t.adim), w = ix.map((x) => yel(t, c[2], c[3], x)), y = t.yagis && ix.map((x) => yagis(t, c[2], c[3], x)), r = w.map(kms);
      return zamanGrafigi([{ ad: 'Polen puanı', birim: '0-100, günlük', v: ix.map((x) => GH.puan(h, n, tm[x])), tip: 'cubuk', renk: (v) => GH.puanRengi(h, Math.max(v, 14)), max: 100 }, { ad: 'Rüzgar', birim: 'km/s, ok estiği yöne', v: r, tip: 'cizgi', renk: '#1C6A92', max: ust(Math.max(...r), 20), yon: w }, ...(y ? [{ ad: 'Yağış', birim: 'mm, 3 saatlik', v: y, tip: 'cubuk', renk: '#426CCE', max: ust(Math.max(...y), 2) }] : [])], ix.filter((x) => x % 24 === 0 && x < son).map((x) => ({ i: x / t.adim, ad: yerel(t.bas + x * SAAT).tarih.replace(/ (...).*/, ' $1') })), Math.round(H.s / t.adim), 'Seçili ilçede saatlere göre puan, rüzgar ve yağış'); }
    const G = h.gunler.length, b = Math.max(0, Math.min(G - 31, H.gun - 15)), ix = Array.from({ length: Math.min(31, G) }, (_, i) => b + i), hv = ix.map((g) => GH.hava(h, n, g)), r = hv.map((x) => x.ruzgar ?? 0), y = hv.map((x) => x.yagmur ?? 0);
    return zamanGrafigi([{ ad: 'Polen puanı', birim: '0-100', v: ix.map((g) => GH.puan(h, n, g)), tip: 'cubuk', renk: (v) => GH.puanRengi(h, Math.max(v, 14)), max: 100 }, { ad: 'Rüzgar', birim: 'km/s, günlük', v: r, tip: 'cizgi', renk: '#1C6A92', max: ust(Math.max(...r), 20), yon: h.esinti ? ix.map((g) => [(h.esinti.u[n * G + g] - 128) / 8, (h.esinti.v[n * G + g] - 128) / 8]) : null }, { ad: 'Yağış', birim: 'mm, günlük', v: y, tip: 'cubuk', renk: '#426CCE', max: ust(Math.max(...y), 5) }], ix.filter((g, i) => i % 7 === 0).map((g) => ({ i: g - b, ad: yerel(Date.parse(h.gunler[g] + 'T12:00:00+03:00')).tarih.replace(/ (...).*/, ' $1') })), H.gun - b, 'Seçili ilçede günlere göre puan, rüzgar ve yağış');
  };
  const ciz = () => {
    if (saatli) { H.s = Math.max(0, Math.min(son, H.s)); H.gun = tm[H.s]; }
    const y = h.yer[n], g = H.gun, p = GH.puan(h, n, g), l = GH.ucanlar(h, n, g), hv = GH.hava(h, n, g), dun = g && !yil ? GH.hava(h, n, g - 1) : null, z = saatli ? yerel(t.bas + H.s * SAAT) : yerel(Date.parse(h.gunler[g] + 'T12:00:00+03:00')), bu = g === bug(), k = $('#kay');
    if (H.gk !== 'puan' && !h.polen[H.gk]) H.gk = 'puan';
    $('#il').value = y[1]; if ($('#ilce')._il !== y[1]) { $('#ilce')._il = y[1]; $('#ilce').innerHTML = h.yer.map((c, i) => [c, i]).filter(([c]) => c[1] === y[1]).sort((a, b) => a[0][0].localeCompare(b[0][0], 'tr')).map(([c, i]) => `<option value="${i}">${c[0]}</option>`).join(''); } $('#ilce').value = String(n);
    k.value = saatli ? H.s : g; k.setAttribute('aria-valuetext', z.tarih + (saatli ? ' ' + ss(z.saat) : '')); yaz($('#sa'), saatli ? `${ss(z.saat)}<small>${bu ? 'Bugün' : z.tarih}</small>` : `${z.tarih}<small>${bu ? 'Bugün' : yil ? z.yil : z.ad}</small>`); yaz($('#oy'), H.oyna ? DUR : OYNAT); $('#oy').setAttribute('aria-label', H.oyna ? 'Durdur' : 'Zamanı oynat');
    const sira = [...new Set([...A.bitkiler.filter((x) => h.polen[x]), ...l.map((x) => x.id)])]; if (H.gk !== 'puan' && !sira.includes(H.gk)) sira.unshift(H.gk);
    $('#cip').hidden = H.kat !== 'polen'; yaz($('#cip'), dugme('gk:puan', H.gk === 'puan', 'Genel puan', 'cip yazi') + sira.map((id) => dugme('gk:' + id, H.gk === id, bitkiCiz(bitki(id)?.cizim || 'ot', 22) + adi(id), 'cip')).join(''));
    yaz($('#lej'), H.kat === 'ruzgar' ? ruzgarRengi.serit(saatli ? 'Rüzgar hızı, km/s' : 'Rüzgar hızı, km/s (günlük ortalama)', [0, 10, 25, 45, 70]) : H.kat === 'yagis' ? yagisRengi.serit(saatli && t.yagis ? 'Yağış, mm (3 saatlik)' : 'Yağış, mm (günlük)', [0, 0.3, 2, 6, 15]) : olcek(H.gk === 'puan' ? 'Polen puanı (0-100)' : `${adi(H.gk)} uçuşu (0-100)`, GH.basamaklar(h), [0, ...h.sinif, 100]));
    const s = p === null ? 0 : GH.sinif(h, p), yz = (v, b, o = 0) => (v === null ? '-' : v.toFixed(o).replace('.', ',') + ' ' + b), benim = l.filter((x) => A.bitkiler.includes(x.id)), w = saatli ? yel(t, y[2], y[3], H.s) : h.esinti ? [(h.esinti.u[n * h.gunler.length + g] - 128) / 8, (h.esinti.v[n * h.gunler.length + g] - 128) / 8] : null;
    yaz($('#pn'), `<div class="durum veri" style="border-left-color:${p === null ? '#E3E8EA' : SERIT[s]}"><div><p style="font-weight:600">${y[0]}, ${y[1]}</p><h1>${p === null ? 'Puan yok' : `${p}<small>/100</small> ${['Düşük', 'Orta', 'Yüksek', 'Çok yüksek'][s]}`}</h1></div>
    <p class="msj">${p === null ? 'Bu ilçe için bugün hesap yapılamadı.' : mesaj(s, l.filter((x) => x.v >= (l[0].v || 0) * 0.5).map((x) => adi(x.id)), hv, dun, n * 7 + g)}</p>
    <dl class="hv"><div><dt>Rüzgar${saatli ? ', ' + ss(z.saat) : ''}</dt><dd>${w ? `${Math.round(saatli ? kms(w) : hv.ruzgar)} km/s` : yz(hv.ruzgar, 'km/s')}</dd><dd class="kc">${w && kms(w) > 1 ? yonAdi(w) : ''}</dd></div><div><dt>Yağış, gün</dt><dd>${yz(hv.yagmur, 'mm', hv.yagmur && hv.yagmur < 10 ? 1 : 0)}</dd></div><div><dt>Sıcaklık, gün</dt><dd>${yz(hv.sicaklik, '°C')}</dd></div></dl>
    ${getiren(h, n, g, w)}<div id="gr">${grafik()}</div>
    ${nedenBolumu(h, n, g, yil, () => hr.canli && ciz())}
    ${l.length ? `<div><p class="birim">Puanı yapan bitkiler (0-100)</p><div class="hava">${l.slice(0, 6).map((x) => dugme('gk:' + x.id, null, `<span>${adi(x.id)}</span><em>${x.v}</em><u><i class="t" style="width:${Math.max(1, x.v)}%"></i></u><small>${ZAYIF.includes(x.id) ? 'zayıf tahmin' : KANIT[x.kanit] || ''}</small>`)).join('')}</div></div>` : ''}
    ${benim.length ? `<p class="kucuk"><strong>Senin bitkilerin:</strong> ${benim.map((x) => `${kk(adi(x.id))} ${x.v}`).join(', ')}</p>` : ''}
    <a class="buyuk orta" href="#korunma">${simge('umb')}Bugün ne yapmalıyım?</a>${dugme('yil', null, yil ? 'Bugüne dön' : "2026'yı gün gün izle", 'ikinci')}
    <p class="kucuk">${KARDES}</p><p class="birim">${saatli ? `Rüzgar ve yağış: ECMWF. Tahmin ${yerel(t.kosu).tarih} ${ss(yerel(t.kosu).saat)} verisinden. ` : ''}Puan, ilçedeki bitkiler, açma dönemi ve günün havasından hesaplanır. Deneme aşamasında, ölçüm değildir. <a href="#hakkinda">Nasıl hesaplıyoruz?</a></p>${not ? `<p role="status" class="kucuk">${not}</p>` : ''}</div>`);
    hr.etiket(`${z.tarih}, ilçe ilçe ${H.kat === 'ruzgar' ? 'rüzgar' : H.kat === 'yagis' ? 'yağış' : H.gk === 'puan' ? 'polen puanı' : kk(adi(H.gk)) + ' uçuşu'}. ${y[0]}: ${p ?? 'yok'}.`); hr.ciz();
  };
  const dur = () => { H.oyna = false; clearInterval(sayac); }, koy = (x) => { if (saatli) H.s = x; else H.gun = x; };
  $('#kay').addEventListener('input', (e) => { dur(); koy(+e.target.value); ciz(); });
  $('#oy').onclick = () => { if (H.oyna) dur(); else { H.oyna = true; clearInterval(sayac); sayac = setInterval(() => { koy(((saatli ? H.s : H.gun) + 1) % (son + 1)); ciz(); }, saatli ? 220 : yil ? 260 : 900); } ciz(); };
  $('#yk').onclick = () => hr.yakin(1.6); $('#uz').onclick = () => hr.yakin(1 / 1.6); akisBagla(hr);
  nedenBagla($('#pn'), () => ciz());
  $('#pn').addEventListener('click', (e) => { const v = e.target.closest('.zg'); if (!v) return; dur(); const i = zSira(e, v); if (saatli) H.s = i * t.adim; else H.gun = Math.max(0, Math.min(h.gunler.length - 31, H.gun - 15)) + i; ciz(); });
  $('#ilce').onchange = (e) => sec(+e.target.value);
  $('#il').onchange = (e) => {
    if (e.target.value !== 'gps') { const i = ILLER.findIndex((c) => c[0] === e.target.value); A.ilce = null; if (i >= 0) A.il = i; return sec(i >= 0 ? ilceNo() : h.yer.findIndex((c) => c[1] === e.target.value)); }
    $('#il').value = h.yer[n][1]; const yok = () => { if (hr.canli) { not = 'Konumunu alamadık. İl ve ilçeni listeden seçebilirsin.'; ciz(); } }; if (!navigator.geolocation) return yok();
    navigator.geolocation.getCurrentPosition((p) => { if (!hr.canli) return; const { latitude: a, longitude: o } = p.coords, i = GH.enYakin(h, a, o), c = h.yer[i]; if (Math.hypot(c[2] - a, (c[3] - o) * 0.77) > 0.9) { not = 'Türkiye dışında görünüyorsun. İl ve ilçeni listeden seçebilirsin.'; ciz(); } else sec(i); }, yok, { timeout: 10000, maximumAge: 600000 });
  };
  dinle(ekran.firstElementChild, async (a, d) => {
    if (a === 'mod') { dur(); modSec(d); } else if (a === 'kat') { H.kat = d; $('#md').outerHTML = modSecici(); ciz(); } else if (a === 'gk') { H.gk = d; H.kat = 'polen'; $('#md').outerHTML = modSecici(); ciz(); $('#cip [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    else if (a === 'yil') { dur(); if (H.yil) { H.yil = false; H.gun = null; H.s = null; return git(); } not = '2026 iniyor...'; ciz(); try { await yilAc(); if (!hr.canli) return; H.yil = true; H.kat = 'polen'; H.gun = Math.max(0, HS.yil.gunler.findIndex((x) => x >= '2026-05-01')); git(); } catch { not = '2026 dosyası inmedi. İnternet bağlantına bak.'; if (hr.canli) ciz(); } }
  });
  simdikiYenile = () => { if (!H.yil) { H.gun = null; H.s = null; git(); } };
  kapat = () => { dur(); hr.kapat(); };
  ciz();
}

/* ---------- Nerede hangi polen uçuyor? ---------- */
const KRENK = ['#E3E8EA', '#D8E9C2', '#8FBF6F', '#3B7F46'];
const N = { gor: 'uc', k: null, mod: null, gun: 0, ilce: null, oyna: false };
function neredeEkrani() {
  const bas = '<h1>Nerede hangi polen uçuyor?</h1>';
  if (!HS.gun) { ekran.innerHTML = `<div class="sayfa">${bas}<section class="kart yan"><p role="status">${V.bekle ? 'Harita geliyor...' : 'Harita gelmedi. İnternet bağlantına bakıp yeniden dene.'}</p></section>${V.bekle ? '' : dugme('yeniden', null, 'Yeniden dene', 'buyuk')}</div>`; dinle(ekran.firstElementChild, () => { V.bekle = true; neredeEkrani(); yukle(); }); simdikiYenile = git; return; }
  const bg = GH.bugunSira(HS.gun, Date.now()), ids = Object.keys(HS.gun.polen).sort((a, b) => adi(a).localeCompare(adi(b), 'tr'));
  if (N.ilce === null) N.ilce = ilceNo(); if (N.mod === null) { N.mod = bg >= 0 && GH.yaygin(HS.gun, bg).length ? 'bugun' : 'yil'; N.gun = bg; N.ilk = true; }
  if (N.k === null || (N.k !== 'puan' && !HS.gun.polen[N.k])) N.k = A.bitkiler.find((x) => HS.gun.polen[x]) || 'zeytin';
  let h = N.mod === 'yil' ? HS.yil : HS.gun, not = '', sayac = 0;
  ekran.innerHTML = `<div class="nerede"><header>${bas}<p class="sub kucuk">İlçedeki bitkiler, açma zamanı ve günün havasından hesaplanır. Tahmindir, ölçüm değildir.</p></header>
  <div class="n-sec"><label>Bitki<select id="bit"><option value="puan">Hepsi (genel puan)</option>${ids.map((x) => `<option value="${x}">${adUzun(x)}</option>`).join('')}</select></label><label>Harita<select id="gor"><option value="uc">Günlük uçuş</option><option value="yer">Bitki nerede var</option></select></label><label>İlçe ara<input id="ara" type="search" data-il="yok" placeholder="Örneğin Kadıköy"></label></div>
  <div class="mod" id="md" role="group" aria-label="Dönem"></div>
  <div class="n-har"><div class="h-harita" id="hr"><div class="ipu" id="ipu" hidden></div></div><div class="n-alt"><div class="lej" id="lej"></div>${akisDugme()}<div class="h-dug"><button type="button" class="yuv" id="yk" aria-label="Yakınlaş">${simge('plus')}</button><button type="button" class="yuv" id="uz" aria-label="Uzaklaş">${simge('minus')}</button></div></div></div>
  <div class="h-zaman"><button type="button" class="oynat" id="oy"></button><input type="range" id="kay" min="0" step="1" aria-label="Gün"><output id="sa" for="kay"></output></div>
  <p id="nt" role="status" class="kucuk"></p><section id="ul" class="n-kart"></section><section id="pn" class="n-kart"></section></div>`;
  const deg = (i, g = N.gun) => (N.k === 'puan' ? GH.puan(h, i, g) : GH.deger(h, N.k, i, g)), tarih = (g) => yerel(Date.parse(h.gunler[g] + 'T12:00:00+03:00'));
  const kan = (i) => HS.gun.kanit[N.k]?.[i] ?? 0, tahmin = () => V.gercek && !durum(V.gercek, Date.now()).bitti ? V.gercek : null;
  let es = null, esg = '', on = null, ong = '', sonSaat = 0; const esin = () => { const a = N.mod + N.gun; if (esg !== a) { esg = a; es = N.mod === 'yil' && h ? GH.esinti(h, N.gun) : null; const T = tahmin(); sonSaat = T && h && N.mod === 'bugun' ? (Date.parse(h.gunler[N.gun] + 'T14:00:00+03:00') - T.bas) / SAAT : -1; } return es; }, onde = () => { const a = N.mod + N.gun; if (ong !== a) { ong = a; on = GH.onde(h, N.gun); } return on; };
  const hr = new Harita($('#hr'), () => { const y = esin(), T = N.mod === 'bugun' && sonSaat >= 0 && sonSaat <= (tahmin()?.saatler ?? -1) ? tahmin() : null, uc = N.gor !== 'yer' && h; return { tum: true, T, yel: y, karada: !!y, k: null, il: A.il, saat: Math.max(0, sonSaat), deger: uc ? deg : null, ikon: uc ? (i) => { const b = N.k === 'puan' ? onde()[i] : N.k; return b && (bitki(b)?.cizim || 'ot'); } : null, ilce: { yol: HS.yol, renk: (i) => (N.gor === 'yer' ? KRENK[kan(i)] : h ? GH.puanRengi(h, deg(i)) : '#E3E8EA'), sec: N.ilce, yer: HS.gun.yer } }; }, (i) => { N.ilce = i; not = ''; ciz(); }, (i, n) => {
    const e = $('#ipu'); if (!e) return; e.hidden = i < 0 || !h; if (e.hidden) return; const c = h.yer[i], v = deg(i); e.textContent = `${c[0]}, ${c[1]}: ${N.gor === 'yer' ? KANIT[kan(i)] || 'bilinmiyor' : v ?? 'bilinmiyor'}`; e.style.left = Math.min(n[0] + 12, hr.W - 190) + 'px'; e.style.top = Math.max(4, n[1] - 34) + 'px'; });
  const ad = () => (N.k === 'puan' ? 'Genel puan' : adUzun(N.k));
  const ciz = () => {
    $('#bit').value = N.k; if (N.k === 'puan') N.gor = 'uc'; $('#gor').value = N.gor; yaz($('#md'), [['bugun', 'Önümüzdeki günler'], ['yil', "2026'nın her günü"]].map(([k, a]) => dugme('nm:' + k, N.mod === k, a, '', k === 'bugun' && bg < 0 ? 'disabled' : '')).join('')); yaz($('#nt'), not);
    yaz($('#lej'), N.gor === 'yer' ? `${ad()} nerede var?<div class="kal">${['Bilinmiyor', 'Bölge tahmini', '30 km yakınında kayıtlı', 'İlçede kayıtlı'].map((x, i) => `<span><i class="kare" style="background:${KRENK[i]}"></i>${x}</span>`).join('')}</div>` : olcek(N.k === 'puan' ? 'Polen puanı (0-100)' : `${adi(N.k)} uçuşu (0-100)`, GH.basamaklar(HS.gun), [0, ...HS.gun.sinif, 100]) + (N.k === 'puan' ? '' : '<div class="gri"><span class="kare" style="background:#E3E8EA"></span>Gri: bitkinin orada olup olmadığı bilinmiyor</div>')); yaz($('#oy'), N.oyna ? DUR : OYNAT); $('#oy').setAttribute('aria-label', N.oyna ? 'Durdur' : 'Günleri oynat');
    if (!h) return hr.ciz();
    const g = N.gun = Math.max(0, Math.min(h.gunler.length - 1, N.gun)), k = $('#kay'), z = tarih(g), y = h.yer[N.ilce], v = deg(N.ilce), hv = GH.hava(h, N.ilce, g), kn = h.kanit[N.k]?.[N.ilce];
    k.max = h.gunler.length - 1; k.value = g; k.setAttribute('aria-valuetext', z.tarih); yaz($('#sa'), `${z.tarih}<small>${N.mod === 'yil' ? z.yil : g === bg ? 'Bugün' : z.ad}</small>`);
    const say = [0, 0, 0, 0]; for (let i = 0; i < h.yer.length; i++) { const q = deg(i); if (q !== null) say[GH.sinif(h, q)]++; }
    const iller = GH.ilSirasi(h, N.k, g).slice(0, 6), yg = GH.yaygin(h, g).slice(0, 8), tp = N.mod === 'yil' ? GH.tepeGun(h, N.k) : g, cok = say[2] + say[3];
    yaz($('#ul'), `<h2>${ad()}, ${z.tarih}</h2>${latSatir(N.k)}<p>${cok ? `<strong>${cok} ilçede</strong> yüksek veya çok yüksek, ${say[1]} ilçede orta.` : say[1] ? `<strong>${say[1]} ilçede</strong> orta, yüksek olan ilçe yok.` : 'Bugün hiçbir ilçede kayda değer uçuş yok.'}</p>${ZAYIF.includes(N.k) ? '<p class="kucuk uyar"><strong>Zayıf tahmin.</strong> Bu bitkide hesabımız Avrupa modeliyle tutmadı, yaklaşık bak.</p>' : ''}
    ${tp !== g ? dugme('tepe', null, `En yoğun gününe git: ${tarih(tp).tarih}`, 'ikinci') : ''}
    ${iller.length ? `<div><p class="birim">En çok görülen iller (ilçe ortalaması, 0-100)</p><div class="hava">${iller.map((x) => `<div class="hu"><span>${x.il}</span><em>${x.v}</em><u><i class="t" style="width:${x.v}%"></i></u></div>`).join('')}</div></div>` : ''}
    <div><p class="birim">${N.mod === 'yil' ? 'O gün' : g === bg ? 'Bugün' : 'O gün'} en yaygın polenler (orta ve üstü ilçe sayısı)</p>${yg.length ? `<div class="hava">${yg.map((x) => dugme('nk:' + x.id, N.k === x.id, `<span>${adi(x.id)}</span><em>${x.ilce}</em><u><i class="t" style="width:${Math.max(1, x.ilce / 9.73)}%"></i></u>`)).join('')}</div>` : '<p>Kayda değer uçan polen yok.</p>'}</div>`);
    const uc = GH.ucanlar(h, N.ilce, g).slice(0, 6), tk = GH.acmaTakvimi(HS.yil || h, N.ilce), yg0 = (Date.parse(h.gunler[g]) - Date.parse(h.gunler[g].slice(0, 4) + '-01-01')) / 864e5;
    yaz($('#pn'), `<h2>${y[0]}, ${y[1]}</h2><p class="yan2"><span class="kare" style="background:${GH.puanRengi(h, v)}"></span><strong>${ad()}: ${v === null ? 'bilinmiyor' : `${v}/100, ${['düşük', 'orta', 'yüksek', 'çok yüksek'][GH.sinif(h, v)]}`}</strong></p><p>${GH.neden(v, hv, g ? GH.hava(h, N.ilce, g - 1) : null)}${kn ? ` Kaynak: ${KANIT[kn]}.` : ''}</p>
    <dl class="hv"><div><dt>Yağmur</dt><dd>${hv.yagmur.toFixed(hv.yagmur && hv.yagmur < 10 ? 1 : 0).replace('.', ',')} mm</dd></div><div><dt>Rüzgar</dt><dd>${Math.round(hv.ruzgar)} km/s</dd></div><div><dt>Sıcaklık</dt><dd>${hv.sicaklik} °C</dd></div></dl>
    ${nedenBolumu(h, N.ilce, g, N.mod === 'yil', () => hr.canli && ciz())}
    ${N.mod === 'yil' ? `<div><p class="birim">Bu ilçede yıl boyunca (0-100). Bir güne gitmek için dokun.</p><div class="yilc" id="yc">${yilCiz()}<i style="left:${((g + 0.5) / h.gunler.length) * 100}%"></i></div><div class="ayc">${AY.map((a) => `<span>${a.slice(0, 1)}</span>`).join('')}</div></div>` : ''}
    ${uc.length ? `<div><p class="birim">O gün bu ilçede uçanlar (0-100)</p><div class="hava">${uc.map((x) => dugme('nk:' + x.id, N.k === x.id, `<span>${adi(x.id)}</span><em>${x.v}</em><u><i class="t" style="width:${Math.max(1, x.v)}%"></i></u><small>${ZAYIF.includes(x.id) ? 'zayıf tahmin' : KANIT[x.kanit] || ''}</small>`)).join('')}</div></div>` : ''}
    ${tk.length ? `<div><h3>Çiçeklenme takvimi</h3><p class="birim">İlçenin yıllık poleninde payı en yüksek ${tk.length} bitki, 2026. Çizgi seçili gün.</p><div class="act"><div class="bs"><span></span><u>${AY.map((a) => `<b>${a.slice(0, 1)}</b>`).join('')}</u></div>${tk.map((x) => `<div><span>${adi(x.id)}<small>%${x.pay.toFixed(1).replace('.', ',')}, ${KANIT[x.kanit] || 'bilinmiyor'}</small></span><u><i style="left:${x.bas / 3.65}%;width:${(x.son - x.bas) / 3.65}%"></i><s style="left:${yg0 / 3.65}%"></s></u></div>`).join('')}</div></div>` : ''}`);
    hr.etiket(`${z.tarih}, ilçe ilçe ${kk(ad())}. ${y[0]}: ${v ?? 'bilinmiyor'}.`); hr.ciz();
  };
  let yk = '', ys = ''; const yilCiz = () => { const a = N.k + N.ilce; if (a !== yk) { yk = a; const c = GH.cizgi(h, N.k, N.ilce), G = c.length; ys = `<svg viewBox="0 0 ${G} 100" preserveAspectRatio="none" role="img" aria-label="Yıl boyunca günlük değerler"><path d="M0 50H${G}M0 80H${G}M0 20H${G}" stroke="#D9EAEE" vector-effect="non-scaling-stroke"/><path d="M0 100${c.map((v, g) => `V${100 - (v ?? 0)}H${g + 1}`).join('')}V100Z" fill="#D9681D"/></svg>`; } return ys; };
  const dur = () => { N.oyna = false; clearInterval(sayac); };
  const yila = async (g) => { N.mod = 'yil'; h = HS.yil; if (!h) { not = '2026 iniyor...'; ciz(); try { await yilAc(); } catch { if (hr.canli) { N.mod = bg >= 0 ? 'bugun' : 'yil'; h = N.mod === 'bugun' ? HS.gun : null; N.gun = Math.max(0, bg); not = '2026 dosyası inmedi. İnternet bağlantına bakıp yeniden dokun.'; ciz(); } return; } if (!hr.canli) return; h = HS.yil; } not = ''; N.gun = g ?? GH.tepeGun(h, N.k); const ilk_ = N.ilk; N.ilk = false; if (ilk_ && hr.akar()) { N.gun = Math.max(0, N.gun - 45); $('#oy').click(); } else ciz(); };
  $('#kay').addEventListener('input', (e) => { dur(); N.gun = +e.target.value; ciz(); });
  $('#oy').onclick = () => { if (!h) return; if (N.oyna) dur(); else { N.oyna = true; sayac = setInterval(() => { N.gun = (N.gun + 1) % h.gunler.length; ciz(); }, N.mod === 'yil' ? 260 : 900); } ciz(); };
  $('#yk').onclick = () => hr.yakin(1.6); $('#uz').onclick = () => hr.yakin(1 / 1.6);
  $('#bit').onchange = (e) => { N.k = e.target.value; ciz(); }; $('#gor').onchange = (e) => { N.gor = e.target.value; if (N.gor === 'yer' && N.k === 'puan') N.k = 'zeytin'; ciz(); }; akisBagla(hr);
  $('#ara').onchange = (e) => { const kc = (t) => t.toLocaleLowerCase('tr'), q = kc(e.target.value.trim()); if (!q) return; const L = HS.gun.yer; let i = L.findIndex((c) => kc(`${c[0]}, ${c[1]}`) === q); if (i < 0) i = L.findIndex((c) => kc(c[0]).startsWith(q)); if (i < 0) i = L.findIndex((c) => kc(c[1]).startsWith(q)); if (i < 0) not = 'Bu adla ilçe bulunamadı.'; else { not = ''; N.ilce = i; hr.git(); } ciz(); };
  dinle(ekran.firstElementChild, (a, d) => { if (a === 'nm') { dur(); if (d === 'yil') yila(N.mod === 'yil' && h ? N.gun : undefined); else { N.mod = 'bugun'; h = HS.gun; N.gun = Math.max(0, bg); not = ''; ciz(); } } else if (a === 'nk') { N.k = d; ciz(); } else if (a === 'tepe') { dur(); N.gun = GH.tepeGun(h, N.k); ciz(); } });
  nedenBagla($('#pn'), () => ciz()); oneriBagla($('#ara'));
  $('#pn').addEventListener('click', (e) => { const c = e.target.closest('#yc'); if (!c) return; const r = c.getBoundingClientRect(); dur(); N.gun = Math.floor(((e.clientX - r.left) / r.width) * h.gunler.length); ciz(); });
  simdikiYenile = () => { if (N.mod === 'bugun') git(); }; kapat = () => { dur(); hr.kapat(); };
  ciz(); if (N.mod === 'yil' && (!h || N.ilk)) yila(N.ilk ? undefined : N.gun);
}

/* ---------- Yol ---------- */
const Y = { a: null, b: null, ta: null, tb: null, tarih: null, saat: null, ag: null, h: null };
const kc = (t) => t.toLocaleLowerCase('tr').trim();
/** Yazılan yerin ilçe sırası: "Kadıköy, İstanbul", "Kadıköy" veya il adı (merkez ilçe). Bulunamazsa -1. */
function yerBul(q) {
  const L = HS.gun.yer; q = kc(q); if (!q) return -1; const il = ILLER.find((c) => kc(c[0]) === q);
  if (il) { let en = 1e9, n = -1; L.forEach((c, i) => { if (c[1] !== il[0]) return; const d = Math.hypot(c[2] - il[1], c[3] - il[2]); if (d < en) { en = d; n = i; } }); return n >= 0 ? n : GH.enYakin(HS.gun, il[1], il[2]); }
  let i = L.findIndex((c) => kc(`${c[0]}, ${c[1]}`) === q); if (i < 0) i = L.findIndex((c) => kc(c[0]) === q); if (i < 0) i = L.findIndex((c) => kc(c[0]).startsWith(q)); if (i < 0) { const m = ILLER.find((c) => kc(c[0]).startsWith(q)); if (m) return yerBul(m[0]); } return i;
}
const gunEkle = (t, n) => new Date(Date.parse(t + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function yolEkrani() {
  const bas = '<h1>Yola çıkmadan polenine bak</h1>';
  if (!HS.gun) { ekran.innerHTML = `<div class="sayfa">${bas}<section class="kart"><p role="status">${V.bekle ? 'Harita geliyor...' : 'Veri gelmedi. İnternet bağlantına bakıp yeniden dene.'}</p></section>${V.bekle ? '' : dugme('yeniden', null, 'Yeniden dene', 'buyuk')}</div>`; dinle(ekran.firstElementChild, () => { V.bekle = true; yolEkrani(); yukle(); }); simdikiYenile = git; return; }
  const L = HS.gun.yer, bugun = yerel(Date.now()).anahtar, tm = [gunEkle(bugun, 1)], ad = (i) => (L[i][0] === L[i][1] ? L[i][0] : `${L[i][0]}, ${L[i][1]}`);
  if (Y.a === null) { Y.a = ilceNo(); Y.tb = L[Y.a][1] === 'Ankara' ? 'İzmir' : 'Ankara'; Y.b = yerBul(Y.tb); } if (!Y.tarih || Y.tarih < bugun) Y.tarih = bugun; if (Y.saat === null) Y.saat = Math.min(21, Math.max(8, yerel(Date.now()).saat + 1));
  let not = '', r = null, dr = null, sayac = 0;
  ekran.innerHTML = `<div class="nerede yolk"><header>${bas}</header><section class="n-kart yf"><div class="yy"><label>Nereden<input id="ya" type="search" placeholder="İl veya ilçe"></label><button type="button" class="yuv" id="ters" aria-label="Yönü değiştir">${simge('swap', 22)}</button><label>Nereye<input id="yb" type="search" placeholder="İl veya ilçe"></label></div>
  <div class="yt"><div class="mod" id="gn" role="group" aria-label="Gün"></div><label><span>Tarih</span><span class="trh"><strong id="ty" aria-hidden="true"></strong>${simge('cal', 20)}<input id="tr" type="date" aria-label="Tarih" min="${bugun}" max="${gunEkle(bugun, 365)}"></span></label><label>Çıkış saati <strong id="cy"></strong><input type="range" id="cs" min="0" max="23" step="1"></label></div><p id="nt" role="status" class="kucuk"></p></section>
  <div class="n-har"><div class="h-harita" id="hr"></div><div class="n-alt"><div class="lej" id="lej"></div>${akisDugme()}<div class="h-dug"><button type="button" class="yuv" id="yk" aria-label="Yakınlaş">${simge('plus')}</button><button type="button" class="yuv" id="uz" aria-label="Uzaklaş">${simge('minus')}</button></div></div></div>
  <section id="ul" class="n-kart"></section><section id="pn" class="n-kart"></section></div>`;
  const h = HS.gun, sirasi = (t) => h.gunler.indexOf(t), varis = (x) => { const t = Y.saat + x * r.saat; return { t: gunEkle(Y.tarih, Math.floor(t / 24)), s: t % 24 }; };
  /** Bütün yolculuk hava tahmini olan günlerdeyse günlük hesap, değilse geçen yılın aynı dönemi. */
  const tahminli = () => sirasi(Y.tarih) >= 0 && (!r || sirasi(varis(1).t) >= 0);
  let dk = '', da = []; const donem = (i, t) => { const k = t.slice(5); if (dk !== k) { dk = k; da = []; } return da[i] === undefined ? (da[i] = HS.yil ? GH.donemOrtalamasi(HS.yil, 'puan', i, k) : null) : da[i]; };
  const puani = (i, t) => (tahminli() ? GH.puan(h, i, sirasi(t)) : donem(i, t));
  const T = () => { const t = V.gercek; if (!t || !tahminli()) return null; const s = (Date.parse(Y.tarih + 'T00:00:00+03:00') - t.bas) / SAAT + Y.saat; return s >= 0 && s <= t.saatler ? [t, s] : null; };
  const hr = new Harita($('#hr'), () => { const t = T(); return { tum: true, T: t?.[0] || null, saat: t?.[1] || 0, k: null, il: A.il, rota: r?.hat, deger: (i) => puani(i, Y.tarih), ilce: { yol: HS.yol, renk: (i) => GH.puanRengi(h, puani(i, Y.tarih)), sec: Y.b, ad: Y.tb, yer: L } }; }, () => {});
  const yolBul = async () => { try { if (!Y.ag) { const { agKur } = await import('./rota.js'), q = await fetch('data/yollar.json'); if (!q.ok) throw 0; Y.ag = agKur(await q.json()); } const R = await import('./rota.js'); r = R.rota(Y.ag, L[Y.a].slice(2, 4), L[Y.b].slice(2, 4)); dr = R.duraklar(h, r); not = ''; } catch { r = null; not = 'Yol ağı inmedi. İnternet bağlantına bakıp yeniden dene.'; } if (!hr.canli) return; ciz(); if (r) hr.sigdir(r.hat); };
  const yilGerek = async () => { if (tahminli() || HS.yil) return; not = 'Geçen yılın verisi iniyor...'; ciz(); try { await yilAc(); not = ''; dk = ''; } catch { not = 'Geçen yılın verisi inmedi. İnternet bağlantına bak.'; } if (hr.canli) ciz(); };
  const ciz = () => {
    const say = (x) => ss(Math.round((x % 24) * 4) / 4), na = Y.ta || L[Y.a][0], nb = Y.tb || L[Y.b][0]; $('#ak').hidden = !T(); for (const [k, i] of [['#ya', Y.a], ['#yb', Y.b]]) if (document.activeElement !== $(k)) $(k).value = (k === '#ya' ? Y.ta : Y.tb) || ad(i);
    yaz($('#gn'), [[bugun, 'Bugün'], [tm[0], 'Yarın']].map(([t, a]) => dugme('gun:' + t, Y.tarih === t, a)).join('')); $('#tr').value = Y.tarih; { const q = yerel(Date.parse(Y.tarih + 'T12:00:00+03:00')); yaz($('#ty'), `${q.tarih} ${q.yil}`); } $('#cs').value = Y.saat; $('#cs').setAttribute('aria-valuetext', ss(Y.saat)); yaz($('#cy'), ss(Y.saat)); yaz($('#nt'), not);
    yaz($('#lej'), olcek(tahminli() ? 'Polen puanı (0-100)' : 'Dönem ortalaması (0-100)', GH.basamaklar(h), [0, ...h.sinif, 100])); hr.ciz(); if (!r) { yaz($('#ul'), ''); yaz($('#pn'), ''); return; }
    const ok = tahminli(), z = yerel(Date.parse(Y.tarih + 'T12:00:00+03:00')), v = dr.map((d) => { const q = varis(d.x); return { ...d, ...q, p: puani(d.ilce, q.t) }; }), bilinen = v.filter((x) => x.p !== null);
    const sk = `${Math.floor(r.saat)} sa ${Math.round((r.saat % 1) * 60 / 5) * 5} dk`, ustu = `<h2>${na} - ${nb}</h2><p class="sub">Yaklaşık ${Math.round(r.km / 5) * 5} km, molasız ${sk}. ${z.tarih} ${z.yil}, ${ss(Y.saat)} çıkış, ${say(varis(1).s)} varış.</p>`;
    if (!bilinen.length) { yaz($('#ul'), ustu); yaz($('#pn'), ''); return; }
    const tp = bilinen.reduce((a, b) => (b.p > a.p ? b : a)), s = GH.sinif(h, tp.p), ort = Math.round(bilinen.reduce((a, b) => a + b.p, 0) / bilinen.length), X0 = 34, W = 322, yy = (p) => 118 - p, w = W / v.length;
    const svg = `<svg class="zg" viewBox="0 0 360 156" role="img" aria-label="Yol boyunca polen puanı, en yüksek ${tp.p}, ${L[tp.ilce][0]}">${[0, ...h.sinif, 100].map((q) => `<path d="M${X0} ${yy(q)}H${X0 + W}" class="${q ? 'gc' : 'ge'}"/><text x="${X0 - 5}" y="${yy(q) + 3.5}" text-anchor="end" class="gb">${q}</text>`).join('')}${v.map((q, i) => (q.p ? `<rect x="${(X0 + i * w).toFixed(1)}" y="${yy(q.p)}" width="${(w + 0.2).toFixed(1)}" height="${q.p}" fill="${GH.puanRengi(h, Math.max(14, q.p))}"/>` : '')).join('')}${tp.p >= 5 ? ((x) => `<path d="M${x} ${yy(tp.p) - 2}V${yy(tp.p) - 9}" class="gs"/><text x="${x}" y="${Math.max(9, yy(tp.p) - 13)}" class="ga" text-anchor="${x < X0 + 75 ? 'start' : x > X0 + W - 75 ? 'end' : 'middle'}">En yoğun: ${L[tp.ilce][0]}, ${tp.p}</text>`)(X0 + (v.indexOf(tp) + 0.5) * w) : ''}${[0, 0.25, 0.5, 0.75, 1].map((q) => `<path d="M${X0 + q * W} 118v4" class="ge"/><text x="${X0 + q * W}" y="133" class="gb" text-anchor="${q === 0 ? 'start' : q === 1 ? 'end' : 'middle'}">${say(varis(q).s)}</text>`).join('')}<text x="${X0}" y="150" class="ga">${na}</text><text x="${X0 + W}" y="150" class="ga" text-anchor="end">${nb}</text></svg>`;
    yaz($('#ul'), `${ustu}<p class="birim">Yol boyunca polen puanı (0-100), geçiş saatine göre</p>${svg}${ok ? '' : `<p class="kucuk uyar"><strong>Tahmin değil, dönem ortalaması.</strong> Bu tarih için hava tahmini yok. 2026'nın aynı günlerinin (7 gün öncesi ve sonrası) ortalamasını gösteriyoruz.</p>`}`);
    const bitk = ok ? GH.ucanlar(h, tp.ilce, sirasi(tp.t)).slice(0, 4).map((x) => [x.id, x.v]) : HS.yil ? Object.keys(HS.yil.polen).map((k) => [k, GH.donemOrtalamasi(HS.yil, k, tp.ilce, tp.t.slice(5))]).filter((x) => x[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
    // Hava tahmini olan günlerin aynı yol için karşılaştırması
    const g0 = h.gunler.filter((t) => t >= bugun && (Math.floor((Y.saat + r.saat) / 24) === 0 || sirasi(gunEkle(t, Math.floor((Y.saat + r.saat) / 24))) >= 0)).map((t) => { const l = dr.map((d) => GH.puan(h, d.ilce, sirasi(gunEkle(t, Math.floor((Y.saat + d.x * r.saat) / 24))))).filter((x) => x !== null); return [t, Math.round(l.reduce((a, b) => a + b, 0) / (l.length || 1))]; });
    const t = T(); let saatO = ''; if (t && t[1] + r.saat <= t[0].saatler) { const y = { ad: [na, nb], saat: r.saat, nokta: dr.map((d) => [L[d.ilce][0], d.la, d.lo]) }, ids = TAHMINLI.filter((k) => !A.bitkiler.some((x) => TAHMINLI.includes(x)) || A.bitkiler.includes(k)), k = ids.reduce((a, b) => (yolPoleni(t[0], b, y, t[1]).tepe.v / ESIK[b][1] > yolPoleni(t[0], a, y, t[1]).tepe.v / ESIK[a][1] ? b : a), ids[0]), o = oneri(t[0], k, y, t[1], simdiGercek()); if (o) saatO = `<p>${ss(o.t % 24)} çıkışında yolda %${o.fark} daha az ${kk(kisa(bitki(k)))} poleni bekleniyor (Avrupa modeli).</p>${dugme('cikis:' + (o.t % 24), null, `${ss(o.t % 24)} çıkışını seç`, 'ikinci')}`; }
    const hv = t ? dr.filter((_, i) => i % 12 === 0).map((d) => { const q = Math.min(t[0].saatler, t[1] + d.x * r.saat), u = yel(t[0], d.la, d.lo, q), yg = yagis(t[0], d.la, d.lo, q); return `<tr><td>${say(varis(d.x).s)}</td><td>${L[d.ilce][0]}</td><td>${Math.round(kms(u))} km/s ${kms(u) > 1 ? yonAdi(u).toLocaleLowerCase('tr') : ''}</td><td>${yg === null ? '-' : yg < 0.1 ? 'yok' : yg.toFixed(1).replace('.', ',') + ' mm'}</td></tr>`; }).join('') : '';
    yaz($('#pn'), `<p class="yan2"><span class="kare" style="background:${GH.puanRengi(h, tp.p)}"></span><strong>${tp.p < 5 ? 'Yol boyunca polen neredeyse yok' : `En yoğun yer ${L[tp.ilce][0]}: ${tp.p}/100, ${['düşük', 'orta', 'yüksek', 'çok yüksek'][s]}`}</strong></p><p>${tp.p < 5 ? 'Camı açabilirsin, iyi yolculuklar!' : `${say(tp.s)} gibi oradan geçersin. Yol ortalaması ${ort}/100. ${s > 0 ? 'Camlar kapalı, klima iç havada olsun; gözlüğün yanında dursun.' : 'Rahat bir yol görünüyor.'}`}</p>
    ${bitk.length && tp.p >= 5 ? `<div><p class="birim">Orada uçanlar (0-100)</p><div class="hava">${bitk.map(([k, q]) => `<div class="hu"><span>${adi(k)}</span><em>${q}</em><u><i class="t" style="width:${q}%"></i></u></div>`).join('')}</div></div>` : ''}${saatO}
    ${ok && g0.length > 1 ? `<div><p class="birim">Aynı yol, önümüzdeki günler (yol ortalaması, 0-100)</p><div class="gk">${g0.map(([t2, q]) => { const zz = yerel(Date.parse(t2 + 'T12:00:00+03:00')); return dugme('gun:' + t2, t2 === Y.tarih, `<span>${gk3(zz.ad)} ${zz.gun}</span><strong>${q}</strong>`); }).join('')}</div></div>` : ''}
    ${hv ? `<div><p class="birim">Geçerken hava (yağış 3 saatlik)</p><table class="yh"><thead><tr><th>Saat</th><th>Yer</th><th>Rüzgar</th><th>Yağış</th></tr></thead><tbody>${hv}</tbody></table></div>` : ''}<p class="birim">Güzergah ana yollardan yaklaşık çizilir, navigasyon değildir.</p>`);
    hr.etiket(`${na} ile ${nb} arasındaki yol ve ilçe puanları.`);
  };
  const yerSec = (k, e) => { const i = yerBul(e.target.value); if (i < 0) { not = 'Bu adla il veya ilçe bulunamadı.'; ciz(); return; } if (i === (k === 'a' ? Y.b : Y.a)) { not = 'Nereden ve Nereye aynı olamaz.'; ciz(); return; } Y[k] = i; Y['t' + k] = ILLER.find((c) => kc(c[0]) === kc(e.target.value))?.[0] || null; e.target.value = Y['t' + k] || ad(i); yolBul(); };
  oneriBagla($('#ya')); oneriBagla($('#yb')); $('#ya').onchange = (e) => yerSec('a', e); $('#yb').onchange = (e) => yerSec('b', e); for (const k of ['#ya', '#yb']) { $(k).onfocus = (e) => e.target.select(); $(k).onblur = () => ciz(); }
  $('#ters').onclick = () => { [Y.a, Y.b, Y.ta, Y.tb] = [Y.b, Y.a, Y.tb, Y.ta]; yolBul(); }; $('#tr').onclick = (e) => { try { e.target.showPicker(); } catch { /* tarayıcı kendi açar */ } }; $('#tr').onchange = (e) => { const t = e.target.value; if (t && t >= bugun && t <= gunEkle(bugun, 365)) { Y.tarih = t; ciz(); yilGerek(); } else ciz(); };
  $('#cs').addEventListener('input', (e) => { Y.saat = +e.target.value; yaz($('#cy'), ss(Y.saat)); clearTimeout(sayac); sayac = setTimeout(() => { if (hr.canli) { ciz(); yilGerek(); } }, 120); });
  $('#yk').onclick = () => hr.yakin(1.6); $('#uz').onclick = () => hr.yakin(1 / 1.6); akisBagla(hr);
  dinle(ekran.firstElementChild, (a, d) => { if (a === 'gun') Y.tarih = d; else if (a === 'cikis') Y.saat = +d; ciz(); yilGerek(); });
  simdikiYenile = git; kapat = () => { clearTimeout(sayac); hr.kapat(); }; ciz(); yolBul().then(yilGerek);
}

/* ---------- Takvim ---------- */
function takvim() {
  let m = buAy();
  ekran.innerHTML = `<div class="sayfa genis"><h1>Yıllık polen takvimi</h1><section class="kart yt2" id="yk2"></section><h2>Hangi ay, hangi polen?</h2><div class="aylar" id="ay" role="group" aria-label="Ay seç"></div><section id="oz"></section><ul class="kart tk" id="tk"></ul><p class="sub kucuk">Koyu renk en yoğun dönem. Bitkiye dokununca türlerini görürsün. Bölgene göre birkaç hafta erken veya geç olabilir.</p></div>`;
  const sira = [...A.bitkiler.map(bitki), ...BITKILER.filter((b) => !A.bitkiler.includes(b.id))];
  $('#tk').innerHTML = `<li class="eks" aria-hidden="true"><span style="width:34px"></span><span class="ad" style="font-weight:400;font-size:12px">Bitki</span><span class="cub">${AY.map((a) => `<span>${a[0]}</span>`).join('')}</span></li>` + sira.map((b) => { const p = ([x, y], c) => (x <= y ? [[x, y]] : [[x, 12], [1, y]]).map(([q, r]) => `<i class="${c}" style="left:${((q - 1) / 12) * 100}%;width:${((r - q + 1) / 12) * 100}%"></i>`).join('');
    return `<li data-id="${b.id}"><details><summary>${bitkiCiz(b.cizim, 34)}<span class="ad">${kisa(b)}</span><span class="cub" aria-hidden="true">${p(b.ay, '')}${b.tepe ? p(b.tepe, 't') : ''}<b></b></span></summary><p><strong>${mevsimYazi(b).replace(/^./, (h) => h.toLocaleUpperCase('tr'))}.</strong> ${b.tur.map((x) => `${x} <i class="lat" lang="la">${latince(x)}</i>`).join(', ')}.${b.id === 'kavak' ? ' Havada uçuşan pamukçuk polen değildir.' : ''}</p>${dugme('goster:' + b.id, null, 'Haritada göster', 'duz')}</details></li>`; }).join('');
  const ciz = () => {
    yaz($('#ay'), AY.map((a, i) => dugme('ay:' + i, i === m, a[0], '', `aria-label="${a}"`)).join(''));
    const v = aktif(m), s = siradaki(m), benim = v.filter((b) => A.bitkiler.includes(b.id));
    const yazi = benim.length ? `Senin bitkilerinden ${ve(benim.map(kisa))} polen saçıyor.` : v.length ? `${A.bitkiler.length ? 'Senin bitkilerin sakin. Mevsimde olan: ' : 'Mevsimde olan: '}${ve([...v.slice(0, 4).map(kisa), ...(v.length > 4 ? [v.length - 4 + ' bitki daha'] : [])])}.` : 'Sakin bir ay, rahat nefes al.';
    yaz($('#oz'), `<div class="kart yan" style="border-left:5px solid #F0BE2E"><div role="status"><h2>${AY[m]}</h2><p>${yazi}${v.length < 3 && s ? ` Sırada ${kk(AY[s.ay])} ayında ${ve(s.bitkiler.slice(0, 3).map((b) => kk(kisa(b))))} var.` : ''}</p></div></div>`);
    for (const li of $('#tk').children) { if (!li.dataset.id) continue; li.className = arada(bitki(li.dataset.id).ay, m) ? 'var' : ''; $('b', li).style.left = ((m + 0.5) / 12) * 100 + '%'; }
  };
  dinle($('#ay'), (_, d) => { m = +d; ciz(); });
  dinle($('#tk'), (_, d) => { H.k = d; H.ay = m; H.mod = 'ay'; H.elle = true; location.hash = '#harita'; }); ciz(); ilceTakvimi($('#yk2'));
}
/** Seçili ilçede bütün bitki gruplarının 2026 boyunca haftalık uçuşu: her satır bir bitki, her göze bir hafta. */
function ilceTakvimi(el) {
  let canli = true; kapat = () => { canli = false; }; simdikiYenile = () => canli && ciz();
  let v = null, vil = '', hata = false, sec = null; const g1 = (w) => new Date(Date.UTC(2026, 0, 1 + w * 7)), gun = (d) => `${d.getUTCDate()} ${AY[d.getUTCMonth()]}`;
  const ciz = () => {
    if (!HS.gun) return yaz(el, `<p role="status">${V.bekle ? 'Takvim geliyor...' : 'Takvim gelmedi. İnternet bağlantına bak.'}</p>`);
    const h = HS.gun, n = ilceNo(), y = h.yer[n]; if (vil !== y[1]) { vil = y[1]; v = null; hata = false; sec = null; ilAl(vil).then((x) => { if (canli && vil === h.yer[ilceNo()][1]) { v = x; ciz(); } }, () => { if (canli) { hata = true; ciz(); } }); }
    const iller = [...new Set(h.yer.map((c) => c[1]))].sort((a, b) => a.localeCompare(b, 'tr')), bas = `<h2>${y[0]}, ${y[1]}</h2><p class="kucuk">32 bitki grubu, 2026'da hafta hafta. Satıra dokun, o haftayı oku.</p><div class="sec"><select id="ti" aria-label="İl seç">${iller.map((a) => `<option${a === y[1] ? ' selected' : ''}>${a}</option>`).join('')}</select><select id="tc" aria-label="İlçe seç">${h.yer.map((c, i) => [c, i]).filter(([c]) => c[1] === y[1]).sort((a, b) => a[0][0].localeCompare(b[0][0], 'tr')).map(([c, i]) => `<option value="${i}"${i === n ? ' selected' : ''}>${c[0]}</option>`).join('')}</select></div>`;
    if (!v) return yaz(el, bas + (hata ? `<p role="status">Takvim inmedi. İnternet bağlantına bak.</p>${dugme('tyine', null, 'Yeniden dene', 'ikinci')}` : '<p role="status">Takvim geliyor...</p>'));
    const tepe = (a) => a.reduce((e, x, i) => (x !== null && x > (a[e] ?? -1) ? i : e), 0), L = v.bitkiler.map((id) => { const a = v.hafta(n, id), t = tepe(a); return { id, a, t, en: a[t] }; });
    const var_ = L.filter((x) => x.en !== null && x.en >= 1).sort((a, b) => a.t - b.t || b.en - a.en), az = L.filter((x) => x.en !== null && x.en < 1), yok = L.filter((x) => x.en === null), P = { id: 'puan', a: v.hafta(n, 'puan') }; P.t = tepe(P.a);
    const tr = (x) => (x === null ? '#DDE3E6' : `rgb(${takvimRengi(x).slice(0, 3).map(Math.round)})`), renk = (a) => { const o = []; let s = 0; for (let w = 1; w <= 52; w++) { const c = tr(a[s]); if (w === 52 || tr(a[w]) !== c) { o.push(`${c} ${(s / 0.52).toFixed(2)}% ${(w / 0.52).toFixed(2)}%`); s = w; } } return `linear-gradient(90deg,${o.join()})`; };
    sec ||= { id: 'puan', w: P.t }; const ad = (id) => (id === 'puan' ? 'Genel puan' : adi(id)), satir = (x, c = '') => `<div class="${c}" data-b="${x.id}"${sec.id === x.id ? ' data-sec' : ''}><span class="iad${x.id !== 'puan' && x.en === null ? ' yok' : ''}">${ad(x.id)}${ZAYIF.includes(x.id) ? '*' : ''}</span><u style="background:${renk(x.a)}"></u></div>`;
    const s = sec.id === 'puan' ? P : L.find((x) => x.id === sec.id), d = s.a[sec.w], kn = sec.id === 'puan' ? 0 : h.kanit[sec.id]?.[n], son = new Date(+g1(sec.w) + 6 * 864e5), dy = (Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 1)) / 864e5 / 364;
    yaz(el, `${bas}<div class="isib" role="status">${sec.id === 'puan' ? '' : `<i class="lat" lang="la">${latince(sec.id)}</i><br>`}<strong>${ad(sec.id)}, ${gun(g1(sec.w))} - ${gun(son)}: ${d === null ? 'bilinmiyor' : `${d}/100, ${['düşük', 'orta', 'yüksek', 'çok yüksek'][GH.sinif(h, d)]}`}</strong><br><span class="kucuk">${d === null ? 'Bu bitkinin ilçede kaydını bulamadık. Yok demek değildir.' : `En yoğun haftası ${gun(g1(s.t))}, ${s.a[s.t]}/100.${KANIT[kn] ? ` Kaynak: ${KANIT[kn]}.` : ''}`}</span></div>
    <div class="isi" id="is"><div class="bas" aria-hidden="true"><span></span><u>${AY.map((a) => `<b>${a.slice(0, 1)}</b>`).join('')}</u></div>${satir(P, 'gnl')}${var_.map((x) => satir(x)).join('')}${az.map((x) => satir(x)).join('')}${yok.map((x) => satir(x)).join('')}<i id="bgn"></i><i id="scz" style="background:#B23A12"></i></div>
    <div class="lej lejk">${takvimRengi.serit('Haftalık ortalama (0-100)', [0, 2, 8, 20, 50, 100])}Gri: ilçede olup olmadığı bilinmiyor</div>${d === null ? '' : dugme('tharita', null, `${ad(sec.id)} haritasını aç, ${gun(g1(sec.w))}`, 'ikinci')}
    <p class="birim">Siyah çizgi bugün, kırmızı çizgi seçtiğin hafta. 2026'nın gerçek havasıyla hesaplandı, ölçüm değildir; her yıl biraz kayar. * Zayıf tahmin.</p>`);
    const yer = () => { const k = $('#is'), u = k?.querySelector('.gnl u'); if (!u) return; const a = u.offsetLeft, w = u.offsetWidth; $('#bgn').style.left = a + Math.min(1, dy) * w + 'px'; $('#scz').style.left = a + ((sec.w + 0.5) / 52) * w + 'px'; }; yer();
  };
  el.addEventListener('change', (e) => { if (e.target.id === 'tc') A.ilce = +e.target.value; else if (e.target.id === 'ti') { A.ilce = null; const i = ILLER.findIndex((c) => c[0] === e.target.value); if (i >= 0) A.il = i; A.ilce = ilceNo(); } ayarYaz(); ciz(); });
  el.addEventListener('click', (e) => { const f = e.target.closest('[data-f]')?.dataset.f; if (f === 'tyine') { vil = ''; return ciz(); } if (f === 'tharita') { N.k = sec.id; N.gor = 'uc'; N.mod = 'yil'; N.gun = Math.min(362, sec.w * 7 + 3); N.ilk = false; N.ilce = ilceNo(); location.hash = '#nerede'; return; }
    const b = e.target.closest('[data-b]'); if (!b) return; const r = b.querySelector('u').getBoundingClientRect(), x = L_(b.dataset.b); sec = { id: b.dataset.b, w: e.clientX >= r.left ? Math.min(51, Math.floor(((e.clientX - r.left) / r.width) * 52)) : x }; ciz(); });
  const L_ = (id) => { const a = v.hafta(ilceNo(), id); return a.reduce((e, x, i) => (x !== null && x > (a[e] ?? -1) ? i : e), 0); };
  addEventListener('resize', ciz2); function ciz2() { if (!canli) return removeEventListener('resize', ciz2); el._h = null; ciz(); }
  ciz();
}

/* ---------- Günlüğüm ---------- */
function gunluk() {
  const gun = () => sonGunler(Date.now(), 14); let tarih = yerel(Date.now()).anahtar, k, not = '', sil = false;
  const bos = () => ({ y: null, s: [0, 0, 0, 0], i: false }), ac = (t) => { tarih = t; k = structuredClone(D.gunler()[t] || bos()); }; ac(tarih);
  ekran.innerHTML = '<div class="sayfa" id="g"></div>';
  const yuz = (y, s) => papatyaHali(y, s);
  const ciz = () => {
    const G = D.gunler(), bugun = yerel(Date.now()).anahtar, z = gun().find((x) => x.anahtar === tarih) || yerel(Date.now()), dolu = Object.keys(G).length, nefes = k.s[2] > 0;
    yaz($('#g'), `<h1>${tarih === bugun ? 'Bugün nasılsın?' : z.tarih + ' nasıldın?'}</h1><div class="yuzler" role="group" aria-label="Genel durum">${HAL.map((h, i) => dugme('y:' + i, k.y === i, yuz(i, 82) + h)).join('')}</div>
    <section class="kart" style="padding-block:6px">${BOLUM.map((b, i) => `<div class="bol" role="group" aria-label="${b}"><span>${simge(i, 28, 2)}${b}</span>${DERECE.map((d, j) => dugme(`s:${i}:${j}`, k.s[i] === j, d, '', `data-d="${j}" aria-label="${b}: ${d}"`)).join('')}</div>`).join('')}</section>
    ${dugme('i', k.i, HAP + (k.i ? 'İlacımı aldım' : 'İlacımı aldım mı?'), 'ilac')}
    ${nefes ? '<section class="kart" style="background:#FFDCA8"><p>Nefes darlığın veya kuru öksürüğün varsa doktoruna danış. Nefes almak çok zorlaşırsa hemen <a href="tel:112" style="color:#14603A;font-weight:800">112</a>\'yi ara.</p></section>' : ''}
    ${dugme('kaydet', null, 'Günümü kaydet', 'buyuk')}<p role="status" id="nt" style="text-align:center;font-weight:700;">${not}</p>
    <section class="kart" style="display:flex;flex-direction:column;gap:10px"><h2>Son iki hafta</h2><div class="gunler">${gun().map((x) => { const g = G[x.anahtar]; return dugme('gun:' + x.anahtar, x.anahtar === tarih, `${g ? yuz(g.y ?? 0, 34) : '<span class="bos"></span>'}${x.gun}`, '', `aria-label="${x.tarih}, ${g ? HAL[g.y] || 'kayıt var' : 'kayıt yok'}"`); }).join('')}</div>
    ${dolu ? dugme('ozet', null, 'Doktorum için özet al', 'ikinci') : ''}<p class="sub kucuk">Kayıtlar yalnızca bu telefonda kalır. Uygulamayı veya tarayıcı verisini silersen günlük de silinir.</p>
    ${dolu ? (sil ? `<div style="display:flex;flex-direction:column;gap:8px"><strong>${dolu} günün kaydı ve seçimlerin silinsin mi? Geri alınamaz.</strong><div style="display:flex;gap:8px">${dugme('vazgec', null, 'Vazgeç', 'ikinci')}${dugme('silevet', null, 'Evet, sil', 'ikinci', 'style="border-color:#B23A12;color:#9A2F0D"')}</div></div>` : dugme('sil', null, 'Bütün kayıtlarımı sil', 'duz')) : ''}</section>`);
  };
  const nt = (s) => { not = s; ciz(); };
  dinle($('#g'), async (a, d) => {
    if (a !== 'sil') sil = false;
    if (a === 'y') { k.y = +d; nt(''); } else if (a === 's') { const [i, j] = d.split(':'); k.s[+i] = +j; nt(''); } else if (a === 'i') { k.i = !k.i; nt(''); }
    else if (a === 'gun') { ac(d); not = ''; ciz(); scrollTo(0, 0); } else if (a === 'sil') { sil = true; ciz(); } else if (a === 'vazgec') ciz();
    else if (a === 'silevet') { const ok = D.hepsiniSil(); if (ok) { A.bitkiler = []; H.k = null; ac(tarih); D.ayarYaz({ tanisti: true, il: A.il }); } nt(ok ? 'Bütün kayıtların silindi.' : 'Silinemedi. Tarayıcı ayarlarından site verisini silebilirsin.'); }
    else if (a === 'kaydet') {
      if (k.y === null) return nt('Önce yukarıdan nasıl olduğunu seç.');
      const t = V.gercek; if (t && !durum(t, Date.now()).bitti && tarih === yerel(Date.now()).anahtar) { const i = ILLER[A.il], s = Math.floor(durum(t, Date.now()).simdi); const l = TAHMINLI.filter((x) => !A.bitkiler.length || A.bitkiler.includes(x)).map((x) => [x, polen(t, x, i[1], i[2], s)]).filter((x) => x[1] >= 0.5); k.p = i[0] + (l.length ? ' ' + l.map(([x, v]) => kk(kisa(bitki(x))) + ' ' + kk(seviyeAdi(x, v))).join(', ') : ' neredeyse yok'); }
      nt(D.gunYaz(tarih, k) ? (k.y === 0 ? 'Kaydettim. Hep böyle olsun!' : 'Kaydettim. Geçmiş olsun!') : 'Kaydedemedim. Tarayıcın kayıt tutmaya izin vermiyor, özel sekmede olabilirsin.');
    } else if (a === 'ozet') {
      const y = ozet(D.gunler()), C = globalThis.Capacitor;
      if (C?.isNativePlatform?.()) { try { await C.nativePromise('Share', 'share', { title: 'Polen günlüğüm', text: y }); } catch { /* vazgeçti */ } return; } // APK'da dosya indirilemez, paylaşma penceresi açılır
      const dosya = new File([y], 'polen-gunlugum.txt', { type: 'text/plain' });
      try { if (navigator.canShare?.({ files: [dosya] })) { await navigator.share({ files: [dosya] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
      const u = URL.createObjectURL(dosya), l = document.createElement('a'); l.href = u; l.download = dosya.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); nt('Özet telefonuna indirildi.');
    }
  });
  ciz();
}

/* ---------- Korunma ---------- */
const IPUCU = {
  Evde: ['home', [['Camı doğru saatte aç', 'Şehirde sabah, kırsalda akşam.'], ['Saçını akşam yıka', 'Polen yastığına taşınmasın.'], ['Kıyafetini dışarıda bırak', 'Yatak odasında soyunma.'], ['Çamaşırı içeride kurut', 'Balkondaki çamaşır polen toplar.']]],
  Dışarıda: ['walk', [['Yağmurdan sonra çık', 'Yağmur havayı temizler. Fırtınanın ilk anında içeride kal.'], ['Güneş gözlüğü tak', 'Gözüne daha az polen gelir.'], ['Sporun saatini seç', 'Şehirde sabah, kırsalda akşam.'], ['Çiçekli çayırdan uzak dur', 'Tarla kenarından da.']]],
  Yolda: ['car', [['Camları kapalı tut', 'Polen içeri dolmasın.'], ['Polen filtresini değiştir', 'Bakımı düzenli yapılmalı.'], ['Yol boyunca polene bak', 'En rahat çıkış saatini <a href="#yol">Yol sayfasında</a> gör.']]],
  Tatilde: ['sun', [['Deniz veya yüksek dağ', 'Buralarda polen çoğu zaman daha azdır.'], ['Önce haritaya bak', 'Zeytinlik kıyılarda mayıs ve haziranda polen çok olabilir.']]],
};
let yer = 'Evde';
function korunma() {
  ekran.innerHTML = `<div class="sayfa" style="gap:14px"><div style="display:flex;align-items:center;justify-content:space-between"><h1>Küçük önlem, rahat gün</h1></div><div class="kcz" id="kz"></div><div class="yer" id="yr" role="group" aria-label="Neredesin?"></div><ul class="ipucu" id="ip"></ul><p class="kart" style="background:#DDF3C8">${KARDES}</p>
  <section class="kart" style="background:#FFDCA8"><h2 style="font-size:18px">Ne zaman doktora?</h2><p>Nefes darlığı veya kuru öksürük varsa bekleme, doktora görün.</p></section>
  <a class="ikinci" href="#alerjenlerim" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Bitkilerimi değiştir</a>
  <p class="sub kucuk">Kaynak: <a href="https://www.apotheken-umschau.de/krankheiten-symptome/allergien/heuschnupfen-allergischer-schnupfen-736707.html" target="_blank" rel="noopener">Apotheken Umschau</a>. Kendi sözlerimizle özetlendi, doktor tavsiyesi yerine geçmez. <a href="#hakkinda">Uygulama hakkında</a></p></div>`;
  const ciz = () => { yaz($('#yr'), Object.entries(IPUCU).map(([a, [s]]) => dugme('yer:' + a, a === yer, simge(s, 28) + a)).join('')); yaz($('#kz'), korunmaCiz(yer)); yaz($('#ip'), IPUCU[yer][1].map(([a, b]) => `<li class="yan">${TIK}<div><strong class="b">${a}</strong><span class="sub">${b}</span></div></li>`).join('')); };
  dinle($('#yr'), (_, d) => { yer = d; ciz(); }); ciz();
}

/* ---------- Hakkında ---------- */
function hakkinda() {
  const y = V.gercek ? yerel(V.gercek.kosu) : null, yil = y ? y.yil : new Date().getFullYear();
  ekran.innerHTML = `<div class="sayfa metin"><a href="#korunma" style="display:inline-flex;align-items:center;gap:6px;min-height:44px;font-weight:800">${simge('back', 22)}Geri</a><h1>Uygulama hakkında</h1><section class="kart">
  <p>Bu uygulama ücretsizdir. Reklam, üyelik ve ticari amaç yoktur.</p>
  <h2>Deneme sürümü</h2><p>Düşük, orta ve yüksek sınırları ABD Ulusal Alerji Bürosu (NAB) ölçeğinden alındı: ağaçta 15, 90 ve 1500, çayırda 5, 20 ve 200, yabani otta 10, 50 ve 500 tane/m³. Bu sınırları Türkiye için bir alerji uzmanı henüz onaylamadı. Tahmin bir bilgisayar modelinden gelir, ölçüm değildir. Türkiye'deki isabeti henüz ölçümlerle karşılaştırılmadı.</p>
  <h2>Günlük puan nasıl hesaplanıyor?</h2><p>İlçedeki bitkiler, o günlerde açıp açmadıkları ve günün havası bir araya gelir. Kuru ve rüzgarlı gün puanı yükseltir, yağmur ve kar düşürür. Yağmurdan sonraki ilk kuru, rüzgarlı günde puan yeniden artabilir. Puan 0-100 arasıdır, havadaki tane sayısı değildir.</p><p>"Bölge tahmini" yazan bitkinin o ilçede kaydı yoktur, payı bölgesinden hesaplanır. Çayır ve zeytinde sonuç Avrupa modeliyle iyi uyuştu; huş, kızılağaç, pelin ve ambrosiada zayıf kaldı. Gerçek günlük polen sayımıyla henüz sınanmadı. Ege Üniversitesi'nin 23-29 Mart 2026 İzmir bülteniyle karşılaştırınca servi, ısırgan ve çayırda hesabımız düşük kaldı.</p><p>"Nereden geldi?" bölümü puanı parçalarına ayırır. Aynı hesap rüzgar, yağmur ve sıcaklık ile nem uygun sayılarak yeniden yapılır, aradaki fark o havanın payıdır.</p><h2>Sağlık</h2><p>Uygulama teşhis koymaz ve ilaç önermez. Kararını doktorunla ver.</p>
  <h2>Gizlilik</h2><p>Bitki seçimin, şehrin ve günlüğün yalnızca bu telefonda durur, bize gönderilmez. Konumuna yalnızca sen istersen bakılır, kaydedilmez.</p>
  <h2>Kaynaklar</h2><ul><li>Polen sınırları: <a href="https://pollenandmold.stlouisco.com/html/PollenLevels.html" rel="noopener">NAB ölçeği, St. Louis County</a>.</li><li>Polen: Copernicus Atmosphere Monitoring Service verisi kullanılarak üretilmiştir (${yil}). Avrupa Komisyonu ve ECMWF, bu verinin kullanımından sorumlu değildir.</li><li>Rüzgar ve yağış: ECMWF açık verisi, işlenmiştir (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).</li><li>Verinin sunumu: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> açık arşivi.</li><li>Polen ayları: Türkiye'deki polen ölçümleri, başta <a href="https://www.aai.org.tr/uploads/pdf_91.pdf" target="_blank" rel="noopener">Bıçakçı ve ark. 2019</a>.</li><li>Aylık harita: beş bölgedeki 54 istasyonun yıllık polen payları (<a href="https://www.aai.org.tr/uploads/pdf_91.pdf" target="_blank" rel="noopener">Bıçakçı ve Tosunoğlu 2019, Tablo I</a>) ve polen ayları. İllerin bölgelere dağılımı yaklaşıktır.</li><li>Elma, ıhlamur, okaliptüs, sedir ve funda illeri: Arıcılık Araştırma Enstitüsü, İl-İlçe Ballı ve Polenli Bitkiler kitapçığı.</li><li>İlçe hesabı: Bıçakçı ve ark. bölge payları, Türkiye Fenoloji Atlası (MGM), İl-İlçe Ballı ve Polenli Bitkiler kitapçığı, <a href="https://doi.org/10.15468/dl.kbnnz3" target="_blank" rel="noopener">GBIF bitki kayıtları</a>, ESA WorldCover 2021, Copernicus ERA5 ve ECMWF hava verisi, 19 şehrin yayımlanmış polen sayımları (dönemler için; liste <a href="https://github.com/metamorphosis01/polen-haritasi/blob/main/data/hesap/README.md" target="_blank" rel="noopener">yöntem notunda</a>).</li><li>Bitkilerin bulunduğu coğrafi bölümler: Bizimbitkiler (2013), <a href="http://www.bizimbitkiler.org.tr" target="_blank" rel="noopener">http://www.bizimbitkiler.org.tr</a>, er. tar. 24.12.2026.</li><li>İlçe sınırları: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap katkıcıları</a> (ODbL).</li><li>İl ve ülke sınırları, ana yollar: Natural Earth (kamu malı). Yazı tipi: IBM Plex Sans (SIL OFL).</li></ul>
  ${y ? `<p class="sub kucuk" style="margin-top:10px">Son tahmin: ${y.tarih} ${y.yil}</p>` : ''}</section></div>`;
}

/* ---------- Gezinme ---------- */
const EKRAN = { karsilama: ['Karşılama', karsilama, 0], alerjenlerim: ['Bitkilerim', alerjenlerim, 0], harita: ['Bugün', haritaEkrani, 'map'], nerede: ['Nerede', neredeEkrani, 'ruz'], yol: ['Yol', yolEkrani, 'road'], takvim: ['Takvim', takvim, 'cal'], gunluk: ['Günlüğüm', gunluk, 'heart'], korunma: ['Korunma', korunma, 'umb'], hakkinda: ['Hakkında', hakkinda, 0] };
let ilk = true;
function git() {
  let a = location.hash.slice(1); if (!EKRAN[a]) a = 'karsilama';
  if (!A.tanisti && !['karsilama', 'alerjenlerim', 'hakkinda'].includes(a)) a = 'karsilama';
  kapat?.(); kapat = null; simdikiYenile = () => {};
  const menusuz = a === 'karsilama' || (a === 'alerjenlerim' && !A.tanisti); document.body.classList.toggle('menusuz', menusuz); menu.hidden = menusuz;
  menu.innerHTML = Object.entries(EKRAN).filter(([, e]) => e[2]).map(([k, [ad, , s]]) => `<a href="#${k}"${k === a ? ' aria-current="page"' : ''}>${simge(s)}<span>${ad}</span></a>`).join('');
  document.title = EKRAN[a][0] + ' | Polen'; EKRAN[a][1](); scrollTo(0, 0); if (!ilk) ekran.focus({ preventScroll: true }); ilk = false;
}
addEventListener('hashchange', git);
git(); yukle();
// Uygulama açık kalırsa veya geri dönülürse güncel saate geç, veriyi tazele.
let sonBakis = Date.now();
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - sonBakis > 30 * 60e3) { sonBakis = Date.now(); yukle(); } });
if (!globalThis.Capacitor?.isNativePlatform?.() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
