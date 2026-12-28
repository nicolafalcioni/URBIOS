// Prove delle formule metaboliche:  node --test src/components/patient/diet/test/clinicalFormulas.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateIdealWeight, calculateRMR, notaEta } from '../logic/clinicalFormulas.js';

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

test('Harris-Benedict 1984 e FAO/OMS/UNU 1985: tutti i coefficienti', () => {
    const di = (sex, formula) => calculateRMR({ sex, age: 40, weight: 50, height: 160, formula });
    const uguale = (a, b, nome) => assert.ok(Math.abs(a - b) < 1e-6, `${nome}: ${a} invece di ${b}`);
    uguale(di('M', 'harris'), 88.362 + 13.397 * 50 + 4.799 * 160 - 5.677 * 40, 'uomo');
    uguale(di('F', 'harris'), 447.593 + 9.247 * 50 + 3.098 * 160 - 4.33 * 40, 'donna');
    const FAO = { schofield_0_3: [60.9, -54, 61, -51], schofield_3_9: [22.7, 495, 22.5, 499], schofield_10_17: [17.5, 651, 12.2, 746], schofield_18_29: [15.3, 679, 14.7, 496], schofield_30_59: [11.6, 879, 8.7, 829], schofield_60: [13.5, 487, 10.5, 596] };
    Object.entries(FAO).forEach(([k, [a, b, c, d]]) => { uguale(di('M', k), a * 50 + b, k); uguale(di('F', k), c * 50 + d, k); });
});

test('età fuori da quella della formula: si dice, senza bloccare', () => {
    [['mifflin', 19], ['mifflin', 78], [undefined, 40], ['harris', 18], ['harris', 90], ['katch', 18], ['schofield_0_3', 0], ['schofield_0_3', 2.9], ['schofield_10_17', 17], ['schofield_18_29', 29], ['schofield_60', 60], ['schofield_wh_30_59', '59'], ['mifflin', ''], ['mifflin', null], ['altra', 40]].forEach(([f, e]) => assert.equal(notaEta(f, e), '', `${f} ${e}`));
    assert.match(notaEta('schofield_18_29', 50), /per 18-29 anni: a 50 anni scegline un’altra/);
    assert.match(notaEta('schofield_60', '45'), /60 anni e oltre/);
    assert.match(notaEta('schofield_wh_30_59', 60), /30-59/);
    assert.match(notaEta('schofield_3_9', 1), /a 1 anno/);
    ['mifflin', undefined, 'harris', 'katch'].forEach((f) => assert.match(notaEta(f, 10), /adulti: a 10 anni/));
    [18, 79].forEach((e) => assert.match(notaEta('mifflin', e), /19-78 anni/));
});
