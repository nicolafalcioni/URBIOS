// Versioni della dieta (1.0, 1.1, 2.0) e modifiche chieste all'AI: niente si perde, niente si cambia senza volerlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.js';

const V = await carica('components/patient/diet/logic/versioni.js');
const M = await carica('ai/modificheDieta.js');
const F = await carica('ai/foodMatcher.js');
const { defaultFoodDB: foodDB } = await carica('components/patient/diet/data/defaultFoodDB.js');
const foodIndex = F.buildIndex(foodDB);

const db = (inizio) => foodDB.find((f) => f.name.toLowerCase().startsWith(inizio)) || assert.fail(inizio);
const voce = (id, f, weight, altro = {}) => ({ id, name: f.name, weight, ...F.foodValues(f), ...altro });
const [riso, mela, tonno] = [db('riso'), db('mele'), db('tonno')];
const DAYS = () => [
    { id: 'g1', title: 'Lunedì', meals: [{ id: 'p1', title: 'Pranzo', items: [voce('a', riso, 80, { subs: [{ id: 's', name: 'Pasta', weight: 78, kcal: 350, p: 12, c: 72, f: 1 }] }), voce('b', tonno, 100)] }, { id: 'c1', title: 'Cena', items: [voce('c', mela, 150)] }] },
    { id: 'g2', title: 'Martedì', meals: [{ id: 'p2', title: 'Pranzo', items: [voce('d', riso, 90)] }, { id: 'c2', title: 'Cena', items: [voce('e', mela, 200)] }] },
];
const T = { kcal: 1800, c: 50, p: 20, f: 30, isConfigured: true };
const stato = (days = DAYS(), targets = T) => ({ days, targets, calc: { distribution: [{ name: 'Pranzo', value: 60 }, { name: 'Cena', value: 40 }] } });
const visita = () => ({ id: 1, peso: 70, dettagli: { altezza: 170, diet_meta: { name: 'Estate' } } });
const paziente = { id: 7, nome: 'Anna', cognome: 'Prova', allergie: 'Lattosio' };

test('numeri: 1.0, poi 1.1 se cambia il menù, 2.0 se cambiano calorie o macro', () => {
    let v = V.salvaVersione(visita(), stato());
    assert.equal(V.versioneAttiva(v).n, '1.0');
    const altro = DAYS(); altro[0].meals[0].items[0].weight = 100;
    v = V.salvaVersione(v, stato(altro), { nota: 'più riso' });
    assert.equal(V.versioneAttiva(v).n, '1.1');
    v = V.salvaVersione(v, stato(altro, { ...T, kcal: 2000 }));
    assert.equal(V.versioneAttiva(v).n, '2.0');
    assert.equal(v.dettagli.altezza, 170);
    assert.equal(v.dettagli.diet_meta.name, 'Estate');
});
test('salvare due volte la stessa cosa non crea copie; dopo 1.9 viene 1.10', () => {
    let v = V.salvaVersione(visita(), stato());
    assert.equal(V.salvaVersione(v, stato()), v);
    for (let i = 0; i < 10; i++) { const d = DAYS(); d[0].meals[0].items[0].weight = 200 + i; v = V.salvaVersione(v, stato(d)); }
    assert.equal(V.versioneAttiva(v).n, '1.10');
});
test('la fotografia non cambia se poi si modifica il piano', () => {
    const d = DAYS(), v = V.salvaVersione(visita(), stato(d));
    d[0].meals[0].items[0].weight = 999;
    assert.equal(V.versioneAttiva(v).days[0].meals[0].items[0].weight, 80);
});
test('tornare indietro salva prima quello che c’è, e la versione dopo ha un numero nuovo', () => {
    let v = V.salvaVersione(visita(), stato());
    const uno = V.versioneAttiva(v).id, d = DAYS(); d[1].meals[0].items = [];
    const r = V.ripristina(v, uno, stato(d));
    assert.deepEqual(r.stato.days, DAYS());
    assert.deepEqual(V.versioniDi(r.visit).map((x) => x.n), ['1.0', '1.1']);
    assert.equal(V.versioneAttiva(r.visit).n, '1.0');
    assert.ok(!V.nonSalvata(r.visit, r.stato));
    const e = DAYS(); e[0].title = 'Domenica';
    assert.equal(V.prossimoNumero(r.visit, stato(e)), '1.2');
    assert.equal(V.ripristina(v, 'inesistente', stato()), null);
});
test('non crescono senza fine, e la prima resta', () => {
    let v = visita();
    for (let i = 0; i < V.MASSIMO + 12; i++) { const d = DAYS(); d[0].meals[0].items[0].weight = 50 + i; v = V.salvaVersione(v, stato(d)); }
    const n = V.versioniDi(v).map((x) => x.n);
    assert.equal(n.length, V.MASSIMO);
    assert.equal(n[0], '1.0');
    assert.equal(V.versioneAttiva(v).days[0].meals[0].items[0].weight, 50 + V.MASSIMO + 11);
});
test('piani vecchi, senza versioni: nessun errore', () => {
    [undefined, {}, { dettagli: {} }, { dettagli: { diet_versions: 'x' } }].forEach((v) => { assert.deepEqual(V.versioniDi(v), []); assert.equal(V.versioneAttiva(v), null); });
});

