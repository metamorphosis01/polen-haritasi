import { indir, polen, yel, durum, yerel, ss, rahatSaat, AY, SAAT } from './veri.js';
import { ESIK, KART, SOZ, seviye, seviyeAdi, basamak, olcek } from './seviye.js';
import { BITKILER, TAHMINLI, bitki } from './bitkiler.js';
import { aktif, arada, siradaki, mevsimYazi, ve, kk } from './mevsim.js';
import { YOLLAR, guzergah, yolPoleni, oneri } from './yol.js';
import { depo, sonGunler, ozet, BOLUM, DERECE, HAL } from './gunluk.js';
import { ILLER } from './iller.js';
import { BOLGE, ilBolge, yogun, havada, dolgu, kat, BASAMAK, BASAMAK_HEPSI } from './bolge.js';
import { Harita } from './harita.js';
import { bitkiCiz, simge, papatya, HAP, TIK } from './cizim.js';

let bellek = null; try { bellek = window.localStorage; } catch { /* kapalı olabilir */ }
const D = depo(bellek || { getItem() { throw 0; }, setItem() { throw 0; }, removeItem() { throw 0; } });
const ekran = document.getElementById('ekran'), menu = document.getElementById('menu');
const ay0 = D.ayar();
const A = { il: Number.isInteger(ay0.il) && ILLER[ay0.il] ? ay0.il : 33, bitkiler: Array.isArray(ay0.bitkiler) ? ay0.bitkiler.filter(bitki) : [], tanisti: ay0.tanisti === true };
const ayarYaz = () => D.ayarYaz(A);
const V = { gercek: null, ornek: null, hata: false, bekle: true, mod: 'gercek' }; // yüklenen tahminler
const T = () => (V.mod === 'ornek' ? V.ornek : V.gercek);
/** Tahminin başından bu yana saat; örnekte sabah 09:00. */
const simdi = () => (V.mod === 'ornek' ? 9 : V.gercek ? Math.max(0, Math.min(V.gercek.saatler, Math.floor(durum(V.gercek, Date.now()).simdi))) : 0);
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

async function ornekAc() { if (!V.ornek) V.ornek = await indir('data/ornek.json'); V.mod = 'ornek'; }

async function yukle() {
  V.bekle = true; V.hata = false;
  try { V.gercek = await indir('data/tahmin.json'); } catch { V.hata = !V.gercek; }
  V.bekle = false; if (V.mod === 'gercek') simdikiYenile();
}
let kapat = null, simdikiYenile = () => {};

