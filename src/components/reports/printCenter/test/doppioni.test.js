// Niente doppioni nel Centro stampa:  node --test src/components/reports/printCenter/test/doppioni.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contenuti, doppioni, gemello, segna } from '../logic/doppioni.js';

const esempio = JSON.parse(readFileSync(new URL('../../../../storage/example/esempio.json', import.meta.url))).paziente;
const scarno = { id: 'x', visite: [{ id: 1, data: '2026-01-10', peso: 70, dettagli: {} }] }; // niente sesso, misure, bia
const vuoto = { id: 'y', visite: [] };

const VISTE = { visita: ['completo', 'tabella', 'cruscotto', 'sintesi'], andamento: ['completo', 'tabella', 'confronto'], grafici: [undefined], dieta: [undefined], training: [undefined] };
const TIPI = Object.keys(VISTE);
// i pacchetti pronti, letti da catalog.jsx (è jsx: node non lo importa)
const PACCHETTI = [...readFileSync(new URL('../catalog.jsx', import.meta.url), 'utf8').split('export const PRESETS = [')[1].split('];')[0].matchAll(/types: \[([^\]]*)\]/g)].map((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]));

const doc = (type, visitId, view, id = `${type}-${visitId}-${view}`) => ({ id, type, on: true, opts: { visitId, ...(view && { view }) } });

// nessun contenuto due volte, nessun contenuto perso
const controlla = (items, ctx, nome) => {
    const via = doppioni(items, ctx);
    const prima = new Set();
    const dopo = new Map();
    items.filter((it) => it.on).forEach((it) => contenuti(it, ctx).forEach(({ k, visita }) => {
        const key = `${k}@${visita}`;
        prima.add(key);
        if (!(via[it.id] || []).includes(k)) dopo.set(key, [...(dopo.get(key) || []), it.type]);
    }));
    prima.forEach((key) => {
        assert.ok(dopo.has(key), `${nome}: perso ${key}`);
        assert.equal(dopo.get(key).length, 1, `${nome}: ${key} due volte (${dopo.get(key)})`);
    });
};

const combinazioni = (liste) => liste.reduce((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]]);

for (const [nomeP, patient] of [['Pino', esempio], ['scarno', scarno], ['senza visite', vuoto]]) {
    const ctx = { patient };
    const ids = patient.visite.length ? patient.visite.map((v) => String(v.id)) : [''];

    test(`${nomeP}: un documento da solo resta completo`, () => {
        for (const t of TIPI) for (const view of VISTE[t]) for (const id of ids) assert.deepEqual(doppioni([doc(t, id, view)], ctx), {});
    });

    test(`${nomeP}: tutte le coppie, visite uguali e diverse, anche con uno spento`, () => {
        for (const a of TIPI) for (const b of TIPI) {
            if (a === b) continue;
            for (const va of VISTE[a]) for (const vb of VISTE[b]) for (const ia of ids) for (const ib of ids) {
                const items = [doc(a, ia, va), doc(b, ib, vb)];
                controlla(items, ctx, `${a}/${va}/${ia} + ${b}/${vb}/${ib}`);
                assert.deepEqual(doppioni([items[0], { ...items[1], on: false }], ctx), {}, 'il documento spento non conta');
            }
        }
    });

    test(`${nomeP}: i pacchetti pronti, con ogni vista e ogni visita`, () => {
        assert.equal(PACCHETTI.length, 6);
        for (const tipi of PACCHETTI) {
            const viste = combinazioni(tipi.map((t) => VISTE[t] || [undefined]));
            for (const scelta of viste) for (const id of ids) controlla(tipi.map((t, i) => doc(t, id, scelta[i])), ctx, tipi.join('+'));
            // grafici su una visita diversa dal report
            for (const id of ids) controlla(tipi.map((t) => doc(t, t === 'grafici' ? id : ids[0])), ctx, `${tipi.join('+')} grafici ${id}`);
        }
    });
}

const id = String(esempio.visite.map((v) => v).sort((a, b) => new Date(b.data) - new Date(a.data))[0].id);
const ctx = { patient: esempio };
const v = doc('visita', id, undefined, 'v');
const g = doc('grafici', id, undefined, 'g');
const a = doc('andamento', id, undefined, 'a');

test('chi tiene cosa', () => {
    const via = doppioni([v, g, a], ctx);
    for (const k of ['disegni-bia', 'disegni-forma']) assert.ok(via.v.includes(k) && via.a.includes(k) && !via.g.includes(k), k);
    for (const k of ['indici', 'trend']) assert.ok(via.g.includes(k), k);
    assert.ok(!via.v.includes('indici') && !(via.a || []).includes('trend'));
});

test('pagine dei grafici spente: il blocco resta agli altri', () => {
    const via = doppioni([v, { ...g, opts: { ...g.opts, page1: false, page2: false, page3: false } }], ctx);
    assert.deepEqual(via, {});
    const via2 = doppioni([v, { ...g, opts: { ...g.opts, page3: false } }], ctx);
    assert.ok(!(via2.v || []).includes('disegni-bia') && via2.v.includes('disegni-forma'));
});

test('grafici di un’altra visita: non si toglie niente', () => {
    const altra = String(esempio.visite.find((x) => String(x.id) !== id).id);
    assert.deepEqual(doppioni([v, { ...g, opts: { visitId: altra } }], ctx), {});
});

test('andamento senza grafici né tabella non toglie il trend ai grafici', () => {
    const via = doppioni([g, { ...a, opts: { charts: false, table: false } }], ctx);
    assert.ok(!(via.g || []).includes('trend'));
});

test('due viste dello stesso report: numeri in entrambe, disegni in una', () => {
    const via = doppioni([v, doc('visita', id, 'cruscotto', 'c')], ctx);
    assert.ok(via.c.includes('disegni-bia') && !via.c.includes('indici') && !via.v);
});

test('nascondere è reversibile e non cancella niente (modifiche a mano comprese)', () => {
    const html = '<div data-blocco="disegni-bia"><p>scritto a mano</p></div><div class="d-dash-n" data-senza="gauge-bmi" data-doppio="">24</div>';
    const via = segna(html, ['disegni-bia', 'gauge-bmi']);
    assert.ok(via.includes('data-blocco="disegni-bia" data-doppio=""') && !via.includes('data-senza="gauge-bmi" data-doppio'));
    assert.ok(via.includes('scritto a mano'));
    assert.equal(segna(via, []), html);
    assert.equal(segna(segna(html, ['disegni-bia']), ['disegni-bia']), segna(html, ['disegni-bia']));
});

test('stesso documento, stessa fonte, stessa vista: è un gemello', () => {
    assert.equal(gemello([v], doc('visita', id, undefined, 'n')), v);
    assert.equal(gemello([v], doc('visita', id, 'tabella', 'n')), null);
    assert.equal(gemello([v], doc('visita', 'altra', undefined, 'n')), null);
    assert.equal(gemello([{ type: 'nota', opts: {} }], { type: 'nota', opts: {} }), null);
});
