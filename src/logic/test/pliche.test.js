// Densità corporea dalle 4 pliche: coefficienti delle tabelle originali.
// Durnin e Womersley 1974, tabella 5 (doi 10.1079/BJN19740060); Durnin e Rahaman 1967, tabella 5 (doi 10.1079/BJN19670070).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEquation } from '../calculations.js';
import { DEFAULT_FORMULAS } from '../db_defaults.js';
import { estimateFromSkinfolds, getComposition } from '../../views/analisi/logic/composition.js';
import { normalizeDb } from '../../storage/schema.js';
import { densitaPliche, perSesso } from '../pliche.js';

const TABELLA = {
    M: [[13, 16, 1.1533, 0.0643], [17, 19, 1.162, 0.063], [20, 29, 1.1631, 0.0632], [30, 39, 1.1422, 0.0544], [40, 49, 1.162, 0.07], [50, 72, 1.1715, 0.0779]],
    F: [[13, 15, 1.1369, 0.0598], [16, 19, 1.1549, 0.0678], [20, 29, 1.1599, 0.0717], [30, 39, 1.1423, 0.0632], [40, 49, 1.1333, 0.0612], [50, 68, 1.1339, 0.0645]],
};
const formula = (id) => DEFAULT_FORMULAS.find((f) => f.id === id);
const calcola = (id, data) => calculateEquation(formula(id).equazione, data);

test('Durnin: ogni età prende i coefficienti della sua fascia, nella formula e nella stima', () => {
    for (const [sesso, id] of [['M', 101], ['F', 102]])
        for (const [da, a, c, m] of TABELLA[sesso])
            for (let eta = da; eta <= a; eta++)
                for (const s of [5, 10, 25]) {
                    const pliche = { pl_bicipite: s, pl_tricipite: s, pl_sottoscap: s, pl_sovrailiaca: s };
                    const attesa = c - m * Math.log10(4 * s);
                    assert.ok(Math.abs(calcola(id, { ...pliche, eta }) - attesa) < 1e-9, `${sesso} ${eta}`);
                    assert.ok(Math.abs(estimateFromSkinfolds(pliche, sesso, eta).fm - (495 / attesa - 450)) < 1e-9, `${sesso} ${eta}`);
                }
});

test('gli archivi già salvati ricevono la fascia dei ragazzi, le formule modificate restano', () => {
    const vecchie = [101, 102].map((id) => ({ ...formula(id), equazione: formula(id).equazione.replace(/data\.eta > 0 && data\.eta < 1[67] \? .*? : /, '') }));
    vecchie.forEach((f) => assert.ok(f.equazione.includes('? (data.eta < 20 ? 1.1')));
    const dopo = normalizeDb({ formule: vecchie }).formule;
    [101, 102].forEach((id) => assert.equal(dopo.find((f) => f.id === id).equazione, formula(id).equazione));
    const mia = { ...vecchie[0], equazione: `${vecchie[0].equazione} + 0` };
    assert.equal(normalizeDb({ formule: [mia] }).formule.find((f) => f.id === 101).equazione, mia.equazione);
});

test('senza età nessuna stima dalle pliche; un risultato già salvato resta', () => {
    const d = { peso: 75, pl_pettorale: 10, pl_addome: 10, pl_coscia: 10 };
    [null, undefined, 0, NaN].forEach((eta) => assert.equal(estimateFromSkinfolds(d, 'M', eta), null));
    assert.deepEqual([getComposition(d, {}, 'M').fm, getComposition(d, {}, 'M').source], [0, null]);
    assert.ok(getComposition(d, {}, 'M', 30).fm > 5);
    assert.equal(getComposition(d, { risultati_metodo_A: { fm_percent: '18.2' } }, 'M').fm, 18.2);
});

// Età subito prima, uguali e subito dopo i limiti dei campioni (PubMed: doi 10.1079/bjn19780152, pmid 7402053, 10.1079/BJN19740060, 10.1079/BJN19670070)
const JP = ['pl_pettorale', 'pl_ascellare', 'pl_tricipite', 'pl_sottoscap', 'pl_addome', 'pl_sovrailiaca', 'pl_coscia'];
const tutte = Object.fromEntries([...JP, 'pl_bicipite'].map((k) => [k, 10]));
const LIMITI = [
    ['M', 'Jackson-Pollock 7', 18, 61, [103, 105]], ['F', 'Jackson-Pollock 7', 18, 55, [104, 106]],
    ['M', 'Durnin-Womersley', 13, 72, [101]], ['F', 'Durnin-Womersley', 13, 68, [102]],
];
// i più giovani: coefficienti e nome di Durnin e Rahaman
const nome = (metodo, sesso, eta) => (eta < (sesso === 'M' ? 17 : 16) ? metodo.replace('Womersley', 'Rahaman') : metodo);