/* ---------- Karşılama ---------- */
function karsilama() {
  const m = (c, b, s) => `<li class="yan">${bitkiCiz(c, 46)}<div><strong class="b">${b}</strong><span class="sub">${s}</span></div></li>`;
  ekran.innerHTML = `<div class="sayfa karsila"><svg class="tepe" viewBox="0 0 390 190" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70C70 20 150 20 220 62S340 84 390 40V190H0z" fill="#CBEBB4"/><path d="M0 110C90 70 180 120 260 100S350 74 390 92V190H0z" fill="#A9DB8E"/></svg>
  ${papatya(150)}<h1>Bahar sana da<br>iyi gelsin</h1><p class="sub">Türkiye'nin polenini her gün gösterir. Ücretsizdir, üyelik istemez.</p>
  <ul>${m('cayir', 'Günün polenini bil', 'Polen her gün değişir. Planını ona göre yaparsın.')}${m('zeytin', 'Küçük önlem, rahat gün', 'Cam ne zaman açılır, yürüyüşe ne zaman çıkılır, söyleriz.')}${m('servi', 'Erken fark et', 'Tedavi edilmeyen polen alerjisi astıma dönebilir. Notlarını doktoruna göster.')}</ul>
  <a class="buyuk" href="#alerjenlerim">Başlayalım ${simge('arr')}</a></div>`;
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
const H = { k: null, saat: null, ay: null, oyna: false };
const aylik = () => !TAHMINLI.includes(H.k) || !kul(); // günlük tahmini olmayanlar ve "hepsi" ay ay gösterilir
/** Hepsi, seçilenler, günlük tahmini olanlar, sonra bölgede o ay çok olanlar. */
const haritaBitkileri = () => ['hepsi', ...new Set([...A.bitkiler, ...havada(A.il, H.ay ?? buAy()).map((b) => b.id), ...TAHMINLI, ...BITKILER.map((b) => b.id)])];
function enCok(ids) { const t = T(), i = ILLER[A.il]; let en = ids[0], o = -1; if (!kul()) return en; for (const k of ids) { const v = polen(t, k, i[1], i[2], simdi()) / ESIK[k][1]; if (v > o + 1e-9) { o = v; en = k; } } return en; }
/** Bugün gerçekten uçan tahminli bitki varsa o, yoksa bütün bitkiler. */
const varsayilan = () => { if (!kul()) return 'hepsi'; const s = A.bitkiler.filter((x) => TAHMINLI.includes(x)), k = enCok(s.length ? s : TAHMINLI), i = ILLER[A.il]; return polen(T(), k, i[1], i[2], simdi()) >= 1 ? k : 'hepsi'; };
function haritaEkrani() {
  const sirali = ILLER.map((c, i) => [c[0], i]).sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  ekran.innerHTML = `<div class="h-ekran"><div id="bant" style="display:contents"></div>
  <header class="h-ust"><label>${simge('map', 28)}<select id="il" aria-label="Şehir seç"><option value="gps">Konumumu bul</option>${sirali.map(([a, i]) => `<option value="${i}">${a}</option>`).join('')}</select></label><div class="h-tarih" id="tarih"></div></header>
  <div class="h-harita" id="hr"><div class="h-cip serit" id="cip" role="group" aria-label="Bitki seç"></div><div class="h-dug"><button type="button" class="yuv" id="yk" aria-label="Yakınlaş">${simge('plus')}</button><button type="button" class="yuv" id="uz" aria-label="Uzaklaş">${simge('minus')}</button></div>
  <div class="lej" id="lej"></div></div>
  <div class="h-zaman" id="zm"><button type="button" class="oynat" id="oy"></button><input type="range" id="kay" min="0" max="96" step="1"><output id="sa" for="kay"></output></div>
  <section class="h-panel" id="pn"></section></div>`;
  if (!H.k || !haritaBitkileri().includes(H.k)) H.k = varsayilan(); if (H.saat === null) H.saat = simdi(); if (H.ay === null) H.ay = buAy();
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
    yaz($('#pn'), `<div class="durum" style="background:${KART[l]}"><div class="yan">${papatya(96, { gozluk: l > 0, maske: l > 1 })}<div><p style="font-weight:700">${kisa(b)} poleni</p><h1>${ad}</h1><p>${SOZ[l]}</p></div></div>${alan}${uyari}${alt(gunMax < 0.5)}${gpsNot ? `<p role="status" class="kucuk">${gpsNot}</p>` : ''}</div>`);
  };
  /** Ay ay görünüm: bölgenin yıllık polen payı ve bitkinin mevsimi. Günlük tahmin değildir. */
  const aylikCiz = (b, i, ok) => {
    const bol = BOLGE[ilBolge[A.il]], m = H.ay, oku = (x) => '%' + (x < 1 ? 1 : Math.round(x)); let h;
    kay.max = 11; kay.value = m; kay.setAttribute('aria-label', 'Ay'); kay.setAttribute('aria-valuetext', AY[m]); $('#oy').setAttribute('aria-label', H.oyna ? 'Durdur' : 'Ayları oynat');
    yaz($('#tarih'), `<strong>${AY[m]}</strong><br>${m === buAy() ? 'Bu ay' : 'Aylık'}`); yaz($('#sa'), `${AY[m]}<small>${m === buAy() ? 'Bu ay' : 'Aylık'}</small>`);
    if (!b) {
      const l = havada(A.il, m), en = l.slice(0, 6); h = `<div class="yan">${papatya(60, { gozluk: l.length && yogun(l[0], A.il, m) > 3, maske: false })}<div><p style="font-weight:700">${AY[m]}, ${i[0]} çevresi</p><h1 style="font-size:23px">${l.length ? 'En çok ' + kk(kisa(l[0])) : 'Hava sakin'}</h1><p>${l.length ? `${l.length} bitki polen saçıyor.` : 'Bu ay belirgin polen beklenmiyor.'}</p></div></div>
      ${en.length ? `<p class="birim">${bol} bölgesinde yıllık polendeki pay. Koyu çubuk: en yoğun dönemi. Günlük tahmin değildir.</p><div class="hava">${en.map((x) => { const p = x.pay[ilBolge[A.il]]; return dugme('bitki:' + x.id, null, `<span>${kisa(x)}</span><em>%${p.toFixed(1).replace('.', ',')}</em><u><i class="${kat(x, m) === 1 ? 't' : ''}" style="width:${Math.max(1, (p / 46) * 100)}%"></i></u>`); }).join('')}</div>` : ''}`;
    } else {
      const v = arada(b.ay, m), tp = b.tepe && arada(b.tepe, m), p = b.pay?.[ilBolge[A.il]], var_ = b.iller?.split(',').includes(i[0]);
      h = `<div class="yan">${papatya(84, { gozluk: v, maske: tp && p > 10 })}<div><p style="font-weight:700">${kisa(b)} poleni, ${kk(AY[m])}</p><h1 style="font-size:24px">${tp ? 'En yoğun dönemi' : v ? 'Mevsimi' : 'Mevsimi değil'}</h1><p>${mevsimYazi(b).replace(/^./, (q) => q.toLocaleUpperCase('tr'))}</p></div></div>
      <div class="iki"><div>${b.pay ? bol + ' bölgesinin yıllık poleninde payı' : i[0]}<strong>${b.pay ? (p < 0.1 ? 'Yok denecek kadar az' : oku(p)) : var_ ? 'Arıcılık kitapçığında var' : 'Kitapçıkta geçmiyor'}</strong></div></div>`;
    }
    yaz($('#lej'), b && !b.pay ? 'Koyu iller: kitapçıkta geçen' : olcek('Göreli yoğunluk (yıllık pay, %)', b ? BASAMAK : BASAMAK_HEPSI, b ? [0, 3, 10, 30] : [0, 20, 40, 70]));
    const y = b ? 0 : havada(A.il, m).reduce((a, x) => a + yogun(x, A.il, m), 0) / 2.5, d = b ? yogun(b, A.il, m) : y;
    h_.etiket(`${AY[m]} ayında ${b ? kk(kisa(b)) + ' poleni' : 'bütün polenler'}, bölge bölge.`); h_.ciz();
    const eksik = ok ? '' : V.bekle ? '<p class="kucuk" role="status">Bugünün tahmini geliyor...</p>' : `<div role="status" class="kucuk"><strong>${V.gercek ? 'Tahmin eskidi.' : 'Tahmin gelmedi.'}</strong> ${V.gercek ? 'Son tahmin ' + yerel(V.gercek.kosu).tarih + ' gününden. Yanıltmamak için göstermiyoruz.' : 'İnternet bağlantına bak. Aylık harita, takvim ve günlük çalışıyor.'} ${dugme('yeniden', null, 'Yeniden dene', 'duz')}</div>`;
    yaz($('#pn'), `<div class="durum" style="background:${KART[d < 1 ? 0 : d < 10 ? 1 : 2]}">${h}${!b && h.includes('birim') ? '' : `<p class="kucuk">${b && !b.pay ? 'Boyalı iller arıcılık kitapçığından; öteki illerde de olabilir.' : 'Ölçümlere dayalı aylık görünüm. Günlük tahmin değildir.'}</p>`}${eksik}${ok && !b && m === buAy() && V.mod === 'gercek' && ![2, 3, 4, 5, 6, 7, 8].includes(buAy()) ? dugme('ornek', null, 'Haziranda günlük tahmini gör', 'ikinci') : ''}${gpsNot ? `<p role="status" class="kucuk">${gpsNot}</p>` : ''}</div>`);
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
    else if (a === 'ornek') { dur(); try { await ornekAc(); } catch { gpsNot = 'Örnek gün indirilemedi. İnternet bağlantına bak.'; return ciz(); } H.k = 'zeytin'; H.saat = simdi(); H.ay = 5; if (h_.canli) { if (![34, 8, 47, 6, 44, 9].includes(A.il)) h_.git(A.il); ciz(); } }
    else if (a === 'bugun') { dur(); V.mod = 'gercek'; H.k = varsayilan(); H.saat = simdi(); H.ay = buAy(); ciz(); }
  });
  simdikiYenile = () => { H.saat = simdi(); if (!H.elle) H.k = varsayilan(); ciz(); };
  kapat = () => { dur(); h_.kapat(); };
  ciz();
}

