// La stessa regola delle diete per le schede: in una seguita solo le sue note, in una nuova solo quelle scelte.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { conNote, indice } from '../../shared/datiPaziente.js';
import { idNota, noteDellaScheda } from '../../shared/noteDelPiano.js';
import { schedeSeguite } from '../../shared/schedeSeguite.js';
import { idDocumento } from '../../../../connect/offline/idDocumento.js';
import { pulisci } from '../../../../connect/scambio/validare.js';
import { unisciRapporto } from '../../../../connect/scambio/unisci.js';
import { carica } from '../../../../logic/test/carica.js';

const { documentoDaPiano } = await carica('connect/documents/daPiano.js');
const il = (d) => Date.parse(`${d}T12:00:00Z`);
const scheda = (id, data, stato, noteScelte) => ({ id, data, stato, titolo: id, weeks: [{ id: 'w', days: [{ id: 'd', title: 'A', exercises: [{ id: 'e', name: 'Squat', sets: [{ id: 's', reps: '8' }] }] }] }], ...(noteScelte ? { noteScelte } : {}) });
const sigla = (id, parte) => idDocumento(7, 'training', id, parte);
const seduta = (sid, d, nota, kg = 50) => ({ id: `${sigla(sid)}|0|0|${d}`, data: d, scheda: sid, giorno: 'A', sett: 1, min: 50, esercizi: [{ n: 'Squat', i: 0, serie: [{ kg, reps: 8 }, { kg, reps: 8, ...(nota ? { note: nota } : {}) }] }] });
const nota = (id, d, tipo = 'esercizio', sid) => ({ id: id.replace(/\W/g, '-'), il: il(d), tipo, su: tipo === 'esercizio' ? 'Squat' : '', testo: id, ...(sid ? { piano: sigla(sid) } : {}) });
// passa dalla stessa pulizia e unione dei messaggi veri
const persona = (schede, allenamenti, note, messaggio) => ({ id: 7, allenamento: { schede }, dallApp: unisciRapporto(null, pulisci({ seq: 1, il: il('2026-12-28'), allenamenti, note, messaggio }), il('2026-12-28')).dallApp });
const vede = (p, aperta) => { const s = typeof aperta === 'string' ? p.allenamento.schede.find((x) => x.id === aperta) : aperta, r = noteDellaScheda(s, p.allenamento.schede, schedeSeguite(p)); return { modo: r.modo, note: r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map((n) => n.testo).sort(), schede: r.seguite.map((g) => g.scheda?.id ?? null) }; };

const FEB = scheda('feb', '2026-02-10', 'delivery'), GIU = scheda('giu', '2026-06-16', 'delivery'), OTT = scheda('ott', '2026-10-06', 'active'), NUOVA = scheda('nuova', '2026-12-05', 'draft');
const SEDUTE = [seduta('feb', '2026-02-15', 'serie feb', 40), seduta('ott', '2026-10-20', 'serie ott', 60)];
const NOTE = [nota('n feb', '2026-02-16'), nota('n ott', '2026-10-21'), nota('ott, scritta tardi', '2026-12-10', 'esercizio', 'ott'), nota('generale ott', '2026-10-22', 'generale')];

test('una scheda vecchia mostra solo le sue note, comprese quelle scritte sulle serie', () => {
    const p = persona([NUOVA, OTT, GIU, FEB], SEDUTE, NOTE);
    assert.deepEqual(vede(p, 'feb'), { modo: 'sue', note: ['n feb', 'serie feb'], schede: ['feb'] });
    assert.deepEqual(vede(p, 'ott'), { modo: 'sue', note: ['generale ott', 'n ott', 'ott, scritta tardi', 'serie ott'], schede: ['ott'] });
    assert.deepEqual(vede(p, 'giu'), { modo: 'nessuna', note: [], schede: [] });
});

test('una scheda nuova parte senza note e tiene solo quelle scelte, anche prima di essere in archivio', () => {
    const p = persona([OTT, GIU, FEB], SEDUTE, NOTE);
    assert.deepEqual(vede(p, NUOVA), { modo: 'scegli', note: [], schede: ['ott', 'feb'] });
    const ids = schedeSeguite(p).flatMap((g) => g.note).filter((n) => ['serie feb', 'n ott'].includes(n.testo)).map(idNota);
    assert.equal(new Set(ids).size, 2);
    assert.deepEqual(vede(p, { ...NUOVA, noteScelte: [...ids, 'n|sparita'] }).note, ['n ott', 'serie feb']);
    for (const guasta of ['x', 5, null, {}]) assert.deepEqual(vede(p, { ...NUOVA, noteScelte: guasta }).note, []);
    assert.equal(vede(p, { ...NUOVA, stato: 'delivery' }).modo, 'nessuna');
    const dopo = persona([{ ...NUOVA, stato: 'delivery', noteScelte: ids }, OTT, FEB], [...SEDUTE, seduta('nuova', '2026-12-12', 'serie nuova')], NOTE);
    assert.deepEqual(vede(dopo, 'nuova'), { modo: 'sue', note: ['serie nuova'], schede: ['nuova'] });
});

