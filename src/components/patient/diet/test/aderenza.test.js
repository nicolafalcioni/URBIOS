// La settimana e l'aderenza lette dal diario: a quale dieta si riferiscono, niente perso, niente contato due volte.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { aderenza, dieteSeguite, giorniDi, inOre, statoPasto, statoVoce } from '../../shared/aderenza.js';
import { idDocumento } from '../../../../connect/offline/idDocumento.js';
import { NOMI_SEMPLICI } from '../../../../patient/data/nomiSemplici.js';
import { adegua, dieteDiPartenza, giaNelPiano, partiDa, percentoPer, portaCambio } from '../logic/dalDiario.js';
import { applyGoals, computeTdee, dayTotals } from '../guided/guidedLogic.js';

const item = (id, name, weight, kcal) => ({ id, name, weight, kcal, p: 1, c: 10, f: 1 });
const piano = (x = '') => [{ id: 'g1' + x, title: 'Giorno 1', meals: [{ id: 'm1' + x, title: 'Pranzo', items: [item('a' + x, 'Mele', 200, 50), item('b' + x, 'Pane', 60, 270)] }, { id: 'm2' + x, title: 'Cena', items: [item('c' + x, 'Uova', 100, 130)] }] }];
const visita = (id, data) => ({ id, data, dettagli: { diet_plan_data: piano(String(id)) } });
const il = (d) => Date.parse(`${d}T12:00:00`);
const pasto = (vid, d, nome, voci = [], piu = {}) => { const doc = typeof vid === 'number' ? idDocumento(7, 'diet', vid) : vid, i = nome === 'Cena' ? 1 : 0; return [`${doc}|0|${i}|${d}`, { id: `${doc}|0|${i}|${d}`, data: d, pasto: nome, giorno: 'Giorno 1', kcal: 300, voci, ...piu }]; };
const persona = (visite, { pasti = [], note = [], extra = [] } = {}) => ({ id: 7, visite, dallApp: { arrivi: [{ il: 1 }], pasti: Object.fromEntries(pasti), note: Object.fromEntries(note.map((n, i) => [`n${i}`, { id: `n${i}`, ...n }])), extra: Object.fromEntries(extra.map((x, i) => [`e${i}`, { id: `e${i}`, ...x }])), pesi: {}, allenamenti: {} } });
const V1 = visita(1, '2026-09-01'), V2 = visita(2, '2026-10-01');

test('un alimento e un pasto: cosa è uguale al piano e cosa no', () => {
    assert.equal(statoVoce({ n: 'Pane', g: 60, p: 60 }), 'piano');
    assert.equal(statoVoce({ n: 'Pane', g: 40, p: 60 }), 'quantita');
    assert.equal(statoVoce({ n: 'Pane', g: 0, p: 60 }), 'tolto');
    assert.equal(statoVoce({ n: 'Pere', was: 'Mele', g: 200, p: 200 }), 'cambiato');
    assert.equal(statoVoce({ n: 'Pere', was: 'Mele', piano: true, g: 200, p: 200 }), 'alternativa');
    assert.equal(statoVoce({ n: 'Noci', a: true, g: 20 }), 'aggiunto');
    assert.equal(statoVoce({ n: 'Pane', g: 60 }), 'piano'); // messaggi vecchi: la quantità prevista non c'era
    assert.equal(statoPasto([{ n: 'Pere', was: 'Mele', piano: true }]), 'piano');
    assert.equal(statoPasto([{ n: 'Pane', g: 40, p: 60 }, { n: 'Noci', a: true, g: 5 }]), 'cambio');
});

