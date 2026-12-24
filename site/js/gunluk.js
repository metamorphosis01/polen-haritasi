// Kayıtlar yalnızca bu telefonda durur; hiçbir yere gönderilmez.
import { yerel, SAAT } from './veri.js';
export const BOLUM = ['Burun', 'Göz', 'Nefes', 'Cilt'], DERECE = ['Yok', 'Az', 'Çok'], HAL = ['İyiyim', 'Eh işte', 'Zor gün'];
const K = 'polen:';
export function depo(s) {
  const oku = (k, d) => { try { const v = JSON.parse(s.getItem(K + k)); return v ?? d; } catch { return d; } };
  const yaz = (k, v) => { try { s.setItem(K + k, JSON.stringify(v)); return true; } catch { return false; } };
  const gecerli = (g) => g && typeof g === 'object' && Array.isArray(g.s) && g.s.length === 4 && g.s.every((x) => x === 0 || x === 1 || x === 2);
  return {
    ayar: () => { const a = oku('ayar', {}); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; },
    ayarYaz: (a) => yaz('ayar', a),
    gunler: () => { const g = oku('gunluk', {}), o = {}; if (g && typeof g === 'object') for (const k in g) if (/^\d{4}-\d\d-\d\d$/.test(k) && gecerli(g[k])) o[k] = g[k]; return o; },
    gunYaz(tarih, kayit) { const g = this.gunler(); g[tarih] = kayit; return yaz('gunluk', g); },
    hepsiniSil: () => { try { s.removeItem(K + 'gunluk'); s.removeItem(K + 'ayar'); return true; } catch { return false; } },
  };
}
export const sonGunler = (now, n) => Array.from({ length: n }, (_, i) => yerel(now - (n - 1 - i) * 24 * SAAT));
export function ozet(gunler) {
  const k = Object.keys(gunler).sort(); if (!k.length) return '';
  return ['Polen günlüğüm', '', ...k.map((t) => { const g = gunler[t], b = BOLUM.map((a, i) => (g.s[i] ? a + ': ' + DERECE[g.s[i]].toLocaleLowerCase('tr') : null)).filter(Boolean);
    return t.split('-').reverse().join('.') + '  ' + (HAL[g.y] ?? '') + '. ' + (b.length ? b.join(', ') : 'Belirti yok') + '. İlaç: ' + (g.i ? 'aldım' : 'almadım') + (g.p ? '. Polen: ' + g.p : ''); }), '', 'Bu özet bir teşhis değildir.'].join('\n');
}
