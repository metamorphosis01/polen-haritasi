// site/ klasörünü dist/ içine kopyalar; sw.js'e dosya listesini ve içerikten türetilen sürümü yazar.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), S = path.join(kok, 'site'), O = path.join(kok, 'dist');
fs.rmSync(O, { recursive: true, force: true }); fs.cpSync(S, O, { recursive: true });
const l = fs.readdirSync(S, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => path.relative(S, path.join(d.parentPath, d.name)).split(path.sep).join('/')).filter((f) => f !== 'sw.js' && (f === 'data/acilis.json' || !f.startsWith('data/')) && !f.endsWith('.txt')).sort();
const h = createHash('sha256'); for (const f of [...l, 'sw.js']) h.update(f).update(fs.readFileSync(path.join(S, f)));
const v = h.digest('hex').slice(0, 12), sw = fs.readFileSync(path.join(S, 'sw.js'), 'utf8');
fs.writeFileSync(path.join(O, 'sw.js'), sw.replace("'gelistirme'", `'${v}'`).replace("['./']", JSON.stringify(['./', ...l.filter((f) => f !== 'index.html')])));
console.log('dist hazır, sürüm', v, l.length, 'dosya');
