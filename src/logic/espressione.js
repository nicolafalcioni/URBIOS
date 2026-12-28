// Interprete delle formule scritte nell'archivio: legge una piccola parte di JavaScript (quella delle istruzioni in
// `views/settings/tabs/formulas/formulaPrompt.js`) e fa solo conti. Una formula può arrivare da un file di altri: il testo
// non viene mai eseguito come codice, e ciò che non è in questi elenchi non esiste.
//   espressioni   numeri, 'testo', + - * / % **, confronti, && || ??, !, condizione ? a : b
//   nomi          data.peso, data['peso'] oppure peso · Math.x e util.x · Number, parseFloat, isNaN, isFinite
//   funzioni      (function(){ const, let, var · if / else · return })()   senza cicli
const CONTI = new Map(['abs', 'acos', 'asin', 'atan', 'atan2', 'cbrt', 'ceil', 'cos', 'exp', 'floor', 'hypot', 'log', 'log10', 'log1p', 'log2', 'max', 'min', 'pow', 'round', 'sign', 'sin', 'sqrt', 'tan', 'trunc'].map((k) => [k, Math[k]]));
const COSTANTI = new Map(['E', 'LN10', 'LN2', 'LOG10E', 'LOG2E', 'PI', 'SQRT1_2', 'SQRT2'].map((k) => [k, Math[k]]));
const LIBERE = new Map([['Number', Number], ['parseFloat', parseFloat], ['isNaN', isNaN], ['isFinite', isFinite]]);
const FISSI = new Map([['true', true], ['false', false], ['null', null], ['undefined', undefined], ['NaN', NaN], ['Infinity', Infinity]]);
const PAROLE = new Set(['data', 'Math', 'util', 'function', 'return', 'if', 'else', 'const', 'let', 'var', ...LIBERE.keys(), ...FISSI.keys()]);
const LUNGHEZZA = 20000;
const PEZZI = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_$][\w$]*)|'([^'\\\n]*)'|"([^"\\\n]*)"|(=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\*\*|[-+*/%<>!?:(),.;{}[\]=]))/y;

// manca un dato che la formula chiede: non è un errore di chi l'ha scritta
export class DatoMancante extends Error {}
const no = (che) => { throw new SyntaxError(che); };

const dividi = (testo) => {
    const out = [];
    PEZZI.lastIndex = 0;
    const fine = testo.trimEnd().length;
    while (PEZZI.lastIndex < fine) {
        const da = PEZZI.lastIndex, m = PEZZI.exec(testo);
        if (!m) no(`non capisco «${testo.slice(da, da + 12).trim()}»`);
        out.push(m[1] !== undefined ? { n: Number(m[1]) } : m[2] !== undefined ? { id: m[2] } : m[5] !== undefined ? { op: m[5] } : { s: m[3] ?? m[4] });
        if (m[1] !== undefined && /[\w$]/.test(testo[PEZZI.lastIndex] || '')) no(`numero scritto male: «${testo.slice(da, da + 12).trim()}»`);
    }
    return out;
};

