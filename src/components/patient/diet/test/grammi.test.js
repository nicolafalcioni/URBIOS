// "Sistema i grammi":  node --test src/components/patient/diet/test/grammi.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as fc from 'fast-check';
import { sistemaGrammi } from '../logic/grammi.js';

const foodDB = JSON.parse(readFileSync(new URL('../data/foodDB.json', import.meta.url), 'utf8'));
let n = 0;
const voce = (f, weight) => ({ id: `v${n++}`, name: f.name, weight, kcal: Number(f.energy_kcal) || 0, p: Number(f.proteins) || 0, c: Number(f.available_carbohydrates) || 0, f: Number(f.lipids) || 0 });
const cibo = (nome, g) => voce(foodDB.find((f) => f.name.toLowerCase().startsWith(nome.toLowerCase())) || assert.fail(`manca ${nome}`), g);
const semplice = (id, weight, c, p, f) => ({ id, name: id, weight, c, p, f, kcal: c * 4 + p * 4 + f * 9 });
const GIORNO = () => ({ meals: [
    { title: 'Colazione', items: [semplice('avena', 40, 60, 13, 7), semplice('yogurt', 125, 4, 10, 0.4), semplice('caffe', 40, 0, 0, 0)] },
    { title: 'Pranzo', items: [semplice('riso', 80, 80, 7, 0.4), semplice('pollo', 100, 0, 23, 1), semplice('olio', 10, 0, 0, 100)] },
    { title: 'Cena', items: [semplice('pane', 60, 57, 9, 1), semplice('salmone', 120, 0, 20, 12), semplice('olio2', 10, 0, 0, 100)] },
] });
const T = { kcal: 2000, c: 50, p: 20, f: 30 };

test('un giorno scarso arriva all’obiettivo, macro compresi', () => {
    const r = sistemaGrammi({ day: GIORNO(), target: T });
    assert.deepEqual(r.fuori, []);
    assert.ok(r.prima.kcal < 1700);
    ['kcal', 'c', 'p', 'f'].forEach((k) => assert.ok(Math.abs(r.dopo[k] - r.goal[k]) / r.goal[k] <= 0.05, `${k}: ${r.dopo[k]} su ${r.goal[k]}`));
});
test('le voci bloccate e senza calorie non si toccano', () => {
    const r = sistemaGrammi({ day: GIORNO(), target: T, fermi: ['riso'] });
    assert.ok(!('riso' in r.grammi) && !('caffe' in r.grammi));
});
test('se gli alimenti non bastano lo dice', () => {
    const r = sistemaGrammi({ day: { meals: [{ title: 'Pranzo', items: [semplice('riso', 80, 80, 7, 0.4), semplice('olio', 10, 0, 0, 100)] }] }, target: T });
    assert.ok(r.fuori.some((x) => x.k === 'p' && x.verso === 'sotto'));
});
test('un giorno già giusto non cambia', () => {
    const r = sistemaGrammi({ day: GIORNO(), target: T });
    const day = GIORNO();
    day.meals.forEach((m) => m.items.forEach((i) => { i.weight = r.grammi[i.id] ?? i.weight; }));
    const di_nuovo = sistemaGrammi({ day, target: T });
    const mossi = Object.entries(di_nuovo.grammi).filter(([id, g]) => g !== (r.grammi[id]));
    assert.ok(mossi.length <= 2, JSON.stringify(mossi));
});
test('niente obiettivo o niente alimenti: niente da fare', () => {
    assert.equal(sistemaGrammi({ day: GIORNO(), target: { kcal: 0 } }), null);
    assert.equal(sistemaGrammi({ day: { meals: [{ items: [] }] }, target: T }), null);
});
test('le quote dei pasti contano', () => {
    const quote = { Colazione: 500, Pranzo: 800, Cena: 700 };
    const r = sistemaGrammi({ day: GIORNO(), target: T, budget: (m) => quote[m.title] });
    const kcal = GIORNO().meals.map((m) => m.items.reduce((s, i) => s + (i.kcal * (r.grammi[i.id] ?? i.weight)) / 100, 0));
    assert.ok(Math.abs(kcal[0] - 500) < 200 && Math.abs(kcal[1] - 800) < 200, kcal.join());
});

test('un pasto con l’obiettivo scritto a mano si centra, e il giorno torna lo stesso', () => {
    const quote = { Colazione: 500, Pranzo: 800, Cena: 700 }, suo = { kcal: 800, c: 80, p: 60, f: 26.7 };
    const r = sistemaGrammi({ day: GIORNO(), target: T, budget: (m) => quote[m.title], suoi: (m) => (m.title === 'Pranzo' ? suo : null) });
    const pranzo = GIORNO().meals[1].items;
    ['kcal', 'c', 'p', 'f'].forEach((k) => { const v = pranzo.reduce((s, i) => s + (i[k] * (r.grammi[i.id] ?? i.weight)) / 100, 0); assert.ok(Math.abs(v - suo[k]) / suo[k] <= 0.08, `${k}: ${v} su ${suo[k]}`); });
    assert.ok(Math.abs(r.dopo.kcal - 2000) / 2000 <= 0.08);
});

// menù a caso presi dalla banca dati vera: mai grammi assurdi, mai peggio di prima
const piatto = fc.record({ f: fc.constantFrom(...foodDB), g: fc.oneof(fc.integer({ min: 0, max: 400 }), fc.constantFrom('', '12,5', '80', null)) });
test('menù a caso dalla banca dati: limiti rispettati e mai peggio di prima', async () => {
    await fc.assert(fc.property(
        fc.array(fc.array(piatto, { maxLength: 7 }), { minLength: 1, maxLength: 6 }), fc.integer({ min: 1000, max: 4000 }), fc.constantFrom([50, 20, 30], [40, 30, 30], [60, 15, 25], [20, 30, 50]),
        (pasti, kcal, [c, p, f]) => {
            const day = { meals: pasti.map((x, i) => ({ title: `P${i}`, items: x.map((y) => voce(y.f, y.g)) })) };
            const r = sistemaGrammi({ day, target: { kcal, c, p, f }, budget: () => kcal / pasti.length });
            if (!r) return;
            day.meals.flatMap((m) => m.items).forEach((i) => {
                if (!(i.id in r.grammi)) return;
                const g0 = parseFloat(String(i.weight).replace(',', '.')), g = r.grammi[i.id];
                assert.ok(Number.isFinite(g) && g >= Math.min(5, g0) && g >= g0 * 0.4 - 5 && g <= Math.max(g0, Math.min(500, g0 * 2.5)), `${i.name}: ${g0} → ${g}`);
            });
            const scarto = (t) => (100 * Math.abs(t.kcal - r.goal.kcal)) / r.goal.kcal + ['c', 'p', 'f'].reduce((s, k) => s + (60 * Math.abs(t[k] - r.goal[k])) / r.goal[k], 0);
            assert.ok(scarto(r.dopo) <= scarto(r.prima) + 15, `${scarto(r.prima)} → ${scarto(r.dopo)}`);
        },
    ), { numRuns: 300 });
});
