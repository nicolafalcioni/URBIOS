// Densità corporea dalle 4 pliche: coefficienti delle tabelle originali.
// Durnin e Womersley 1974, tabella 5 (doi 10.1079/BJN19740060); Durnin e Rahaman 1967, tabella 5 (doi 10.1079/BJN19670070).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEquation } from '../calculations.js';
import { DEFAULT_FORMULAS } from '../db_defaults.js';
import { estimateFromSkinfolds, getComposition } from '../../views/analisi/logic/composition.js';
import { normalizeDb } from '../../storage/schema.js';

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
