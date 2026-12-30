// Obiettivi dei pasti, tutti modificabili:  node --test src/components/patient/diet/test/obiettiviPasti.test.js
// Non prova qualche caso scelto: genera migliaia di giornate e di sequenze di modifiche a caso e dopo OGNI modifica ricontrolla tutte le regole.
// PROVE=20000 node --test … per una passata lunga.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { NUTRIENTI, PER_G, daMostrare, macroOvunque, obiettiviPasti, scriviObiettivo, togliMacro } from '../logic/obiettiviPasti.js';
import { cambiaQuota, conQuoteDi, fa100, modificaPasti, mostraRipartizione, quotePerAi, quoteTonde, quoteUguali, ripartizioneDi, ripartizioneOvunque, salvaRipartizione, tondi } from '../logic/ripartizione.js';

const N = Number(process.env.PROVE) || 3000;
const somma = (l) => l.reduce((a, b) => a + b, 0);
const quasi = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} invece di ${b}`);
const DIST = [['Colazione', 20], ['Spuntino Mattina', 10], ['Pranzo', 35], ['Spuntino Pomeriggio', 10], ['Cena', 25]].map(([name, value]) => ({ name, value }));
const G = (altro = {}) => ({ kcal: 1800, macro: { c: 48, p: 22, f: 30 }, dist: DIST, meals: DIST.map((d, i) => ({ id: `m${i}`, title: d.name, items: [{ id: `a${i}`, weight: 80 }] })), ...altro });
const scrivi = (g, id, voce, valore) => ({ ...g, ...scriviObiettivo({ ...g, id, voce, valore }) });
const vedi = (g, id) => daMostrare(obiettiviPasti(g)).find((o) => o.id === id);
const leggi = (o, voce) => (voce.startsWith('pct.') ? o.pct[voce.slice(4)] : o[voce]);

// ciò che deve essere vero SEMPRE, qualunque cosa sia stata scritta. `intera`: i pasti coprono tutto il giorno
const controlla = (g, intera = true) => {
    const ob = obiettiviPasti(g), K = g.kcal, D = g.macro, dette = daMostrare(ob);
    ob.forEach((o) => {
        [o.quota, o.kcal, o.c, o.p, o.f, ...NUTRIENTI.map((k) => o.pct[k])].forEach((v) => assert.ok(Number.isFinite(v) && v >= -1e-9, `numero impossibile ${v}`));
        quasi(4 * o.c + 4 * o.p + 9 * o.f, o.kcal, 1e-6 * (K + 1), 'le calorie sono la somma dei macro');
        quasi(somma(NUTRIENTI.map((k) => o.pct[k])), 100, 1e-6, 'le tre % fanno 100');
        quasi(o.kcal, (K * o.quota) / 100, 1e-6 * (K + 1), 'la quota è delle calorie del giorno');
        NUTRIENTI.forEach((k) => quasi(o[k] * PER_G[k], (o.kcal * o.pct[k]) / 100, 1e-6 * (K + 1), 'grammi e % dicono la stessa cosa'));
    });
    const quote = somma(ob.map((o) => o.quota));
    assert.ok(quote <= 100 + 1e-6, `più del giorno: ${quote}`);
    if (intera) {
        quasi(quote, 100, 1e-6, 'le quote fanno 100');
        assert.equal(somma(dette.map((o) => o.kcal)), Math.round(K), 'anche le calorie scritte sullo schermo sommano al giorno');
        quasi(somma(dette.map((o) => o.quota)), 100, 1e-6, 'anche le quote scritte sullo schermo');
        // finché un pasto libero può compensare, i grammi del giorno restano quelli degli Obiettivi
        const liberi = ob.some((o) => !o.suoiMacro && o.kcal > 1e-6);
        const chiesti = NUTRIENTI.map((k) => somma(ob.filter((o) => o.suoiMacro).map((o) => o[k])) - (K * D[k]) / 100 / PER_G[k]);
        if (liberi && chiesti.every((x) => x <= 1e-9)) NUTRIENTI.forEach((k) => quasi(somma(ob.map((o) => o[k])), (K * D[k]) / 100 / PER_G[k], 1e-6 * (K + 1), `${k} del giorno`));
    }
    dette.forEach((o) => {
        assert.equal(somma(NUTRIENTI.map((k) => o.pct[k])), 100, 'le % sullo schermo fanno 100');
        assert.ok(Number.isInteger(o.kcal) && NUTRIENTI.every((k) => Number.isInteger(o[k]) && Number.isInteger(o.pct[k])));
    });
    return ob;
};

// ---- casi a mano ----
test('l’esempio: colazione da 360 kcal, carboidrati al 50% e poi proteine al 30%', () => {
    let g = G();
    assert.deepEqual([vedi(g, 'm0').kcal, vedi(g, 'm0').c, vedi(g, 'm0').p, vedi(g, 'm0').f], [360, 43, 20, 12]);
    assert.deepEqual(vedi(g, 'm0').pct, { c: 48, p: 22, f: 30 });
    g = scrivi(g, 'm0', 'pct.c', 50);
    g = scrivi(g, 'm0', 'pct.p', 30);
    assert.deepEqual(vedi(g, 'm0').pct, { c: 50, p: 30, f: 20 }, 'quello scritto prima resta, si sposta il terzo');
    assert.deepEqual([vedi(g, 'm0').kcal, vedi(g, 'm0').c, vedi(g, 'm0').p, vedi(g, 'm0').f], [360, 45, 27, 8]);
    controlla(g);
});
test('cambio le calorie: le % restano, i grammi seguono, gli altri pasti fanno posto', () => {
    let g = scrivi(G(), 'm0', 'pct.c', 60);
    const prima = vedi(g, 'm0').pct;
    g = scrivi(g, 'm0', 'kcal', 540);
    const o = vedi(g, 'm0');
    assert.deepEqual([o.kcal, o.quota, o.c], [540, 30, 81]); assert.deepEqual(o.pct, prima);
    assert.deepEqual(daMostrare(obiettiviPasti(g)).map((x) => x.quota), [30, 8.8, 30.6, 8.7, 21.9]);
    g = scrivi(g, 'm2', 'quota', 40);
    assert.equal(vedi(g, 'm0').kcal, 540, 'la colazione scritta a mano non si muove'); controlla(g);
});
test('troppo: si ferma al massimo e lo dice', () => {
    const r = scriviObiettivo({ ...G(), id: 'm0', voce: 'c', valore: 500 });
    assert.equal(r.limite, 90); assert.deepEqual(vedi({ ...G(), ...r }, 'm0').pct, { c: 100, p: 0, f: 0 });
    assert.equal(scriviObiettivo({ ...G(), id: 'm0', voce: 'kcal', valore: 9999 }).limite, 1800);
    assert.equal(scriviObiettivo({ ...G(), id: 'm0', voce: 'pct.f', valore: 130 }).limite, 100);
    const pieno = scrivi(G(), 'm0', 'quota', 100); controlla(pieno);
    assert.deepEqual(obiettiviPasti(scrivi(pieno, 'm0', 'quota', 20)).map((o) => Math.round(o.quota)), [20, 10, 35, 10, 25], 'e tornando indietro torna tutto');
});
test('chi ha già scritto due macro e scrive il terzo: resta il più recente', () => {
    const g = ['c', 'p'].reduce((x, k, i) => scrivi(x, 'm0', `pct.${k}`, [50, 30][i]), G());
    assert.deepEqual(vedi(scrivi(g, 'm0', 'pct.f', 40), 'm0').pct, { c: 30, p: 30, f: 40 });
    assert.deepEqual(vedi(scrivi(g, 'm0', 'pct.c', 60), 'm0').pct, { c: 60, p: 30, f: 10 });
});
test('un macro chiesto oltre il giorno: i pasti liberi vanno a zero, non sotto', () => {
    let g = scrivi(scrivi(G(), 'm2', 'quota', 60), 'm2', 'pct.c', 100);
    assert.deepEqual(vedi(g, 'm0').pct, { c: 0, p: 42, f: 58 }); controlla(g);
});
test('numeri quasi zero: contano come zero', () => {
    const due = { ...G(), dist: [{ name: 'Colazione', value: 5e-324, mano: 1 }, { name: 'Cena', value: 100 }], meals: [G().meals[0], G().meals[4]] };
    [G(), due].forEach((g) => [5e-324, 1e-9, 0.0004, 0.001].forEach((v) => ['quota', 'kcal', 'pct.c', 'c'].forEach((voce) => { const x = scrivi(g, 'm0', voce, v); controlla(x); controlla(scrivi(x, 'm0', 'kcal', 1)); controlla(scrivi(x, 'm4', 'quota', 0)); })));
});
test('scritture senza senso: non succede niente', () => {
    ['', ' ', 'abc', null, undefined, NaN, Infinity, -1, '-5', {}, []].forEach((valore) => ['quota', 'kcal', 'c', 'pct.p'].forEach((voce) => assert.equal(scriviObiettivo({ ...G(), id: 'm0', voce, valore }), null)));
    ['x', 'pct', 'pct.x', '', undefined, '__proto__'].forEach((voce) => assert.equal(scriviObiettivo({ ...G(), id: 'm0', voce, valore: 5 }), null));
    assert.equal(scriviObiettivo({ ...G(), id: 'nessuno', voce: 'kcal', valore: 5 }), null);
    assert.equal(scriviObiettivo({ ...G({ kcal: 0 }), id: 'm0', voce: 'kcal', valore: 5 }), null);
    assert.equal(vedi(scrivi(G(), 'm0', 'quota', '12,5'), 'm0').quota, 12.5);
});
test('un pasto aggiunto parte da zero e si riempie scrivendo un numero qualunque', () => {
    const base = G(); base.meals = [...base.meals, { id: 'x', title: 'Dopo cena', items: [] }];
    assert.equal(vedi(base, 'x').kcal, 0); controlla(base);
    [['kcal', 100], ['quota', 5], ['c', 12], ['p', 10], ['f', 3]].forEach(([voce, v]) => { const g = scrivi(base, 'x', voce, v); assert.equal(leggi(vedi(g, 'x'), voce), v, voce); controlla(g); });
});
test('un pasto rinominato tiene la sua quota; uno aggiunto entra nella ripartizione, uno tolto la restituisce agli altri', () => {
    const g = G(); g.meals[4].title = 'Cena leggera';
    assert.equal(vedi(g, 'm4').quota, 25);
    const x = scrivi({ ...G(), meals: [...G().meals, { id: 'x', title: 'Extra', items: [] }] }, 'x', 'quota', 10);
    assert.deepEqual(x.dist.map((d) => d.name), [...DIST.map((d) => d.name), 'Extra']);
    const senza = { ...x, dist: modificaPasti({ calc: { distribution: x.dist }, days: [] }, (l) => l.filter((d) => d.name !== 'Extra')).calc.distribution, meals: x.meals.filter((m) => m.id !== 'x') };
    assert.deepEqual(daMostrare(obiettiviPasti(senza)).map((o) => o.quota), [20, 10, 35, 10, 25]);
});
test('obiettivi vecchi, in grammi o a metà: si leggono e restano coerenti', () => {
    const con = (macro) => { const g = G(); g.meals[2].macro = macro; controlla(g); return vedi(g, 'm2'); };
    assert.equal(con({ unita: 'g', p: '40', c: '', f: '' }).p, 40);
    assert.equal(con({ unita: '%', p: '20', c: '50', f: '30' }).pct.c, 50);
    assert.equal(con({ unita: 'g', p: '40', c: '80', f: '16,7' }).p, 40);
    ['', null, 'x', { unita: '%' }, { c: 'NaN' }, { unita: 'g', c: 99999 }].forEach(con);
});
test('tondi: la somma si conserva e un numero già tondo non si muove', async () => {
    assert.deepEqual(tondi([100 / 3, 100 / 3, 100 / 3]), [34, 33, 33]); assert.deepEqual(tondi([50, 29.7, 20.3]), [50, 30, 20]); assert.deepEqual(tondi([]), []);
    await fc.assert(fc.property(fc.array(fc.oneof(fc.integer({ min: 0, max: 900 }), fc.double({ min: 0, max: 900, noNaN: true })), { maxLength: 9 }), (l) => {
        const r = tondi(l);
        quasi(somma(r), somma(l), 0.5001, 'somma'); r.forEach((v, i) => { assert.ok(Math.abs(v - l[i]) < 1 + 1e-6); if (Number.isInteger(l[i])) assert.equal(v, l[i]); });
    }), { numRuns: N });
});

// ---- giornate e modifiche a caso ----
const parti = (n) => fc.array(fc.integer({ min: 0, max: 100 }), { minLength: n, maxLength: n }).filter((x) => somma(x) > 0);
const nomi = ['Colazione', 'Spuntino', 'Pranzo', 'Spuntino', 'Merenda', 'Cena', 'Dopo cena', 'Pasto'];
const giornata = fc.integer({ min: 2, max: 8 }).chain((n) => fc.record({
    kcal: fc.oneof(fc.integer({ min: 800, max: 5000 }), fc.integer({ min: 1, max: 799 })),
    macro: parti(3).map(([c, p, f]) => { const s = c + p + f; return { c: (c * 100) / s, p: (p * 100) / s, f: (f * 100) / s }; }),
    dist: parti(n).map((v) => tondi(v.map((x) => (x * 100) / somma(v))).map((value, i) => ({ name: nomi[i], value }))),
    extra: fc.integer({ min: 0, max: 2 }),
})).map(({ extra, ...g }) => ({ ...g, meals: [...g.dist.map((d) => d.name), ...Array(extra).fill('Extra')].map((title, i) => ({ id: `m${i}`, title, items: [] })) }));
const VOCI = ['quota', 'kcal', 'c', 'p', 'f', 'pct.c', 'pct.p', 'pct.f'];
const modifica = fc.record({ dove: fc.nat(30), voce: fc.constantFrom(...VOCI), valore: fc.oneof({ weight: 5, arbitrary: fc.integer({ min: 0, max: 100 }) }, { weight: 3, arbitrary: fc.integer({ min: 0, max: 1500 }) }, { weight: 1, arbitrary: fc.double({ min: 0, max: 1e7, noNaN: true }) }) });

test('sequenze di modifiche a caso: dopo ognuna tutte le regole valgono ancora', async () => {
    let fatte = 0;
    await fc.assert(fc.property(giornata, fc.array(modifica, { minLength: 1, maxLength: 25 }), (g0, lista) => {
        let g = g0; controlla(g);
        lista.forEach(({ dove, voce, valore: x }) => {
            const valore = Math.round(x * 1000) / 1000; // al millesimo: oltre non ha senso né pesarlo né scriverlo
            const id = g.meals[dove % g.meals.length].id, prima = obiettiviPasti(g).find((o) => o.id === id), foto = JSON.stringify(g);
            const r = scriviObiettivo({ ...g, id, voce, valore });
            assert.equal(JSON.stringify(g), foto, 'i dati di partenza non si toccano');
            if (!r) { assert.ok(prima.kcal < 1e-6 && ['c', 'p', 'f'].includes(voce) && valore === 0, `rifiutato ${voce} ${valore}`); return; }
            g = { ...g, meals: r.meals, dist: r.dist }; fatte += 1;
            const o = controlla(g).find((x) => x.id === id);
            // il numero scritto è quello che si legge, oppure è stato detto il massimo
            if (r.limite === null) quasi(leggi(o, voce), valore, 1e-6 * (valore + 1), `scritto ${voce}`);
            else assert.ok(valore > r.limite - 1e-6 && leggi(o, voce) <= valore, 'il limite è vero');
            // cosa NON deve muoversi
            if (voce === 'quota' || voce === 'kcal') { if (prima.suoiMacro && prima.kcal > 0) NUTRIENTI.forEach((k) => quasi(o.pct[k], prima.pct[k], 1e-6, 'le % restano')); }
            else if (prima.kcal > 1e-6) quasi(o.kcal, prima.kcal, 1e-6 * (g.kcal + 1), 'le calorie del pasto restano');
            assert.deepEqual(g.meals.map((m) => [m.id, m.title, m.items]), g0.meals.map((m) => [m.id, m.title, m.items]), 'nomi e alimenti restano');
        });
        // salvare e riaprire non cambia niente
        assert.deepEqual(obiettiviPasti({ ...g, ...JSON.parse(JSON.stringify({ meals: g.meals, dist: g.dist })) }), obiettiviPasti(g));
    }), { numRuns: N });
    assert.ok(fatte > N * 5, `provate ${fatte} modifiche`);
});
test('il numero intero scritto si rilegge identico sullo schermo, e riscriverlo non sposta niente', async () => {
    await fc.assert(fc.property(giornata, fc.array(modifica, { maxLength: 6 }), modifica, (g0, prima, { dove, voce, valore }) => {
        let g = prima.reduce((x, m) => scrivi(x, x.meals[m.dove % x.meals.length].id, m.voce, m.valore), g0);
        const id = g.meals[dove % g.meals.length].id, n = Math.round(valore), r = scriviObiettivo({ ...g, id, voce, valore: n });
        if (!r || r.limite !== null) return;
        g = { ...g, meals: r.meals, dist: r.dist };
        const uno = daMostrare(obiettiviPasti(g));
        assert.equal(leggi(uno.find((o) => o.id === id), voce), n);
        const due = obiettiviPasti(scrivi(g, id, voce, n)), ora = obiettiviPasti(g);
        due.forEach((o, i) => { quasi(o.kcal, ora[i].kcal, 1e-5 * (g.kcal + 1), 'kcal ferme'); NUTRIENTI.forEach((k) => quasi(o[k], ora[i][k], 1e-5 * (g.kcal + 1), 'macro fermi')); });
    }), { numRuns: N });
});
test('due macro scritti decidono il terzo, in qualunque ordine e unità', async () => {
    await fc.assert(fc.property(giornata, fc.nat(20), fc.constantFrom(['c', 'p', 'f'], ['p', 'f', 'c'], ['f', 'c', 'p'], ['p', 'c', 'f']), fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 40 }), fc.boolean(), (g0, dove, [a, b, c], x, y, grammi) => {
        const id = g0.meals[dove % g0.meals.length].id;
        let g = scrivi(g0, id, 'quota', 30);
        const v = (k, q) => (grammi ? [k, (g.kcal * 0.3 * q) / 100 / PER_G[k]] : [`pct.${k}`, q]);
        g = scrivi(g, id, ...v(a, x)); g = scrivi(g, id, ...v(b, y));
        const o = controlla(g).find((z) => z.id === id);
        const t = grammi ? 1.5 / g.kcal + 1e-6 : 1e-6; // in grammi si legge al millesimo
        quasi(o.pct[a], x, t, 'il primo resta'); quasi(o.pct[b], y, t, 'il secondo resta'); quasi(o.pct[c], 100 - x - y, 2 * t, 'il terzo segue');
    }), { numRuns: N });
});
test('i pasti scritti a mano restano finché ce n’è uno libero che può fare posto', async () => {
    await fc.assert(fc.property(giornata, fc.integer({ min: 1, max: 30 }), fc.integer({ min: 1, max: 30 }), (g0, a, b) => {
        const conPeso = g0.dist.map((d, i) => [d.value, `m${i}`]).filter(([v]) => v > 0);
        if (conPeso.length < 3) return;
        const g = scrivi(scrivi(g0, conPeso[0][1], 'quota', a), conPeso[1][1], 'quota', b), ob = controlla(g);
        quasi(ob.find((o) => o.id === conPeso[0][1]).quota, a, 1e-6, 'primo'); quasi(ob.find((o) => o.id === conPeso[1][1]).quota, b, 1e-6, 'secondo');
        // e gli altri mantengono le proporzioni che avevano negli Obiettivi
        const l = conPeso.slice(2).map(([v, id]) => ob.find((o) => o.id === id).quota / v); l.forEach((x) => quasi(x, l[0], 1e-6, 'proporzioni'));
    }), { numRuns: N });
});
test('tornare al giorno, togliere e aggiungere pasti in mezzo alle modifiche', async () => {
    const passo = fc.oneof({ weight: 4, arbitrary: modifica.map((m) => ['scrivi', m]) }, fc.nat(30).map((x) => ['togli', x]), fc.nat(30).map((x) => ['auto', x]), fc.constant(['nuovo']));
    await fc.assert(fc.property(giornata, fc.array(passo, { maxLength: 30 }), (g0, passi) => {
        let g = g0, n = 100;
        passi.forEach(([tipo, x]) => {
            const id = (i) => g.meals[i % g.meals.length].id;
            if (tipo === 'scrivi') g = scrivi(g, id(x.dove), x.voce, x.valore);
            if (tipo === 'togli' && g.meals.length > 2) { const via = id(x); g = { ...g, meals: g.meals.filter((m) => m.id !== via) }; }
            if (tipo === 'nuovo' && g.meals.length < 10) g = { ...g, meals: [...g.meals, { id: `n${n++}`, title: 'Nuovo', items: [] }] };
            if (tipo === 'auto') { const m = g.meals[x % g.meals.length]; g = { ...g, meals: togliMacro(g.meals, m.id) }; assert.ok(!('macro' in g.meals.find((y) => y.id === m.id))); }
            controlla(g, false);
        });
        const pulita = g0.meals.reduce((l, m) => togliMacro(l, m.id), passi.filter(([t]) => t === 'scrivi').reduce((y, [, m]) => scrivi(y, y.meals[m.dove % y.meals.length].id, m.voce, m.valore), g0).meals);
        assert.deepEqual(pulita, g0.meals, 'tolto tutto si torna esattamente all’inizio');
    }), { numRuns: N });
});
test('dati salvati rovinati: mai un errore, mai un numero impossibile', async () => {
    const boh = fc.oneof(fc.constantFrom('', null, undefined, NaN, Infinity, -5, 'abc', '12,5', 1e300, 0), fc.integer({ min: -50, max: 500 }), fc.double());
    const pasto = fc.record({ id: fc.uuid(), title: fc.oneof(fc.constantFrom(...nomi), fc.constant(undefined), fc.string()), quota: boh, macro: fc.oneof(boh, fc.record({ unita: fc.constantFrom('g', '%', undefined, 'x'), c: boh, p: boh, f: boh, ordine: fc.oneof(boh, fc.array(fc.constantFrom('c', 'p', 'f', 'x', null))) })) });
    await fc.assert(fc.property(fc.uniqueArray(pasto, { selector: (m) => m.id, maxLength: 6 }), fc.oneof(fc.integer({ min: 0, max: 4000 }), fc.constantFrom(NaN, undefined, null, -3, '1800')), fc.record({ c: boh, p: boh, f: boh }), fc.array(fc.record({ name: fc.constantFrom(...nomi), value: boh }), { maxLength: 6 }), modifica, (meals, kcal, macro, dist, m) => {
        const g = { meals, kcal, macro, dist };
        const sano = (l) => l.forEach((o) => { [o.quota, o.kcal, o.c, o.p, o.f, o.pct.c, o.pct.p, o.pct.f].forEach((v) => assert.ok(Number.isFinite(v) && v >= 0, `${v}`)); quasi(o.pct.c + o.pct.p + o.pct.f, 100, 1e-6, '%'); });
        sano(obiettiviPasti(g)); sano(daMostrare(obiettiviPasti(g)));
        if (meals.length) { const r = scriviObiettivo({ ...g, id: meals[m.dove % meals.length].id, voce: m.voce, valore: m.valore }); if (r) sano(obiettiviPasti({ ...g, meals: r.meals, dist: r.dist })); }
    }), { numRuns: N });
});
test('gli stessi macro in tutti i giorni: per nome, senza toccare gli alimenti', async () => {
    await fc.assert(fc.property(giornata, fc.array(modifica, { minLength: 1, maxLength: 8 }), fc.integer({ min: 1, max: 6 }), (g0, lista, altri) => {
        const g = lista.reduce((x, m) => scrivi(x, x.meals[m.dove % x.meals.length].id, m.voce, m.valore), g0);
        const days = [{ id: 'd0', meals: g.meals }, ...Array.from({ length: altri }, (_, i) => ({ id: `d${i + 1}`, meals: g0.meals.map((m) => ({ ...m, id: `${m.id}-${i}`, items: [{ id: i }] })) }))];
        const tutti = macroOvunque(days, 'd0');
        assert.equal(tutti[0], days[0]);
        tutti.slice(1).forEach((d, i) => {
            const senzaId = (l) => l.map(({ id: _i, ...o }) => o);
            assert.deepEqual(senzaId(obiettiviPasti({ ...g, meals: d.meals })), senzaId(obiettiviPasti(g)));
            assert.deepEqual(d.meals.map((m) => m.items), days[i + 1].meals.map((m) => m.items));
        });
        assert.equal(macroOvunque(days, 'boh'), days);
    }), { numRuns: Math.min(N, 1000) });
});

// ---- Menù, Obiettivi (punto 5) e giornate: un numero solo per giornata, ogni giornata indipendente ----
test('Menù e Obiettivi leggono sempre gli stessi numeri, e cambiare una giornata non tocca le altre', async () => {
    const giorno = fc.nat(6), dove = fc.nat(9);
    const passo = fc.oneof(
        { weight: 5, arbitrary: fc.record({ da: fc.constant('menu'), giorno, dove, voce: fc.constantFrom('quota', 'kcal'), valore: fc.integer({ min: 0, max: 2500 }) }) },
        { weight: 2, arbitrary: fc.record({ da: fc.constant('macro'), giorno, dove, voce: fc.constantFrom('c', 'p', 'f', 'pct.c', 'pct.f'), valore: fc.integer({ min: 0, max: 200 }) }) },
        { weight: 5, arbitrary: fc.record({ da: fc.constant('obiettivi'), giorno, dove, valore: fc.oneof(fc.integer({ min: 0, max: 110 }), fc.integer({ min: 0, max: 1000 }).map((x) => x / 10)) }) },
        { weight: 1, arbitrary: fc.record({ da: fc.constantFrom('aggiungi', 'togli', 'rinomina', 'nuovo giorno', 'via un giorno', 'ovunque', 'riapri'), giorno, dove }) },
        { weight: 1, arbitrary: fc.record({ da: fc.constant('extra'), giorno, valore: fc.integer({ min: 1, max: 60 }) }) },
    );
    let scritte = 0;
    await fc.assert(fc.property(giornata, fc.array(fc.integer({ min: 900, max: 4500 }), { minLength: 1, maxLength: 7 }), fc.array(passo, { minLength: 1, maxLength: 25 }), (g0, kcal, passi) => {
        let n = 0, calc = { distribution: g0.dist.map((d, i) => ({ ...d, name: `Pasto ${i}` })) };
        const id = () => `n${n++}`, crea = (k) => ({ id: id(), kcal: k, meals: calc.distribution.map((d) => ({ id: id(), title: d.name, items: [] })) });
        let days = kcal.map(crea);
        const di = (d) => ({ meals: d.meals, kcal: d.kcal, macro: g0.macro, dist: ripartizioneDi(calc, d) });
        // le due schermate: gli Obiettivi leggono la ripartizione, il Menù i pasti
        const obiettivi = (d) => mostraRipartizione(ripartizioneDi(calc, d), d.kcal), menu = (d) => daMostrare(obiettiviPasti(di(d)));
        const foto = () => new Map(days.map((d) => [d.id, JSON.stringify(obiettivi(d))]));
        const uguali = () => days.forEach((d) => {
            const o = obiettivi(d), m = menu(d);
            assert.ok(fa100(ripartizioneDi(calc, d))); quasi(somma(o.map((x) => x.quota)), 100, 1e-6, 'le quote lette fanno 100');
            quasi(somma(quoteTonde(ripartizioneDi(calc, d)).map((x) => x.value)), 100, 1e-6, 'anche quelle per l’AI');
            assert.equal(somma(o.map((x) => x.kcal)), d.kcal, 'le calorie dei pasti fanno quelle del giorno');
            assert.deepEqual(m.slice(0, o.length).map((x) => [x.quota, x.kcal]), o.map((x) => [x.quota, x.kcal]), 'Menù e Obiettivi dicono la stessa cosa');
            assert.ok(m.slice(o.length).every((x) => x.quota === 0));
        });
        uguali();
        passi.forEach((p) => {
            const d = days[(p.giorno || 0) % days.length], prima = foto(), macroPrima = JSON.stringify(days.filter((x) => x.id !== d.id).map((x) => x.meals.map((m) => m.macro)));
            const salva = (dist) => { ({ calc, days } = salvaRipartizione({ calc, days, dayId: d.id, dist })); };
            const adesso = () => days.find((x) => x.id === d.id);
            let tocca = [d.id];
            if (p.da === 'menu' || p.da === 'macro') {
                const m = d.meals[p.dove % d.meals.length], r = scriviObiettivo({ ...di(d), id: m.id, voce: p.voce, valore: p.valore });
                if (!r || r.limite !== null) return; // come nel Menù: un numero impossibile non cambia niente
                days = days.map((x) => (x.id === d.id ? { ...x, meals: r.meals } : x));
                if (r.dist !== ripartizioneDi(calc, d)) salva(r.dist);
                scritte += 1;
                if (p.da === 'menu') assert.equal(leggi(menu(adesso()).find((o) => o.id === m.id), p.voce), p.valore, 'si legge quello che si è scritto');
                assert.equal(JSON.stringify(days.filter((x) => x.id !== d.id).map((x) => x.meals.map((y) => y.macro))), macroPrima, 'i macro delle altre giornate restano');
            }
            if (p.da === 'obiettivi') {
                const suo = ripartizioneDi(calc, d), i = p.dove % suo.length; salva(cambiaQuota(suo, i, p.valore)); scritte += 1;
                quasi(obiettivi(adesso())[i].quota, suo.length === 1 ? 100 : Math.min(100, p.valore), 1e-9, 'si legge quello che si è scritto');
            }
            if (p.da === 'extra' && calc.distribution.length < 9) { // un pasto messo solo in un giorno dal Menù
                const x = { id: id(), title: `Extra ${n}`, items: [] }; days = days.map((y) => (y.id === d.id ? { ...y, meals: [...y.meals, x] } : y));
                const r = scriviObiettivo({ ...di(adesso()), id: x.id, voce: 'quota', valore: p.valore }); salva(r.dist);
                assert.equal(menu(adesso()).find((o) => o.id === x.id).quota, p.valore);
                days.filter((y) => y.id !== d.id).forEach((y) => { assert.equal(obiettivi(y).at(-1).quota, 0); assert.deepEqual(obiettivi(y).slice(0, -1), JSON.parse(prima.get(y.id)), 'nelle altre giornate vale zero'); });
                days = days.map((y) => (y.id === d.id ? y : { ...y, meals: [...y.meals, { id: id(), title: x.title, items: [] }] })); tocca = null; // passando dagli Obiettivi c'è in tutte
            }
            const cambia = (fn, meals) => { ({ calc, days } = modificaPasti({ calc, days }, fn)); days = days.map((y) => ({ ...y, meals: meals(y.meals) })); };
            if (p.da === 'aggiungi' && calc.distribution.length < 9) { const name = `Agg ${id()}`; cambia((l) => [...l, { name, value: 0 }], (m) => [...m, { id: id(), title: name, items: [] }]); days.forEach((y) => assert.deepEqual(obiettivi(y).slice(0, -1), JSON.parse(prima.get(y.id)), 'aggiungere un pasto non sposta le quote')); tocca = null; }
            if (p.da === 'togli' && calc.distribution.length > 1) { const via = calc.distribution[p.dove % calc.distribution.length].name; cambia((l) => l.filter((x) => x.name !== via), (m) => m.filter((x) => x.title !== via)); tocca = null; }
            if (p.da === 'rinomina') { const i = p.dove % calc.distribution.length, name = `Nome ${id()}`; const quote = days.map((y) => obiettivi(y).map((x) => x.quota)); cambia((l) => l.map((x, j) => (j === i ? { ...x, name } : x)), (m) => m.map((x, j) => (j === i ? { ...x, title: name } : x))); assert.deepEqual(days.map((y) => obiettivi(y).map((x) => x.quota)), quote, 'il nome non sposta le quote'); tocca = null; }
            if (p.da === 'nuovo giorno' && days.length < 7) days = [...days, crea(2000)];
            if (p.da === 'via un giorno' && days.length > 1) days = days.filter((x) => x.id !== d.id);
            if (p.da === 'ovunque') { const q = obiettivi(d).map((x) => x.quota); ({ calc, days } = ripartizioneOvunque({ calc, days, dayId: d.id })); days.forEach((y) => assert.deepEqual(obiettivi(y).map((x) => x.quota), q)); assert.ok(quoteUguali(calc, days)); tocca = null; }
            if (p.da === 'riapri') { ({ calc, days } = JSON.parse(JSON.stringify({ calc, days }))); tocca = []; }
            if (tocca) foto().forEach((x, k) => { if (!tocca.includes(k) && prima.has(k)) assert.equal(x, prima.get(k), `${p.da}: le altre giornate restano com’erano`); });
            uguali();
        });
    }), { numRuns: N });
    assert.ok(scritte > N * 3, `provate ${scritte} scritture`);
});
test('due giornate: quote diverse, calorie diverse, ognuna per conto suo', () => {
    const calc = { distribution: DIST }, days = [{ id: 'a', kcal: 2400 }, { id: 'b', kcal: 1800 }];
    const x = salvaRipartizione({ calc, days, dayId: 'a', dist: cambiaQuota(DIST, 0, 25) });
    assert.equal(x.calc, calc); assert.equal(x.days[1], days[1]);
    assert.deepEqual(mostraRipartizione(ripartizioneDi(x.calc, x.days[0]), 2400)[0], { name: 'Colazione', quota: 25, kcal: 600 });
    assert.deepEqual(mostraRipartizione(ripartizioneDi(x.calc, x.days[1]), 1800)[0], { name: 'Colazione', quota: 20, kcal: 360 });
    // con una giornata sola la ripartizione è quella del piano, senza copie che restano indietro
    const uno = salvaRipartizione({ calc, days: [x.days[0]], dayId: 'a', dist: cambiaQuota(DIST, 0, 40) });
    assert.equal(uno.calc.distribution[0].value, 40); assert.ok(!('dist' in uno.days[0]));
    // ripartizioni rovinate o di un altro piano: vale quella comune
    [null, 'x', [], [{ name: 'Altro', value: 100 }], DIST.map((d) => ({ ...d, value: 50 })), DIST.map((d) => ({ ...d, value: null }))].forEach((dist) => assert.equal(ripartizioneDi(calc, { dist }), DIST));
});
test('un piano nuovo dell’AI tiene le quote di ogni giornata, e la richiesta le contiene', () => {
    const calc = { distribution: DIST }, mie = cambiaQuota(DIST, 0, 40), vecchi = [{ id: 'a', title: 'Mario Rossi' }, { id: 'b', dist: mie }], nuovi = [{ id: 'x' }, { id: 'y' }, { id: 'z' }];
    const r = conQuoteDi(calc, vecchi, nuovi);
    assert.deepEqual(r.map((d) => d.dist), [undefined, mie, undefined]);
    assert.deepEqual(conQuoteDi(calc, vecchi.slice(1), [{ id: 'x' }]), [{ id: 'x' }]);
    assert.equal(quotePerAi(calc, [{}, {}]), null); assert.equal(quotePerAi(calc, [{}]), null);
    const g = quotePerAi(calc, vecchi); assert.equal(g[1][0].value, 40); assert.equal(g[0][0].value, 20); assert.ok(!JSON.stringify(g).includes('Mario'));
});
test('un piano vecchio che non fa 100, tutto a zero o rovinato: basta scrivere una quota e torna a 100', () => {
    [[30, 30, 30], [0, 0, 0], ['20', '', null], [-10, 80, 30], [NaN, 5, 5]].forEach((v) => {
        const d = v.map((value, i) => ({ name: `P${i}`, value }));
        const x = cambiaQuota(d, 0, 25); quasi(somma(x.map((y) => y.value)), 100, 1e-9, 'fa 100'); quasi(x[0].value, 25, 1e-9, 'scritto');
        [NaN, -1, Infinity, undefined].forEach((no) => assert.equal(cambiaQuota(d, 0, no), d)); assert.equal(cambiaQuota(d, 9, 5), d);
    });
    assert.deepEqual(cambiaQuota([{ name: 'Unico', value: 100 }], 0, 30).map((x) => x.value), [100]);
});
