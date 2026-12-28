// Fabbisogno, sostituzioni, ricette, menù e abbinamento degli alimenti: valori attesi ricavati dalle formule del README.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.js';

const G = await carica('components/patient/diet/guided/guidedLogic.js');
const R = await carica('components/patient/diet/guided/recipeLogic.js');
const CH = await carica('chef/chefLogic.js');
const FM = await carica('ai/foodMatcher.js');

const circa = (a, b, scarto = 1e-9) => assert.ok(Math.abs(a - b) <= scarto, `${a} invece di ${b}`);
// uomo di 30 anni, 80 kg, 180 cm, Mifflin: 800 + 1125 - 150 + 5 = 1780 kcal
const CALC = { sex: 'M', age: '30', weight: '80', height: '180', formula: 'mifflin', laf: 1.55, kcalAdjustPct: -15 };
const voce = (x) => ({ id: 'i', name: 'Prova', weight: 100, kcal: 0, p: 0, c: 0, f: 0, ...x });
const giornata = (...items) => ({ id: 'g', meals: [{ id: 'm', title: 'Pranzo', items }] });

test('fabbisogno: metabolismo, LAF e variazione', () => {
    assert.equal(G.computeRmr(CALC), 1780);
    assert.equal(G.computeTdee(CALC), 2345); // 1780 · 1,55 · 0,85 = 2345,15
    assert.equal(G.computeRmr({ ...CALC, weight: '80,0' }), 1780, 'la virgola vale come il punto');
    ['age', 'weight', 'height', 'sex'].forEach((k) => assert.equal(G.computeTdee({ ...CALC, [k]: '' }), 0, `senza ${k} non si calcola`));
    assert.deepEqual(G.macroGrams(2000, { c: 50, p: 20, f: 30 }), { c: 250, p: 100, f: 67 });
});

test('obiettivi pronti: le quote fanno 100 e nessuna è negativa', () => {
    const pronti = (macroTargets, quote) => G.goalsReady({ ...CALC, macroTargets, distribution: quote.map((value) => ({ value })) });
    const giusti = { c: 50, p: 20, f: 30 };
    assert.equal(pronti(giusti, [40, 60]), true);
    assert.equal(pronti({ c: 100, p: 0, f: 0 }, [100, 0]), true, 'zero è ammesso');
    assert.equal(pronti({ c: -10, p: 80, f: 30 }, [40, 60]), false);
    assert.equal(pronti(giusti, [-20, 120]), false);
    assert.equal(pronti({ c: 50, p: 20, f: 29 }, [40, 60]), false);
    assert.equal(pronti(giusti, [40, 59]), false);
    assert.equal(pronti(giusti, []), false);
});

test('fabbisogno: le scelte rapide sono quelle del README', () => {
    assert.deepEqual(G.ACTIVITY.map((x) => x.laf), [1.2, 1.375, 1.55, 1.725, 1.9]);
    assert.deepEqual(G.GOALS.map((x) => x.adj), [-15, 0, 10]);
    assert.deepEqual(G.MACRO_PRESETS.map((x) => [x.c, x.p, x.f]), [[50, 20, 30], [40, 30, 30], [30, 30, 40], [55, 20, 25]]);
    assert.deepEqual(Object.values(G.MEAL_PRESETS).map((x) => x.map((y) => y.value)), [[25, 40, 35], [25, 35, 10, 30], [20, 10, 35, 10, 25], [20, 10, 30, 10, 25, 5]]);
});

test('giornate diverse: LAF spostato, con i suoi limiti, ed energia in proporzione', () => {
    assert.deepEqual(['rest', 'work', 'train'].map((t) => G.typeLafDefault(CALC, t)), [1.4, 1.55, 1.75]);
    assert.equal(G.typeLafDefault({ laf: 1.2 }, 'rest'), 1.2);
    assert.equal(G.typeLafDefault({ laf: 2.3 }, 'train'), 2.4);
    assert.equal(G.typeKcal(CALC, 1.75, 2000), 2258); // 2000 · 1,75 / 1,55
});

test('giornata in linea: energia e macronutrienti entro l’8%', () => {
    const obiettivo = { isConfigured: true, kcal: 2000, c: 50, p: 20, f: 30 };
    const stato = (x) => G.dayStatus(giornata(voce({ kcal: 2000, c: 250, p: 100, f: 67, ...x })), obiettivo);
    assert.equal(stato().id, 'ok');
    assert.equal(stato({ kcal: 2159 }).id, 'ok');
    assert.equal(stato({ kcal: 2161 }).id, 'off');
    assert.equal(stato({ kcal: 1839 }).id, 'off');
    assert.equal(stato({ p: 108 }).id, 'ok');
    assert.deepEqual([stato({ p: 109 }).id, stato({ p: 109 }).macro], ['off', true]);
    assert.equal(G.dayStatus(giornata(), obiettivo).id, 'empty');
});

