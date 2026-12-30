// Le equazioni mostrate sono quelle che il programma calcola davvero:  node --test src/components/patient/diet/test/formule.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { calculateRMR } from '../logic/clinicalFormulas.js';
import { FONTI, KCAL_KG, LIVELLI, SIMBOLI, SOMMARIO, libroDieta } from '../logic/formule.js';
import { MAX, MIN, PASSO, PESO, TETTO, sistemaGrammi } from '../logic/grammi.js';
import { inLinea, leggiTex } from '../logic/leggiTex.js';
import { METABOLISMO, applicaMetabolismo } from '../logic/metabolismo.js';
import { NUTRIENTI, daMostrare, obiettiviPasti } from '../logic/obiettiviPasti.js';
import { partiDelPasto, percentualiMacro } from '../logic/macroPasto.js';
import { readFileSync } from 'node:fs';

const N = Number(process.env.PROVE) || 2000, somma = (l) => l.reduce((a, b) => a + b, 0);
// rifà il conto di un esempio: a sinistra e a destra dell'uguale
const conto = (es) => {
    let x = es.replace(/\\text\{[^}]*\}/g, '').replace(/\\left|\\right/g, '').replace(/\\cdot/g, '*').replace(/(\d),(\d)/g, '$1.$2');
    while (/\\frac/.test(x)) { const y = x.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))'); assert.notEqual(y, x, es); x = y; }
    return x.split('=').map((l) => Function(`return (${l})`)());
};
test('metabolismo: i coefficienti scritti danno lo stesso numero del calcolo, per ogni formula', async () => {
    await fc.assert(fc.property(fc.constantFrom(...Object.keys(METABOLISMO)), fc.constantFrom('M', 'F'), fc.integer({ min: 3, max: 220 }), fc.integer({ min: 50, max: 215 }), fc.integer({ min: 0, max: 100 }), (formula, sex, w, h, a) => {
        const vero = calculateRMR({ formula, sex, weight: w, height: h, age: a });
        assert.ok(Math.abs(applicaMetabolismo(METABOLISMO[formula][sex], { w, h, a }) - vero) < 1e-6, `${formula} ${sex}`);
    }), { numRuns: N });
});
const DIST = [['Colazione', 20], ['Pranzo', 45], ['Cena', 35]].map(([name, value]) => ({ name, value }));
const cibo = fc.record({ kcal: fc.integer({ min: 20, max: 900 }), c: fc.integer({ min: 0, max: 90 }), p: fc.integer({ min: 0, max: 60 }), f: fc.integer({ min: 0, max: 60 }), weight: fc.integer({ min: 5, max: 400 }) });
test('esempi con i numeri del giorno: rifacendo il conto torna', async () => {
    let fatti = 0;
    await fc.assert(fc.property(fc.array(cibo, { minLength: 1, maxLength: 6 }), fc.constantFrom('M', 'F'), fc.integer({ min: 45, max: 130 }), fc.integer({ min: 150, max: 200 }), fc.integer({ min: 19, max: 78 }), fc.constantFrom('actual', 'ideal', 'adjusted'), fc.constantFrom('mifflin', 'harris', 'katch'), fc.integer({ min: -25, max: 20 }), (cibi, sex, weight, height, age, weightTarget, formula, adj) => {
        const calcData = { sex, weight, height, age, formula, weightTarget, fatPct: 20, laf: 1.5, kcalAdjustPct: adj, distribution: DIST };
        const kcal = Math.round(Math.round(calculateRMR(calcData)) * 1.5 * (1 + adj / 100));
        const day = { meals: DIST.map((d, i) => ({ id: `m${i}`, title: d.name, items: i ? [] : cibi.map((x, j) => ({ ...x, id: `i${j}`, name: `Cibo ${j}`, subs: j ? [] : [{ id: 's', name: 'Altro', kcal: 100, mode: 'kcal' }] })) })) };
        const blocchi = libroDieta({ calcData, day, kcal, macro: { c: 50, p: 20, f: 30 } }).capitoli.flatMap((c) => c.blocchi);
        assert.ok(blocchi.find((b) => b.id === 'energia').es, 'le calorie del giorno hanno il loro esempio');
        blocchi.filter((r) => r.es).forEach((r) => {
            const [a, b] = conto(r.es);
            // gli addendi sullo schermo sono arrotondati: il conto torna entro quello scarto
            assert.ok(Number.isFinite(a) && Math.abs(a - b) <= Math.max(1.5, Math.abs(b) * 0.06), `${r.id}: ${r.es} → ${a} e ${b}`); fatti += 1;
        });
    }), { numRuns: Math.min(N, 1500) });
    assert.ok(fatti > 10000);
});
test('energia assegnata a mano: si dice, e si mostra il livello di attività a cui corrisponde', () => {
    const dati = { calcData: { sex: 'M', weight: 84.6, height: 180, age: 38, formula: 'mifflin', laf: 1.55, kcalAdjustPct: -15 }, day: { meals: [] }, macro: { c: 48, p: 22, f: 30 } };
    const blocchi = (kcal) => libroDieta({ ...dati, kcal }).capitoli.find((c) => c.id === 'energia').blocchi;
    const mano = blocchi(1800), i = mano.findIndex((b) => /assegnata direttamente/.test(b.t || ''));
    assert.equal(mano.find((b) => b.id === 'energia').es, null); assert.match(mano[i].t, /Invertendo la \(3\.\d\)/); assert.match(mano[i + 1].es, /= 1,186$/); const [a, b] = conto(mano[i + 1].es); assert.ok(Math.abs(a - b) < 1e-3);
    const conti = blocchi(2353); assert.match(conti.find((b) => b.id === 'energia').es, /= 2353/); assert.ok(!conti.some((b) => /assegnata direttamente/.test(b.t || '')));
});
test('senza dati non inventa: niente esempi, nessun errore', () => {
    [{}, { sex: 'F', formula: 'katch' }, { formula: 'boh', weight: 'x' }].forEach((calcData) => [{ meals: [] }, { meals: [{ id: 'a', title: 'Pranzo', items: [] }] }].forEach((day) => {
        const t = JSON.stringify(libroDieta({ calcData, day })); assert.ok(!/NaN|undefined|Infinity/.test(t), t.match(/.{30}(NaN|undefined|Infinity).{10}/)?.[0]);
    }));
});
test('le parti di un pasto e le % dei macro sommano 100, e coincidono con l’obiettivo quando il piatto lo centra', async () => {
    await fc.assert(fc.property(fc.array(cibo, { minLength: 1, maxLength: 9 }), (cibi) => {
        const items = cibi.map((x, i) => ({ ...x, id: `i${i}` })), parti = Object.values(partiDelPasto({ items }));
        assert.equal(somma(parti), 100); assert.ok(parti.every((x) => Number.isInteger(x) && x >= 0));
        const tot = Object.fromEntries(['c', 'p', 'f'].map((k) => [k, somma(items.map((i) => (i[k] * i.weight) / 100))])), pct = percentualiMacro(tot);
        if (pct) assert.equal(somma(NUTRIENTI.map((k) => pct[k])), 100); else assert.equal(somma(Object.values(tot)), 0);
    }), { numRuns: N });
    const o = obiettiviPasti({ meals: [{ id: 'a', title: 'Cena' }], kcal: 1800, macro: { c: 48, p: 22, f: 30 }, dist: [{ name: 'Cena', value: 100 }] });
    assert.deepEqual(percentualiMacro(o[0]), daMostrare(o)[0].pct);
    assert.deepEqual(partiDelPasto({ items: [{ id: 'x', kcal: 0, weight: 100 }] }), { x: 0 }); assert.equal(percentualiMacro({ c: 0, p: 0, f: 0 }), null);
});

