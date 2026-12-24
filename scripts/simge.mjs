// Papatya çizimini açılış sayfasına ve uygulama simgelerine yazar. Çizim değişince: PW=<playwright-core/index.mjs> CHROME=<chromium> node scripts/simge.mjs
import fs from 'node:fs';
import { papatya } from '../site/js/cizim.js';
const { chromium } = await import(process.env.PW), ic = papatya(1).replace(/^<svg[^>]*>|<\/svg>$/g, '');
let h = fs.readFileSync('site/index.html', 'utf8'); h = h.replace(/<svg class="cz papatya"[\s\S]*?<\/svg>/, () => papatya(92)); fs.writeFileSync('site/index.html', h);
const ZEMIN = '<rect width="512" height="512" fill="#CDE9F0"/>', cicek = (k) => `<g transform="translate(${256 - 60 * k} ${256 - 60 * k}) scale(${k})">${ic}</g>`;
const svg = (govde, kes = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${kes}${govde}</svg>`;
const yuvarlak = svg(`<g clip-path="url(#k)">${ZEMIN}${cicek(3.75)}</g>`, '<clipPath id="k"><rect width="512" height="512" rx="96"/></clipPath>');
fs.writeFileSync('site/icons/ikon.svg', yuvarlak); fs.mkdirSync('simge-android', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME });
for (const [ad, px, x] of [['site/icons/ikon-180', 180, svg(ZEMIN + cicek(3.75))], ['site/icons/ikon-192', 192, yuvarlak], ['site/icons/ikon-512', 512, yuvarlak], ['site/icons/ikon-maske-512', 512, svg(ZEMIN + cicek(3.1))], ['simge-android/on', 432, svg(cicek(2.5))]]) {
  const p = await b.newPage({ viewport: { width: px, height: px } }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${px}px}</style>${x}`); await p.screenshot({ path: ad + '.png', omitBackground: true }); await p.close();
}
await b.close();
