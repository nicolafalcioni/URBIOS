// Riscrive i testi di chi-siamo.html da src/brand/chiSiamo.js. Uso: node site/fonte/pagine/chi-siamo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { TEAM, TESTI as T, conTitolo } from '../../../src/brand/chiSiamo.js';

export const PAGINA = new URL('../../chi-siamo.html', import.meta.url);
const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const [capo, ...altri] = TEAM;

// [cosa si cerca, cosa ci va]: i gruppi tra parentesi restano com'erano
const PEZZI = [
    [/(<meta name="description" content=")[^"]*/, x(T.descrizione)],
    [/(<meta property="og:description" content=")[^"]*/, x(T.descrizione)],
    [/(<section class="ingresso">.*?<div class="testo">).*?(?=<\/div>)/, `<h1>${x(T.titolo)}</h1><p>${x(T.sotto)}</p>`],
    [/()<section class="sez pag"><p>.*?<ul class="squadra">.*?<\/section>/, `<section class="sez pag"><p>${x(capo.ruolo)}</p><h2 style="margin-top:14px">${x(conTitolo(capo))}</h2><p style="margin-top:clamp(50px,6vw,96px)">${x(altri[0].ruolo)}</p><ul class="squadra">${altri.map((p) => `<li>${x(conTitolo(p))}</li>`).join('')}</ul></section>`],
    [/()<section class="sez pag due"><div class="testo"><h2>[^<]*<\/h2><\/div>.*?<\/section>/, `<section class="sez pag due"><div class="testo"><h2>${x(T.premio.titolo)}</h2></div><div class="testo"><p>${x(T.premio.testo)}</p><div class="fai"><a class="dopo" href="${x(T.premio.link)}" target="_blank" rel="noopener">${x(T.premio.tasto)}</a></div></div></section>`],
    [/(<section class="sez pag" id="nome">)<h2>[^<]*<\/h2>(?=<ul)/, `<h2>${x(T.nome.titolo)}</h2>`],
    [/(id="nome">.*?<ul[^>]*>\n).*?(?=<\/ul>)/s, T.nome.voci.map(([nome, pezzi, testo]) => `<li><b aria-label="${nome}">${pezzi.map((p, i) => (i % 2 ? `<i>${p}</i>` : p)).join('')}</b><p>${x(testo)}</p></li>`).join('\n')],
    [/(id="perche"><div class="testo">).*?(?=<\/div>)/, `<h2>${x(T.gratis.titolo)}</h2>${T.gratis.testi.map((t) => `<p>${x(t)}</p>`).join('')}`],
];

export const riscrivi = (html) => PEZZI.reduce((s, [dove, cosa]) => {
    if (!dove.test(s)) throw new Error(`chi-siamo.html è cambiata: non trovo ${dove}`);
    return s.replace(dove, (_, prima) => prima + cosa);
}, html);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(PAGINA, riscrivi(readFileSync(PAGINA, 'utf8')));
    console.log('chi-siamo.html riscritta');
}
