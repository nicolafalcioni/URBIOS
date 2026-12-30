// Il percorso guidato: domande senza doppioni, cosa nasce quando si applica la risposta, sospesi e righe dello Storico.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.js';

const I = await carica('ai/interview.js');
const P = await carica('ai/prefill.js');
const A = await carica('ai/applica.js');
const D = await carica('ai/dietSection.js');
const R = await carica('ai/responseParser.js');
const PB = await carica('ai/promptBuilder.js');
const F = await carica('ai/richiestaFile.js');
const FM = await carica('ai/foodMatcher.js');
const S = await carica('views/newVisit/data/sospesi.js');
const H = await carica('components/patient/history/sections/righeStorico.js');
const ARCH = await carica('components/patient/training/logic/archivio.js');
const T = await carica('ai/trainingSection.js');
const { defaultFoodDB: foodDB } = await carica('components/patient/diet/data/defaultFoodDB.js');

const paziente = { id: 7, nome: 'Anna', cognome: 'Prova', sesso: 'F', dataNascita: '1990-01-01', visite: [] };
const TUTTE = ['anagrafica', 'visita', 'dieta', 'training'];

test('intervista: ogni cosa si chiede una volta sola', () => {
    const qs = I.activeQuestions({}, paziente, TUTTE);
    assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
    assert.equal(new Set(qs.map((q) => q.q)).size, qs.length);
    assert.ok(qs.length <= 24, `${qs.length} domande`);
    // un argomento, una domanda: la parola chiave non torna in due testi
    for (const parola of ['integratori', 'pasti', 'obiettivo', 'ottenere', 'cucinare', 'allergie', 'infortuni', 'lavoro', 'intestino', 'fumi', 'alleni con costanza'])
        assert.ok(qs.filter((q) => q.q.toLowerCase().includes(parola)).length <= 1, `«${parola}» chiesto più volte`);
    // la stessa risposta pronta non compare in due domande
    const viste = new Map();
    qs.forEach((q) => q.chips.forEach((c) => { if (!/^(Nessun|Schiena|Regolare|Diabete|Ipertensione|Cardio|Forza)/.test(c)) { assert.ok(!viste.has(c), `«${c}» in ${viste.get(c)} e ${q.id}`); viste.set(c, q.id); } }));
});
test('intervista: solo le domande che servono a ciò che si è scelto', () => {
    const soloScheda = I.activeQuestions({}, paziente, ['training']).map((q) => q.id);
    ['alimentazione', 'preferenze', 'd_sgarri', 'esami', 'familiarita'].forEach((id) => assert.ok(!soloScheda.includes(id), id));
    ['obiettivo', 'patologie', 't_giorni', 't_infortuni'].forEach((id) => assert.ok(soloScheda.includes(id), id));
    assert.ok(!I.activeQuestions({}, { ...paziente, sesso: 'M' }, TUTTE).some((q) => q.id === 'ciclo'));
    I.QUESTIONS.forEach((q) => assert.ok(q.q && q.group && Array.isArray(q.chips), q.id));
});
test('le risposte date alle vecchie domande non si perdono', () => {
    const p = { ...paziente, obiettivo: '', ai_answers: { date: '2026-01-01', answers: { peso_obiettivo: '65 kg', d_preferiti: 'pasta', preferenze: 'Vegetariano', d_pasti: '4 pasti', sonno: '7 ore' } } };
    const { answers } = P.prefillAnswers(p);
    assert.equal(answers.obiettivo, '65 kg');
    assert.equal(answers.preferenze, 'pasta, Vegetariano');
    assert.equal(answers.alimentazione, '4 pasti');
    const id = new Set(I.QUESTIONS.map((q) => q.id));
    Object.values(I.ASSORBITE).forEach((x) => assert.ok(id.has(x), x));
    Object.keys(P.mergeAnswers(p, { sonno: '6 ore' }).answers).forEach((x) => assert.ok(id.has(x), x));
});

const RISPOSTA = {
    laf: 1.55, variazione_pct: -15, macro_pct: { carboidrati: 45, proteine: 25, grassi: 30 },
    pasti_distribuzione: [{ nome: 'Colazione', pct: 25 }, { nome: 'Pranzo', pct: 40 }, { nome: 'Cena', pct: 35 }],
    giorni: [{ titolo: 'Lunedì', pasti: [{ nome: 'Pranzo', alimenti: [{ nome: foodDB[0].name, grammi: 100 }] }] }],
};
const dietaDi = (bozza) => {
    const ctx = D.dietContext(paziente, bozza);
    const parsed = D.parseDiet(RISPOSTA, { foodIndex: FM.buildIndex(foodDB), ctx });
    return D.buildDietPayload({ parsed, choices: {}, ctx, align: false });
};
const BOZZA = { peso: '70', altezza: '165' };