test('pasti e note vanno alla dieta che seguiva, non a quella aperta', () => {
    const p = persona([V2, V1], {
        pasti: [pasto(1, '2026-09-10', 'Pranzo'), pasto(1, '2026-09-11', 'Pranzo'), pasto(2, '2026-10-10', 'Pranzo'), pasto(2, '2026-10-11', 'Cena')],
        note: [{ il: il('2026-09-11'), tipo: 'pasto', su: 'Pranzo', testo: 'vecchia' }, { il: il('2026-10-12'), tipo: 'pasto', su: 'Pranzo', testo: 'nuova' }, { il: il('2026-10-12'), tipo: 'pasto', su: 'Cena', testo: 'scritta dopo', piano: idDocumento(7, 'diet', 1) }, { il: il('2026-09-12'), tipo: 'generale', su: '', testo: 'generale' }, { il: il('2026-10-12'), tipo: 'esercizio', su: 'Squat', testo: 'no' }],
        extra: [{ data: '2026-09-12', nome: 'Pizza', kcal: 800 }],
    });
    const [b, a, ...altre] = dieteSeguite(p);
    assert.equal(altre.length, 0);
    assert.deepEqual([a.visita.id, b.visita.id], [1, 2]);
    assert.deepEqual(a.note.map((n) => n.testo).sort(), ['scritta dopo', 'vecchia']);
    assert.deepEqual(b.note.map((n) => n.testo), ['nuova']);
    assert.deepEqual([a.generali.length, a.extra.length, b.generali.length, b.extra.length], [1, 1, 0, 0]);
});

test('una dieta in più pezzi, una cancellata, una mai seguita', () => {
    const p = persona([V2, V1], { pasti: [pasto(idDocumento(7, 'diet', 1, 3), '2026-09-10', 'Pranzo'), pasto(1, '2026-09-11', 'Cena'), pasto('c1.sconosciuta', '2026-08-01', 'Pranzo')] });
    const l = dieteSeguite(p);
    assert.deepEqual(l.map((g) => [g.visita?.id ?? null, g.pasti.length]), [[1, 2], [null, 1]]);
    assert.ok(aderenza(l[1]).percento >= 0);
    assert.deepEqual(dieteSeguite(persona([V1])), []);
    assert.deepEqual(dieteSeguite({}), []);
    assert.equal(dieteSeguite(persona([V1], { note: [{ il: il('2026-09-11'), tipo: 'generale', su: '', testo: 'ciao' }] })).length, 1);
});

test('un giorno per volta, il più recente per primo, con tutte le note accanto al loro pasto', () => {
    const p = persona([V1], {
        pasti: [pasto(1, '2026-09-09', 'Pranzo', [{ n: 'Pere', was: 'Mele', g: 200, p: 200 }], { ora: 800 }), pasto(1, '2026-09-21', 'Cena')],
        note: [
            { il: il('2026-09-09') + 2, tipo: 'pasto', su: ' pranzo', testo: 'seconda' }, { il: il('2026-09-09') + 1, tipo: 'pasto', su: 'Pranzo', testo: 'prima' }, { il: il('2026-09-09'), tipo: 'pasto', su: 'Cena', testo: 'cena' },
            { il: il('2026-09-09'), tipo: 'generale', su: '', testo: 'giornata' }, { il: il('2026-09-12'), tipo: 'messaggio', su: '', testo: 'ciao' },
        ],
    });
    const l = giorniDi(dieteSeguite(p)[0]);
    assert.deepEqual(l.map((x) => [x.data, x.note]), [['2026-09-21', 0], ['2026-09-12', 1], ['2026-09-09', 4]]);
    const [pranzo, cena] = l[2].righe;
    assert.deepEqual([pranzo.nome, pranzo.c.stato, pranzo.c.ora, pranzo.note.map((n) => n.testo)], ['Pranzo', 'cambio', 800, ['prima', 'seconda']]);
    assert.deepEqual([cena.nome, cena.c, cena.note.length, l[2].generali.length, l[2].piano], ['Cena', null, 1, 1, 392]); // previsto e non segnato: resta, vuoto
    assert.deepEqual([l[1].righe, l[1].piano], [[], 0]); // solo un messaggio
});