/* ---------- Yol ---------- */
const Y = { r: 0, ters: false, k: null, gun: 0, saat: null };
function yolEkrani() {
  ekran.innerHTML = `<div class="sayfa"><div id="bant"></div><h1>Yola çıkmadan<br>polenine bak</h1><div class="serit tasan" id="yl" role="group" aria-label="Güzergah seç"></div><div id="ic" style="display:contents"></div>
  <section class="kart" id="ck" style="padding-bottom:4px"><div class="serit" id="gn" role="group" aria-label="Gün seç"></div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px"><label for="cs" style="font-weight:700">Çıkış saatin</label><strong class="b" id="cy" style="font-size:24px"></strong></div><input type="range" id="cs" min="0" max="23" step="1"></section><div id="on" style="display:contents"></div></div>`;
  const ciz = () => {
    const t = T(), ok = kul(); yaz($('#bant'), bant()); $('#ck').hidden = !ok;
    yaz($('#yl'), YOLLAR.map((y, i) => dugme('yol:' + i, i === Y.r, guzergah(y, Y.ters).ad.join(' - '), 'cip yazi')).join(''));
    if (!ok) { yaz($('#ic'), `<section class="kart yan">${papatya(76, { uzgun: !V.bekle })}<p role="status">${V.bekle ? 'Tahmin geliyor...' : 'Güncel tahmin yok. İnternet bağlantına bakıp yeniden dene.'}</p></section>${V.bekle ? '' : dugme('yeniden', null, 'Yeniden dene', 'buyuk')}`); yaz($('#on'), ''); return; }
    const an = simdi(), enErken = V.mod === 'gercek' ? an : 0; if (Y.saat === null) Y.saat = Math.min(23, Math.max(8, (an % 24) + 1));
    let c = Y.gun * 24 + Y.saat; if (c < enErken) { c = enErken; Y.saat = c % 24; }
    const secili = TAHMINLI.filter((x) => A.bitkiler.includes(x)), ids = secili.length ? secili : TAHMINLI, y = guzergah(YOLLAR[Y.r], Y.ters);
    if (!ids.includes(Y.k)) Y.k = ids.reduce((a, k) => (yolPoleni(t, k, y, c).tepe.v / ESIK[k][1] > yolPoleni(t, a, y, c).tepe.v / ESIK[a][1] ? k : a), ids[0]);
    const r = yolPoleni(t, Y.k, y, c), e = ESIK[Y.k], b = [0, ...e, e[2] * 3];
    const yy = (v) => { let i = 0; while (i < 3 && v > b[i + 1]) i++; return Math.max(10, Math.min(155, 156 - 37 * (i + Math.min(1, (v - b[i]) / (b[i + 1] - b[i]))))); };
    const p = r.v.map((q) => [94 + q.x * 224, yy(q.v)]); let d = `M${p[0].map((z) => z.toFixed(1)).join(' ')}`; for (let i = 1; i < p.length; i++) { const m = (p[i - 1][0] + p[i][0]) / 2; d += `C${[m, p[i - 1][1], m, p[i][1], ...p[i]].map((z) => z.toFixed(1)).join(' ')}`; }
    const ti = r.v.indexOf(r.tepe), sa = (x) => ss(Math.round((x % 24) * 4) / 4), az = r.tepe.v < 0.5, tad = seviyeAdi(Y.k, r.tepe.v);
    yaz($('#ic'), `<section class="kart" style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong class="b" style="font-size:18px">${y.ad.join(' - ')}</strong>${dugme('ters', null, simge('swap', 20) + 'Ters yön', 'duz', 'style="display:flex;align-items:center;gap:4px;text-decoration:none"')}</div><div class="serit" role="group" aria-label="Bitki seç">${cipler(ids, Y.k)}</div>
    <p class="birim">${kisa(bitki(Y.k))} poleni, tane/m³ (basamaklı ölçek)</p><svg viewBox="0 0 330 196" role="img" aria-label="${y.ad.join(' ')} yolunda ${kk(kisa(bitki(Y.k)))} poleni. En yoğun yer ${r.tepe.yer}, seviye ${tad}" style="display:block;width:100%;max-width:520px"><rect x="94" y="8" width="224" height="37" fill="#FDEBE3"/><rect x="94" y="45" width="224" height="37" fill="#FEF3E2"/><rect x="94" y="82" width="224" height="37" fill="#FFFAE6"/><rect x="94" y="119" width="224" height="37" fill="#F3FAEC"/>${[0, .25, .5, .75, 1].map((q) => `<path d="M${94 + q * 224} 8V160" stroke="#17414A" stroke-opacity="${q ? .14 : .6}"/>`).join('')}<path d="M94 156H318" stroke="#17414A" stroke-opacity=".6"/><g font-size="11" fill="#456169"><text y="30">Çok yüksek</text><text y="67">Yüksek</text><text y="104">Orta</text><text y="141">Düşük</text><g text-anchor="end" font-size="10.5">${[0, ...e].map((q, j) => `<text x="89" y="${160 - j * 37}">${q}</text>`).join('')}</g></g><path d="${d}L318 156L94 156Z" fill="#1F7A4D" fill-opacity=".1"/><path d="${d}" fill="none" stroke="#14603A" stroke-width="2.4" stroke-linejoin="round"/>${az ? '' : `<path d="M${p[ti][0]} ${p[ti][1]}V156" stroke="#B23A12" stroke-dasharray="3 3"/><circle cx="${p[ti][0]}" cy="${p[ti][1]}" r="4" fill="#B23A12" stroke="#fff" stroke-width="1.5"/>`}<g font-size="11" fill="#17414A" text-anchor="middle">${[0, .25, .5, .75, 1].map((q) => `<text x="${94 + q * 224 - (q === 1 ? 4 : 0)}" y="173">${sa(c + q * y.saat)}</text>`).join('')}</g><g font-size="12" font-weight="600" fill="#17414A"><text x="94" y="190" text-anchor="middle">${y.ad[0]}</text><text x="326" y="190" text-anchor="end">${y.ad[1]}</text></g></svg>
    <p>${az ? 'Yol boyunca neredeyse hiç yok.' : `En yoğun yer <strong>${r.tepe.yer} çevresi, ${sa(r.tepe.t)}</strong>`}</p><p class="sub kucuk">Yaklaşık ${y.km} km, molasız ${String(y.saat).replace('.', ',')} saat sayıldı.</p></section>`);
    yaz($('#gn'), [0, 1].map((g) => dugme('gun:' + g, g === Y.gun, V.mod === 'gercek' ? ['Bugün', 'Yarın'][g] : yerel(t.bas + g * 24 * SAAT).ad, 'cip yazi', g * 24 + 23 < enErken ? 'disabled' : '')).join(''));
    $('#cs').value = Y.saat; $('#cs').min = Y.gun === 0 ? Math.min(23, enErken) : 0; $('#cs').setAttribute('aria-valuetext', ss(Y.saat)); yaz($('#cy'), ss(Y.saat));
    const o = oneri(t, Y.k, y, c, enErken), l = r.seviye;
    yaz($('#on'), `<section class="kart yan" style="background:${KART[l]}">${papatya(82, { gozluk: l > 0, maske: l > 1 })}<div style="display:flex;flex-direction:column;gap:8px"><p style="font-weight:700" role="status">${l === 0 ? 'Yolun açık, polen az. İyi yolculuklar!' : o ? `${ss(o.t % 24)} çıkışında yol boyunca %${o.fark} daha az polen var.` : l > 1 ? 'Bugün için en rahat saatlerden biri bu. Yine de camlar kapalı, gözlüğün yanında olsun.' : 'Güzel saat seçtin. Camlar kapalı olsun, iyi yolculuklar!'}</p>${o ? dugme('cikis:' + (o.t % 24), null, `${ss(o.t % 24)} çıkışını seç`, 'buyuk orta') : ''}</div></section>`);
  };
  $('#cs').addEventListener('input', (e) => { Y.saat = +e.target.value; ciz(); });
  dinle(ekran.firstElementChild, (a, d) => { if (a === 'yol') { Y.r = +d; } else if (a === 'ters') Y.ters = !Y.ters; else if (a === 'bitki') Y.k = d; else if (a === 'gun') Y.gun = +d; else if (a === 'cikis') Y.saat = +d; else if (a === 'bugun') { V.mod = 'gercek'; Y.saat = null; Y.gun = 0; Y.k = null; H.saat = null; H.k = null; H.ay = null; } else if (a === 'yeniden') { V.bekle = true; yukle(); } ciz(); });
  simdikiYenile = ciz; ciz();
}

