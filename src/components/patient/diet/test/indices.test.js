// Prove degli indici nutrizionali:  node --test src/components/patient/diet/test/indices.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fattyAcids, inflammationPart, planIndices, pralOf } from '../analysis/indices.js';
import { INFLAMMATION, giOf, maiGroupOf, oracOf } from '../data/indexTables.js';
import { analyzePlan, cosaManca, normName } from '../analysis/drvEngine.js';

const leggi = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const foodDB = leggi('foodDB.json');
const drvDB = leggi('drvDefault.json');
const cibo = (n) => foodDB.find((f) => f.name === n) || assert.fail(`manca ${n}`);
const piano = (...pasti) => pasti.map((items) => ({ meals: [{ items: items.map(([name, weight]) => { const f = cibo(name); return { name, weight, kcal: f.energy_kcal, p: f.proteins, c: f.available_carbohydrates, f: f.lipids }; }) }] }));
const indici = (days, extra) => planIndices({ days, foodDB, drvDB, profile: { sex: 'M', age: 40, weight: 70 }, ...extra });
const vicino = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, `${a} invece di ${b}`);

const OLIO = 'Olio di oliva extra vergine';
const PARMIGIANO = 'Parmigiano Reggiano DOP';

test('copertura dei nutrienti: un dato che manca è sempre dichiarato', () => {
    const manca = (profile) => analyzePlan({ days: piano([[OLIO, 10]]), foodDB, drvDB, profile }).missingProfile;
    assert.deepEqual(manca({ age: 40, weight: 70 }), ['sesso']);
    assert.deepEqual(manca({ sex: 'F', age: 40, weight: 70 }), []);
    assert.deepEqual(manca({}), ['sesso', 'età', 'peso']);
    assert.equal(cosaManca([]), '');
    assert.equal(cosaManca(['sesso', 'età', 'peso']), 'Manca sesso, età e peso: valgono i riferimenti dell’uomo e dei 30 anni e i riferimenti per chilo di peso restano vuoti.');
    assert.equal(cosaManca(['peso']), 'Manca peso: i riferimenti per chilo di peso restano vuoti.');
});

test('aterogenicità e trombogenicità dell’olio extravergine', () => {
    const { ai, ti } = indici(piano([[OLIO, 100]]));
    // C16 11,27 · monoinsaturi 77,27 · polinsaturi 7,97
    vicino(ai.value, 11.27 / (77.27 + 7.97));
    const o = cibo(OLIO);
    const n6 = o['C18:2_linoleic_acid'];
    vicino(ti.value, (11.27 + 3.24) / (0.5 * 77.27 + 0.5 * n6 * 1 + 3 * 0.77 + 0.77 / n6), 2e-3);
});

test('gli indici dell’olio non dipendono dalla quantità, quello del burro è più alto', () => {
    vicino(indici(piano([[OLIO, 10]])).ai.value, indici(piano([[OLIO, 50]])).ai.value);
    vicino(indici(piano([[OLIO, 10]])).ti.value, indici(piano([[OLIO, 50]])).ti.value);
    const { ai } = indici(piano([[OLIO, 10]]));
    assert.ok(ai.butter > ai.oil * 5);
});

test('CSI: 1,01 × saturi (g) + 0,05 × colesterolo (mg)', () => {
    const fa = fattyAcids(cibo(PARMIGIANO));
    vicino(indici(piano([[PARMIGIANO, 50]])).csi.value, (1.01 * fa.sfa + 0.05 * 83) / 2);
    assert.ok(fa.sfa > 15 && fa.sfa < 22, `saturi del parmigiano ${fa.sfa} g/100 g`);
});

test('PRAL: acido il parmigiano, alcalini gli spinaci, assente se manca il potassio', () => {
    vicino(pralOf(cibo(PARMIGIANO)), 0.49 * 32.4 + 0.037 * 691 - 0.021 * 102 - 0.026 * 43 - 0.013 * 1159);
    vicino(pralOf(cibo('Spinaci, crudi')), 0.49 * 3.4 + 0.037 * 62 - 0.021 * 530 - 0.026 * 60 - 0.013 * 78);
    assert.equal(pralOf({ category: 'Frutta', proteins: 1, phosphorus: 20, potassium: 0 }), null);
});

