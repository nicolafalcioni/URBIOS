// Le schermate delle pagine University: è il programma vero, con lo studio di esempio, a finestra intera (1680 x 1050): mai più piccola, altrimenti sembra ingrandito.
// Uso: npm run dev:university (acceso), poi node site/fonte/uni-schermo.mjs (scrive site/img/uni-raccolta, uni-analisi, uni-risultati, uni-audit .webp)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chiudi, cmd, js, S } from './chrome.mjs';
const fino = async (x) => { for (let k = 0; k < 200; k++) { if (await js(`return !!(${x})`)) return; await S(100); } throw new Error('Non trovo: ' + x); };
const tasto = (r) => `[...document.querySelectorAll('button')].find((b)=>${r}.test(b.innerText.trim()+' '+(b.getAttribute('aria-label')||'')))`;
await cmd('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1050, deviceScaleFactor: 1.5, mobile: false });
await cmd('Page.navigate', { url: 'http://localhost:5302/' });
await fino(`${tasto('/^Audit trail/')}||${tasto('/esempio/i')}`);
if (!await js(`return !!${tasto('/^Audit trail/')}`)) { await js(`${tasto('/esempio/i')}.click()`); await fino(tasto('/^Audit trail/')); }
for (const [nome, r] of [['raccolta', '/^Raccolta/'], ['analisi', '/^Analisi/'], ['risultati', '/^Risultati/'], ['audit', '/^Audit trail/']]) {
    await js(`${tasto(r)}.click()`); await S(2000);
    const f = await cmd('Page.captureScreenshot', { format: 'webp', quality: 84 }); writeFileSync(join(import.meta.dirname, `../img/uni-${nome}.webp`), Buffer.from(f.data, 'base64'));
}
await chiudi();