test('la proposta dell’AI entra negli obiettivi: attività, deficit, macro e pasti risultano scelti', () => {
    const { payload, tdee, configured } = dietaDi(BOZZA);
    assert.ok(configured);
    const c = payload.diet_calc_data;
    assert.equal(c.kcalAdjustPct, -15);
    assert.deepEqual([c.guided.activity, c.guided.goal, c.guided.macro, c.guided.meals], ['mod', 'dim', 'custom', 3]);
    const ctx = D.dietContext(paziente, BOZZA);
    assert.equal(tdee, Math.round(ctx.rmr * 1.55 * 0.85));
    assert.equal(payload.diet_targets.kcal, tdee);
});
test('variazione fuori scala o scritta male: mai un deficit pericoloso', () => {
    const ctx = D.dietContext(paziente, BOZZA), leggi = (v) => D.parseDiet({ ...RISPOSTA, variazione_pct: v }, { foodIndex: FM.buildIndex(foodDB), ctx }).adjustPct;
    assert.equal(leggi(-70), -25);
    assert.equal(leggi(90), 20);
    assert.equal(leggi('abc'), 0);
    assert.equal(leggi(undefined), 0);
});
test('senza peso o altezza la proposta resta, solo le kcal mancano', () => {
    const { payload, configured } = dietaDi({});
    assert.equal(configured, false);
    assert.equal(payload.diet_targets.isConfigured, false);
    assert.equal(payload.diet_calc_data.distribution.length, 3);
});

const scheda = { scheda: { id: 's1', titolo: 'Full body', weeks: [{ id: 'w', days: [{ id: 'd', exercises: [{ id: 'e', name: 'Squat', sets: [] }] }] }] }, exercisesCount: 1 };
test('applicando nascono tre cose separate, tutte «Da finire»', () => {
    const vecchia = { id: 1, data: '2026-01-01', peso: 72, dietStatus: 'active', dettagli: {} };
    const p = { ...paziente, visite: [vecchia], allenamento: { massimali: { squat: { kg: 80 } }, schede: [{ id: 's0', stato: 'active', weeks: [] }], attiva: 's0' } };
    const chosen = [{ scope: 'visita', key: 'stress', new: 'Medio' }, { scope: 'anagrafica', key: 'obiettivo', new: 'Dimagrire' }];
    const { paziente: scrivi, bozza, creati } = A.scriviRisposta({ patient: p, visitDraft: BOZZA, chosen, dieta: dietaDi(BOZZA), scheda, answers: { sonno: '7 ore' } });
    assert.deepEqual(bozza, { stress: 'Medio' }, 'la dieta non finisce nella bozza della visita');
    assert.equal(scrivi.obiettivo, 'Dimagrire');
    const dopo = { ...p, ...scrivi };
    assert.equal(dopo.visite.length, 2);
    assert.deepEqual(dopo.visite[1], vecchia, 'le visite di prima non cambiano');
    assert.equal(dopo.visite[0].peso, 70);
    assert.equal(dopo.allenamento.schede.length, 2);
    assert.equal(dopo.allenamento.massimali.squat.kg, 80);
    assert.deepEqual(S.dieteSospese(dopo.visite).map((x) => x.id), [creati.dieta.id]);
    assert.deepEqual(S.schedeSospese(dopo.allenamento.schede).map((x) => x.id), ['s1']);
    assert.ok(S.hasDraftData(bozza));
    assert.equal(dopo.visite[0].dettagli.diet_meta.ai.visto, false);
    assert.ok(creati.dieta.kcal > 0 && creati.dieta.pasti === 3 && creati.scheda.sedute === 1);
});
test('solo una parte richiesta: le altre non si toccano', () => {
    const { paziente: scrivi, bozza, creati } = A.scriviRisposta({ patient: paziente, visitDraft: {}, scheda });
    assert.ok(!('visite' in scrivi));
    assert.deepEqual(bozza, {});
    assert.deepEqual(Object.keys(creati), ['scheda']);
    const misure = A.scriviRisposta({ patient: paziente, visitDraft: { peso: '70' }, misure: ['peso', 'stress'], chosen: [{ scope: 'visita', key: 'stress', new: 'Medio' }] });
    assert.deepEqual(misure.creati, { visita: { campi: 2 } }, 'le misure registrate contano, una volta sola');
    const vuoto = A.scriviRisposta({ patient: paziente, visitDraft: {} });
    assert.deepEqual(vuoto, { paziente: {}, bozza: {}, creati: {} });
});
test('sospesi: una scheda vuota o senza stato non compare, il solo tipo di visita non è una bozza', () => {
    assert.equal(S.schedeSospese([{ id: 'a', stato: 'draft', weeks: [] }, { ...scheda.scheda, stato: undefined }, { ...scheda.scheda, stato: 'delivery' }]).length, 0);
    assert.ok(!S.hasDraftData({ percorso: 'completa', peso: '' }));
});

