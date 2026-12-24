import { ILLER } from './iller.js';
import { BITKILER, bitki } from './bitkiler.js';
import { arada } from './mevsim.js';
import { tonla } from './seviye.js';
// Kaynak yayın beş bölgeyi yalnızca haritayla veriyor; illerin bölgelere dağılımı YAKLAŞIKTIR (coğrafi bölgelere göre).
export const BOLGE = ['Kuzey', 'Batı', 'Güney', 'Orta', 'Doğu'];
const L = [
  'Amasya,Artvin,Bartın,Bayburt,Bolu,Çorum,Düzce,Giresun,Gümüşhane,Karabük,Kastamonu,Ordu,Rize,Samsun,Sinop,Tokat,Trabzon,Zonguldak',
  'Afyonkarahisar,Aydın,Balıkesir,Bilecik,Bursa,Çanakkale,Denizli,Edirne,İstanbul,İzmir,Kırklareli,Kocaeli,Kütahya,Manisa,Muğla,Sakarya,Tekirdağ,Uşak,Yalova',
  'Adana,Antalya,Burdur,Hatay,Isparta,Kahramanmaraş,Mersin,Osmaniye',
  'Aksaray,Ankara,Çankırı,Eskişehir,Karaman,Kayseri,Kırıkkale,Kırşehir,Konya,Nevşehir,Niğde,Sivas,Yozgat',
  'Adıyaman,Ağrı,Ardahan,Batman,Bingöl,Bitlis,Diyarbakır,Elazığ,Erzincan,Erzurum,Gaziantep,Hakkari,Iğdır,Kars,Kilis,Malatya,Mardin,Muş,Siirt,Şanlıurfa,Şırnak,Tunceli,Van',
].map((x) => x.split(','));
export const ilBolge = ILLER.map((c) => L.findIndex((l) => l.includes(c[0])));
/** Ay katsayısı (m: 0-11): mevsim dışı 0, mevsimi 0.4, en yoğun dönemi 1; en yoğun dönemi bilinmiyorsa 0.7. */
export const kat = (b, m) => (!arada(b.ay, m) ? 0 : !b.tepe ? 0.7 : arada(b.tepe, m) ? 1 : 0.4);
/** İlin o aydaki göreli yoğunluğu (0-46 arası). Tane sayısı değil, bölge payı x ay katsayısıdır. */
export function yogun(b, il, m) { const k = kat(b, m); return !k ? 0 : b.pay ? b.pay[ilBolge[il]] * k : b.iller.split(',').includes(ILLER[il][0]) ? 5 * k : 0; }
export const toplam = (il, m) => BITKILER.reduce((a, b) => a + (b.pay ? yogun(b, il, m) : 0), 0);
/** Bölgede o ay havada olması beklenenler, çoktan aza. */
export const havada = (il, m) => BITKILER.filter((b) => b.pay && yogun(b, il, m) >= 0.1).sort((a, b) => yogun(b, il, m) - yogun(a, il, m));
/** Renk basamakları: tek bitki ve bütün bitkiler için göreli yoğunluk. */
export const BASAMAK = [0, 0.4, 3, 10, 30], BASAMAK_HEPSI = [0, 8, 22, 42, 70];
export const boya = (d, b) => { if (d <= 0) return '#EEF8E0'; return `rgb(${tonla(b, d).map(Math.round)})`; };
export const dolgu = (id, m) => (il) => (id === 'hepsi' ? boya(toplam(il, m), BASAMAK_HEPSI) : boya(yogun(bitki(id), il, m), BASAMAK));