// i conti si fanno solo sui numeri (vero e falso valgono 1 e 0, come in JavaScript)
const numero = (v) => (typeof v === 'string' ? no(`«${v}» non è un numero`) : Number(v));
const DOPPI = {
    '+': (a, b) => numero(a) + numero(b), '-': (a, b) => numero(a) - numero(b), '*': (a, b) => numero(a) * numero(b), '/': (a, b) => numero(a) / numero(b), '%': (a, b) => numero(a) % numero(b),
    '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
    '===': (a, b) => a === b, '!==': (a, b) => a !== b, '==': (a, b) => a == b, '!=': (a, b) => a != b, // eslint-disable-line eqeqeq
};
const LIVELLI = [['===', '!==', '==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];

// testo → funzione (dati) => valore. SyntaxError se la formula non si legge.
export const leggiFormula = (testo) => {
    if (typeof testo !== 'string' || !testo.trim()) no('formula vuota');
    if (testo.length > LUNGHEZZA) no('formula troppo lunga');
    const p = dividi(testo);
    let i = 0;
    const vedi = (op, k = 0) => p[i + k]?.op === op;
    const parola = (id, k = 0) => p[i + k]?.id === id;
    const prendi = (op) => vedi(op) && !!++i;
    const serve = (op) => prendi(op) || no(`manca «${op}»`);
    const nome = () => { const id = p[i]?.id; if (!id || PAROLE.has(id)) no('manca un nome'); i++; return id; };

    // ogni nodo è una funzione (amb) => valore; amb = { dati, qui: variabili della funzione }
    const dato = (k) => ({ dati }) => {
        const v = Object.hasOwn(dati, k) ? dati[k] : undefined;
        if (k === 'eta' && !(v > 0)) throw new DatoMancante('età'); // senza data di nascita arriva zero: non è un'età
        if (k === 'sesso' && !v) throw new DatoMancante('sesso'); // altrimenti ogni «=== 'M' ? … : …» darebbe la donna
        return v !== null && typeof v === 'object' || typeof v === 'function' ? undefined : v;
    };
    const argomenti = () => {
        const out = [];
        serve('(');
        while (!vedi(')')) { out.push(espressione()); if (!prendi(',')) break; }
        serve(')');
        return out;
    };
    // (function(){ ... })()  oppure  (() => { ... })()  oppure  (() => espressione)()
    const funzione = () => {
        const freccia = vedi('(');
        if (!freccia) { i++; if (p[i]?.id) nome(); }
        serve('('); serve(')');
        if (!freccia || (serve('=>') && vedi('{'))) { const corpo = blocco(); return (amb) => corpo({ ...amb, qui: new Map(amb.qui) })?.valore; }
        return espressione();
    };
    const primario = () => {
        const t = p[i];
        if (!t) no('la formula finisce a metà');
        if (t.n !== undefined) { i++; return () => t.n; }
        if (t.s !== undefined) { i++; return () => t.s; }
        if (prendi('(')) {
            const eFunzione = parola('function') || (vedi('(') && vedi(')', 1) && vedi('=>', 2));
            const x = eFunzione ? funzione() : espressione();
            if (eFunzione && vedi('(')) { serve('('); serve(')'); serve(')'); return x; } // (function(){}())
            serve(')');
            if (eFunzione) { serve('('); serve(')'); }
            return x;
        }
        if (!t.id) no(`«${t.op}» fuori posto`);
        i++;
        if (t.id === 'Math' || t.id === 'util') {
            serve('.');
            const k = p[i++]?.id;
            if (COSTANTI.has(k)) return () => COSTANTI.get(k);
            const f = CONTI.get(k) || no(`${t.id}.${k} non si può usare`);
            const arg = argomenti();
            return (amb) => f(...arg.map((a) => numero(a(amb))));
        }
        if (t.id === 'data') {
            if (prendi('[')) { const k = p[i++]?.s; if (k === undefined) no('data[…] vuole un nome tra apici'); serve(']'); return dato(k); }
            serve('.');
            return dato(p[i++]?.id || no('manca il nome del dato'));
        }
        if (LIBERE.has(t.id)) { const f = LIBERE.get(t.id), [a = () => undefined] = argomenti(); return (amb) => f(a(amb)); }
        if (FISSI.has(t.id)) return () => FISSI.get(t.id);
        if (PAROLE.has(t.id)) no(`«${t.id}» fuori posto`);
        const letto = dato(t.id);
        return (amb) => (amb.qui.has(t.id) ? amb.qui.get(t.id) : Object.hasOwn(amb.dati, t.id) ? letto(amb) : no(`«${t.id}» non esiste`));
    };
    const unario = () => {
        if (prendi('-')) { const x = unario(); return (amb) => -numero(x(amb)); }
        if (prendi('+')) { const x = unario(); return (amb) => numero(x(amb)); }
        if (prendi('!')) { const x = unario(); return (amb) => !x(amb); }
        const base = primario();
        if (!prendi('**')) return base;
        const esp = unario();
        return (amb) => numero(base(amb)) ** numero(esp(amb));
    };
    const binario = (l) => {
        if (l === LIVELLI.length) return unario();
        let a = binario(l + 1);
        while (LIVELLI[l].includes(p[i]?.op)) {
            const f = DOPPI[p[i++].op], s = a, d = binario(l + 1);
            a = (amb) => f(s(amb), d(amb));
        }
        return a;
    };
    const e = () => { let a = binario(0); while (prendi('&&')) { const s = a, d = binario(0); a = (amb) => s(amb) && d(amb); } return a; };
    const oppure = () => {
        let a = e();
        for (;;) {
            const s = a;
            if (prendi('||')) { const d = e(); a = (amb) => s(amb) || d(amb); }
            else if (prendi('??')) { const d = e(); a = (amb) => s(amb) ?? d(amb); }
            else return a;
        }
    };
    const espressione = () => {
        const c = oppure();
        if (!prendi('?')) return c;
        const a = espressione();
        serve(':');
        const b = espressione();
        return (amb) => (c(amb) ? a(amb) : b(amb));
    };

    // istruzioni: rendono { valore } quando si incontra un return
    const blocco = () => {
        serve('{');
        const passi = [];
        while (!vedi('}')) passi.push(istruzione());
        serve('}');
        return (amb) => { for (const f of passi) { const r = f(amb); if (r) return r; } return undefined; };
    };
    const istruzione = () => {
        if (prendi(';')) return () => undefined;
        if (vedi('{')) return blocco();
        if (parola('return')) { i++; const x = espressione(); prendi(';'); return (amb) => ({ valore: x(amb) }); }
        if (parola('if')) {
            i++; serve('(');
            const c = espressione();
            serve(')');
            const a = istruzione();
            const b = parola('else') && ++i ? istruzione() : () => undefined;
            return (amb) => (c(amb) ? a(amb) : b(amb));
        }
        if (['for', 'while', 'do', 'switch'].includes(p[i]?.id)) no(`«${p[i].id}» non si può usare`);
        const nuova = ['const', 'let', 'var'].includes(p[i]?.id) && !!++i;
        const passi = [];
        do {
            const k = nome();
            const x = !nuova || vedi('=') ? serve('=') && espressione() : () => undefined;
            passi.push((amb) => { if (!nuova && !amb.qui.has(k)) no(`«${k}» non esiste`); amb.qui.set(k, x(amb)); });
        } while (prendi(','));
        prendi(';');
        return (amb) => { passi.forEach((f) => f(amb)); };
    };

    if (p[0]?.id && !PAROLE.has(p[0].id) && vedi('=', 1)) i = 2; // «BMR = 370 + …»: conta ciò che c'è dopo
    const x = espressione();
    while (prendi(';'));
    if (i < p.length) no(`«${p[i].op ?? p[i].id ?? p[i].n ?? p[i].s}» fuori posto`);
    return (dati = {}) => x({ dati, qui: new Map() });
};

// '' = si legge; altrimenti che cosa non va
export const erroreFormula = (testo) => {
    try { leggiFormula(testo); return ''; } catch (e) { return e instanceof SyntaxError ? e.message : 'formula troppo complicata'; }
};
