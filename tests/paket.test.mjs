import test from 'node:test'; import assert from 'node:assert/strict';
import { gunlukAl, YAYIN } from '../site/js/veri.js';
const J = (d) => new Response(JSON.stringify(d));
function kur(origin, ag) {
  const depo = new Map(), istek = [];
  Object.defineProperty(globalThis, 'location', { value: { origin }, configurable: true });
  globalThis.caches = { open: async () => ({ put: async (k, r) => depo.set(k, await r.text()), match: async (k) => depo.has(k) ? new Response(depo.get(k)) : undefined }) };
  globalThis.fetch = async (u) => { istek.push(u); return ag(u); };
  return istek;
}
test('sitede kendi adresinden alınır', async () => { const i = kur('https://ornek.org', () => J(1)); assert.equal(await gunlukAl('data/x.json'), 1); assert.deepEqual(i, ['data/x.json']); });
test('pakette yayındaki, sonra saklanan, sonra içerideki kullanılır', async () => {
  let acik = false; kur('https://localhost', (u) => { if (u.startsWith(YAYIN)) { if (!acik) throw new TypeError('ağ yok'); return J('yeni'); } return J('paket'); });
  assert.equal(await gunlukAl('data/x.json'), 'paket'); acik = true;
  assert.equal(await gunlukAl('data/x.json'), 'yeni'); acik = false;
  assert.equal(await gunlukAl('data/x.json'), 'yeni');
});
test('site hata verirse paketteki kullanılır', async () => { kur('https://localhost', (u) => u.startsWith(YAYIN) ? new Response('', { status: 404 }) : J('paket')); assert.equal(await gunlukAl('data/x.json'), 'paket'); });
