// Le figure che coprono l'attesa dell'app dal vivo (img/pz-*.webp): apre la prova su ogni schermata nominata nelle pagine e la fotografa.
// Uso: npm run build:patient, server «sito» acceso (5300), poi  node site/fonte/figure.mjs [nome…]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { S, chiudi, cmd, guai, js } from './chrome.mjs';

const SITO = join(import.meta.dirname, '..'), voglio = process.argv.slice(2), figure = new Map();
for (const p of readdirSync(SITO).filter((f) => f.endsWith('.html')))
    for (const [, tocca, nome] of readFileSync(join(SITO, p), 'utf8').matchAll(/data-app="([^"]*)".*?img\/pz-([\w-]+)\.webp/g)) figure.set(nome, tocca);
await cmd('Emulation.setDeviceMetricsOverride', { width: 402, height: 874, deviceScaleFactor: 2, mobile: false });
for (const [nome, tocca] of figure) {
    if (voglio.length && !voglio.includes(nome)) continue;
    // dentro a un riquadro, come nel sito: da sola la prova ignora `tocca`
    await cmd('Page.navigate', { url: 'http://localhost:5300/schermate/programma.css' }); await S(300);
    await js(`window.pronta=false;addEventListener('message',(e)=>{if(e.data==='urbios-pronta')window.pronta=true});document.documentElement.innerHTML='<body style="margin:0"></body>';const f=document.createElement('iframe');f.style.cssText='display:block;border:0;width:402px;height:874px';f.src=${JSON.stringify('/paziente/demo.html?tocca=' + encodeURIComponent(tocca))};document.body.appendChild(f)`);
    for (let k = 0; k < 120 && !await js('return window.pronta'); k++) await S(100);
    if (!await js('return window.pronta')) console.log('NON PRONTA');
    await S(tocca.includes('Guarda') ? 2000 : 1500);
    const { data } = await cmd('Page.captureScreenshot', { format: 'webp', quality: 82 });
    writeFileSync(join(SITO, 'img', `pz-${nome}.webp`), Buffer.from(data, 'base64'));
    console.log(nome, guai.splice(0).slice(0, 1).join());
}
await chiudi();