test('storico: visita, piano e scheda dello stesso giorno sono tre righe, con la data scritta una volta', () => {
    const pieno = [{ meals: [{ items: [{ name: 'Pane' }] }] }];
    const visite = [{ id: 1, data: '2026-10-06', note: '', dettagli: { diet_plan_data: pieno } }, { id: 2, data: '2026-02-10', note: '', dettagli: {} }];
    const righe = H.righeStorico({ visite, schede: [{ ...scheda.scheda, data: '2026-10-06' }] });
    assert.deepEqual(righe.map((r) => r.tipo), ['visita', 'piano', 'scheda', 'visita']);
    assert.deepEqual(righe.map((r) => r.primaDelGiorno), [true, false, false, true]);
    assert.equal(new Set(righe.map((r) => r.id)).size, 4);
    const solo = [{ id: 3, data: '2026-10-07', note: 'Piano Nutrizionale Indipendente (Solo Dieta)', dietStatus: 'draft', dettagli: {} }];
    assert.deepEqual(H.righeStorico({ visite: solo }).map((r) => r.tipo), ['piano']);
    assert.deepEqual(H.righeStorico({ visite: [{ ...solo[0], dietStatus: 'todo' }] }), []);
    assert.equal(H.righeStorico({ visite: [], schede: [{ ...scheda.scheda, data: '2026-10-06' }], filtro: '2025' }).length, 0);
    assert.doesNotThrow(() => H.righeStorico({ visite: [{ id: 9 }], schede: [{}], eventi: [{ id: 'x' }] }));
});

test('esercizi: un solo elenco, completo, e all’AI arriva tutto', () => {
    const base = ARCH.archivioEsercizi({});
    assert.ok(base.length > 650, `${base.length}`);
    assert.equal(ARCH.archivioEsercizi({}), base, 'stesso elenco, non uno nuovo ogni volta');
    const vecchio = { training_exercise_db: [{ name: 'Mio esercizio', group: 'Petto' }, { name: 'Squat', group: 'Gambe', photos: ['x'] }] };
    const lista = ARCH.archivioEsercizi(vecchio);
    assert.equal(lista[0].name, 'Mio esercizio');
    assert.deepEqual(lista[1].photos, ['x']);
    assert.equal(new Set(lista.map((x) => x.name.toLowerCase())).size, lista.length);
    const testo = T.exerciseListText(lista);
    lista.forEach((e) => assert.ok(testo.includes(e.name), e.name));
});
test('esercizi: nessuno torna a leggere un elenco per conto suo', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const radice = new URL('../../', import.meta.url).pathname;
    const file = readdirSync(radice, { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !/^lab|test\//.test(f));
    const fuori = file.filter((f) => /training_exercise_db\?*\.length|defaultExerciseDB/.test(readFileSync(radice + f, 'utf8')) && !/logic\/archivio.js$|ImportSection.jsx$/.test(f)); // l’importazione conta solo ciò che arriva nel file
    assert.deepEqual(fuori, []);
});

test('richiesta completa: lunga, va data come file, senza dati che identificano', () => {
    const p = { ...paziente, email: 'anna.prova@example.com', cellulare: '+39 333 1234567' };
    const answers = { obiettivo: 'Anna Prova vuole dimagrire, scrivere a anna.prova@example.com o 333 1234567' };
    const testo = PB.buildPrompt({
        patient: p, visitDraft: BOZZA, db: {}, answers, questions: I.activeQuestions(answers, p, TUTTE), sections: TUTTE, requestId: 'UAI-ABC12', foodDB,
        dietOpts: { days: 3, supplements: true, includeFoodList: true }, exerciseDB: ARCH.archivioEsercizi({}), trainingOpts: { weeks: 4, deload: true, includeExerciseList: true },
    });
    assert.ok(F.eLunga(testo));
    assert.equal(F.nomeFile(testo), 'urbios-richiesta-abc12.txt');
    assert.ok(!/Anna|anna\.prova|333 ?1234567/.test(testo + F.nomeFile(testo) + F.FRASE_FILE));
    assert.ok(testo.trimEnd().endsWith('```'), 'il formato della risposta è in fondo: se manca, il testo è stato tagliato');
    assert.ok(!F.eLunga('ciao') && !F.eLunga(undefined));
    // e la risposta a quella richiesta si rilegge
    const r = R.parseAiResponse('```json\n' + JSON.stringify({ format: 'URBIOS-AI', version: 1, richiesta: 'UAI-ABC12', paziente_id: '7', dieta: RISPOSTA }) + '\n```', { patient: p, visitDraft: BOZZA, db: {}, requestId: 'UAI-ABC12', foodDB, exerciseDB: [] });
    assert.ok(r.ok, r.fatal);
    assert.equal(r.diet.days.length, 1);
});