test('due note sulla stessa seduta si scelgono una per una', () => {
    const due = seduta('ott', '2026-10-20', 'seconda'); due.esercizi[0].serie[0].note = 'prima';
    const p = persona([OTT], [due], []), [prima, ...altre] = schedeSeguite(p)[0].note;
    assert.equal(altre.length, 1);
    assert.deepEqual(vede(p, { ...NUOVA, noteScelte: [idNota(prima)] }).note, [prima.testo]);
});

test('una scheda cancellata o in più pezzi: niente si perde', () => {
    const pezzo = { ...seduta('ott', '2026-10-20', 'dal pezzo 3'), id: `${sigla('ott', 3)}|0|0|2026-10-20` };
    const p = persona([OTT], [pezzo, seduta('persa', '2026-03-01', 'di una cancellata')], []);
    assert.deepEqual(vede(p, 'ott').note, ['dal pezzo 3']);
    assert.deepEqual(vede(p, NUOVA).schede, ['ott', null]);
});

test('accanto agli esercizi restano i carichi, con le sole note della scheda aperta', () => {
    const p = persona([OTT, FEB], SEDUTE, [...NOTE, { ...nota('solo nota', '2026-02-16'), su: 'Stacco' }]), d = indice(p.dallApp);
    const qui = (id) => conNote(d.esercizi, new Set(noteDellaScheda(p.allenamento.schede.find((s) => s.id === id), p.allenamento.schede, schedeSeguite(p)).gruppi.flatMap((g) => g.note).map(idNota)), idNota);
    assert.deepEqual(qui('feb').get('squat').note.map((n) => n.testo).sort(), ['n feb', 'serie feb']);
    assert.deepEqual([qui('feb').get('squat').volte, qui('feb').get('squat').massimo], [2, 60]);
    assert.ok(qui('feb').has('stacco') && !qui('ott').has('stacco'));
    assert.equal(d.esercizi.get('squat').note.length, 5); // l'originale non si tocca
});

test('le note scelte restano al professionista: il documento per il paziente non le contiene', () => {
    const doc = (s) => JSON.stringify(documentoDaPiano({ db: {}, patient: { id: 7 }, kind: 'training', source: { id: s.id, scheda: s } }));
    const con = doc({ ...NUOVA, noteScelte: ['n|segreta'] });
    assert.ok(con.includes('Squat') && !con.includes('segreta') && !con.includes('noteScelte'));
});

test('qualunque diario: ogni nota sta in una scheda sola e altrove compare solo se scelta', async () => {
    const giorno = fc.integer({ min: 0, max: 330 }).map((n) => new Date(Date.UTC(2026, 0, 20) + n * 86400000).toISOString().slice(0, 10));
    const quale = fc.constantFrom('feb', 'giu', 'ott', 'nuova');
    await fc.assert(fc.property(
        fc.array(fc.constantFrom('delivery', 'active', 'draft', 'pending', undefined), { minLength: 4, maxLength: 4 }),
        fc.uniqueArray(fc.tuple(quale, giorno, fc.boolean()), { maxLength: 10, selector: ([s, d]) => s + d }),
        fc.array(fc.tuple(giorno, fc.constantFrom('esercizio', 'generale'), fc.option(quale, { nil: undefined })), { maxLength: 10 }),
        fc.array(fc.nat(9), { maxLength: 5 }),
        (stati, sedute, note, quali) => {
            const tenute = [...new Set(quali)].filter((i) => i < note.length).map((i) => `n|x${i}`);
            const schede = [FEB, GIU, OTT, NUOVA].map((s, i) => ({ ...s, stato: stati[i], noteScelte: tenute }));
            const p = persona(schede, sedute.map(([s, d, n]) => seduta(s, d, n && `su ${s} ${d}`)), note.map(([d, t, s], i) => nota(`x${i}`, d, t, t === 'esercizio' ? s : undefined))), gruppi = schedeSeguite(p);
            const ids = gruppi.flatMap((g) => [...g.note, ...g.generali]).map(idNota);
            assert.equal(ids.length, note.length + sedute.filter(([, , n]) => n).length);
            assert.equal(new Set(ids).size, ids.length);
            for (const s of schede) {
                const r = noteDellaScheda(s, schede, gruppi), sue = gruppi.find((g) => g.scheda?.id === s.id);
                assert.deepEqual(r.gruppi.flatMap((g) => [...g.note, ...g.generali]).map(idNota).sort(), sue ? [...sue.note, ...sue.generali].map(idNota).sort() : [...tenute].sort());
            }
            for (const g of gruppi) for (const n of g.note) if (n.serie) assert.ok(n.testo.startsWith(`su ${g.scheda.id} `));
        }), { numRuns: 300 });
});