const risposta = (modifiche, altro = {}) => 'Ecco:\n```json\n' + JSON.stringify({ format: 'URBIOS-AI', version: 1, richiesta: 'UAI-1', paziente_id: '7', modifiche, ...altro }) + '\n```';
const leggi = (modifiche, opz = {}, altro) => M.leggiModifiche(typeof modifiche === 'string' ? modifiche : risposta(modifiche, altro), { patient: paziente, days: DAYS(), foodIndex, requestId: 'UAI-1', targets: T, ...opz });

test('la richiesta porta la dieta e le allergie, mai chi è il paziente', () => {
    const t = M.chiediModifiche({ patient: { ...paziente, email: 'anna@prova.it' }, calc: { sex: 'F', age: 30 }, targets: T, days: DAYS(), richiesta: 'Anna Prova non mangia tonno, anna@prova.it 333 1234567', requestId: 'UAI-1' });
    assert.ok(!/Anna|Prova|333 ?1234567|@prova/.test(t));
    [riso.name, 'Lunedì', 'Lattosio', '1800 kcal', 'UAI-1', 'non mangia tonno'].forEach((x) => assert.ok(t.includes(x), x));
});
test('cambia solo il pasto indicato: il resto è identico, alternative comprese', () => {
    const r = leggi([{ giorno: 'lunedi', pasto: 'pranzo', motivo: 'non mangia tonno', alimenti: [{ nome: riso.name, grammi: 80 }, { nome: mela.name, grammi: 120 }] }]);
    assert.ok(r.ok, r.fatal);
    assert.deepEqual(r.days[1], DAYS()[1]);
    assert.deepEqual(r.days[0].meals[1], DAYS()[0].meals[1]);
    assert.deepEqual(r.days[0].meals[0].items[0], DAYS()[0].meals[0].items[0]);
    assert.deepEqual(r.cambi[0].tolti.map((x) => x.name), [tonno.name]);
    assert.deepEqual(r.cambi[0].messi.map((x) => x.name), [mela.name]);
});
test('«tutti» vale per ogni giorno; un giorno nuovo nasce con i suoi pasti', () => {
    assert.equal(leggi([{ giorno: 'tutti', pasto: 'Cena', alimenti: [{ nome: riso.name, grammi: 70 }] }]).cambi.length, 2);
    const r = leggi([{ giorno: 'Sabato', pasto: 'Cena', alimenti: [{ nome: tonno.name, grammi: 120 }] }]);
    assert.deepEqual(r.days.map((d) => d.title), ['Lunedì', 'Martedì', 'Sabato']);
    assert.deepEqual(r.days[2].meals.map((m) => m.items.map((i) => i.name)), [[riso.name, tonno.name], [tonno.name]]);
    assert.ok(!DAYS()[0].meals.some((m) => r.days[2].meals.some((x) => x.id === m.id)), 'id nuovi');
    assert.equal(r.days[2].targets.kcal, 1800);
    assert.ok(!('nuovo' in r.days[2]));
});
test('stesse calorie e macro di prima, se richiesto', () => {
    const da = (pareggia) => leggi([{ giorno: 'Lunedì', pasto: 'Pranzo', alimenti: [{ nome: riso.name, grammi: 200 }, { nome: tonno.name, grammi: 20 }] }], { pareggia }).cambi[0];
    const libero = da(false), pari = da(true);
    assert.ok(Math.abs(libero.kcalA - libero.kcalDa) > 100);
    assert.ok(!pari || Math.abs(pari.kcalA - pari.kcalDa) <= pari.kcalDa * 0.1);
});
test('risposte sbagliate o malevole: il piano resta com’era', () => {
    const intatto = (r) => { assert.equal(r.ok, false); assert.ok(r.fatal); assert.deepEqual(r.days, DAYS()); };
    ['', 'ciao', '{"format":"URBIOS-AI","modifiche":[', '[]', '{"format":"ALTRO"}'].forEach((x) => intatto(leggi(x)));
    intatto(leggi([], {}, { paziente_id: '8' }));
    intatto(leggi([]));
    intatto(leggi([{ giorno: 'Lunedì', pasto: 'Pranzo', alimenti: [] }]));
    intatto(leggi([{ giorno: 'Lunedì', pasto: 'Pranzo', alimenti: [{ nome: riso.name, grammi: -5 }, { nome: riso.name, grammi: 99999 }, { nome: 'xqzwk plof', grammi: 50 }, null] }]));
    intatto(leggi([null, 'x', { giorno: '__proto__' }, { giorno: 'Lunedì', pasto: 'Pranzo', alimenti: 'x' }]));
    const tanti = leggi(Array.from({ length: 60 }, (_, i) => ({ giorno: `G${i}`, pasto: 'Cena', alimenti: [{ nome: riso.name, grammi: 50 }] })));
    assert.equal(tanti.days.length, 14);
    const strano = leggi([{ giorno: 'Lunedì', pasto: 'Cena', alimenti: [{ nome: 'xqzwk plof', grammi: 50, valori_100g: { kcal: 1e9, p: -4, c: 'x', f: 5 } }] }]);
    assert.deepEqual([strano.days[0].meals[1].items[0].kcal, strano.days[0].meals[1].items[0].p], [900, 0]);
});
test('scelte toccate nella dieta: la richiesta dice giorno, pasto e alimento, senza dati del paziente', () => {
    const riga = (x) => M.righeScelte([{ giorno: 'Lunedì', pasto: 'Pranzo', nome: 'Tonno', g: 100, fai: 'cambia', con: '', ovunque: false, ...x }])[0];
    assert.equal(riga({}), 'Lunedì, Pranzo: sostituisci Tonno (100 g) con un alimento simile.');
    assert.equal(riga({ con: ' ceci \n lessi ' }), 'Lunedì, Pranzo: sostituisci Tonno (100 g) con ceci lessi.');
    assert.match(riga({ fai: 'togli' }), /^Lunedì, Pranzo: togli Tonno \(100 g\)/);
    assert.match(riga({ ovunque: true }), /^In ogni giorno e pasto in cui c'è: sostituisci Tonno con/);
    assert.equal(riga({ nome: '', con: 'più leggero' }), 'Lunedì, Pranzo: cambia tutto il pasto, così: più leggero.');
    assert.equal(riga({ nome: '', ovunque: true }), 'Ogni giorno, Pranzo: cambia tutto il pasto.');
    assert.ok(riga({ con: 'x'.repeat(900) }).length < 300);
    const t = M.chiediModifiche({ patient: paziente, calc: {}, targets: T, days: DAYS(), richiesta: riga({ con: 'quello che piace ad Anna Prova' }), requestId: 'UAI-1' });
    assert.ok(t.includes('Lunedì, Pranzo: sostituisci Tonno') && !t.includes('Prova'));
});
test('risposta: si segnala ciò che non era stato scelto e un pasto rifiutato torna com’era', () => {
    const cambia = (giorno, pasto) => ({ giorno, pasto, alimenti: [{ nome: riso.name, grammi: 60 }, { nome: tonno.name, grammi: 50 }] });
    const r = leggi([cambia('Lunedì', 'Pranzo'), cambia('Martedì', 'Cena')]);
    assert.equal(r.cambi.length, 2);
    const scelta = [{ giorno: 'Lunedì', pasto: 'Pranzo', nome: tonno.name }];
    assert.deepEqual(M.fuoriScelta(r.cambi, scelta, DAYS()).map((c) => c.giorno), ['Martedì']);
    assert.deepEqual(M.fuoriScelta(r.cambi, [], DAYS()), [], 'con le sole richieste scritte non si sa: nessun avviso');
    assert.equal(M.fuoriScelta(r.cambi, [{ giorno: 'Lunedì', pasto: 'Cena', nome: mela.name, ovunque: true }], DAYS()).length, 1);
    assert.deepEqual(M.fuoriScelta(r.cambi, [{ giorno: 'Lunedì', pasto: 'Pranzo', nome: '', ovunque: true }], DAYS()).map((c) => c.pasto), ['Cena'], 'il pasto scelto in tutti i giorni non è un’aggiunta');
    const finale = M.senzaCambi(DAYS(), r.days, ['Martedì|Cena']);
    assert.deepEqual(finale[1].meals[1], DAYS()[1].meals[1]);
    assert.equal(finale[0].meals[0].items.find((i) => i.name === riso.name).weight, 60);
    assert.deepEqual(M.senzaCambi(DAYS(), r.days, []), r.days);
});

test('nome corto del giorno per le linguette', () => {
    assert.deepEqual(['Lunedì', 'Giorno 3', 'Riposo', undefined].map((x) => V.giornoBreve(x)), ['Lun', '3', 'Riposo', '']);
});
