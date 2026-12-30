// Quali note si vedono in un piano: in uno seguito solo le sue, in uno nuovo solo quelle scelte, mai quelle di un'altra dieta di nascosto.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { dieteSeguite } from '../../shared/aderenza.js';
import { idNota, noteDelPiano } from '../../shared/noteDelPiano.js';
import { idDocumento } from '../../../../connect/offline/idDocumento.js';

const il = (d) => Date.parse(`${d}T12:00:00`);
const visita = (id, data, dietStatus, noteScelte) => ({ id, data, dietStatus, dettagli: { diet_plan_data: [{ id: `g${id}`, title: 'Giorno', meals: [{ id: `m${id}`, title: 'Pranzo', items: [] }] }], ...(noteScelte ? { diet_meta: { noteScelte } } : {}) } });
const pasto = (vid, d) => [`${idDocumento(7, 'diet', vid)}|0|0|${d}`, { id: `${idDocumento(7, 'diet', vid)}|0|0|${d}`, data: d, pasto: 'Pranzo', giorno: 'Giorno', kcal: 300, voci: [] }];
const nota = (id, d, tipo = 'pasto', piano) => [id, { id, il: il(d), tipo, su: tipo === 'pasto' ? 'Pranzo' : '', testo: id, ...(piano ? { piano: idDocumento(7, 'diet', piano) } : {}) }];
const persona = (visite, pasti, note, messaggi = []) => ({ id: 7, visite, dallApp: { arrivi: [{ il: 1 }], pasti: Object.fromEntries(pasti), note: Object.fromEntries(note), messaggi, extra: {}, pesi: {}, allenamenti: {} } });
const vede = (p, id) => { const v = p.visite.find((x) => x.id === id), r = noteDelPiano(v, p.visite, dieteSeguite(p)); return { modo: r.modo, note: r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map((n) => n.testo).sort(), diete: r.seguite.map((g) => g.visita?.id ?? null) }; };

const FEB = visita(1, '2026-02-10', 'delivery'), GIU = visita(2, '2026-06-16', 'delivery'), OTT = visita(3, '2026-10-06', 'active'), NUOVA = visita(4, '2026-11-05', 'draft');
const PASTI = [pasto(1, '2026-02-15'), pasto(3, '2026-10-20')];
const NOTE = [nota('feb', '2026-02-16'), nota('feb generale', '2026-02-17', 'generale'), nota('ott', '2026-10-21'), nota('ott tardi', '2026-11-06', 'pasto', 3)];

test('un piano vecchio mostra solo le sue note, e da lì non si va a quelle degli altri', () => {
    const p = persona([NUOVA, OTT, GIU, FEB], PASTI, NOTE);
    assert.deepEqual(vede(p, 1), { modo: 'sue', note: ['feb', 'feb generale'], diete: [1] });
    assert.deepEqual(vede(p, 3), { modo: 'sue', note: ['ott', 'ott tardi'], diete: [3] });
});

test('un piano vecchio su cui non ha mandato niente resta senza note', () => {
    const p = persona([OTT, GIU, FEB], PASTI, NOTE);
    assert.deepEqual(vede(p, 2), { modo: 'nessuna', note: [], diete: [] });
    // anche se nessuno lo ha segnato come consegnato: dopo ne ha già avuto un altro
    const mai = { ...GIU, dietStatus: undefined };
    assert.equal(vede(persona([OTT, mai, FEB], PASTI, NOTE), 2).modo, 'nessuna');
    // consegnato ieri e ancora nessun invio
    assert.equal(vede(persona([{ ...NUOVA, dietStatus: 'delivery' }, OTT, FEB], PASTI, NOTE), 4).modo, 'nessuna');
});

