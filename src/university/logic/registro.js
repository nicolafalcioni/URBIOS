// L'audit trail da leggere e da consegnare (relatore, rivista, comitato etico). Si scrive altrove, sempre con `annota` (caso.js): qui si legge soltanto.
// In doppio cieco non deve uscire niente che dica il braccio di qualcuno: né dalla pagina, né dal file.
import { coperto, regole } from './caso.js';
import { disegnoDi } from './catalogo.js';

const AMBITI = [[/^Apertura del cieco/, 'Cieco'], [/^Braccio «/, 'Protocollo'], [/^Randomizzazione annullata|: assegnazione\. |assegnazione manuale|assegnazione annullata manualmente/, 'Randomizzazione']];
const quando = (x) => new Date(x).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
// dalla più vecchia: [{ n, quando, ambito, cosa }]
export const vociRegistro = (studio) => (studio.registro || []).map((x, i) => ({
    n: i + 1, quando: quando(x.quando), ambito: x.su === 'piano' ? 'Piano di analisi' : x.su === 'dati' ? 'Dati' : AMBITI.find(([re]) => re.test(x.cosa))?.[1] || 'Partecipanti',
    cosa: coperto(studio) ? x.cosa.replace(/assegnazione manuale a .*$/, 'assegnazione manuale') : x.cosa,
}));

const annullate = (studio) => (studio.registro || []).filter((x) => x.annullata);
// di quale studio è il registro e che cosa contiene, detto anche a chi riceve solo il file
export const testata = (studio, ora = new Date()) => [
    ['Studio', studio.titolo], ['Disegno', disegnoDi(studio).label], ['Assegnazione', regole(studio)],
    ...(coperto(studio) ? [['Cieco', `Doppio cieco non ancora aperto: le assegnazioni non sono riportate${annullate(studio).length ? ', comprese quelle annullate' : ''}.`]] : studio.random?.aperto ? [['Cieco', `Aperto il ${studio.random.aperto.split('-').reverse().join('/')}.`]] : []),
    ['Registrazioni', String((studio.registro || []).length)], ['Esportato il', quando(ora)],
    ['Contenuto', 'Randomizzazioni e annullamenti, aperture del cieco, drop-out, correzioni dei bracci, modifiche al piano di analisi a raccolta iniziata, correzioni dei dati già salvati con il valore precedente, eliminazioni di dati. Non sono registrati il primo inserimento dei dati e le modifiche ai piani alimentari e di allenamento.'],
    ['Autenticità', 'Registro generato da URBIOS × University sul computer dello sperimentatore, senza firma elettronica.'],
];

const corrette = (studio) => (studio.registro || []).filter((x) => x.dato);
const col = (key, label, width) => ({ key, label, width });
export const fogliRegistro = (studio, ora) => [
    { name: 'Audit trail', columns: [col('n', 'N.', 6), col('quando', 'Data e ora', 22), col('ambito', 'Ambito', 20), col('cosa', 'Registrazione', 110)], rows: vociRegistro(studio) },
    ...(corrette(studio).length ? [{ name: 'Correzioni dei dati', columns: [col('quando', 'Data e ora', 22), col('codice', 'Partecipante', 14), col('variabile', 'Variabile', 34), col('visita', 'Visita', 18), col('prima', 'Valore precedente', 20), col('dopo', 'Valore nuovo', 20), col('motivo', 'Motivo', 60)], rows: corrette(studio).map((x) => ({ quando: quando(x.quando), ...x.dato })) }] : []),
    { name: 'Studio', columns: [col('voce', 'Voce', 18), col('valore', 'Valore', 110)], rows: testata(studio, ora).map(([voce, valore]) => ({ voce, valore })) },
];

const h = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const CSS_REGISTRO = `
.urg{box-sizing:border-box;position:relative;width:210mm;height:296.8mm;padding:16mm 17mm 20mm;overflow:hidden;break-after:page;font:400 9.5pt/1.45 Arial,Helvetica,sans-serif;color:#111}.urg:last-child{break-after:auto}.urg.is-lunga{height:auto;overflow:visible}
.urg-f{position:absolute;inset:0;z-index:-1;display:grid;place-items:center;opacity:.07}.urg-f svg{width:135mm;height:135mm}
.urg header{display:flex;align-items:center;justify-content:space-between;margin:0 0 6mm}.urg h1{margin:0;font-size:17pt;font-weight:600}.urg dl{display:grid;grid-template-columns:32mm 1fr;gap:1.2mm 4mm;margin:0 0 8mm}.urg dt{color:#555}.urg dd{margin:0}
.urg section{display:grid;grid-template-columns:9mm 36mm 32mm 1fr;gap:0 3mm;padding:2mm 0;border-top:1px solid #bbb;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.urg section.t{border-top:0;color:#555}
.urg footer{position:absolute;left:17mm;right:17mm;bottom:9mm;display:flex;justify-content:space-between;font-size:8.5pt;color:#555;font-variant-numeric:tabular-nums}`;
// un foglio solo, da dividere con `impaginaRegistro`. `logo` e `filigrana` = il marchio di URBIOS già disegnato (ui/Registro.jsx)
export const htmlRegistro = (studio, logo = '', ora = new Date(), filigrana = '') => `<div class="urg"><div class="urg-f">${filigrana}</div><div class="urg-c"><header>${logo}<h1>Audit trail</h1></header><dl>${testata(studio, ora).map(([a, b]) => `<dt>${h(a)}</dt><dd>${h(b)}</dd>`).join('')}</dl><section class="t"><span>N.</span><span>Data e ora</span><span>Ambito</span><span>Registrazione</span></section>${vociRegistro(studio).map((x) => `<section><span>${x.n}</span><span>${h(x.quando)}</span><span>${h(x.ambito)}</span><span>${h(x.cosa)}</span></section>`).join('')}</div><footer><span>Esportato il ${h(quando(ora))}</span><span class="n"></span></footer></div>`;
// Divide il foglio in pagine A4 vere: logo, titolo, colonne, filigrana, data e «Pagina 1 di 3» ci sono su ognuna, con qualsiasi browser
export const impaginaRegistro = (d) => {
    const primo = d.querySelector('.urg'), pezzi = [...primo.querySelectorAll('.urg-c > *')], marchio = primo.querySelector('header'), testa = primo.querySelector('section.t'), vuoto = primo.cloneNode(true), pagine = [];
    vuoto.querySelector('.urg-c').replaceChildren();
    const nuova = () => { const p = vuoto.cloneNode(true); primo.before(p); pagine.push(p); return p.querySelector('.urg-c'); };
    const max = primo.clientHeight - ['paddingTop', 'paddingBottom'].reduce((a, k) => a + parseFloat(d.defaultView.getComputedStyle(primo)[k]), 0);
    let c = nuova();
    pezzi.forEach((x) => {
        c.append(x);
        if (c.offsetHeight <= max) return;
        c = nuova(); c.append(marchio.cloneNode(true), testa.cloneNode(true), x);
        if (c.offsetHeight > max) pagine[pagine.length - 1].classList.add('is-lunga'); // una voce più lunga di una pagina non si taglia
    });
    primo.remove();
    pagine.forEach((p, i) => { p.querySelector('.n').textContent = `Pagina ${i + 1} di ${pagine.length}`; });
};
