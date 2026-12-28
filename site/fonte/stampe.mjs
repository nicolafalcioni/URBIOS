// Le stampe di esempio del sito, dal Centro stampa vero: per ognuno dei dieci stili un PDF con le prime due pagine (site/pdf/<stile>.pdf) e le stesse da guardare (site/img/stampa/).
// Uso: npm run build:vetrina, server «sito» acceso (5300), poi  node site/fonte/stampe.mjs stile…   («documenti» = ricettario, incarico, privacy e fattura)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { S, TOCCA, chiudi, cmd, guai, js, vetrina } from './chrome.mjs';

const SITO = join(import.meta.dirname, '..'), LARGA = 1400;
mkdirSync(join(SITO, 'pdf'), { recursive: true }); mkdirSync(join(SITO, 'img/stampa'), { recursive: true });
const tocca = async (t, ms = 900) => { if (!await js(TOCCA(t))) console.log('MANCA', t); await S(ms); };
const pagine = () => js(`return [...document.querySelectorAll('.pc-pagewrap')].map((w) => w.innerText.replace(/\\s+/g, ' ').slice(0, 60))`);
const foto = async (n, nome) => {
    const [x, y, w, h] = await js(`const w=document.querySelectorAll('.pc-pagewrap')[${n}];w.scrollIntoView({block:'start',behavior:'instant'});await new Promise(r=>setTimeout(r,500));const e=[...w.querySelectorAll('*')].find(x=>{const q=x.getBoundingClientRect();return q.width>300&&Math.abs(q.height/q.width-1.414)<.02});const q=e.getBoundingClientRect();return [q.x,q.y,q.width,q.height]`);
    const f = await cmd('Page.captureScreenshot', { format: 'webp', quality: 86, clip: { x, y, width: w, height: h, scale: LARGA / w } });
    writeFileSync(join(SITO, 'img/stampa', nome + '.webp'), Buffer.from(f.data, 'base64'));
};
const pdf = async (nome, quali) => {
    const f = await cmd('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, pageRanges: quali.map((n) => n + 1).join(',') });
    const b = Buffer.from(f.data, 'base64'); writeFileSync(join(SITO, 'pdf', nome + '.pdf'), b); console.log(nome, quali.length + ' pagine', Math.round(b.length / 1024) + ' KB', guai.splice(0, 1).join());
};
await cmd('Emulation.setDeviceMetricsOverride', { width: 1500, height: 2300, deviceScaleFactor: 1, mobile: false });
for (const stile of process.argv.slice(2)) {
    const documenti = stile === 'documenti';
    await vetrina('?stile=' + (documenti ? 'elegante' : stile)); await tocca('Pino Citosi'); await tocca('Centro stampa', 2600);
    if (documenti) for (const d of ['Incarico e privacy', 'Fattura']) { await tocca('Aggiungi un documento', 500); await tocca(d, 1800); }
    await js(`const s=document.createElement('style');s.textContent='@media print{html,body,html::before,html::after,body::before,body::after{background:#fff!important}}*{scroll-behavior:auto!important}';document.head.append(s)`);   // lo sfondo dello schermo peserebbe 3 MB a pagina
    // Anteprima del Mac e iPhone sbagliano i titoli sfumati nei PDF: diventano di un colore solo
    await js(`await document.fonts.ready;for(const e of document.querySelectorAll('.pc-pages *')){const c=getComputedStyle(e);if((c.webkitBackgroundClip||c.backgroundClip)==='text')e.style.cssText+=';background:none!important;-webkit-text-fill-color:var(--accent)!important;color:var(--accent)!important'}`);
    await S(1200);
    const p = await pagine(), di = (r) => p.flatMap((t, n) => (r.test(t) ? [n] : []));
    if (!documenti) { await foto(0, stile + '-1'); await foto(1, stile + '-2'); await pdf(stile, [0, 1]); continue; }
    for (const [nome, r, quante] of [['ricettario', /^Ricettario/, 2], ['incarico', /^Incarico e privacy/, 2], ['fattura', /^Fattura/, 1]]) { const n = di(r); for (let k = 0; k < Math.min(quante, n.length); k++) await foto(n[k], `${nome}-${k + 1}`); await pdf(nome, n.slice(0, quante)); }
}
await chiudi();