test('un piano nuovo parte senza note: ci sono solo quelle scelte, da qualunque dieta', () => {
    const p = persona([NUOVA, OTT, FEB], PASTI, NOTE);
    assert.deepEqual(vede(p, 4), { modo: 'scegli', note: [], diete: [3, 1] });
    const scelte = dieteSeguite(p).flatMap((g) => g.note).filter((n) => ['feb', 'ott'].includes(n.testo)).map(idNota);
    const q = persona([visita(4, '2026-11-05', 'draft', [...scelte, 'n|sparita']), OTT, FEB], PASTI, NOTE);
    assert.deepEqual(vede(q, 4).note, ['feb', 'ott']);
    assert.deepEqual(vede(q, 3).note, ['ott', 'ott tardi']); // la scelta non tocca gli altri piani
    // quando il paziente comincia a seguirlo diventa un piano come gli altri: solo le sue
    const dopo = persona([visita(4, '2026-11-05', 'delivery', scelte), OTT, FEB], [...PASTI, pasto(4, '2026-11-10')], [...NOTE, nota('nuova', '2026-11-10')]);
    assert.deepEqual(vede(dopo, 4), { modo: 'sue', note: ['nuova'], diete: [4] });
});

test('una nota senza indicazione va al piano in vigore quel giorno, non al più vicino che ha pasti segnati', () => {
    const p = persona([NUOVA, OTT, GIU, FEB], PASTI, [nota('luglio', '2026-07-20', 'generale')], [{ il: il('2026-06-20'), testo: 'messaggio di giugno' }]);
    assert.deepEqual(vede(p, 2), { modo: 'sue', note: ['luglio', 'messaggio di giugno'], diete: [2] });
    assert.deepEqual(vede(p, 3).note, []);
    // il piano nuovo non ancora consegnato non si prende le note di chi segue ancora il vecchio
    assert.deepEqual(vede(persona([NUOVA, OTT], PASTI, [nota('dicembre', '2026-12-20', 'generale')]), 3).note, ['dicembre']);
});

test('nessun piano, nessuna nota; niente dati, niente errori', () => {
    assert.equal(noteDelPiano(undefined, [], []).modo, 'nessuna');
    assert.equal(noteDelPiano(NUOVA, undefined, []).modo, 'scegli');
    assert.deepEqual(vede(persona([NUOVA], [], []), 4).note, []);
});

test('qualunque diario: le note di una dieta non compaiono mai in un’altra senza essere scelte', async () => {
    const giorno = fc.integer({ min: 0, max: 330 }).map((n) => new Date(Date.UTC(2026, 0, 20) + n * 86400000).toISOString().slice(0, 10));
    const stato = fc.constantFrom('delivery', 'active', 'draft', 'pending', undefined);
    await fc.assert(fc.property(
        fc.array(stato, { minLength: 4, maxLength: 4 }),
        fc.array(fc.tuple(fc.constantFrom(1, 2, 3, 4), giorno), { maxLength: 12 }),
        fc.array(fc.tuple(giorno, fc.constantFrom('pasto', 'generale'), fc.option(fc.constantFrom(1, 2, 3, 4), { nil: undefined })), { maxLength: 12 }),
        fc.array(fc.nat(11), { maxLength: 6 }),
        (stati, pasti, note, quali) => {
            const tenute = [...new Set(quali)].filter((i) => i < note.length).map((i) => `n|x${i}`);
            const visite = [FEB, GIU, OTT, NUOVA].map((v, i) => ({ ...v, dietStatus: stati[i], dettagli: { ...v.dettagli, diet_meta: { noteScelte: tenute } } }));
            const p = persona(visite, pasti.map(([v, d]) => pasto(v, d)), note.map(([d, t, v], i) => nota(`x${i}`, d, t, v))), diete = dieteSeguite(p);
            assert.equal(diete.reduce((t, g) => t + g.note.length + g.generali.length, 0), note.length); // nessuna persa, nessuna doppia
            for (const v of visite) {
                const r = noteDelPiano(v, visite, diete), sue = diete.find((g) => g.visita?.id === v.id);
                const viste = r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map(idNota).sort();
                if (sue) assert.deepEqual([r.modo, viste, r.seguite.length], ['sue', [...sue.note, ...sue.generali].map(idNota).sort(), 1]);
                else assert.deepEqual(viste, [...tenute].sort());
                if (r.modo === 'nessuna') assert.equal(r.seguite.length, 0);
            }
            // una nota che dice di quale dieta parla va sempre a quella
            note.forEach(([, , v], i) => { if (v) assert.ok(diete.find((g) => g.visita?.id === v && [...g.note, ...g.generali].some((n) => n.id === `x${i}`))); });
        }), { numRuns: 400 });
});
