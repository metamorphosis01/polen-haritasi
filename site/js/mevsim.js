import { BITKILER, bitki } from './bitkiler.js';
import { AY } from './veri.js';
/** m: 0-11 */
export const arada = ([a, b], m) => (a <= b ? m + 1 >= a && m + 1 <= b : m + 1 >= a || m + 1 <= b);
export const aktif = (m, ids) => BITKILER.filter((b) => (!ids || !ids.length || ids.includes(b.id)) && arada(b.ay, m));
/** Mevsimi olmayanlar arasında en yakın başlayacak ay ve bitkiler. */
export function siradaki(m, ids) {
  const l = ids && ids.length ? ids.map(bitki).filter(Boolean) : BITKILER;
  for (let i = 1; i <= 12; i++) { const n = (m + i) % 12, b = l.filter((x) => x.ay[0] === n + 1 && !arada(x.ay, m)); if (b.length) return { ay: n, bitkiler: b }; }
  return null;
}
export const kk = (s) => s.toLocaleLowerCase('tr');
export const mevsimYazi = (b) => kk(AY[b.ay[0] - 1]) + ' - ' + kk(AY[b.ay[1] - 1]) + (b.tepe ? ', en çok ' + (b.tepe[0] === b.tepe[1] ? kk(AY[b.tepe[0] - 1]) : kk(AY[b.tepe[0] - 1]) + ' - ' + kk(AY[b.tepe[1] - 1])) : '');
export const ve = (l) => { const a = l.flatMap((x) => x.split(' ve ')); return a.length > 1 ? a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1] : a[0] || ''; };