test('indice e carico glicemico: media pesata sui carboidrati', () => {
    const { gi } = indici(piano([['Pasta di semola', 100], ['Pane bianco', 50]]));
    vicino(gi.load, (72.7 * 49) / 100 + (29.75 * 75) / 100);
    vicino(gi.value, (100 * gi.load) / (72.7 + 29.75));
    vicino(gi.known, 1);
});

test('indice glicemico ignoto: non vale zero e abbassa la copertura', () => {
    const { gi } = indici(piano([['Pasta di semola', 100], ['Fichi, secchi', 100]]));
    vicino(gi.value, 49);
    vicino(gi.known, 72.7 / (72.7 + 58));
});

test('MAI: rapporto di energia, e niente numero senza alimenti non mediterranei', () => {
    const pane = cibo('Pane bianco').energy_kcal;
    const parm = cibo(PARMIGIANO).energy_kcal;
    vicino(indici(piano([['Pane bianco', 100], [PARMIGIANO, 20]])).mai.value, pane / (parm * 0.2));
    assert.equal(indici(piano([['Pane bianco', 100]])).mai.value, null);
});

test('la media dei giorni divide le quantità', () => {
    const uno = indici(piano([['Pasta di semola', 100]]));
    const due = indici(piano([['Pasta di semola', 100]], [['Pasta di semola', 100]]));
    vicino(uno.gi.load, due.gi.load);
    vicino(uno.pral.value, due.pral.value);
});

test('INQ: raddoppiare tutto non cambia l’indice', () => {
    const base = [['Spinaci, crudi', 200], ['Pane di tipo integrale', 200], ['Latte di vacca, pastorizzato, intero', 300]];
    const targets = { isConfigured: true, kcal: 2000 };
    const calcio = (r) => r.inq.list.find((x) => x.name === 'Calcio')?.value;
    const a = calcio(indici(piano(base), { targets }));
    const b = calcio(indici(piano(base.map(([n, g]) => [n, g * 2])), { targets }));
    assert.ok(a > 0);
    vicino(a, b);
});

test('indice infiammatorio: alla media mondiale vale zero, agli estremi vale l’effetto', () => {
    const fibre = INFLAMMATION.find((p) => p.k === 'total_fiber');
    vicino(inflammationPart(fibre, 18.8), 0);
    vicino(inflammationPart(fibre, 100), -0.663);
    vicino(inflammationPart(fibre, 18.8 + 4.9), -0.663 * 0.68269);
});

test('i parametri senza dati restano fuori: la vitamina D non è nel database', () => {
    const { inflammation } = indici(piano([['Pollo, petto, crudo', 200], [OLIO, 30], ['Pasta di semola', 100]]));
    assert.ok(!inflammation.parts.some((p) => p.name === 'Vitamina D'));
    assert.equal(inflammation.parts.length, inflammation.used);
});

test('nomi che si somigliano', () => {
    const di = (n) => [normName(n), cibo(n).category];
    assert.equal(oracOf(di('Fagiolini, surgelati, cotti, bolliti')[0]), null);
    assert.equal(giOf(...di('Fagiolini, freschi')).value, 40);
    assert.equal(giOf(...di('Riso, soffiato, da prima colazione')).value, 87);
    assert.equal(maiGroupOf(...di("Burro d'arachidi")), 'med');
    assert.equal(maiGroupOf(...di('Burro')), 'other');
    assert.equal(maiGroupOf(...di('Biscotti, frollini')), 'other');
});

test('piano vuoto', () => assert.equal(indici([{ meals: [] }]), null));

test('i dati dei disegni tornano con i totali', () => {
    const r = indici(piano([['Banane, fresche', 150], [PARMIGIANO, 30]], [[OLIO, 20], ['Pane di tipo integrale', 60]]));
    vicino(r.gi.meals.reduce((t, m) => t + m.value, 0), r.gi.load, 1e-6);
    vicino(r.pral.acid - r.pral.base, r.pral.value, 1e-6);
    assert.equal(r.families.all.length, r.families.total);
});