// tutto ciò che si legge, per ogni formula e massa di riferimento
const libri = () => ['mifflin', 'harris', 'katch', 'schofield_60', 'fao_0_12_breast'].flatMap((formula) => ['ideal', 'adjusted', 'actual'].map((weightTarget) => {
    const day = { title: 'Lunedì {x}', meals: [{ id: 'a', title: 'Pranzo $1 \\ {', items: [{ id: 'b', name: 'Pane \\frac{', kcal: 250, c: 50, p: 8, f: 2, weight: 60, subs: [{ name: 'Riso }$', kcal: 340, mode: 'kcal' }] }] }] };
    return libroDieta({ calcData: { sex: 'F', age: 30, weight: 60, height: 165, fatPct: 25, laf: 1.5, formula, weightTarget, distribution: [{ name: 'Pranzo', value: 100 }] }, day, kcal: 1900, macro: { c: 50, p: 20, f: 30 } });
}));
const testiDi = (libro) => libro.capitoli.flatMap((c) => c.blocchi.flatMap((b) => [b.t, b.fig, ...(b.voci || []), ...(b.testa || []), ...(b.righe || []).flat()])).filter(Boolean);
test('LaTeX: graffe pari e solo comandi che si sanno disegnare, in ogni formula, tabella e simbolo', () => {
    libri().forEach((libro) => {
        const testi = testiDi(libro);
        testi.forEach((x) => assert.equal(x.split('$').length % 2, 1, x));
        const tutte = [...testi.flatMap((x) => x.split('$').filter((_, i) => i % 2)), ...libro.capitoli.flatMap((c) => c.blocchi.flatMap((b) => [b.eq, b.es]))].filter(Boolean);
        assert.ok(tutte.length > 100);
        tutte.forEach((t) => {
            let n = 0; [...t].forEach((c) => { n += c === '{' ? 1 : c === '}' ? -1 : 0; assert.ok(n >= 0, t); }); assert.equal(n, 0, t);
            leggiTex(t); // un comando che non conosce, o una graffa non chiusa, è un errore
            assert.ok(!/undefined|\\|\[object/.test(inLinea(t)), inLinea(t));
        });
    });
});
test('struttura: rimandi e fonti tutti risolti, numeri unici, ogni equazione del basale per entrambi i sessi', () => {
    libri().forEach(({ capitoli, fonti }) => {
        const testi = testiDi({ capitoli }), b = capitoli.flatMap((c) => c.blocchi), n = b.filter((x) => x.eq).map((x) => x.n);
        testi.forEach((x) => assert.ok(!/\{(eq|tab|fig|cap|cit):/.test(x) && !/undefined|NaN/.test(x), x));
        assert.equal(new Set(n).size, n.length); assert.equal(fonti.length, Object.keys(FONTI).length, 'ogni fonte in elenco è citata');
        [...testi.join(' ').matchAll(/\[([\d, ]+)\]/g)].forEach(([, l]) => l.split(', ').forEach((x) => assert.ok(+x >= 1 && +x <= fonti.length)));
        ['mifflin', 'harris', 'harris18', 'wh18', 'wh30', 'mj18', 'mj30', 'ideale'].forEach((id) => assert.match(b.find((x) => x.id === id).eq, /uomo.*donna/s));
        assert.equal(b.find((x) => x.id === 'fao').righe.length, 6);
        // ogni equazione numerata serve a qualcosa: è richiamata nel testo, oppure è introdotta dai due punti della frase che la precede
        b.forEach((x, i) => { if (x.eq) assert.ok(testi.some((t) => t.includes(x.n)) || /:$/.test(b[i - 1].t || '') || b[i - 1].eq, x.id); });
        // dove si nomina un'equazione del metabolismo in un'altra parte del libro, c'è il suo numero
        assert.match(testi.find((t) => /revisione sistematica/.test(t)), /Mifflin-St Jeor \(2\.\d+\)/);
        testi.forEach((x) => assert.ok(!/\(\(\d+\.\d+\)/.test(x), `doppia parentesi: ${x}`));
        assert.ok(![...testi, ...SOMMARIO, ...SIMBOLI.flat()].some((x) => /[–—]/.test(x)), 'niente trattini lunghi');
    });
    // i livelli di attività scritti sono quelli che si scelgono negli Obiettivi
    const scelte = [...readFileSync(new URL('../guided/guidedLogic.js', import.meta.url), 'utf8').matchAll(/id: '\w+', label: '([^']+)'.*laf: ([\d.]+) \}/g)].map((m) => [m[1], Number(m[2])]);
    assert.deepEqual(LIVELLI, scelte);
});
test('la costante della regola statica è la stessa della schermata Rotta, e le equazioni MJ tornano a quelle in kcal', () => {
    assert.match(readFileSync(new URL('../../../../rotta/logic/calcoli.js', import.meta.url), 'utf8'), new RegExp(`KCAL_KG = ${KCAL_KG};`));
    const b = libri()[0].capitoli.flatMap((c) => c.blocchi), numeri = (id) => b.find((x) => x.id === id).eq.match(/\d+(,\d+)?/g).map((x) => Number(x.replace(',', '.')));
    // coefficienti pubblicati (Schofield 1985): uomo e donna, 18-29 e 30-59 anni
    assert.deepEqual(numeri('mj18'), [0.063, 0.042, 2.953, 0.057, 1.184, 0.411]); assert.deepEqual(numeri('mj30'), [0.048, 0.011, 3.67, 0.034, 0.006, 3.53]);
});
test('figure: numerate, citate nel testo prima di comparire, con dati finiti e barre di errore dichiarate', () => {
    const trame = [...readFileSync(new URL('../guided/Figura.jsx', import.meta.url), 'utf8').match(/const TRAME = \{([\s\S]*?)\n\};/)[1].matchAll(/^ {4}(\w+):/gm)].map((m) => m[1]);
    libri().forEach((libro) => {
        const b = libro.capitoli.flatMap((c) => c.blocchi), figure = b.filter((x) => x.fig);
        assert.deepEqual(figure.map((x) => x.id), ['formule', 'peso', 'categorie', 'pasti', 'copertura', 'ricalcolo', 'distribuzione', 'numero']); assert.deepEqual(figure.map((x) => x.n), figure.map((_, i) => i + 1));
        figure.forEach((f) => {
            const qui = b.indexOf(f), numeri = [];
            assert.ok(b.slice(0, qui).some((x) => new RegExp(`Figura ${f.n}(?!\\d)`).test(x.t || '')), `${f.id} non è citata prima`);
            JSON.stringify(f.g, (k, x) => { if (typeof x === 'number') numeri.push(x); assert.ok(x !== undefined && !Number.isNaN(x), f.id); return x; });
            assert.ok(numeri.length > 1 && numeri.every(Number.isFinite), f.id); assert.ok(f.g.descrizione && !/undefined|NaN/.test(f.g.descrizione));
            [...(f.g.serie || []).map((x) => (Array.isArray(x) ? x[1] : x.trama)), ...(f.g.voci || []).map((x) => x.trama), ...(f.g.righe || []).map((x) => x[3])].filter(Boolean).forEach((x) => assert.ok(trame.includes(x), x));
            const errori = (f.g.tipo === 'barre' && f.g.gruppi.some(([, l]) => l.some((x) => x[1] > 0))) || (f.g.tipo === 'righe' && f.g.righe.some((x) => x[2] > 0)) || (f.g.tipo === 'linee' && f.g.serie.some((x) => x.punti.some((y) => y[2] > 0)));
            if (errori) assert.match(f.fig, /deviazione standard|barra di errore/, `${f.id}: la didascalia dice cosa sono le barre di errore`);
        });
    });
    // senza alimenti la figura dei pasti non c'è, e le altre restano numerate di seguito
    const vuoto = libroDieta({ calcData: {}, day: { meals: [] } }).capitoli.flatMap((c) => c.blocchi).filter((x) => x.fig);
    assert.ok(!vuoto.some((x) => x.id === 'pasti')); assert.deepEqual(vuoto.map((x) => x.n), [1, 2, 3, 4, 5, 6, 7]);
});
// chi copia il libro per farlo leggere ad altri: la formula su una riga deve dare lo stesso risultato
const contoLinea = (t) => t.replace(/√/g, 'Math.sqrt').replace(/(\d) [^\d()=⋅−+]*[a-z%µ][^=]*$/, '$1').replace(/⋅/g, '*').replace(/−/g, '-').replace(/(\d),(\d)/g, '$1.$2').split('=').map((l) => Function(`return (${l})`)());
test('formule copiate su una riga: frazioni e radici restano, e il conto è lo stesso', () => {
    assert.equal(inLinea('\\frac{1800}{1786 \\cdot \\left( 1 - 15 / 100 \\right)}'), '1800/(1786 ⋅ (1 − 15/100))');
    assert.match(inLinea('u = \\sqrt{a^2 + b^2}'), /^u = √\(a\^2 \+ b\^2\)$/);
    let fatti = 0;
    libri().forEach((l) => l.capitoli.flatMap((c) => c.blocchi).filter((b) => b.es).forEach((b) => {
        const vero = conto(b.es), letto = contoLinea(inLinea(b.es));
        vero.forEach((x, i) => assert.ok(Math.abs(x - letto[i]) < 1e-9 * Math.max(1, Math.abs(x)), `${b.es} → ${inLinea(b.es)}`)); fatti += 1;
    }));
    assert.ok(fatti > 200, String(fatti));
});
test('vincoli scritti nel libro (limiti e quantità iniziale): sono quelli applicati dal ricalcolo', () => {
    const b = libri()[0].capitoli.flatMap((c) => c.blocchi), it = (x) => String(x).replace('.', ',');
    assert.equal(b.find((x) => x.id === 'limiti').eq, `${it(MIN)} \\cdot x_j^0 \\le x_j \\le \\max \\left( x_j^0 ; \\min \\left( ${TETTO} ; ${it(MAX)} \\cdot x_j^0 \\right) \\right)`);
    assert.ok(PESO.kcal > 0 && b.some((x) => x.id === 'dualePesi'));
    // sotto i 5 g un alimento non si muove, quindi non si divide mai per zero; senza alimenti modificabili non si calcola
    const con = (weight) => sistemaGrammi({ day: { meals: [{ items: [{ id: 'a', kcal: 350, c: 70, p: 12, f: 2, weight }] }] }, target: { kcal: 2000, c: 50, p: 20, f: 30 } });
    [0, 1, PASSO - 0.1].forEach((g) => assert.equal(con(g), null));
    assert.equal(con(PASSO).grammi.a <= PASSO * MAX, true); assert.equal(con(700).grammi.a <= 700, true);
});
test('energia assegnata a mano: quella dei parametri e quella assegnata sono tutte e due dichiarate', () => {
    const b = libroDieta({ calcData: { sex: 'M', weight: 84.6, height: 180, age: 38, formula: 'mifflin', laf: 1.55, kcalAdjustPct: -15 }, day: { meals: [] }, kcal: 1800, macro: { c: 48, p: 22, f: 30 } }).capitoli.find((c) => c.id === 'energia').blocchi.map((x) => x.t || '').join(' ');
    assert.match(b, /1,55/); assert.match(b, /fornirebbe 2353 kcal/); assert.match(b, /variazione effettiva del [-−]35%, diversa da quella programmata del [-−]15%/); assert.match(b, /non una stima dell’attività svolta/);
});
