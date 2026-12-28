// Le schermate del programma per il sito: apre la vetrina, tocca i tasti indicati e salva il codice della schermata così com'è, senza script
// (site/schermate/<nome>.html, più programma.css e i caratteri delle icone in comune).
// Uso: npm run build:vetrina, server «sito» acceso (5300), poi  node site/fonte/schermate.mjs [nome…]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { S, TOCCA, chiudi, cmd, guai, js, vetrina } from './chrome.mjs';

const MAC = [1440, 900], TEL = [402, 874];
// nome: [misura, tasti da toccare, larghezza dei gruppi separata da virgole]; «!600» aspetta, «^300» scorre
const SCHERMATE = JSON.parse(readFileSync(join(import.meta.dirname, 'schermate.json'), 'utf8'));
const USCITA = join(import.meta.dirname, '../schermate'), FATTA = join(import.meta.dirname, '../../dist-vetrina/assets');

// Quello che il browser ha in memoria (valori dei campi, disegni, stili aggiunti dal codice) si scrive nel documento; gli script spariscono.
const FERMA = `
  for (const el of document.querySelectorAll('input')) { if (el.type==='checkbox'||el.type==='radio') el.toggleAttribute('checked', el.checked); else el.setAttribute('value', el.value); }
  for (const el of document.querySelectorAll('textarea')) el.textContent = el.value;
  for (const el of document.querySelectorAll('select')) [...el.options].forEach((o, i) => o.toggleAttribute('selected', i === el.selectedIndex));
  for (const el of document.querySelectorAll('canvas')) { const i = new Image(); i.src = el.toDataURL('image/webp', .9); i.className = el.className; i.style.cssText = el.style.cssText + ';width:' + el.clientWidth + 'px;height:' + el.clientHeight + 'px'; el.replaceWith(i); }
  for (const el of document.querySelectorAll('*')) { if (el.scrollTop > 2 && el !== document.scrollingElement) { const alto = el.scrollTop; [...el.children].forEach((f) => { if (getComputedStyle(f).position !== 'fixed') f.style.translate = '0 -' + alto + 'px'; }); } if (el.scrollLeft > 2) { const x = el.scrollLeft; [...el.children].forEach((f) => { f.style.translate = '-' + x + 'px 0'; }); } }
  for (const el of document.querySelectorAll('style')) if (!el.textContent.trim() && el.sheet) el.textContent = [...el.sheet.cssRules].map((r) => r.cssText).join('');
  document.querySelectorAll('script,noscript,link,[aria-live]:not(ul,section)').forEach((e) => e.remove());
  const testa = document.head.innerHTML; const attr = [...document.documentElement.attributes].map((a) => a.name + '="' + a.value.replace(/"/g, '&quot;') + '"').join(' ');
  return '<!doctype html>\\n<html ' + attr + '>\\n<head>' + testa + '<link rel="stylesheet" href="programma.css"><style>*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;scrollbar-width:none!important}.hs-main::before{animation:none!important;filter:blur(34px) saturate(2.6)!important}.hs-glass{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}</style></head>\\n<body class="' + document.body.className + '" style="' + document.body.style.cssText.replace(/"/g, '&quot;') + '">' + document.body.innerHTML + '</body>\\n</html>\\n';`;

// sempre chiare, anche per chi guarda il sito con il telefono in modalità scura
const CHIARE = (x) => x.replace(/\(\s*prefers-color-scheme:\s*dark\s*\)/g, '(max-width:1px)').replace(/env\(safe-area-inset-top[^)]*\)/g, 'var(--tacca,0px)').replace(/env\(safe-area-inset-bottom[^)]*\)/g, 'var(--riga,0px)');

mkdirSync(USCITA, { recursive: true });
for (const f of readdirSync(FATTA)) if (/\.woff2$/.test(f) && !existsSync(join(USCITA, f))) cpSync(join(FATTA, f), join(USCITA, f));
writeFileSync(join(USCITA, 'programma.css'), CHIARE(readFileSync(join(FATTA, readdirSync(FATTA).find((f) => f.endsWith('.css'))), 'utf8')));
const voglio = process.argv.slice(2);
for (const [nome, tasti] of Object.entries(SCHERMATE)) {
    if (voglio.length && !voglio.includes(nome)) continue;
    const [w, h] = nome.startsWith('t-') ? TEL : MAC, manca = [];
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 700 }); await cmd('Emulation.setTouchEmulationEnabled', { enabled: w < 700 });
    await vetrina();
    for (const t of tasti) {
        if (t[0] === '!') await S(+t.slice(1)); else if (t.startsWith('js:')) { await js(t.slice(3)); await S(700); } else { if (!await js(TOCCA(t))) manca.push(t); await S(900); }
    }
    await S(700);
    const tastiOra = process.env.TASTI && await js(`return [...document.querySelectorAll('button,a,[role=button]')].filter(x=>x.getClientRects().length).map(x=>(x.innerText.trim()||x.getAttribute('aria-label')||x.title||'?').replace(/\\n+/g,' / ').slice(0,30)).join(' | ').slice(0,1100)`);
    const html = CHIARE(await js(FERMA)).replace('</head>', w < 700 ? '<style>:root{--tacca:48px;--riga:18px}</style></head>' : '</head>'); writeFileSync(join(USCITA, nome + '.html'), html);
    console.log(nome, Math.round(html.length / 1024) + ' KB', manca.length ? 'MANCA ' + manca.join(', ') : '', tastiOra || '', guai.splice(0).slice(0, 1).join());
}
await chiudi();
