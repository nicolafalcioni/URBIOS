// «Aggiungi al piano» dall'analisi dei nutrienti: i grammi coprono ciò che manca, senza porzioni assurde né oltre il limite massimo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.js';

const C = await carica('components/patient/diet/logic/colmaNutriente.js');
const E = await carica('components/patient/diet/analysis/drvEngine.js');
const { defaultFoodDB: foodDB } = await carica('components/patient/diet/data/defaultFoodDB.js');
const { defaultDrv: drvDB } = await carica('components/patient/diet/data/defaultDrv.js');
const profilo = { sex: 'F', age: 35, weight: 60 };
const riso = foodDB.find((f) => /^riso/i.test(f.name));
const giorno = (id) => ({ id, title: id, meals: [{ id: `${id}p`, title: 'Pranzo', items: [{ id: `${id}r`, name: riso.name, weight: 80, kcal: 330, p: 7, c: 78, f: 0.5 }] }, { id: `${id}c`, title: 'Cena', items: [] }] });

test('i conti: quanto manca, porzione massima, limite massimo', () => {
    assert.deepEqual(C.grammiPerColmare({ n: { value: 50, target: 100 }, per100: 50, kcal100: 20 }), { g: 100, kcal: 20, copre: 100, basta: true, motivo: '' });
    const tanto = C.grammiPerColmare({ n: { value: 0, target: 1000 }, per100: 50, kcal100: 20 });
    assert.deepEqual([tanto.g, tanto.basta, tanto.motivo], [300, false, 'porzione']);
    const limite = C.grammiPerColmare({ n: { value: 0, target: 100, ul: 110 }, per100: 1000, kcal100: 20 });
    assert.ok(limite.g * 10 <= 110);
    [{ value: 100, target: 100 }, { value: 5 }, null].forEach((n) => assert.equal(C.grammiPerColmare({ n, per100: 10 }), null));
    assert.equal(C.grammiPerColmare({ n: { value: 0, target: 10 }, per100: 0 }), null);
});
test('con la banca dati vera: dopo l’aggiunta l’analisi migliora proprio di quanto promesso, e solo dove si è scelto', () => {
    const days = [giorno('a'), giorno('b')];
    const analisi = (d) => E.analyzePlan({ days: d, foodDB, drvDB, profile: profilo });
    let provati = 0;
    analisi(days).problems.filter((n) => ['low', 'mid'].includes(n.status)).forEach((n) => {
        E.richFoods(n.def, foodDB, 3).forEach((r) => {
            const calc = C.grammiPerColmare({ n, per100: r.value, kcal100: 100 });
            if (!calc) return;
            const dopo = C.aggiungiAlPiano(days, { dayIds: ['a', 'b'], pasto: 'cena', food: r.food, g: calc.g });
            assert.deepEqual(dopo.map((d) => d.meals[0]), days.map((d) => d.meals[0]), 'il pranzo non si tocca');
            const m = analisi(dopo).nutrients.find((x) => x.def.drv === n.def.drv);
            assert.ok(Math.abs(m.value - (n.value + (calc.g * r.value) / 100)) < 0.02 * m.value + 0.01, `${n.def.label} con ${r.name}`);
            assert.ok(!n.ul || m.value <= n.ul * 1.001);
            provati++;
        });
    });
    assert.ok(provati > 15, `${provati}`);
});
test('stesso alimento già nel pasto: si sommano i grammi; un giorno solo se si è scelto quello', () => {
    const dopo = C.aggiungiAlPiano([giorno('a'), giorno('b')], { dayIds: ['a'], pasto: 'Pranzo', food: riso, g: 40 });
    assert.equal(dopo[0].meals[0].items.length, 1);
    assert.equal(dopo[0].meals[0].items[0].weight, 120);
    assert.deepEqual(dopo[1], giorno('b'));
});
