// Due persone diverse nate con lo stesso codice su Mac e iPhone: restano tutte, ognuna con il suo codice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { merge3 } from '../merge.js';
import { receive } from '../phone.js';
import { nuovoIdPaziente } from '../../../logic/idPaziente.js';

const paz = (id, nome, cognome, peso) => ({ id, nome, cognome, visite: peso ? [{ id: 1, data: '2026-01-10', peso }] : [] });
const chi = (d) => Object.fromEntries(d.pazienti.map((p) => [p.id, p.nome]));
const unici = (d) => assert.equal(new Set(d.pazienti.map((p) => String(p.id))).size, d.pazienti.length);

test('il codice nuovo non è mai uno già occupato', () => {
    const r = merge3({ pazienti: [] }, { pazienti: [paz('x', 'Mario', 'Rossi')] }, { pazienti: [paz('x', 'Luca', 'Bianchi'), paz('x-2', 'Anna', 'Verdi')] });
    assert.deepEqual(chi(r.data), { x: 'Mario', 'x-2': 'Anna', 'x-3': 'Luca' });
    unici(r.data);
    const q = merge3({ pazienti: [] }, { pazienti: [paz('x', 'Mario', 'Rossi'), paz('x-2', 'Anna', 'Verdi')] }, { pazienti: [paz('x', 'Luca', 'Bianchi')] });
    assert.deepEqual(chi(q.data), { x: 'Mario', 'x-2': 'Anna', 'x-3': 'Luca' });
});

test('chi ha già ricevuto un codice nuovo non si sdoppia e i dati non si mescolano, in tutti e due i versi', () => {
    const base = { pazienti: [paz('x', 'Luca', 'Bianchi', 80)] };
    const mac = { pazienti: [paz('x', 'Mario', 'Rossi', 90), paz('x-2', 'Luca', 'Bianchi', 80)] };
    const tel = { pazienti: [paz('x', 'Luca', 'Bianchi', 78)] };
    for (const r of [merge3(base, mac, tel), merge3(base, tel, mac), merge3(undefined, tel, mac)]) {
        assert.deepEqual(chi(r.data), { x: 'Mario', 'x-2': 'Luca' });
        const peso = Object.fromEntries(r.data.pazienti.map((p) => [p.nome, p.visite[0].peso]));
        assert.deepEqual(peso, { Mario: 90, Luca: 78 });
        assert.equal(r.removals.length, 0);
    }
});

test('il telefono modifica il paziente dopo l’invio, poi prende dal Mac: due persone, non tre', () => {
    const r = receive({
        data: { pazienti: [paz('x', 'Luca', 'Bianchi', 78)] }, sync: { id: 'a', chain: ['r0', 't1'], hash: 'vecchio' }, base: { pazienti: [] },
        incoming: { data: { pazienti: [paz('x', 'Mario', 'Rossi'), paz('x-2', 'Luca', 'Bianchi', 80)] }, sync: { id: 'a', chain: ['r0', 't1', 'm1'] } },
    });
    assert.deepEqual(chi(r.data), { x: 'Mario', 'x-2': 'Luca' });
    assert.equal(r.data.pazienti.find((p) => p.nome === 'Luca').visite[0].peso, 78);
});

test('un nome corretto resta la stessa persona', () => {
    const base = { pazienti: [paz('x', 'Ana', 'Rossi', 60)] };
    const r = merge3(base, { pazienti: [paz('x', 'Anna', 'Rossi', 60)] }, { pazienti: [paz('x', 'Ana', 'Rossi', 59)] });
    assert.deepEqual(chi(r.data), { x: 'Anna' });
    assert.equal(r.data.pazienti[0].visite[0].peso, 59);
});

test('codici dei pazienti: 12 cifre, mai uno già usato', () => {
    const lista = [];
    for (let i = 0; i < 5000; i++) lista.push({ id: nuovoIdPaziente(lista.slice(-50)) });
    assert.ok(lista.every((p) => /^[1-9]\d{11}$/.test(p.id)));
    assert.equal(new Set(lista.map((p) => p.id)).size, 5000);
});