test('l’aderenza conta solo i pasti segnati; quelli non segnati restano a parte', () => {
    const p = persona([V1], {
        pasti: [
            pasto(1, '2026-09-08', 'Pranzo', [{ n: 'Mele', g: 200, p: 200 }], { ora: 780 }), pasto(1, '2026-09-08', 'Cena', [{ n: 'Uova', g: 100, p: 100 }], { ora: 1200 }),
            pasto(1, '2026-09-09', 'Pranzo', [{ n: 'Pere', was: 'Mele', g: 200, p: 200 }], { ora: 820 }), pasto(1, '2026-09-09', 'Cena', [{ n: 'Uova', g: 50, p: 100 }], { ora: 20 }),
            pasto(1, '2026-09-10', 'Pranzo', [{ n: 'Mele', g: 200, p: 200 }]),
        ],
        extra: [{ data: '2026-09-08', nome: 'Pizza', kcal: 500 }],
    });
    const a = aderenza(dieteSeguite(p)[0]);
    assert.deepEqual([a.segnati, a.piano, a.ritocco, a.cambio, a.vuoti, a.percento, a.giorniSegnati], [5, 3, 1, 1, 1, 60, 3]);
    assert.deepEqual(a.righe.map((r) => [r.nome, r.segnati, r.vuoti]), [['Pranzo', 3, 0], ['Cena', 2, 1]]);
    assert.deepEqual(a.righe[0].ore, { tutte: [780, 820], tipica: 800, prima: 780, ultima: 820 });
    assert.equal(inOre(a.righe[1].ore.ultima), '00:20'); // dopo mezzanotte viene dopo le 20, non prima
    assert.deepEqual(a.quantita, [{ pasto: 'Cena', nome: 'Uova', g: 50, p: 100, n: 1 }]);
    assert.deepEqual(a.kcal.map((k) => [k.kcal, k.intero, k.piano]), [[1100, true, 392], [600, true, 392], [300, false, 392]]);
    assert.equal(aderenza(dieteSeguite(p)[0], 1).segnati, 1);
});

test('qualunque diario: ogni pasto, extra e nota sta in una dieta sola e in una settimana sola', async () => {
    const giorno = fc.integer({ min: 0, max: 200 }).map((n) => new Date(Date.UTC(2026, 3, 1) + n * 86400000).toISOString().slice(0, 10));
    const voce = fc.record({ n: fc.constantFrom('Mele', 'Pere', ''), g: fc.nat(300), p: fc.option(fc.nat(300)), was: fc.option(fc.constantFrom('Mele', 'Pane'), { nil: undefined }), a: fc.option(fc.boolean(), { nil: undefined }) });
    const p = fc.tuple(fc.constantFrom(1, 2, 'c1.persa'), giorno, fc.constantFrom('Pranzo', 'Cena', ' pranzo', 'Merenda', ''), fc.array(voce, { maxLength: 3 }), fc.option(fc.integer({ min: 0, max: 1439 }))).map(([v, d, n, voci, ora]) => pasto(v, d, n, voci, { ora }));
    const n = fc.record({ il: giorno.map(il), tipo: fc.constantFrom('pasto', 'generale', 'esercizio'), su: fc.constantFrom('Pranzo', 'Cena', 'Altro', ''), testo: fc.string(), piano: fc.option(fc.constantFrom(idDocumento(7, 'diet', 1), 'c1.boh'), { nil: undefined }) });
    const x = fc.record({ data: giorno, nome: fc.string(), kcal: fc.nat(900) });
    await fc.assert(fc.property(fc.array(p, { maxLength: 25 }), fc.array(n, { maxLength: 10 }), fc.array(x, { maxLength: 5 }), fc.constantFrom(0, 7, 30), (pasti, note, extra, ultimi) => {
        const chi = persona([V2, V1], { pasti, note, extra }), gruppi = dieteSeguite(chi), unici = Object.keys(chi.dallApp.pasti);
        const tot = (f) => gruppi.reduce((t, g) => t + f(g), 0);
        assert.equal(tot((g) => g.pasti.length), unici.length);
        assert.equal(tot((g) => g.extra.length), extra.length);
        assert.equal(tot((g) => g.note.length + g.generali.length), note.filter((y) => y.tipo !== 'esercizio').length);
        for (const g of gruppi) {
            const s = giorniDi(g);
            const conta = (f) => s.reduce((t, w) => t + f(w), 0);
            assert.equal(conta((w) => w.righe.reduce((t, r) => t + r.note.length, 0) + w.generali.length), g.note.length + g.generali.length);
            assert.equal(conta((w) => w.note), g.note.length + g.generali.length);
            assert.equal(conta((w) => w.extra.length), g.extra.length);
            assert.deepEqual(s.map((w) => w.data), [...new Set(s.map((w) => w.data))].sort().reverse());
            const con = new Set(g.pasti.filter((y) => y.pasto.trim()).map((y) => `${y.data}|${y.pasto.trim().toLowerCase()}`));
            assert.equal(conta((w) => w.righe.reduce((t, r) => t + (r.c ? 1 : 0), 0)), con.size);
            const a = aderenza(g, ultimi);
            if (!a) { assert.equal(g.pasti.length, 0); continue; }
            assert.equal(a.piano + a.ritocco + a.cambio, a.segnati);
            assert.ok(a.percento >= 0 && a.percento <= 100);
            if (!ultimi) assert.equal(a.segnati, con.size);
            for (const r of a.righe) for (const [t, stati] of [['piano', 'piano'], ['ritocco', 'ritocco'], ['cambio', 'cambio'], ['vuoti', 'vuoti']]) assert.equal(r.serie.filter((x) => x === stati).length, r[t]);
            for (const r of a.righe) if (r.ore) assert.ok(r.ore.prima <= r.ore.tipica && r.ore.tipica <= r.ore.ultima);
        }
    }), { numRuns: 300 });
});

