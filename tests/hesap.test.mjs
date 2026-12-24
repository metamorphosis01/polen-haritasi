import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as GH from '../site/js/hesap.js';
const j = (x) => JSON.parse(fs.readFileSync(new URL(`../site/data/hesap/${x}.json`, import.meta.url)));
const gun = GH.hazirla(j('ilceler'), j('kural'), j('gunluk')), yil = await GH.yilHazirla(gun, j('yil-2026'));
test('yıl dosyası: her gün, bilinmeyen yer sıfır sayılmaz', () => { assert.equal(yil.gunler[0], '2026-01-01'); assert.equal(yil.gunler.length, 363); const i = gun.kanit.zeytin.indexOf(0); assert.ok(i >= 0); assert.equal(GH.deger(yil, 'zeytin', i, 140), null); });
test('tepe günleri mevsime uyar', () => { const ay = (k) => +yil.gunler[GH.tepeGun(yil, k)].slice(5, 7); assert.ok([5, 6].includes(ay('zeytin'))); assert.ok([2, 3, 4].includes(ay('servi'))); assert.ok([5, 6].includes(ay('cayir'))); });
test('il sırası ve yaygın bitkiler sıralı', () => { const g = GH.tepeGun(yil, 'zeytin'), s = GH.ilSirasi(yil, 'zeytin', g), y = GH.yaygin(yil, g); assert.ok(s.length > 5 && s.every((x, i) => !i || s[i - 1].v >= x.v)); assert.ok(y.some((x) => x.id === 'zeytin')); assert.ok(y.every((x) => x.ilce <= 973)); });
test('bozuk yıl dosyası reddedilir', async () => { await assert.rejects(GH.yilHazirla(gun, { v: 1 })); await assert.rejects(GH.yilHazirla(gun, { ...j('yil-2026'), gun: 10 })); });
test('neden', () => { const h = { yagmur: 0, kar: 0, ruzgar: 20, sicaklik: 18 }; assert.match(GH.neden(60, h, { yagmur: 5 }), /Dün yağmur/); assert.match(GH.neden(60, h, null), /rüzgarlı/); assert.match(GH.neden(null, h), /bilmiyoruz/); });
