// L'ora dei pasti: si manda solo se è vera, e torna uguale dopo il viaggio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mealKey, metti, oraDi, toolsOf, togliPasto, ymd } from '../ui/logic.js';
import { pulisci } from '../../connect/scambio/validare.js';

const diario = () => ({ sessions: {}, meals: {}, extras: {}, weights: [], tools: {} });
const OGGI = ymd(), IERI = ymd(Date.now() - 86400000), voci = [{ n: 'Pane', g: 50, b: 100, kcal: 270 }];
const adesso = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

test('un pasto di oggi prende l’ora di adesso, uno di ieri nessuna', () => {
    const l = diario(), prima = adesso();
    metti(l, mealKey('d', 0, 0, OGGI), voci); metti(l, mealKey('d', 0, 0, IERI), voci);
    const ora = l.meals[mealKey('d', 0, 0, OGGI)].ora;
    assert.ok([prima, adesso()].includes(ora) || adesso() < prima);
    assert.equal(l.meals[mealKey('d', 0, 0, IERI)].ora, null);
});

test('l’ora detta dal paziente vince e resta se poi corregge gli alimenti', () => {
    const l = diario(), k = mealKey('d', 0, 0, IERI);
    metti(l, k, voci, 0); assert.equal(l.meals[k].ora, 0); // mezzanotte è un'ora, non «niente»
    metti(l, k, [{ ...voci[0], g: 70 }]); assert.equal(l.meals[k].ora, 0);
    togliPasto(l, k); metti(l, k, voci); assert.equal(l.meals[k].ora, null);
    assert.ok(toolsOf(l));
});

test('i pasti segnati prima di questa versione: vale il momento del segno, se era lo stesso giorno', () => {
    const alle = new Date(`${OGGI}T13:20:00`).getTime();
    assert.equal(oraDi({ at: alle }, OGGI), 800);
    assert.equal(oraDi({ at: alle }, IERI), null);
    assert.equal(oraDi({ at: Date.parse(OGGI) }, OGGI), null); // recuperato da un messaggio: l'ora non si sa
    for (const r of [null, {}, { at: 1 }, { ora: null, at: alle }]) assert.equal(oraDi(r, OGGI), null);
});

test('in arrivo passano solo ore vere; un messaggio vecchio va bene lo stesso', () => {
    const uno = (piu) => pulisci({ seq: 1, il: 1, pasti: [{ id: 'd|0|0|2026-10-01', data: '2026-10-01', pasto: 'Pranzo', giorno: 'A', kcal: 1, voci: [], ...piu }], note: [] }).pasti[0];
    assert.equal(uno({ ora: 0 }).ora, 0);
    assert.equal(uno({ ora: 1439 }).ora, 1439);
    for (const ora of [undefined, null, -1, 1440, 12.5, '800', NaN, {}, [800]]) assert.equal(uno({ ora }).ora ?? null, null);
    const nota = (piano) => pulisci({ seq: 1, il: 1, pasti: [], note: [{ id: 'n1', il: 1, tipo: 'pasto', su: 'Pranzo', testo: 'x', piano }] }).note[0];
    assert.equal(nota('c1.abc').piano, 'c1.abc');
    for (const p of [undefined, '', 5, {}, 'x'.repeat(500), '__proto__', '<b>']) assert.equal('piano' in nota(p), false);
});
