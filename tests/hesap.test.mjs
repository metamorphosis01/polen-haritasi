import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as GH from '../site/js/hesap.js';
const j = (x) => JSON.parse(fs.readFileSync(new URL(`../site/data/hesap/${x}.json`, import.meta.url)));
const gun = GH.hazirla(j('ilceler'), j('kural'), j('gunluk')), yil = await GH.yilHazirla(gun, j('yil-2026'));
test('yıl dosyası: her gün, bilinmeyen yer sıfır sayılmaz', () => { assert.equal(yil.gunler[0], '2026-01-01'); assert.equal(yil.gunler.length, 363); const i = gun.kanit.zeytin.indexOf(0); assert.ok(i >= 0); assert.equal(GH.deger(yil, 'zeytin', i, 140), null); });
test('tepe günleri mevsime uyar', () => { const ay = (k) => +yil.gunler[GH.tepeGun(yil, k)].slice(5, 7); assert.ok([5, 6].includes(ay('zeytin'))); assert.ok([2, 3, 4].includes(ay('servi'))); assert.ok([5, 6].includes(ay('cayir'))); });
test('il sırası ve yaygın bitkiler sıralı', () => { const g = GH.tepeGun(yil, 'zeytin'), s = GH.ilSirasi(yil, 'zeytin', g), y = GH.yaygin(yil, g); assert.ok(s.length > 5 && s.every((x, i) => !i || s[i - 1].v >= x.v)); assert.ok(y.some((x) => x.id === 'zeytin')); assert.ok(y.every((x) => x.ilce <= 973)); });
test('bozuk yıl dosyası reddedilir', async () => { await assert.rejects(GH.yilHazirla(gun, { v: 1 })); await assert.rejects(GH.yilHazirla(gun, { ...j('yil-2026'), gun: 10 })); });
test('neden', () => { const h = { yagmur: 0, kar: 0, ruzgar: 20, sicaklik: 18 }; assert.match(GH.neden(60, h, { yagmur: 5 }), /Dün yağmur/); assert.match(GH.neden(60, h, null), /rüzgarlı/); assert.match(GH.neden(null, h), /bilmiyoruz/); });

test('puanın basamakları puana toplanır, günlük ve il dosyası okunur', async () => {
  const { basamakla, nedenHazirla, ilHazirla, hazirla, puan, ilSira } = await import('../site/js/hesap.js'); const j = async (p) => JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../site/data/hesap/' + p, import.meta.url), 'utf8'));
  for (const [p, q] of [[40, { tavan: 70, acik: 60, ruzgar: 5, yagmur: -20 }], [0, { tavan: 60, acik: 0, ruzgar: 0, yagmur: 0 }], [55, { tavan: 50, acik: 52, ruzgar: 4, yagmur: 3 }]]) { const b = basamakla(p, q); assert.equal(b.length, 5); assert.equal(b.at(-1).b, p); assert.equal(b.reduce((a, x) => a + x.fark, 0), p); b.slice(1).forEach((x, i) => assert.equal(x.a, b[i].b)); }
  const yer = await j('ilceler.json'), h = hazirla(yer, await j('kural.json'), await j('gunluk.json')), i = h.yer.findIndex((c) => c[0] === 'Muratpaşa'), k = ilSira(h, 'Antalya'), il = await ilHazirla(await j(`il/${k}.json`));
  assert.equal(il.hafta(i, 'zeytin').length, 52); assert.ok(Math.max(...il.hafta(i, 'zeytin')) >= 20); assert.equal(il.hafta(0 === i ? 1 : 0, 'zeytin') === null || h.yer[0][1] === 'Antalya', true);
  const n = il.neden(i, 128); assert.ok(n.tavan >= n.acik && n.acik > 20); assert.equal(il.neden(i, 400), null); assert.throws(() => nedenHazirla({ v: 1 }));
});
