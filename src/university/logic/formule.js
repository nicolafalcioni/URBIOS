// Formule scritte da chi fa lo studio. Le legge lo stesso interprete delle Impostazioni di URBIOS (logic/espressione.js): conti, mai codice.
// formula = { id, key, label, unit, dec, modulo, equazione, esce: '' | 'percento' | 'densita' } · con `esce` è un'equazione delle pliche
import { erroreFormula, leggiFormula } from '../../logic/espressione.js';

const FUNZIONI = 'log10|log2|sqrt|cbrt|exp|abs|min|max|round|floor|ceil|pow';
const PAROLE = new Set(['data', 'Math', 'util', 'function', 'return', 'if', 'else', 'const', 'let', 'var', 'Number', 'parseFloat', 'isNaN', 'isFinite', 'true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);

// come la si scrive a mano → come la vuole l'interprete: «BD = 1,0988 − 0,0004 × (a + b)²»
export const normalizza = (testo) => {
    let t = String(testo || '').trim().replace(/^[^=<>!?(]*=(?!=)/, '').replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '**2').replace(/³/g, '**3').replace(/\^/g, '**');
    if (!/\b(pow|min|max)\s*\(/.test(t)) t = t.replace(/(\d),(\d)/g, '$1.$2');
    return t.replace(new RegExp(`(?<![.\\w])(${FUNZIONI})\\s*\\(`, 'g'), 'Math.$1(').replace(/(?<![.\w])ln\s*\(/g, 'Math.log(').trim();
};
// i dati che la formula usa
export const nomi = (testo) => {
    const t = normalizza(testo).replace(/'[^']*'|"[^"]*"/g, ' '), locali = new Set([...t.matchAll(/\b(?:const|let|var)\s+(\w+)/g)].map((m) => m[1]));
    return [...new Set([...t.replace(/\bdata\./g, ' ').matchAll(/(?<![\w.$])[A-Za-z_]\w*/g)].map((m) => m[0]))].filter((x) => !PAROLE.has(x) && !locali.has(x));
};
export const erroreDi = (testo, noti) => {
    if (!String(testo || '').trim()) return 'Scrivi l’equazione.';
    if (/(?<![.\w])log\s*\(/.test(testo)) return 'Scrivi log10( ) oppure ln( ).';
    const e = erroreFormula(normalizza(testo));
    if (e) return `Non si legge: ${e}.`;
    const strano = nomi(testo).find((n) => !noti.has(n));
    return strano ? `«${strano}» non è tra i dati.` : '';
};
const lette = new Map();
// Manca un dato, o la formula non si legge → NaN: un valore in meno, mai un numero sbagliato
export const valuta = (testo, dati) => {
    if (!lette.has(testo)) { let f = null; try { f = leggiFormula(normalizza(testo)); } catch { /* resta vuota */ } lette.set(testo, { f, usa: nomi(testo) }); }
    const { f, usa } = lette.get(testo);
    if (!f || usa.some((k) => (k === 'sesso' ? !dati.sesso : !Number.isFinite(dati[k])))) return NaN;
    try { const v = Number(f(dati)); return Number.isFinite(v) ? v : NaN; } catch { return NaN; }
};
// la stessa equazione con i nomi delle misure al posto delle chiavi
export const leggibile = (testo, voci) => { const m = new Map(voci); return String(testo || '').replace(/(?<![\w.$])(?:data\.)?([A-Za-z_]\w*)/g, (x, k) => (m.has(k) ? m.get(k) : x)); };