test('stima automatica: ogni equazione vale solo alle età del suo campione', () => {
    for (const [sesso, metodo, da, a] of LIMITI) {
        const d = metodo.startsWith('Jackson') ? Object.fromEntries(JP.map((k) => [k, 10])) : { pl_bicipite: 10, pl_tricipite: 10, pl_sottoscap: 10, pl_sovrailiaca: 10 };
        for (const eta of [da - 1, a + 1]) assert.equal(estimateFromSkinfolds(d, sesso, eta), null, `${metodo} ${sesso} ${eta}`);
        for (const eta of [da, da + 1, a - 1, a]) assert.ok(estimateFromSkinfolds(d, sesso, eta).method.startsWith(nome(metodo, sesso, eta)), `${metodo} ${sesso} ${eta}`);
    }
    // con tutte le pliche si passa a Durnin quando Jackson-Pollock non vale, e oltre anche Durnin si ferma
    const metodo = (s, eta) => estimateFromSkinfolds(tutte, s, eta)?.method.split(' ')[0];
    assert.deepEqual([12, 13, 16, 17, 18, 61, 62, 72, 73].map((e) => metodo('M', e)), [undefined, 'Durnin-Rahaman', 'Durnin-Rahaman', 'Durnin-Womersley', 'Jackson-Pollock', 'Jackson-Pollock', 'Durnin-Womersley', 'Durnin-Womersley', undefined]);
    assert.deepEqual([12, 13, 15, 16, 18, 55, 56, 68, 69].map((e) => metodo('F', e)), [undefined, 'Durnin-Rahaman', 'Durnin-Rahaman', 'Durnin-Womersley', 'Jackson-Pollock', 'Jackson-Pollock', 'Durnin-Womersley', 'Durnin-Womersley', undefined]);
});

test('formule di serie nella visita: sotto l’età studiata niente, sopra il numero con l’età dello studio nel nome', () => {
    for (const [sesso, metodo, da, a, ids] of LIMITI)
        for (const id of ids) {
            const f = formula(id), con = (eta, s = sesso) => densitaPliche(f, { ...tutte, sommaPliche: 80, eta, sesso: s });
            assert.equal(con(da - 1).dc, null);
            assert.match(con(da - 1).nota, new RegExp(`sotto i ${da} non si calcola`));
            for (const eta of [da, a]) assert.deepEqual([con(eta).dc > 1, con(eta).nota, con(eta).titolo], [true, '', nome(f.titolo, sesso, eta)]);
            assert.ok(con(a + 1).dc > 1);
            assert.equal(con(a + 1).titolo, `${f.titolo}, studiata a ${metodo.startsWith('Durnin') ? (sesso === 'M' ? 17 : 16) : da}-${a} anni`);
            assert.deepEqual([con(30, '').dc, con(0).dc], [null, null]);
        }
    // una formula del professionista resta sua: nessun limite d'età
    const mia = { ...formula(103), equazione: `${formula(103).equazione} + 0` };
    assert.equal(densitaPliche({ ...mia, equazione: '1.1 - 0.001 * data.pl_coscia' }, { ...tutte, sommaPliche: 80, eta: 12, sesso: '' }).dc, 1.09);
    assert.deepEqual([perSesso(101, 'F'), perSesso(104, 'M'), perSesso(103, 'M'), perSesso(101, ''), perSesso(999, 'F')], [102, 103, 103, 101, 999]);
});

test('senza sesso nessuna stima dalle pliche', () => {
    ['', undefined, null, 'X', '?'].forEach((s) => assert.equal(estimateFromSkinfolds(tutte, s, 30), null));
    ['F', 'f', 'Femmina'].forEach((s) => assert.equal(estimateFromSkinfolds(tutte, s, 30).fm, estimateFromSkinfolds(tutte, 'F', 30).fm));
    assert.equal(calculateEquation("data.sesso === 'M' ? 1 : 2", { sesso: '' }), null);
});
