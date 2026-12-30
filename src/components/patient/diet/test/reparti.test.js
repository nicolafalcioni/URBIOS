import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REPARTI, repartoDi } from '../logic/reparti.js';

const db = JSON.parse(fs.readFileSync(new URL('../data/foodDB.json', import.meta.url)));
const foods = Array.isArray(db) ? db : db.foods || Object.values(db);

test('reparti: dal solo nome come da nome e categoria, almeno 95% del database', () => {
    const diversi = foods.filter((f) => repartoDi(f.name) !== repartoDi(f.name, f.category));
    const quota = 1 - diversi.length / foods.length;
    console.log(`coincidenza ${(quota * 100).toFixed(1)}% su ${foods.length}`);
    assert.ok(quota >= .95, diversi.map((f) => `${f.name}: ${repartoDi(f.name)} / ${repartoDi(f.name, f.category)}`).join('\n'));
});

test('reparti: casi che contano', () => {
    const casi = {
        'Zucchine, crude': 'Ortofrutta', 'Pane di segale': 'Pane e forno', 'Pollo, petto, crudo': 'Macelleria', 'Prosciutto cotto': 'Salumi',
        'Tonno in salamoia, sgocciolato': 'Pescheria', 'Parmigiano Reggiano DOP': 'Latte, uova e formaggi', 'Riso Basmati, crudo': 'Pasta, riso e cereali',
        'Lenticchie, secche': 'Legumi e frutta secca', 'Olio di oliva extra vergine': 'Olio e condimenti', 'Biscotti, secchi': 'Dolci e colazione',
        'Spinaci, surgelati': 'Surgelati', 'Aranciata': 'Bevande', Detersivo: 'Altro', 'Peperoncini piccanti, freschi': 'Ortofrutta', 'Uova': 'Latte, uova e formaggi', 'Pollo alla piastra': 'Macelleria', 'Legumi': 'Legumi e frutta secca',
    };
    for (const [n, r] of Object.entries(casi)) assert.equal(repartoDi(n), r, n);
    for (const f of foods) assert.ok(REPARTI.includes(repartoDi(f.name, f.category)));
});
