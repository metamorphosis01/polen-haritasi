// Günün mesajı: düşük ve orta günlerde şakacı, çok yüksek günde açık ve ciddi. Bitkiler suçlanmaz.
export const KARDES = 'Bitkiler düşmanımız değil, kardeşimiz. Bunu bilmeden yapıyorlar. Tedbir bizim elimizde.';
export const cogul = (s) => { if (/l[ae]r[ıi]?$/.test(s)) return s; const u = [...s.toLocaleLowerCase('tr')].filter((c) => 'aıoueiöü'.includes(c)).pop(); return s + ('aıou'.includes(u) ? 'lar' : 'ler'); };
const birles = (a) => (a.length > 1 ? [a[0], ...a.slice(1, -1).map((x) => x.toLocaleLowerCase('tr'))].join(', ') + ' ve ' + a[a.length - 1].toLocaleLowerCase('tr') : a[0]);
/** s: 0-3 sınıf; adlar: en çok uçandan başlayarak kısa adlar; h: {yagmur, kar, ruzgar, sicaklik}; dun: dünün havası veya null */
export function mesaj(s, adlar, h, dun, tohum = 0) {
  const sec = (l) => l[Math.abs(tohum) % l.length], kim = adlar.length ? birles(adlar.slice(0, 2).flatMap((x) => x.split(' ve ')).map(cogul)) : '';
  const yag = h.yagmur >= 1, kar = h.kar >= 0.5, esinti = h.ruzgar >= 12, kuruyor = dun && dun.yagmur >= 2 && !yag && esinti;
  if (s === 0) {
    if (kar) return 'Kar bugün her şeyin üstünü örttü, polenler de evde. Derin bir nefes al, ama atkını unutma.';
    if (!kim) return sec(['Bitkiler uykuda, havada neredeyse hiç polen yok. Derin bir nefes al, keyfini çıkar.', 'Polen cephesinde sessizlik var. Bugün hava senin, tadını çıkar.']);
    if (yag) return 'Polenler bugün izinli, yağmur çoğunu yere indirdi. Derin bir nefes al, keyfini çıkar.';
    return sec([`${kim} yavaş yavaş uyanıyor ama daha kahvelerini içmediler. Derin bir nefes al, keyfini çıkar.`, `${kim} bugün ağırdan alıyor. Pencereyi açabilirsin, hava senin.`]);
  }
  const bas = kuruyor ? 'Dün yağmur vardı, bugün hava kuru ve esintili: polenin sevdiği gün. ' : '';
  if (s === 1) return `${bas}${kim} işe koyulmuş${esinti ? ', rüzgar da arada el veriyor' : ''}. Hassassan burnun biraz kaşınabilir. Güneş gözlüğün yanında olsun, eve dönünce yüzünü yıka.`;
  if (s === 2) return `${bas}${kim} bugün coşmuş${esinti ? ', rüzgar da onlara çalışıyor' : ''}. Burnun akabilir, gözlerin kaşınabilir. Ama önlemler için doğru yerdesin: pencereyi kapalı tut, çıkarken güneş gözlüğünü tak, eve dönünce yüzünü yıka. Astımın varsa ilacın yanında olsun.`;
  return `${bas}Bugün havada çok polen var, en çok ${kim.toLocaleLowerCase('tr')}. Burun akıntısı, göz kaşıntısı ve nefes sıkışması olabilir. Pencereyi kapalı tut, dışarıdaki işini mümkünse ertele, çıkarsan maske ve gözlük tak. Astımın varsa ilacını yanından ayırma. Nefesin daralırsa doktorunu ara, çok zorlaşırsa 112'yi ara.`;
}
