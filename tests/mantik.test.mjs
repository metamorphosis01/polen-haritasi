import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as V from '../site/js/veri.js'; import * as S from '../site/js/seviye.js'; import * as M from '../site/js/mevsim.js'; import * as Y from '../site/js/yol.js'; import * as G from '../site/js/gunluk.js';
import { YOLLAR, guzergah } from './yollar.mjs';
import { ILLER } from '../site/js/iller.js'; import { BITKILER, TAHMINLI } from '../site/js/bitkiler.js';
const ham = JSON.parse(fs.readFileSync(new URL('../site/data/ornek.json', import.meta.url))), T = V.coz(ham), il = (n) => ILLER.find((i) => i[0] === n);
const p = (k, n, s) => V.polen(T, k, il(n)[1], il(n)[2], s);
const H = 3600e3;

test('yer ve tür doğru: zeytin Aydın’da, çayır Kars’ta', () => { assert.ok(p('zeytin', 'Aydın', 12) > 40); assert.ok(p('zeytin', 'Kars', 12) < 2); assert.ok(p('cayir', 'Kars', 12) > p('cayir', 'Antalya', 12)); });
test('mevsimi olmayan tür sıfır', () => assert.equal(p('ambrosia', 'Samsun', 5), 0));
test('81 ilin hepsinde seviye ve rüzgar var', () => { assert.equal(ILLER.length, 81); for (const i of ILLER) for (const k of TAHMINLI) for (const s of [0, 47.5, 96]) { assert.ok([0, 1, 2, 3].includes(S.seviye(k, V.polen(T, k, i[1], i[2], s)))); assert.ok(V.yel(T, i[1], i[2], s).every((x) => Math.abs(x) < 40)); } });
test('eksik veya bozuk dosya reddedilir', () => { assert.throws(() => V.coz(null)); assert.throws(() => V.coz({ v: 2 })); assert.throws(() => V.coz({ ...ham, ruzgar: 'AAAA' })); assert.throws(() => V.coz({ ...ham, polen: { zeytin: 'AAAA' } })); });
test('eski ve süresi geçmiş veri', () => {
  assert.deepEqual([V.durum(T, T.kosu + 20 * H).eski, V.durum(T, T.kosu + 50 * H).eski], [false, true]);
  assert.equal(V.durum(T, T.bas + 95 * H).bitti, false); assert.equal(V.durum(T, T.bas + 97 * H).bitti, true); assert.equal(V.durum(T, T.kosu + 73 * H).yas, 3); });