test('adattare la giornata: stesso fattore per tutti, passi di 5 g, dosi piccole ferme', () => {
    const g = giornata(voce({ weight: 100, kcal: 200 }), voce({ weight: 33 }), voce({ weight: 3 }));
    assert.deepEqual(G.scaleDayTo(g, 300).meals[0].items.map((i) => i.weight), [150, 50, 3]);
    assert.equal(G.scaleDayTo(g, 0), g);
    assert.equal(G.scaleDayTo(giornata(), 300).meals[0].items.length, 0);
});

test('sostituzioni: grammi che pareggiano la grandezza scelta', () => {
    const riso = voce({ weight: 80, kcal: 350, p: 7, c: 80, f: 0.5 }), patate = { kcal: 130, p: 2, c: 20, f: 0 };
    assert.equal(G.subWeight(riso, patate), 215); // 280 kcal / 1,3
    assert.equal(G.subWeight(riso, patate, 'p'), 280);
    assert.equal(G.subWeight(riso, patate, 'c'), 320);
    assert.equal(G.subWeight(riso, patate, 'f'), 0, 'senza grassi non si pareggiano i grassi');
    const conAlternative = { ...riso, subs: [{ id: 's', ...patate, mode: 'kcal', weight: 215 }] };
    assert.equal(G.withGrams(conAlternative, 40).subs[0].weight, 108, 'cambiando i grammi si ricalcolano');
});

// alimenti inventati: così contano solo i numeri e le correzioni scritte nel README
const cibo = (name, kcal, c, p, f, category = 'Prova') => ({ name, energy_kcal: kcal, available_carbohydrates: c, proteins: p, lipids: f, category });
test('sostituzioni proposte: ordine per somiglianza, correzioni e limiti di grammi', () => {
    const db = [
        cibo('Zorla', 200, 50, 0, 0),
        cibo('Alfa cotta', 200, 50, 0, 0),        // +0,4
        cibo('Gamma surgelata', 200, 50, 0, 0),   // +0,3
        cibo('Beta', 200, 45, 5, 0),              // quote 0,9 e 0,1: distanza 0,2
        cibo('Pasta delta', 200, 40, 10, 0),      // distanza 0,4 - 0,35 = 0,05
        cibo('Pesante', 5000, 50, 0, 0),          // servirebbero 4 g
        cibo('Leggera', 40, 50, 0, 0),            // servirebbero 500 g
        cibo('Altra categoria', 200, 50, 0, 0, 'Altro'),
    ];
    const nomi = (d, altro = {}) => G.suggestSubs(voce({ name: 'Zorla', kcal: 200, c: 50, ...altro }), d, 9).map((x) => x.name);
    assert.deepEqual(nomi(db), ['Pasta delta', 'Beta', 'Gamma surgelata', 'Alfa cotta']);
    assert.deepEqual(nomi([db[0], db[1], db[3], db[7]]), ['Altra categoria', 'Beta', 'Alfa cotta'], 'meno di 3 nella categoria: si guarda ovunque');
    assert.ok(!nomi(db, { subs: [{ name: 'Beta' }] }).includes('Beta'), 'niente doppioni');
    assert.deepEqual(nomi([cibo('Zorla', 0, 0, 0, 0), db[3]]), [], 'senza energia non si propone niente');
});

const INGREDIENTI = [{ id: 'a', name: 'Farina', weight: 200, kcal: 350, c: 70, p: 10, f: 1 }, { id: 'b', name: 'Zucchero', weight: 100, kcal: 400, c: 100, p: 0, f: 0 }];
test('ricetta: totale, per 100 g, per porzione e peso dopo la cottura', () => {
    const r = R.recipeStats({ ingredients: INGREDIENTI, servings: 4, finalWeight: 400 });
    assert.equal(r.total.kcal, 1100);
    assert.equal(r.per100.kcal, 275);
    assert.deepEqual([r.perServing.grams, r.perServing.kcal, r.perServing.c], [100, 275, 60]);
    const crudo = R.recipeStats({ ingredients: INGREDIENTI, servings: 4, finalWeight: '' });
    circa(crudo.per100.kcal, 1100 / 3);
    assert.equal(crudo.perServing.kcal, 275, 'la cottura non cambia le kcal della porzione');
    assert.equal(R.recipeStats({ ingredients: INGREDIENTI, servings: 0 }).servings, 1);
    assert.equal(R.recipeStats({ ingredients: [], servings: 2 }).per100.kcal, 0);
});

