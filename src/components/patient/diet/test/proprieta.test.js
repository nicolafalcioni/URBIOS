// Le proprietà matematiche dichiarate nel formulario:  node --test src/components/patient/diet/test/proprieta.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { calculateRMR } from '../logic/clinicalFormulas.js';
import { libroDieta } from '../logic/formule.js';
import { readFileSync } from 'node:fs';
import { MAX, MIN, PASSO, TETTO, sistemaGrammi } from '../logic/grammi.js';
import { grammiPer, partiDelPasto, percentualiMacro, totaliPasto } from '../logic/macroPasto.js';
import { obiettiviPasti } from '../logic/obiettiviPasti.js';

const VOCI = ['kcal', 'c', 'p', 'f'], somma = (l) => l.reduce((a, b) => a + b, 0), vicini = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), `${a} e ${b}`);
const cibi = fc.array(fc.record({ kcal: fc.integer({ min: 0, max: 900 }), c: fc.integer({ min: 0, max: 100 }), p: fc.integer({ min: 0, max: 90 }), f: fc.integer({ min: 0, max: 100 }), weight: fc.integer({ min: 1, max: 500 }) }), { minLength: 1, maxLength: 9 }).map((l) => l.map((x, i) => ({ ...x, id: `i${i}` })));
const persona = fc.record({ sex: fc.constantFrom('M', 'F'), weight: fc.integer({ min: 40, max: 160 }), height: fc.integer({ min: 145, max: 205 }), age: fc.integer({ min: 19, max: 80 }), formula: fc.constantFrom('mifflin', 'harris', 'katch', 'schofield_30_59', 'schofield_wh_18_29'), fatPct: fc.constant(24), laf: fc.integer({ min: 12, max: 22 }).map((x) => x / 10), kcalAdjustPct: fc.integer({ min: -30, max: 30 }) });