test('Türkiye saati telefonun diliminden bağımsız', () => { const y = V.yerel(Date.parse('2026-12-24T21:30:00Z')); assert.equal(y.anahtar, '2026-12-25'); assert.equal(y.saat, 0); assert.equal(y.ad, 'Cuma'); assert.equal(V.yerel(T.bas).saat, 0); });
test('saat yazısı', () => { assert.equal(V.ss(25.5), '01:30'); assert.equal(V.ss(23.999), '00:00'); });
test('en rahat saat geçmişi önermez', () => { const i = il('İzmir'); assert.ok(V.rahatSaat(T, 'zeytin', i[1], i[2], 0, 15.2) >= 16); assert.equal(V.rahatSaat(T, 'zeytin', i[1], i[2], 0, 22), null); });
test('seviye sınırları', () => { assert.deepEqual([14.9, 15, 90, 1500].map((v) => S.seviye('zeytin', v)), [0, 1, 2, 3]); assert.equal(S.seviyeAdi('zeytin', 0.1), 'Neredeyse yok'); });
test('polen sınırları ilçe hesabıyla aynı', () => { const k = JSON.parse(fs.readFileSync(new URL('../site/data/hesap/kural.json', import.meta.url))).bitkiler; for (const t of TAHMINLI) assert.deepEqual(S.ESIK[t], k.find((b) => b.id === t).esik, t); });
test('kışın sıradaki dönem bulunur, yıl sonunu aşar', () => { assert.deepEqual(M.aktif(11).map((b) => b.id), ['findik']); assert.equal(M.siradaki(11).ay, 0); assert.deepEqual(M.siradaki(11).bitkiler.map((b) => b.id), ['servi', 'disbudak']); assert.equal(M.siradaki(11, ['zeytin']).ay, 3); assert.ok(M.aktif(0).some((b) => b.id === 'findik')); });
test('doğrulanmamış aylar listede yok', () => { const t = BITKILER.flatMap((b) => b.tur); for (const x of ['Adi ardıç', 'Doğu mazısı', 'Porsuk', 'Doğu kayını', 'Abdestbozan']) assert.ok(!t.includes(x)); });
test('yol: başlangıç, bitiş ve ters yön', () => { const y = YOLLAR[0], n = Y.noktalar(y); assert.equal(n[0].yer, 'Ankara'); assert.equal(n[40].yer, 'İzmir'); assert.ok(Math.abs(n[40].lo - 27.14) < 1e-6); const r = guzergah(y, true); assert.equal(Y.noktalar(r)[0].yer, 'İzmir'); assert.equal(y.nokta[0][0], 'Ankara'); });
test('yol önerisi gerçekten daha az polenli ve geçmişte değil', () => { let n = 0; for (const y of YOLLAR) for (const k of ['zeytin', 'cayir']) for (let t = 10; t < 40; t += 3) { const o = Y.oneri(T, k, y, t, 10); if (!o) continue; n++; assert.ok(o.t >= 10 && Math.floor(o.t / 24) === Math.floor(t / 24)); assert.ok(Y.yolPoleni(T, k, y, o.t).ort < Y.yolPoleni(T, k, y, t).ort); } assert.ok(n > 0); });
const bellek = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
test('günlük kaydedilir, özetlenir, silinir', () => { const b = bellek(), d = G.depo(b); assert.ok(d.gunYaz('2026-06-04', { y: 1, s: [2, 0, 1, 0], i: true })); assert.match(G.ozet(d.gunler()), /04\.06\.2026 {2}Eh işte\. Burun: çok, Nefes: az\. İlaç: aldım/); d.ayarYaz({ il: 3 }); d.hepsiniSil(); assert.equal(b.m.size, 0); assert.equal(G.ozet({}), ''); });
test('bozuk kayıt ve kapalı depo uygulamayı düşürmez', () => { const b = bellek(); b.setItem('polen:gunluk', '{bozuk'); b.setItem('polen:ayar', '[1]'); const d = G.depo(b); assert.deepEqual(d.gunler(), {}); assert.deepEqual(d.ayar(), {}); b.setItem('polen:gunluk', '{"2026-06-04":{"s":[9]},"x":1}'); assert.deepEqual(d.gunler(), {}); const k = G.depo({ getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } }); assert.equal(k.gunYaz('2026-06-04', {}), false); assert.deepEqual(k.ayar(), {}); });
test('günlükte kulak yok', () => assert.deepEqual(G.BOLUM, ['Burun', 'Göz', 'Nefes', 'Cilt']));

import { ilBolge, yogun, havada, toplam, kat } from '../site/js/bolge.js'; import { bitki as bt } from '../site/js/bitkiler.js';
test('her ilin bölgesi var, paylar beş bölgeli', () => { assert.ok(ilBolge.every((b) => b >= 0)); for (const b of BITKILER) { assert.ok(b.pay ? b.pay.length === 5 : b.iller, b.id); if (b.iller) for (const x of b.iller.split(',')) assert.ok(ILLER.some((i) => i[0] === x), x); } });
test('martta Antalya\'da servi başta, mevsim dışı sıfır', () => { const a = ILLER.findIndex((i) => i[0] === 'Antalya'); assert.equal(havada(a, 2)[0].id, 'servi'); assert.equal(yogun(bt('servi'), a, 9), 0); assert.equal(kat(bt('findik'), 11), 0.4); assert.ok(toplam(a, 2) > toplam(a, 11)); });
test('her grubun ve türün bilimsel adı var', async () => { const { latince } = await import('../site/js/bitkiler.js'); const k = JSON.parse(fs.readFileSync(new URL('../site/data/hesap/kural.json', import.meta.url))).bitkiler; for (const b of k) assert.ok(latince(b.id), b.id); for (const b of BITKILER) for (const x of b.tur) assert.ok(latince(x), x); });