test('menù: una porzione di ogni piatto, con le quantità cambiate a mano', () => {
    const r = CH.buildRecipe({ id: 'r', title: 'Torta', servings: 4, finalWeight: 400, ingredients: INGREDIENTI });
    circa(CH.perServing(r).kcal, 275);
    const piatto = { rid: 'r', w: { a: 100 } }; // farina da 50 a 100 g: 350 + 100 kcal
    circa(CH.dishNutrition(r, piatto).kcal, 450);
    assert.equal(CH.gramsOf(r, { w: { a: '' } }, r.items[0]), 50, 'casella vuota: vale la ricetta');
    assert.equal(CH.gramsOf(r, { w: { a: 0 } }, r.items[0]), 0, 'zero scritto: vale zero');
    const menu = { sections: [{ id: 's', name: 'Dolce', dishes: [{ rid: 'r', w: {} }, piatto, { rid: 'sparita', w: {} }] }] };
    const t = CH.menuTotals(menu, { r });
    circa(t.kcal, 725);
    circa(t.c, 60 + 95);
    circa(CH.menuTotals({ courses: { Dolce: 'r' } }, { r }).kcal, 275); // menù salvati con il formato vecchio
});

const punteggio = (cerca, ...nomi) => FM.matchFood(cerca, FM.buildIndex(nomi.map((name) => ({ name }))));
test('abbinamento: punteggio calcolato a mano dalla formula', () => {
    assert.equal(punteggio('Zorla blu', 'zorla  BLU').score, 1, 'nome identico');
    // Dice 4/5, richiesta coperta, parole identiche, comincia uguale, prima parola: 0,44 + 0,35 + 0,08 + 0,06 + 0,05
    circa(punteggio('Zorla blu', 'Zorla blu, verde').score, 0.98);
    circa(punteggio('Zorla rossa', 'Verde, zorla').score, 0.275 + 0.175 + 0.04);
    const base = (0.55 * 2) / 3 + 0.35 + 0.08 + 0.06 + 0.05; // «Zorla» in un nome di due parole
    circa(punteggio('Zorla', 'Zorla, cruda').score, base + 0.05);
    circa(punteggio('Zorla', 'Zorla, bollita').score, base - 0.05);
    circa(punteggio('Zorla', 'Zorla di vacca').score, base + 0.03);
    circa(punteggio('Zorla', 'Zorla, surgelata').score, base - 0.12);
    assert.equal(punteggio('Zorla bollita', 'Bollita, zorla').score, 0.99, 'solo il nome identico arriva a 1');
});

test('abbinamento: cotture e preparazioni riconosciute come parole intere', () => {
    const base = (0.55 * 2) / 3 + 0.35 + 0.08 + 0.06 + 0.05, con = (x) => punteggio('Zorla', `Zorla, ${x}`).score;
    ['sugo', 'umido', 'patè', 'parmigiana', 'salamoia', 'polvere', 'zuppa', 'crema', 'gelato', 'torta'].forEach((x) => circa(con(x), base - 0.12));
    ['griglia', 'forno', 'padella', 'vapore', 'microonde'].forEach((x) => circa(con(x), base - 0.05));
    ['patate', 'tortellini', 'gelatina', 'fornarina'].forEach((x) => circa(con(x), base)); // cominciano allo stesso modo, ma sono altro
    assert.equal(punteggio('Torta zorla', 'Zorla, torta').score, 0.99, 'se la preparazione è richiesta non costa niente');
});

test('abbinamento: una cottura in comune non basta a scambiare l’alimento', () => {
    assert.equal(punteggio('Farro al forno', 'Farro perlato, crudo', 'Trota al forno').best.name, 'Farro perlato, crudo');
    assert.equal(punteggio('Margarina bollita', 'Castagne, bollite').best, null);
    assert.equal(punteggio('Zorla al forno', 'Zorla, cruda', 'Zorla, cotta').best.name, 'Zorla, cotta');
    circa(punteggio('Zorla al forno', 'Zorla, cruda').score, 0.275 + 0.175 + 0.04 + 0.05 + 0.02);
    circa(punteggio('Zorla al forno', 'Zorla, cotta').score, 0.275 + 0.175 + 0.04 + 0.05 + 0.05);
});

test('abbinamento: sicuro solo con distacco dal secondo, altrimenti da controllare', () => {
    assert.equal(punteggio('Zorla blu', 'Zorla blu, verde').status, 'ok');
    assert.equal(punteggio('Zorla blu', 'Zorla blu, verde', 'Zorla blu, gialla').status, 'check');
    assert.equal(punteggio('Zorla blu', 'zorla blu', 'Zorla blu, verde').status, 'ok', 'il nome identico basta');
    assert.deepEqual([punteggio('Zorla rossa', 'Verde, zorla').status, punteggio('Zorla rossa', 'Verde, zorla').best], ['none', null]);
    assert.equal(punteggio('Zorla', 'Mirto').status, 'none');
    assert.equal(punteggio('', 'Zorla').status, 'none');
    assert.deepEqual(FM.foodValues({ energy_kcal: 'tr', proteins: '3.5' }), { kcal: 0, p: 3.5, c: 0, f: 0 });
});
