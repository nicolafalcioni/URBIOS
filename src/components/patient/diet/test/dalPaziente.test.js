// Le note e il diario del paziente come li vede il professionista: niente si perde, niente si conta due volte.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { dieteSeguite } from '../../shared/aderenza.js';
import { indice } from '../../shared/datiPaziente.js';
import { schedeSeguite } from '../../shared/schedeSeguite.js';

const testi = (gruppi) => gruppi.flatMap((g) => [...g.note, ...g.generali]).sort((a, b) => b.il - a.il).map((n) => n.testo);

const il = (g) => Date.parse(`${g}T18:00:00Z`);
const base = {
    arrivi: [{ il: il('2026-11-02') }], ultimo: il('2026-11-02'), pesi: {}, extra: {},
    messaggi: [{ il: il('2026-11-02'), testo: 'Buongiorno' }],
    note: {
        a: { il: il('2026-10-28'), tipo: 'pasto', su: ' pranzo ', testo: 'Troppa pasta' },
        b: { il: il('2026-10-30'), tipo: 'esercizio', su: 'Squat', testo: 'Bene' },
        c: { il: il('2026-10-31'), tipo: 'generale', su: '', testo: 'Dormo meglio' },
    },
    allenamenti: {
        x: { data: '2026-10-20', esercizi: [{ n: 'Squat', serie: [{ kg: 40, reps: 8 }, { kg: 50, reps: 5, note: 'Pesante' }] }] },
        y: { data: '2026-10-13', esercizi: [{ n: 'squat ', serie: [{ kg: 45, reps: 8 }] }] },
    },
    pasti: {
        p1: { data: '2026-10-30', pasto: 'Pranzo', kcal: 500, voci: [{ n: 'Pere', was: 'Mele', g: 100 }] },
        p2: { data: '2026-10-28', pasto: 'pranzo', kcal: 400, voci: [{ n: 'Pane', g: 0, p: 60 }] },
        p3: { data: '2026-10-29', pasto: 'Merenda vecchia', kcal: 100, voci: [{ n: 'Tè', g: 200 }] },
        p4: { data: '2026-10-01', pasto: 'Pranzo', kcal: 450, voci: [] },
    },
};

test('nella dieta ci sono le note sui pasti e quelle generali, non quelle sugli esercizi; e viceversa', () => {
    assert.deepEqual(testi(dieteSeguite({ id: 7, dallApp: base })), ['Buongiorno', 'Dormo meglio', 'Troppa pasta']);
    assert.deepEqual(testi(schedeSeguite({ id: 7, dallApp: base })), ['Buongiorno', 'Dormo meglio', 'Bene', 'Pesante']);
});

test('il carico nel tempo va dal più vecchio al più nuovo, col massimo di ogni seduta', () => {
    assert.deepEqual(indice(base).carichi.get('squat'), [{ data: '2026-10-13', kg: 45 }, { data: '2026-10-20', kg: 50 }]);
});


test('senza invii non c’è niente; con un invio vuoto non si rompe', () => {
    assert.equal(indice(undefined), null);
    assert.equal(indice({ ...base, arrivi: [] }), null);
    const vuoto = { id: 7, dallApp: { ...base, note: {}, messaggi: [], allenamenti: {}, pasti: {} } };
    assert.equal(indice(vuoto.dallApp).esercizi.size, 0);
    assert.deepEqual([schedeSeguite(vuoto), dieteSeguite(vuoto)], [[], []]);
});
