// İlk çalışan dosya: açılış ekranını hemen canlandırır, uygulamanın kalanını arkadan getirir.
import { acilis } from './acilis.js';
const kok = document.querySelector('.acilis'), hash = location.hash.slice(1), ac = kok && (!hash || hash === 'karsilama') ? acilis(kok) : null;
let tanisti = false; try { tanisti = JSON.parse(localStorage.getItem('polen:ayar') || '{}').tanisti === true; } catch { /* kapalı olabilir */ }
if (kok && tanisti) { const a = kok.querySelector('.buyuk'); a.href = '#harita'; a.firstChild.textContent = 'Bugünün haritasını aç '; }
globalThis.POLEN_ACILIS = ac;
// Harita verisi önce insin; gecikirse uygulama yine de başlar.
await Promise.race([ac?.hazir, new Promise((r) => setTimeout(r, ac ? 3500 : 0)), new Promise((r) => addEventListener('hashchange', r, { once: true }))]);
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/app.css'; await new Promise((r) => { css.onload = css.onerror = r; document.head.append(css); });
await import('./app.js');