test('omogeneità e conservazione: i totali seguono le quantità, in ogni ordine e raggruppamento', async () => {
    await fc.assert(fc.property(cibi, fc.integer({ min: 1, max: 50 }), fc.nat(8), (items, s, taglio) => {
        const t = totaliPasto({ items }), volte = totaliPasto({ items: items.map((x) => ({ ...x, weight: x.weight * s })) }), giro = totaliPasto({ items: [...items].reverse() });
        const a = totaliPasto({ items: items.slice(0, taglio) }), b = totaliPasto({ items: items.slice(taglio) });
        VOCI.forEach((k) => { vicini(volte[k], t[k] * s); vicini(giro[k], t[k]); vicini(a[k] + b[k], t[k]); });
    }), { numRuns: 2000 });
});
test('monotonia: di più in ingresso non dà mai di meno in uscita', async () => {
    await fc.assert(fc.property(cibi, fc.nat(8), fc.integer({ min: 1, max: 300 }), persona, (items, i, piu, p) => {
        const t = totaliPasto({ items }), u = totaliPasto({ items: items.map((x, j) => (j === i % items.length ? { ...x, weight: x.weight + piu } : x)) }); VOCI.forEach((k) => assert.ok(u[k] >= t[k] - 1e-9));
        const b = calculateRMR(p); assert.ok(b > 0); if (p.formula !== 'katch') assert.ok(calculateRMR({ ...p, weight: p.weight + 1 }) > b);
        const x = items.find((y) => y.kcal > 0); if (x) assert.ok(grammiPer(x, 'kcal', 200).grammi >= grammiPer(x, 'kcal', 100).grammi);
    }), { numRuns: 2000 });
});
test('stabilità: zeri, vuoti e testo non danno mai NaN o infinito', async () => {
    const sporco = fc.constantFrom(0, '', null, undefined, 'abc', '12,5', '0', 80), alimento = fc.record({ id: fc.constantFrom('a', 'b', 'c'), name: fc.constant('x'), kcal: sporco, c: sporco, p: sporco, f: sporco, weight: sporco });
    await fc.assert(fc.property(fc.array(alimento, { maxLength: 4 }), fc.record({ sex: fc.constantFrom('M', 'F', '', undefined), weight: sporco, height: sporco, age: sporco, fatPct: sporco, laf: sporco, kcalAdjustPct: sporco, formula: fc.constantFrom('mifflin', 'katch', 'harris', undefined) }), fc.constantFrom(0, 1, 1800), (items, calcData, kcal) => {
        const day = { meals: [{ id: 'm', title: 'Pranzo', items }] }, macro = { c: 50, p: 20, f: 30 };
        const fuori = JSON.stringify([totaliPasto({ items }), partiDelPasto({ items }), percentualiMacro(totaliPasto({ items })) || 0, obiettiviPasti({ meals: day.meals, kcal, macro, dist: [{ name: 'Pranzo', value: 100 }] })], (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? 'ROTTO' : x));
        assert.ok(!/ROTTO/.test(fuori), fuori);
        const t = JSON.stringify(libroDieta({ calcData, day, kcal, macro }).capitoli.flatMap((c) => c.blocchi.map((b) => [b.t, b.es, b.righe]))); assert.ok(!/NaN|undefined|Infinity|∞(?!})/.test(t), t.match(/.{40}(NaN|undefined|Infinity|∞).{10}/)?.[0]);
    }), { numRuns: 2000 });
});
test('sensibilità: la tabella del formulario è la derivata dell’equazione', async () => {
    const n = (x) => Number(x.replace(',', '.'));
    await fc.assert(fc.property(persona, (p) => {
        const B = calculateRMR(p), d = 1 + p.kcalAdjustPct / 100, kcal = Math.round(Math.round(B) * p.laf * d);
        const righe = Object.fromEntries(libroDieta({ calcData: p, day: { meals: [] }, kcal, macro: { c: 50, p: 20, f: 30 } }).capitoli.flatMap((c) => c.blocchi).find((b) => b.id === 'sens').righe);
        assert.ok(Math.abs(n(righe['Livello di attività, +0,1']) - 0.1 * B * d) <= 0.51); assert.ok(Math.abs(n(righe['Metabolismo basale, +10%']) - 0.1 * B * p.laf * d) <= 0.51);
        assert.ok(Math.abs(n(righe['Variazione programmata, +1 punto percentuale']) - (B * p.laf) / 100) <= 0.51);
        const b1 = { mifflin: 10, harris: p.sex === 'M' ? 13.397 : 9.247, katch: 21.6 * 0.76, schofield_30_59: p.sex === 'M' ? 11.6 : 8.7, schofield_wh_18_29: p.sex === 'M' ? 15.057 : 13.623 }[p.formula];
        assert.ok(Math.abs(n(righe['Massa corporea, +1 kg']) - b1 * p.laf * d) <= 0.51);
    }), { numRuns: 2000 });
});
const BANCA = JSON.parse(readFileSync(new URL('../data/foodDB.json', import.meta.url), 'utf8')).map((f) => ({ kcal: +f.energy_kcal || 0, c: +f.available_carbohydrates || 0, p: +f.proteins || 0, f: +f.lipids || 0 }));
const GRAMMI0 = [0, 1, 4, 5, 6, 7, 9, 11, 12, 13, 480, 500, 501, 650, 900];
test('ricalcolo: quantità iniziali nulle, piccolissime o enormi non escono mai dai limiti', async () => {
    let mossi = 0;
    await fc.assert(fc.property(fc.array(fc.tuple(fc.nat({ max: 899 }), fc.constantFrom(...GRAMMI0)), { minLength: 1, maxLength: 8 }), fc.integer({ min: 200, max: 3000 }), (l, kcal) => {
        const items = l.map(([n, weight], i) => ({ ...BANCA[n], id: `i${i}`, weight })), r = sistemaGrammi({ day: { meals: [{ items }] }, target: { kcal, c: 50, p: 20, f: 30 } });
        if (!r) return;
        items.forEach(({ id, weight }) => { const g = r.grammi[id]; if (g === undefined) return; mossi += g !== weight; assert.ok(weight >= PASSO && Number.isFinite(g) && g >= MIN * weight && g <= Math.max(weight, Math.min(TETTO, MAX * weight)), `${weight} → ${g}`); });
    }), { numRuns: 1000 });
    assert.ok(mossi > 300, String(mossi));
});