const DB = [{ name: 'Pere', energy_kcal: 40, proteins: 0.3, available_carbohydrates: 10, lipids: 0.1 }, { name: 'Acqua', energy_kcal: 0 }];
const cambio = (a, piu = {}) => ({ tipo: 'cambiato', pasto: 'pranzo', da: 'Mele', a, ...piu });

test('portare un cambio nel piano: stesse calorie, il resto uguale, l’alimento di prima resta come alternativa', () => {
    const prima = piano(), copia = JSON.stringify(prima), { days, quanti } = portaCambio(prima, cambio('Pere'), DB);
    const [i, pane] = days[0].meals[0].items;
    assert.equal(quanti, 1);
    assert.deepEqual([i.name, i.weight, i.kcal, i.subs.map((s) => s.name)], ['Pere', 250, 40, ['Mele']]);
    assert.deepEqual([pane, days[0].meals[1]], [prima[0].meals[0].items[1], prima[0].meals[1]]);
    assert.equal(JSON.stringify(prima), copia); // «Annulla» rimette questo
});

test('il nome semplice dell’app ritrova la voce del database', () => {
    const vere = NOMI_SEMPLICI.map(([, voce]) => ({ name: voce, energy_kcal: 100, proteins: 1, available_carbohydrates: 1, lipids: 1 }));
    const [n, voce] = NOMI_SEMPLICI.find(([x, v]) => x !== v), { days, quanti } = portaCambio(piano(), cambio(n), vere);
    assert.deepEqual([quanti, days[0].meals[0].items[0].name], [1, voce]);
    assert.ok(giaNelPiano(days, cambio(n)));
    assert.equal(giaNelPiano(piano(), cambio(n)), false);
});

test('niente cambi per somiglianza: se il nome non è quello, il piano resta com’è', () => {
    const p = piano();
    for (const c of [cambio('Pere williams'), cambio('Acqua'), cambio('Pere', { da: 'Mela' }), cambio('Pere', { pasto: 'Colazione' }), cambio('Pere', { tipo: 'tolto' }), cambio('')]) {
        const r = portaCambio(p, c, DB);
        assert.equal(r.quanti, 0);
        assert.equal(r.days, p);
    }
    assert.equal(portaCambio([], cambio('Pere'), DB).quanti, 0);
    assert.equal(portaCambio(p, cambio('Pere'), undefined).quanti, 0);
});

const CALC = { weight: 80, height: 175, age: 40, sex: 'M', formula: 'mifflin', laf: 1.5, kcalAdjustPct: 0, macroTargets: { c: 50, p: 20, f: 30 }, distribution: [{ name: 'Pranzo', value: 60 }, { name: 'Cena', value: 40 }], guided: { activity: 'x' } };
const base = computeTdee(CALC);
const fatta = (kcal = base) => ({ ...V1, peso: 80, dettagli: { ...V1.dettagli, diet_plan_data: piano('1').map((d) => ({ ...d, targets: { kcal, c: 50, p: 20, f: 30 } })), diet_calc_data: CALC, diet_targets: { kcal, c: 50, p: 20, f: 30, isConfigured: true }, diet_supplements: [{ n: 'D' }], diet_notes: ['bere'] } });
const vaiAlMenu = (x, calc) => { let targets = x.targets, days = x.days; applyGoals({ calcData: calc, setCalcData: (c) => { calc = c; }, setTargets: (t) => { targets = t; }, setDietDays: (f) => { days = f(days); } }); const r = adegua(days, calc, targets); return r ? { ...r, targets } : { days, calc, targets }; };
const cibi = (days) => days.flatMap((d) => d.meals.flatMap((m) => m.items.map((i) => [i.name, i.weight])));

