// Macro di un pasto:  node --test src/components/patient/diet/test/macroPasto.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as fc from 'fast-check';
import { calcolaPasto, grammiPer, haMacro, obiettivoPasto, totaliPasto } from '../logic/macroPasto.js';

const foodDB = JSON.parse(readFileSync(new URL('../data/foodDB.json', import.meta.url), 'utf8'));
const cibo = (id, weight, c, p, f) => ({ id, name: id, weight, c, p, f, kcal: c * 4 + p * 4 + f * 9 });
const PRANZO = (g = 100) => ({ id: 'm', title: 'Pranzo', items: [cibo('riso', g, 80, 7, 0.4), cibo('pollo', g, 0, 23, 1), cibo('olio', g, 0, 0, 100)] });
const vicino = (a, b, t = 0.08) => assert.ok(Math.abs(a - b) <= b * t + 0.01, `${a} invece di ${b}`);

test('l’esempio chiesto: 40 g di proteine e 120 di carboidrati', () => {
    const r = calcolaPasto({ meal: PRANZO(), macro: { unita: 'g', p: '40', c: '120', f: '20' } });
    vicino(r.dopo.p, 40); vicino(r.dopo.c, 120); vicino(r.dopo.f, 20);
    assert.deepEqual(r.fuori, []);
    assert.ok(r.grammi.riso % 5 === 0 && r.grammi.pollo % 5 === 0 && Number.isInteger(r.grammi.olio));
});
test('alimenti messi senza grammi: la quantità la trova il calcolo', () => {
    const r = calcolaPasto({ meal: PRANZO(''), macro: { unita: 'g', p: 40, c: 120, f: 20 } });
    vicino(r.dopo.p, 40); vicino(r.dopo.c, 120);
    assert.equal(r.prima.kcal, 0);
});
test('in percentuale vale sulle calorie del pasto', () => {
    const o = obiettivoPasto({ unita: '%', p: 20, c: 50, f: 30 }, 800);
    vicino(o.p, 40, 0.01); vicino(o.c, 100, 0.01); vicino(o.f, 26.7, 0.01);
    assert.equal(obiettivoPasto({ unita: '%', p: 20 }, 0), null);
});
test('un macro lasciato libero: decidono le calorie del pasto', () => {
    const r = calcolaPasto({ meal: PRANZO(), macro: { unita: 'g', p: 40 }, kcalPasto: 800 });
    vicino(r.dopo.p, 40); vicino(r.dopo.kcal, 800, 0.17);
    // se le due cose non vanno d'accordo vince ciò che è scritto
    const cena = { items: [cibo('salmone', 250, 6, 15, 13), cibo('pane', 60, 45, 8, 2)] };
    vicino(calcolaPasto({ meal: cena, macro: { unita: 'g', p: 40, c: 60 }, kcalPasto: 450 }).dopo.p, 40);
});
test('alimento bloccato fermo; se non basta, dice cosa manca', () => {
    const r = calcolaPasto({ meal: PRANZO(50), macro: { unita: 'g', p: 40, c: 120, f: 20 }, fermi: ['pollo'] });
    assert.ok(!('pollo' in r.grammi));
    const solo = calcolaPasto({ meal: { title: 'x', items: [cibo('riso', 80, 80, 7, 0.4)] }, macro: { unita: 'g', p: 60, c: 80 } });
    assert.ok(solo.fuori.some((x) => x.k === 'p' && x.manca > 0));
});
test('niente obiettivo, numeri assurdi o pasto vuoto: niente da fare e nessun errore', () => {
    assert.equal(calcolaPasto({ meal: PRANZO() }), null);
    assert.equal(calcolaPasto({ meal: { items: [] }, macro: { p: 40 } }), null);
    ['', '-5', 'abc', null, undefined, NaN].forEach((p) => assert.ok(!haMacro({ p })));
    assert.ok(calcolaPasto({ meal: PRANZO(), macro: { p: '99999' } }).fuori.length);
});
test('pasti a caso dalla banca dati: grammi sensati e mai peggio di prima', async () => {
    const piatto = fc.record({ f: fc.constantFrom(...foodDB), g: fc.integer({ min: 0, max: 300 }) });
    await fc.assert(fc.property(fc.array(piatto, { minLength: 1, maxLength: 8 }), fc.integer({ min: 10, max: 80 }), fc.integer({ min: 20, max: 160 }), fc.integer({ min: 5, max: 50 }), (cibi, p, c, f) => {
        const meal = { items: cibi.map((y, i) => ({ id: `v${i}`, name: y.f.name, weight: y.g, kcal: Number(y.f.energy_kcal) || 0, p: Number(y.f.proteins) || 0, c: Number(y.f.available_carbohydrates) || 0, f: Number(y.f.lipids) || 0 })) };
        const r = calcolaPasto({ meal, macro: { unita: 'g', p, c, f } });
        if (!r) return;
        meal.items.forEach((i) => i.id in r.grammi && assert.ok(r.grammi[i.id] > 0 && r.grammi[i.id] <= Math.max(500, i.weight), `${i.name} ${r.grammi[i.id]}`));
        const scarto = (t) => ['p', 'c', 'f'].reduce((s, k) => s + Math.abs(t[k] - r.goal[k]) / r.goal[k], 0);
        const vuoti = meal.items.some((i) => i.weight < 5);
        if (!vuoti) assert.ok(scarto(r.dopo) <= scarto(r.prima) + 0.25, `${scarto(r.prima)} → ${scarto(r.dopo)}`);
        assert.deepEqual(totaliPasto(meal, r.grammi), r.dopo);
    }), { numRuns: 300 });
});

test('il valore scritto in un alimento diventa i suoi grammi, e quelli assurdi si fermano', async () => {
    assert.deepEqual(grammiPer({ p: 9 }, 'p', 20), { grammi: 222, troppi: false });
    assert.equal(grammiPer({ p: 1.3 }, 'p', '30').troppi, true);
    [[{ p: 0 }, 5], [{}, 5], [{ p: 10 }, 0], [{ p: 10 }, 'abc'], [{ p: 10 }, -3]].forEach(([i, v]) => { const r = grammiPer(i, 'p', v); assert.ok(r === null || r.grammi >= 1); });
    await fc.assert(fc.property(fc.double({ min: 0.5, max: 90, noNaN: true }), fc.double({ min: 1, max: 80, noNaN: true }), (per100, voluto) => {
        const r = grammiPer({ p: per100 }, 'p', voluto); assert.ok(Math.abs((r.grammi * per100) / 100 - voluto) <= per100 / 100);
    }));
});

