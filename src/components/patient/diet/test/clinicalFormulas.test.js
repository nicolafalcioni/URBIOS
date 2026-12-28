// Prove delle formule metaboliche:  node --test src/components/patient/diet/test/clinicalFormulas.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateIdealWeight, calculateRMR } from '../logic/clinicalFormulas.js';

// Valori calcolati a mano dalle equazioni di Schofield 1985 in MJ/giorno e altezza in metri
// (Kruizenga et al. 2016, tab. 4, doi:10.1186/s12986-016-0145-3), poi MJ / 4,184 × 1000.
const CASI = [
    // 0,063·75 − 0,042·1,78 + 2,953 = 7,60324 MJ
    ['uomo 18-29, 75 kg, 178 cm', 'schofield_wh_18_29', { sex: 'M', age: 25, weight: 75, height: 178 }, 1817.2],
    // 0,057·60 + 1,184·1,65 + 0,411 = 5,78460 MJ
    ['donna 18-29, 60 kg, 165 cm', 'schofield_wh_18_29', { sex: 'F', age: 25, weight: 60, height: 165 }, 1382.6],
    // 0,048·80 − 0,011·1,78 + 3,670 = 7,49042 MJ
    ['uomo 30-59, 80 kg, 178 cm', 'schofield_wh_30_59', { sex: 'M', age: 45, weight: 80, height: 178 }, 1790.3],
    // 0,034·65 + 0,006·1,65 + 3,530 = 5,74990 MJ
    ['donna 30-59, 65 kg, 165 cm', 'schofield_wh_30_59', { sex: 'F', age: 45, weight: 65, height: 165 }, 1374.3],
];

for (const [nome, formula, dati, atteso] of CASI) {
    test(`Schofield con altezza: ${nome}`, () => {
        const kcal = calculateRMR({ ...dati, formula });
        assert.ok(Math.abs(kcal - atteso) < 0.5, `atteso ${atteso}, ottenuto ${kcal}`);
    });
}

test('Katch-McArdle: conta la massa magra di oggi, qualunque peso di riferimento si scelga', () => {
    const dati = { sex: 'M', age: 40, weight: 100, height: 180, fatPct: '30', formula: 'katch' };
    ['actual', 'ideal', 'adjusted', undefined].forEach((weightTarget) => assert.equal(Math.round(calculateRMR({ ...dati, weightTarget })), 1882));
    assert.equal(Math.round(calculateRMR({ ...dati, formula: 'mifflin', weightTarget: 'ideal' })), Math.round(10 * 72.5 + 6.25 * 180 - 200 + 5));
});

test('Katch-McArdle senza una percentuale di grasso credibile non si calcola', () => {
    ['', undefined, null, 'x', 0, 0.3, -5, 90].forEach((fatPct) => assert.equal(calculateRMR({ sex: 'M', age: 35, weight: 75, height: 180, fatPct, formula: 'katch' }), 0, String(fatPct)));
});

test('metabolismo: senza sesso, o con un valore non riconosciuto, nessun risultato', () => {
    const dati = { age: 40, weight: 80, height: 180, formula: 'mifflin' };
    assert.deepEqual(['M', 'm', 'Maschio', 'F', 'f'].map((sex) => calculateRMR({ ...dati, sex })), [1730, 1730, 1730, 1564, 1564]);
    const conSesso = ['mifflin', 'harris', 'schofield_0_3', 'schofield_3_9', 'schofield_10_17', 'schofield_18_29', 'schofield_30_59', 'schofield_60', 'schofield_wh_18_29', 'schofield_wh_30_59'];
    for (const sex of ['', ' ', undefined, null, 'X', 'altro', 0]) {
        conSesso.forEach((formula) => assert.equal(calculateRMR({ ...dati, sex, formula }), 0, `${formula} ${sex}`));
        assert.equal(calculateIdealWeight(sex, 180), 0);
        assert.equal(Math.round(calculateRMR({ ...dati, sex, formula: 'katch', fatPct: 20 })), 1752); // dalla massa magra: il sesso non entra
    }
});
