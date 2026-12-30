// I totali del pasto scritti a mano nella tabella: i grammi si ricalcolano e il numero scritto è quello che si legge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scriviTotale, totaliPasto } from '../logic/macroPasto.js';

const F = (id, weight, kcal, c, p, f) => ({ id, name: id, weight: String(weight), kcal, c, p, f });
const colazione = { id: 'm', title: 'Colazione', items: [F('fette', 30, 408, 82, 11, 6), F('yogurt', 150, 61, 3.5, 3.3, 3.3), F('mandorle', 15, 603, 4.6, 22, 55)] };
const pranzo = { id: 'n', title: 'Pranzo', items: [F('pasta', 80, 353, 79, 11, 1.4), F('pollo', 120, 100, 0, 23, 0.8), F('olio', 10, 899, 0, 0, 99.9), F('zucchine', 200, 11, 1.4, 1.3, 0.1)] };
const con = (m, g) => ({ ...m, items: m.items.map((i) => ({ ...i, weight: String(g[i.id]) })) });

test('ogni totale scritto si legge uguale dopo il calcolo', () => {
    for (const m of [colazione, pranzo]) for (const k of ['kcal', 'c', 'p', 'f']) for (const x of [0.75, 1.2, 1.5]) {
        const voluto = Math.round(totaliPasto(m)[k] * x), r = scriviTotale({ meal: m, k, valore: voluto });
        assert.ok(r.centrato, `${m.title} ${k} ${voluto}: arriva a ${r.dopo[k].toFixed(1)}`);
        Object.values(r.grammi).forEach((g) => assert.ok(Number.isInteger(g) && g > 0 && g <= 500, `${g} g`));
        assert.deepEqual(totaliPasto(con(m, r.grammi)), r.dopo, 'quello mostrato è quello che resta nel piano');
    }
});

test('le calorie da sole non cambiano la composizione del pasto', () => {
    const prima = totaliPasto(pranzo), r = scriviTotale({ meal: pranzo, k: 'kcal', valore: Math.round(prima.kcal * 1.3) });
    for (const k of ['c', 'p', 'f']) assert.ok(Math.abs(r.dopo[k] / prima[k] - 1.3) < 0.15, `${k} x${(r.dopo[k] / prima[k]).toFixed(2)}`);
});

test('un valore scritto prima resta quando se ne scrive un altro', () => {
    const uno = scriviTotale({ meal: pranzo, k: 'p', valore: 45 });
    const due = scriviTotale({ meal: con(pranzo, uno.grammi), k: 'c', valore: 80, fissi: uno.fissi });
    assert.ok(due.centrato && Math.abs(due.dopo.p - 45) <= 1.5, `proteine ${due.dopo.p}`);
    assert.deepEqual(due.fissi, { p: 45, c: 80 });
    // cambiato il pasto a mano, il vecchio valore non comanda più
    assert.deepEqual(scriviTotale({ meal: pranzo, k: 'c', valore: 80, fissi: { p: 90 } }).fissi, { c: 80 });
    // il quarto valore non può essere in contrasto con gli altri tre
    const t = totaliPasto(pranzo);
    assert.deepEqual(scriviTotale({ meal: pranzo, k: 'kcal', valore: 600, fissi: { p: t.p, c: t.c, f: t.f } }).fissi, { kcal: 600 });
    assert.equal('kcal' in scriviTotale({ meal: pranzo, k: 'f', valore: 20, fissi: { p: t.p, c: t.c, kcal: t.kcal } }).fissi, false);
});

test('valori impossibili o vuoti: si avvicina e lo dice, non inventa grammi', () => {
    const r = scriviTotale({ meal: { ...pranzo, items: [pranzo.items[3]] }, k: 'p', valore: 200 });
    assert.equal(r.centrato, false);
    assert.ok(r.grammi.zucchine <= 500);
    for (const valore of ['', '0', 'abc', '-5', null]) assert.equal(scriviTotale({ meal: pranzo, k: 'p', valore }), null);
    assert.equal(scriviTotale({ meal: { items: [] }, k: 'p', valore: 20 }), null);
    // proteine da un pasto che non ne ha: niente da spostare verso l'obiettivo, i grammi restano sensati
    const olio = scriviTotale({ meal: { items: [pranzo.items[2]] }, k: 'p', valore: 20 });
    assert.ok(!olio || (!olio.centrato && olio.grammi.olio <= 50));
    assert.ok(scriviTotale({ meal: pranzo, k: 'p', valore: '38,5' }).centrato, 'la virgola vale come il punto');
});