/* ---------- Takvim ---------- */
function takvim() {
  let m = buAy();
  ekran.innerHTML = `<div class="sayfa"><h1>Hangi ay, hangi polen?</h1><div class="aylar" id="ay" role="group" aria-label="Ay seç"></div><section id="oz"></section><ul class="kart tk" id="tk"></ul><p class="sub kucuk">Koyu renk en yoğun dönem. Bitkiye dokununca türlerini görürsün. Bölgene göre birkaç hafta erken veya geç olabilir.</p></div>`;
  const sira = [...A.bitkiler.map(bitki), ...BITKILER.filter((b) => !A.bitkiler.includes(b.id))];
  $('#tk').innerHTML = `<li class="eks" aria-hidden="true"><span style="width:34px"></span><span class="ad" style="font-weight:400;font-size:12px">Bitki</span><span class="cub">${AY.map((a) => `<span>${a[0]}</span>`).join('')}</span></li>` + sira.map((b) => { const p = ([x, y], c) => (x <= y ? [[x, y]] : [[x, 12], [1, y]]).map(([q, r]) => `<i class="${c}" style="left:${((q - 1) / 12) * 100}%;width:${((r - q + 1) / 12) * 100}%"></i>`).join('');
    return `<li data-id="${b.id}"><details><summary>${bitkiCiz(b.cizim, 34)}<span class="ad">${kisa(b)}</span><span class="cub" aria-hidden="true">${p(b.ay, '')}${b.tepe ? p(b.tepe, 't') : ''}<b></b></span></summary><p><strong>${mevsimYazi(b).replace(/^./, (h) => h.toLocaleUpperCase('tr'))}.</strong> ${b.tur.join(', ')}.${b.id === 'kavak' ? ' Havada uçuşan pamukçuk polen değildir.' : ''}</p>${dugme('goster:' + b.id, null, 'Haritada göster', 'duz')}</details></li>`; }).join('');
  const ciz = () => {
    yaz($('#ay'), AY.map((a, i) => dugme('ay:' + i, i === m, a[0], '', `aria-label="${a}"`)).join(''));
    const v = aktif(m), s = siradaki(m), benim = v.filter((b) => A.bitkiler.includes(b.id));
    const yazi = benim.length ? `Senin bitkilerinden ${ve(benim.map(kisa))} polen saçıyor.` : v.length ? `${A.bitkiler.length ? 'Senin bitkilerin sakin. Mevsimde olan: ' : 'Mevsimde olan: '}${ve([...v.slice(0, 4).map(kisa), ...(v.length > 4 ? [v.length - 4 + ' bitki daha'] : [])])}.` : 'Sakin bir ay, rahat nefes al.';
    yaz($('#oz'), `<div class="kart yan" style="background:#FFF0B3">${papatya(76, { gozluk: benim.length > 0 })}<div role="status"><h2>${AY[m]}</h2><p>${yazi}${v.length < 3 && s ? ` Sırada ${kk(AY[s.ay])} ayında ${ve(s.bitkiler.slice(0, 3).map((b) => kk(kisa(b))))} var.` : ''}</p></div></div>`);
    for (const li of $('#tk').children) { if (!li.dataset.id) continue; li.className = arada(bitki(li.dataset.id).ay, m) ? 'var' : ''; $('b', li).style.left = ((m + 0.5) / 12) * 100 + '%'; }
  };
  dinle($('#ay'), (_, d) => { m = +d; ciz(); });
  dinle($('#tk'), (_, d) => { H.k = d; H.ay = m; H.elle = true; location.hash = '#harita'; }); ciz();
}

