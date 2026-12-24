// Elle çizilmiş bitki ve simge çizimleri.
const P = {
 "zeytin": "<path d=\"M8 40C18 34 30 22 40 8\" fill=\"none\" stroke=\"#6B7F3A\" stroke-width=\"2.5\" stroke-linecap=\"round\"></path><path d=\"M18 33C10 32 7 27 7 21c7 1 11 5 11 12z\" fill=\"#7FA650\"></path><path d=\"M27 24c-7-2-9-7-8-13 6 2 9 7 8 13z\" fill=\"#7FA650\"></path><path d=\"M24 28c7 3 12 1 15-4-6-3-11-1-15 4z\" fill=\"#98BC62\"></path><ellipse cx=\"25\" cy=\"38\" rx=\"5\" ry=\"6.5\" transform=\"rotate(-30 25 38)\" fill=\"#55692B\"></ellipse><ellipse cx=\"38\" cy=\"32\" rx=\"4.5\" ry=\"6\" transform=\"rotate(-25 38 32)\" fill=\"#6E8537\"></ellipse>",
 "cayir": "<g fill=\"none\" stroke=\"#4E9A4B\" stroke-width=\"2.5\" stroke-linecap=\"round\"><path d=\"M24 44V14\"></path><path d=\"M24 44C22 34 16 28 9 25\"></path><path d=\"M24 44c2-8 8-14 15-16\"></path></g><g fill=\"#E8B931\"><ellipse cx=\"24\" cy=\"9\" rx=\"3\" ry=\"5.5\"></ellipse><ellipse cx=\"19\" cy=\"15\" rx=\"2.7\" ry=\"5\" transform=\"rotate(-28 19 15)\"></ellipse><ellipse cx=\"29\" cy=\"15\" rx=\"2.7\" ry=\"5\" transform=\"rotate(28 29 15)\"></ellipse><ellipse cx=\"19\" cy=\"23\" rx=\"2.7\" ry=\"5\" transform=\"rotate(-28 19 23)\"></ellipse><ellipse cx=\"29\" cy=\"23\" rx=\"2.7\" ry=\"5\" transform=\"rotate(28 29 23)\"></ellipse></g>",
 "servi": "<path d=\"M22 38h4v7h-4z\" fill=\"#8A6242\"></path><path d=\"M24 3c8 10 10 20 9 27-1 6-4 9-9 9s-8-3-9-9c-1-7 1-17 9-27z\" fill=\"#2F7D55\"></path><path d=\"M24 10c3 7 4 15 3 24\" fill=\"none\" stroke=\"#6BB487\" stroke-width=\"2\" stroke-linecap=\"round\"></path>",
 "cam": "<path d=\"M22 36h4v9h-4z\" fill=\"#8A6242\"></path><path d=\"M24 3l10 13h-5l8 10h-6l8 11H9l8-11h-6l8-10h-5z\" fill=\"#3F9468\"></path>",
 "cinar": "<path d=\"M24 45V24\" stroke=\"#8A6242\" stroke-width=\"2.5\" stroke-linecap=\"round\"></path><path d=\"M24 3l5 9 7-3-1 9 9-1-5 8 4 6-11 2-8 5-8-5-11-2 4-6-5-8 9 1-1-9 7 3z\" fill=\"#8CBF4D\"></path><path d=\"M24 34V14M24 32l11-9M24 32l-11-9\" stroke=\"#5E8F2D\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"></path>",
 "findik": "<path d=\"M24 12c9 0 14 6 14 14 0 9-7 15-14 18-7-3-14-9-14-18 0-8 5-14 14-14z\" fill=\"#C98B4A\"></path><path d=\"M18 22c-2 5 0 11 3 15M30 20c2 5 1 12-2 17\" fill=\"none\" stroke=\"#A66C30\" stroke-width=\"1.800\" stroke-linecap=\"round\"></path><path d=\"M24 4c6 0 13 3 17 9l-6 1 2 7-7-4-2 8-5-7-5 7-2-8-7 4 2-7-6-1C12 7 18 4 24 4z\" fill=\"#7FA650\"></path>",
 "hus": "<path d=\"M21 20h6v25h-6z\" fill=\"#F4F4EE\" stroke=\"#8B9A9E\" stroke-width=\"1.200\"></path><path d=\"M21 28h3M24 34h3M21 40h3\" stroke=\"#445\" stroke-width=\"1.800\"></path><path d=\"M24 3c11 3 15 11 13 17-2 7-8 8-13 8s-11-1-13-8C9 14 13 6 24 3z\" fill=\"#9CCB5B\"></path>",
 "mese": "<path d=\"M24 45V20\" stroke=\"#8A6242\" stroke-width=\"2.500\" stroke-linecap=\"round\"></path><path d=\"M24 4c5 0 5 4 5 6 5-1 7 3 5 7 5 0 6 5 3 8 3 3 1 8-4 8-3 0-6 3-9 6-3-3-6-6-9-6-5 0-7-5-4-8-3-3-2-8 3-8-2-4 0-8 5-7 0-2 0-6 5-6z\" fill=\"#5EA35A\"></path>",
 "ot": "<path d=\"M24 45V20\" stroke=\"#4E9A4B\" stroke-width=\"2.500\"></path><path d=\"M24 30c-9 0-14-4-15-11 8 0 14 3 15 11zM24 25c9 0 14-4 15-11-8 0-14 3-15 11z\" fill=\"#6DB26A\"></path><path d=\"M24 22c-5-6-5-12 0-19 5 7 5 13 0 19z\" fill=\"#8CC97F\"></path>"
};
const I = {
 "map": "<path d=\"M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z\"></path><circle cx=\"12\" cy=\"9.500\" r=\"2.500\"></circle>",
 "road": "<path d=\"M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3\"></path>",
 "cal": "<rect x=\"3.500\" y=\"5\" width=\"17\" height=\"15.500\" rx=\"3\"></rect><path d=\"M3.500 10h17M8 3v4M16 3v4\"></path>",
 "heart": "<path d=\"M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z\"></path>",
 "umb": "<path d=\"M12 3v2M3 13a9 8 0 0 1 18 0zM12 13v6a2 2 0 0 0 4 0\"></path>",
 "home": "<path d=\"M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19z\"></path><path d=\"M10 20v-6h4v6\"></path>",
 "walk": "<circle cx=\"13\" cy=\"4.500\" r=\"1.800\"></circle><path d=\"M8 21l3-6-1-6 4 1 2 3h3M10 9l-3 3M11 15l4 6\"></path>",
 "car": "<path d=\"M4 16v-4l2-5.500A2 2 0 0 1 8 5h8a2 2 0 0 1 2 1.500l2 5.500v4zM4 12h16M7 16v3M17 16v3\"></path>",
 "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"></circle><path d=\"M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400\"></path>",
 "arr": "<path d=\"M5 12h14M13 6l6 6-6 6\"></path>",
 "plus": "<path d=\"M12 5v14M5 12h14\"></path>",
 "minus": "<path d=\"M5 12h14\"></path>",
 "info": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle><path d=\"M12 11v5M12 8v.1\"></path>",
 "gps": "<circle cx=\"12\" cy=\"12\" r=\"6\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.5\"></circle><path d=\"M12 2.5V6M12 18v3.5M2.500 12H6M18 12h3.500\"></path>",
 "ruz": "<path d=\"M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2.500 2.500 0 1 1-2.500 2.500\"></path>",
 "swap": "<path d=\"M4 8h14l-3.500-3.500M20 16H6l3.500 3.500\"></path>",
 "back": "<path d=\"M19 12H5M11 6l-6 6 6 6\"></path>"
};
const ORG = [
 "<path d=\"M13 3c0 5-1 7-4 11-1.500 2-.5 4.500 2 4.500 1 1.800 3.500 1.800 4.500 0 2 0 2.500-2 1.500-3.500\"></path>",
 "<path d=\"M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z\"></path><circle cx=\"12\" cy=\"12\" r=\"2.800\"></circle>",
 "<path d=\"M12 3v8M12 9l-3 3M12 9l3 3\"></path><path d=\"M9 7c-4 1-6 6-6 11 0 2 1.500 2.500 3 2 2-.6 3-1 3-3zM15 7c4 1 6 6 6 11 0 2-1.500 2.500-3 2-2-.6-3-1-3-3z\"></path>",
 "<path d=\"M7 21v-6l-2.500-4a1.500 1.500 0 0 1 2.500-1.500l1.500 2V5a1.500 1.500 0 0 1 3 0V4a1.500 1.500 0 0 1 3 0v1.500a1.500 1.500 0 0 1 3 0V8a1.500 1.500 0 0 1 2.500 1v6c0 2-1 3-2 4v2\"></path>"
];
export const bitkiCiz = (k, s = 40) => `<svg class="cz" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${P[k]}</svg>`;
export const simge = (k, s = 26, w = 2.2) => `<svg class="cz" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${typeof k === 'number' ? ORG[k] : I[k]}</svg>`;
const INK = '#17414A';
const yuv = (x) => +x.toFixed(1);
/** Dil çiçeği: ucu üç dişli, iki damarlı. Dibi (0,0), boyu 40. */
const DIL = 'M-2 0C-5.600-11-6.400-27-4.800-36.500Q-3.400-39.500-1.700-37.400Q0-40.400 1.700-37.400Q3.400-39.500 4.800-36.500C6.400-27 5.600-11 2 0Z', DAMAR = 'M-1.200-5C-2.600-15-2.900-25-2.300-33M1.200-5C2.600-15 2.900-25 2.300-33';
const dil = (x, y, a, dolgu, boy = 1, damar = true) => `<g transform="translate(${x} ${y}) rotate(${yuv(a)}) scale(1 ${boy})"><path d="${DIL}" fill="${dolgu}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>${damar ? `<path d="${DAMAR}" fill="none" stroke="#9DB4BA" stroke-width=".8" stroke-linecap="round"/>` : ''}</g>`;
/** Papatya başı, üstten: iki sıra dil çiçeği, ortada altın açıyla dizilmiş tüp çiçekler (dışta açmış, içte tomurcuk). */
export function papatya(s, sinif = 'cz papatya') {
  const N = 13, sira = (kay, r, dolgu, boy) => Array.from({ length: N }, (_, i) => { const a = (i * 360) / N + kay, t = (a * Math.PI) / 180; return dil(yuv(60 + r * Math.sin(t)), yuv(60 - r * Math.cos(t)), a, dolgu, boy); }).join('');
  const nokta = (b, e) => { let d = ''; for (let i = b; i < e; i++) { const r = 18.6 * Math.sqrt((i + 0.5) / 110), a = i * 2.39996; d += `M${yuv(60 + r * Math.cos(a))} ${yuv(60 + r * Math.sin(a))}h0`; } return d; };
  return `<svg class="${sinif}" width="${s}" height="${s}" viewBox="0 0 120 120" aria-hidden="true"><g class="yaprak">${sira(360 / N / 2, 16, '#E6EEF0', 1.02)}${sira(0, 16, '#fff', 1.04)}</g><circle cx="60" cy="60" r="21" fill="#E9A91C" stroke="${INK}" stroke-width="1.3"/><g fill="none" stroke-linecap="round"><path d="${nokta(42, 110)}" stroke="#8A5A00" stroke-width="3.500"/><path d="${nokta(42, 110)}" stroke="#FFD65A" stroke-width="2.300"/><path d="${nokta(0, 42)}" stroke="#7E7A12" stroke-width="2.700"/><path d="${nokta(0, 42)}" stroke="#D3CE4A" stroke-width="1.600"/></g></svg>`;
}
/** Günlükteki üç hal, yandan: 0 açık, 1 yarı kapalı, 2 kapanıp eğilmiş papatya. */
export function papatyaHali(hal, s) {
  const [acik, n, egim] = [[84, 11, 0], [40, 9, 0], [15, 6, 138]][hal], x = hal === 2 ? 78 : 60, y = hal === 2 ? 46 : 58;
  const L = Array.from({ length: n }, (_, i) => -acik + (2 * acik * i) / (n - 1)).sort((a, b) => Math.abs(b) - Math.abs(a));
  return `<svg class="cz" width="${s}" height="${s}" viewBox="0 0 120 120" aria-hidden="true"><path d="${hal === 2 ? 'M56 116C52 80 50 34 66 32Q75 32 78 44' : 'M60 116C58 98 61 84 60 66'}" fill="none" stroke="#3F7F4C" stroke-width="3.400" stroke-linecap="round"/><path d="${hal === 2 ? 'M53 92Q40 90 34 78M53 84Q62 82 68 72' : 'M59 98Q44 96 37 84M59 92Q72 90 80 78'}" fill="none" stroke="#3F7F4C" stroke-width="2.600" stroke-linecap="round"/><g transform="rotate(${egim} ${x} ${y})">${hal === 0 ? `<path d="M${x - 15} ${y - 3}Q${x} ${y - 24} ${x + 15} ${y - 3}Z" fill="#F2BC2E" stroke="${INK}" stroke-width="1.3"/>` : ''}${L.map((a) => dil(x + yuv(a / 9), y - 3, a, '#fff', hal === 0 ? 1.08 : 1.12)).join('')}<path d="M${x - 13} ${y - 6}Q${x - 11} ${y + 9} ${x} ${y + 9}Q${x + 11} ${y + 9} ${x + 13} ${y - 6}Q${x} ${y + 1} ${x - 13} ${y - 6}Z" fill="#7FB46E" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/></g></svg>`;
}
export const HAP = `<svg class="cz" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><g transform="rotate(-40 14 14)"><rect x="3" y="9" width="22" height="10" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M14 9h6a5 5 0 0 1 0 10h-6z" fill="#FFAE42" stroke="${INK}" stroke-width="2"/></g></svg>`;
export const TIK = '<svg class="cz" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="#DDF3C8"/><path d="M9.500 17.500l5 5 10-11" fill="none" stroke="#1F7A4D" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