test('piano nuovo dalla dieta di prima: stessi cibi, meno kcal, e i grammi scendono con loro', () => {
    const v = fatta(), copia = JSON.stringify(v), x = partiDa(v, [v]);
    assert.deepEqual([x.days, x.supplementi, x.note, x.calc.weight], [v.dettagli.diet_plan_data, [{ n: 'D' }], ['bere'], 80]);
    assert.equal(adegua(x.days, x.calc, x.targets), null); // stesse kcal: i grammi restano
    const calc = { ...x.calc, kcalAdjustPct: percentoPer(Math.round(base * 0.75), x.calc) };
    assert.ok(Math.abs(computeTdee(calc) - Math.round(base * 0.75)) <= 1);
    const y = vaiAlMenu(x, calc);
    assert.deepEqual(cibi(y.days), [['Mele', 150], ['Pane', 45], ['Uova', 75]]);
    assert.equal(adegua(y.days, y.calc, y.targets), null); // una volta sola
    const z = vaiAlMenu(y, { ...y.calc, kcalAdjustPct: 0 });
    assert.deepEqual(cibi(z.days), [['Mele', 200], ['Pane', 60], ['Uova', 100]]);
    assert.equal(JSON.stringify(v), copia);
});

test('se intanto è dimagrito conta il peso di adesso, ma le kcal e i grammi restano finché non li cambi', () => {
    const v = fatta(), x = partiDa(v, [{ id: 5, data: '2026-12-01', peso: '60', dettagli: {} }, v]);
    assert.equal(x.calc.weight, 60);
    assert.ok(Math.abs(computeTdee(x.calc) - base) <= 1);
    assert.deepEqual([x.calc.guided.goal, cibi(vaiAlMenu(x, x.calc).days)], ['mass', cibi(v.dettagli.diet_plan_data)]);
    assert.deepEqual(dieteDiPartenza([V1, V2, { id: 9, data: '2027-01-01', dettagli: {} }], 2).map((d) => d.id), [1]);
});

test('qualunque kcal: ogni giorno segue il suo obiettivo e nessun alimento si perde', async () => {
    const g = fc.integer({ min: 40, max: 400 }), giorni = fc.array(fc.record({ g: fc.array(g, { minLength: 3, maxLength: 3 }), k: fc.integer({ min: 1000, max: 4000 }) }), { minLength: 1, maxLength: 4 });
    await fc.assert(fc.property(giorni, fc.integer({ min: 50, max: 150 }), (l, pct) => {
        const days = l.map((x, i) => ({ id: `d${i}`, title: `G${i}`, targets: { kcal: x.k }, meals: [{ id: `m${i}`, title: 'Pranzo', items: [item(`a${i}`, 'Mele', x.g[0], 50), item(`b${i}`, 'Pane', x.g[1], 270), item(`c${i}`, 'Uova', x.g[2], 130)] }] }));
        const calc = { guided: { daDieta: { visita: 1, kcal: Object.fromEntries(l.map((x, i) => [`d${i}`, x.k])) } } };
        const nuovi = days.map((d) => ({ ...d, targets: { kcal: Math.round((d.targets.kcal * pct) / 100) } }));
        const r = adegua(nuovi, calc, { kcal: 2000, isConfigured: true });
        if (pct === 100) return assert.equal(r, null);
        r.days.forEach((d, i) => {
            assert.deepEqual(d.meals[0].items.map((x) => x.name), ['Mele', 'Pane', 'Uova']);
            const tot = dayTotals(days[i]).kcal, k = days[i].targets.kcal, atteso = Math.abs(tot / k - 1) <= 0.25 ? nuovi[i].targets.kcal : (tot * nuovi[i].targets.kcal) / k;
            assert.ok(Math.abs(dayTotals(d).kcal - atteso) <= 2.51 * 4.5); // mezzo passo da 5 g per alimento
        });
        assert.equal(adegua(r.days, r.calc, { kcal: 2000, isConfigured: true }), null);
        assert.equal(adegua([{ ...days[0], id: 'altro' }], calc, { kcal: 1, isConfigured: true }), null); // giorni di un'altra dieta
    }), { numRuns: 300 });
});