/* ---------- Günlüğüm ---------- */
function gunluk() {
  const gun = () => sonGunler(Date.now(), 14); let tarih = yerel(Date.now()).anahtar, k, not = '', sil = false;
  const bos = () => ({ y: null, s: [0, 0, 0, 0], i: false }), ac = (t) => { tarih = t; k = structuredClone(D.gunler()[t] || bos()); }; ac(tarih);
  ekran.innerHTML = '<div class="sayfa" id="g"></div>';
  const yuz = (y, s) => papatya(s, { gozluk: y === 1, uzgun: y === 2 });
  const ciz = () => {
    const G = D.gunler(), bugun = yerel(Date.now()).anahtar, z = gun().find((x) => x.anahtar === tarih) || yerel(Date.now()), dolu = Object.keys(G).length, nefes = k.s[2] > 0;
    yaz($('#g'), `<h1>${tarih === bugun ? 'Bugün nasılsın?' : z.tarih + ' nasıldın?'}</h1><div class="yuzler" role="group" aria-label="Genel durum">${HAL.map((h, i) => dugme('y:' + i, k.y === i, yuz(i, 82) + h)).join('')}</div>
    <section class="kart" style="padding-block:6px">${BOLUM.map((b, i) => `<div class="bol" role="group" aria-label="${b}"><span>${simge(i, 28, 2)}${b}</span>${DERECE.map((d, j) => dugme(`s:${i}:${j}`, k.s[i] === j, d, '', `data-d="${j}" aria-label="${b}: ${d}"`)).join('')}</div>`).join('')}</section>
    ${dugme('i', k.i, HAP + (k.i ? 'İlacımı aldım' : 'İlacımı aldım mı?'), 'ilac')}
    ${nefes ? '<section class="kart" style="background:#FFDCA8"><p>Nefes darlığın veya kuru öksürüğün varsa doktoruna danış. Nefes almak çok zorlaşırsa hemen <a href="tel:112" style="color:#14603A;font-weight:800">112</a>\'yi ara.</p></section>' : ''}
    ${dugme('kaydet', null, 'Günümü kaydet', 'buyuk')}<p role="status" id="nt" style="text-align:center;font-weight:700;min-height:22px">${not}</p>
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
  ekran.innerHTML = `<div class="sayfa" style="gap:14px"><div style="display:flex;align-items:center;justify-content:space-between"><h1>Küçük önlem,<br>rahat gün</h1>${papatya(92, { gozluk: true })}</div><div class="yer" id="yr" role="group" aria-label="Neredesin?"></div><ul class="ipucu" id="ip"></ul>
  <section class="kart" style="background:#FFDCA8"><h2 style="font-size:18px">Ne zaman doktora?</h2><p>Nefes darlığı veya kuru öksürük varsa bekleme, doktora görün.</p></section>
  <a class="ikinci" href="#alerjenlerim" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Bitkilerimi değiştir</a>
  <p class="sub kucuk">Kaynak: <a href="https://www.apotheken-umschau.de/krankheiten-symptome/allergien/heuschnupfen-allergischer-schnupfen-736707.html" target="_blank" rel="noopener">Apotheken Umschau</a>. Kendi sözlerimizle özetlendi, doktor tavsiyesi yerine geçmez. <a href="#hakkinda">Uygulama hakkında</a></p></div>`;
  const ciz = () => { yaz($('#yr'), Object.entries(IPUCU).map(([a, [s]]) => dugme('yer:' + a, a === yer, simge(s, 32) + a)).join('')); yaz($('#ip'), IPUCU[yer][1].map(([a, b]) => `<li class="yan">${TIK}<div><strong class="b">${a}</strong><span class="sub">${b}</span></div></li>`).join('')); };
  dinle($('#yr'), (_, d) => { yer = d; ciz(); }); ciz();
}

/* ---------- Hakkında ---------- */
function hakkinda() {
  const y = V.gercek ? yerel(V.gercek.kosu) : null, yil = y ? y.yil : new Date().getFullYear();
  ekran.innerHTML = `<div class="sayfa metin"><a href="#korunma" style="display:inline-flex;align-items:center;gap:6px;min-height:44px;font-weight:800">${simge('back', 22)}Geri</a><h1>Uygulama hakkında</h1><section class="kart">
  <p>Bu uygulama ücretsizdir. Reklam, üyelik ve ticari amaç yoktur.</p>
  <h2>Deneme sürümü</h2><p>Düşük, orta ve yüksek sınırları şimdilik örnektir, alerji uzmanı onayından geçmedi. Tahmin bir bilgisayar modelinden gelir, ölçüm değildir. Türkiye'deki isabeti henüz ölçümlerle karşılaştırılmadı.</p>
  <h2>Sağlık</h2><p>Uygulama teşhis koymaz ve ilaç önermez. Kararını doktorunla ver.</p>
  <h2>Gizlilik</h2><p>Bitki seçimin, şehrin ve günlüğün yalnızca bu telefonda durur, bize gönderilmez. Konumuna yalnızca sen istersen bakılır, kaydedilmez.</p>
  <h2>Kaynaklar</h2><ul><li>Polen: Copernicus Atmosphere Monitoring Service verisi kullanılarak üretilmiştir (${yil}). Avrupa Komisyonu ve ECMWF, bu verinin kullanımından sorumlu değildir.</li><li>Rüzgar: ECMWF açık verisi, işlenmiştir (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).</li><li>Verinin sunumu: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> açık arşivi.</li><li>Polen ayları: Türkiye'deki polen ölçümleri, başta <a href="https://www.aai.org.tr/uploads/pdf_91.pdf" target="_blank" rel="noopener">Bıçakçı ve ark. 2019</a>.</li><li>Aylık harita: beş bölgedeki 54 istasyonun yıllık polen payları (<a href="https://www.aai.org.tr/uploads/pdf_91.pdf" target="_blank" rel="noopener">Bıçakçı ve Tosunoğlu 2019, Tablo I</a>) ve polen ayları. İllerin bölgelere dağılımı yaklaşıktır.</li><li>Elma, ıhlamur, okaliptüs, sedir ve funda illeri: Arıcılık Araştırma Enstitüsü, İl-İlçe Ballı ve Polenli Bitkiler kitapçığı.</li><li>İl sınırları: Natural Earth. Yazı tipi: IBM Plex Sans (SIL OFL).</li></ul>
  ${y ? `<p class="sub kucuk" style="margin-top:10px">Son tahmin: ${y.tarih} ${y.yil}</p>` : ''}</section></div>`;
}

/* ---------- Gezinme ---------- */
const EKRAN = { karsilama: ['Karşılama', karsilama, 0], alerjenlerim: ['Bitkilerim', alerjenlerim, 0], harita: ['Harita', haritaEkrani, 'map'], yol: ['Yol', yolEkrani, 'road'], takvim: ['Takvim', takvim, 'cal'], gunluk: ['Günlüğüm', gunluk, 'heart'], korunma: ['Korunma', korunma, 'umb'], hakkinda: ['Hakkında', hakkinda, 0] };
let ilk = true;
function git() {
  let a = location.hash.slice(1); if (!EKRAN[a]) a = A.tanisti ? 'harita' : 'karsilama';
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
