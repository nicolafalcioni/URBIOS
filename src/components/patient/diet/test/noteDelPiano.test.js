// Quali note si vedono in un piano: in uno seguito solo le sue, in uno nuovo tutte, raggruppate per dieta; in uno vecchio senza invii nessuna.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { dieteSeguite } from '../../shared/aderenza.js';
import { idNota, noteDelPiano } from '../../shared/noteDelPiano.js';
import { idDocumento } from '../../../../connect/offline/idDocumento.js';

const il = (d) => Date.parse(`${d}T12:00:00`);
const visita = (id, data, dietStatus) => ({ id, data, dietStatus, dettagli: { diet_plan_data: [{ id: `g${id}`, title: 'Giorno', meals: [{ id: `m${id}`, title: 'Pranzo', items: [] }] }] } });
const pasto = (vid, d) => [`${idDocumento(7, 'diet', vid)}|0|0|${d}`, { id: `${idDocumento(7, 'diet', vid)}|0|0|${d}`, data: d, pasto: 'Pranzo', giorno: 'Giorno', kcal: 300, voci: [] }];
const nota = (id, d, tipo = 'pasto', piano) => [id, { id, il: il(d), tipo, su: tipo === 'pasto' ? 'Pranzo' : '', testo: id, ...(piano ? { piano: idDocumento(7, 'diet', piano) } : {}) }];
const persona = (visite, pasti, note, messaggi = []) => ({ id: 7, visite, dallApp: { arrivi: [{ il: 1 }], pasti: Object.fromEntries(pasti), note: Object.fromEntries(note), messaggi, extra: {}, pesi: {}, allenamenti: {} } });
const vede = (p, id) => { const v = p.visite.find((x) => x.id === id), r = noteDelPiano(v, p.visite, dieteSeguite(p)); return { modo: r.modo, note: r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map((n) => n.testo).sort(), diete: r.seguite.map((g) => g.visita?.id ?? null) }; };

const perGruppo = (p, id) => noteDelPiano(p.visite.find((x) => x.id === id), p.visite, dieteSeguite(p)).gruppi.map((g) => [g.visita?.id ?? 'senza', [...g.note, ...g.generali].map((n) => n.testo).sort()]);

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

test('in un piano nuovo ci sono tutte, sotto la dieta a cui si riferiscono; senza dieta stanno insieme, per ultime', () => {
    const p = persona([NUOVA, OTT, FEB], PASTI, NOTE);
    assert.equal(vede(p, 4).modo, 'leggi');
    assert.deepEqual(perGruppo(p, 4), [[3, ['ott', 'ott tardi']], [1, ['feb', 'feb generale']]]);
    // una dieta cancellata: di quelle note resta la data
    const q = persona([NUOVA, OTT, FEB], [...PASTI, pasto(9, '2026-04-01'), pasto(8, '2026-05-01')], [...NOTE, nota('persa', '2026-04-01', 'pasto', 9), nota('persa anche lei', '2026-05-01', 'pasto', 8)]);
    assert.deepEqual(perGruppo(q, 4), [[3, ['ott', 'ott tardi']], [1, ['feb', 'feb generale']], ['senza', ['persa', 'persa anche lei']]]);
    // nessuna dieta: solo per data
    assert.deepEqual(perGruppo(persona([NUOVA], [], [nota('sola', '2026-04-01', 'generale')]), 4).flatMap(([, n]) => n), ['sola']);
    // quando il paziente comincia a seguirlo diventa un piano come gli altri: solo le sue
    const dopo = persona([{ ...NUOVA, dietStatus: 'delivery' }, OTT, FEB], [...PASTI, pasto(4, '2026-11-10')], [...NOTE, nota('nuova', '2026-11-10')]);
    assert.deepEqual(vede(dopo, 4), { modo: 'sue', note: ['nuova'], diete: [4] });
});

test('leggere le note non cambia niente: né il piano, né le altre visite, né ciò che ha mandato il paziente', () => {
    const p = persona([NUOVA, OTT, GIU, FEB], PASTI, NOTE), prima = JSON.stringify(p);
    for (const v of p.visite) vede(p, v.id);
    assert.equal(JSON.stringify(p), prima);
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
    assert.equal(noteDelPiano(NUOVA, undefined, []).modo, 'leggi');
    assert.deepEqual(vede(persona([NUOVA], [], []), 4).note, []);
});

test('qualunque diario: le note di una dieta non compaiono mai in un’altra già seguita', async () => {
    const giorno = fc.integer({ min: 0, max: 330 }).map((n) => new Date(Date.UTC(2026, 0, 20) + n * 86400000).toISOString().slice(0, 10));
    const stato = fc.constantFrom('delivery', 'active', 'draft', 'pending', undefined);
    await fc.assert(fc.property(
        fc.array(stato, { minLength: 4, maxLength: 4 }),
        fc.array(fc.tuple(fc.constantFrom(1, 2, 3, 4), giorno), { maxLength: 12 }),
        fc.array(fc.tuple(giorno, fc.constantFrom('pasto', 'generale'), fc.option(fc.constantFrom(1, 2, 3, 4), { nil: undefined })), { maxLength: 12 }),
        (stati, pasti, note) => {
            const visite = [FEB, GIU, OTT, NUOVA].map((v, i) => ({ ...v, dietStatus: stati[i] }));
            const p = persona(visite, pasti.map(([v, d]) => pasto(v, d)), note.map(([d, t, v], i) => nota(`x${i}`, d, t, v))), diete = dieteSeguite(p);
            assert.equal(diete.reduce((t, g) => t + g.note.length + g.generali.length, 0), note.length); // nessuna persa, nessuna doppia
            for (const v of visite) {
                const r = noteDelPiano(v, visite, diete), sue = diete.find((g) => g.visita?.id === v.id);
                const viste = r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map(idNota).sort();
                if (sue) assert.deepEqual([r.modo, viste, r.seguite.length], ['sue', [...sue.note, ...sue.generali].map(idNota).sort(), 1]);
                else if (r.modo === 'leggi') {
                    assert.deepEqual(viste, note.map((_, k) => `n|x${k}`).sort()); // tutte, una volta sola
                    for (const g of r.gruppi) if (g.visita) assert.deepEqual([...g.note, ...g.generali], (({ note: a, generali: b }) => [...a, ...b])(diete.find((d) => d.visita?.id === g.visita.id)));
                } else assert.deepEqual([r.modo, viste, r.seguite.length], ['nessuna', [], 0]);
            }
            // una nota che dice di quale dieta parla va sempre a quella
            note.forEach(([, , v], i) => { if (v) assert.ok(diete.find((g) => g.visita?.id === v && [...g.note, ...g.generali].some((n) => n.id === `x${i}`))); });
        }), { numRuns: 400 });
});
