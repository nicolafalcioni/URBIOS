// Il giro completo iPhone ⇄ Mac: invio dal telefono, unione sul Mac, ritorno sul telefono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save, collect, mergeSources, commit, readSource, readWithPassword, buildText } from '../engine.js';
import { createVault } from '../../cryptoVault.js';
import { receive, phoneFileName } from '../phone.js';
import { stamp, head } from '../lineage.js';
import { MAIN } from '../../folder.js';
import { normalizeDb } from '../../schema.js';

const plain = { master: null, keyBlock: null };
const paz = (id, nome) => ({ id, nome, cognome: 'Rossi', visite: [] });
const names = (x) => x.data.pazienti.map((p) => p.nome).sort();

const world = async () => {
    const dir = fakeDir();
    const mac = { dir, crypt: plain, data: normalizeDb({ pazienti: [paz('1', 'Anna'), paz('2', 'Bruno')] }), sync: {}, mtime: null };
    Object.assign(mac, await save(mac));
    const load = async () => readSource(dir.read(MAIN), plain);
    const first = await load();
    const phone = { data: first.data, sync: first.sync, base: structuredClone(first.data) };
    let n = 0;
    return {
        dir, mac, phone,
        macEdit: async (fn) => { const d = structuredClone(mac.data); fn(d); mac.data = d; Object.assign(mac, await save(mac)); },
        phoneEdit: (fn) => { const d = structuredClone(phone.data); fn(d); phone.data = d; },
        send: async () => { phone.sync = stamp(phone.sync, phone.data); dir.put(`tel${n++}.json`, await buildText(phone.data, phone.sync, plain)); },
        merge: async () => {
            const collected = await collect(mac);
            const merged = await mergeSources({ ...mac, sources: collected.sources });
            const done = await commit({ ...mac, collected, merged });
            Object.assign(mac, { data: merged.data, sync: done.sync, mtime: done.mtime });
        },
        fetch: async () => {
            const r = receive({ ...phone, incoming: await load() });
            Object.assign(phone, { data: r.data, sync: r.sync, base: structuredClone((await load()).data) });
            return r;
        },
    };
};

test('invio, unione sul Mac, ritorno: telefono e Mac uguali, senza domande', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.send();
    await w.merge();
    await w.macEdit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); });
    const r = await w.fetch();
    assert.deepEqual([r.removals.length, r.conflicts.length], [1, 0]); // la cancellazione arriva da sola
    assert.equal(r.pending, false);
    assert.deepEqual(names(w.phone), ['Anna', 'Carla']);
});

test('il telefono ha cose non inviate e prende dal Mac: non si perde niente', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.macEdit((d) => d.pazienti.push(paz('4', 'Dario')));
    const r = await w.fetch();
    assert.equal(r.pending, true);
    assert.deepEqual(names(w.phone), ['Anna', 'Bruno', 'Carla', 'Dario']);
    await w.send();
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Bruno', 'Carla', 'Dario']);
});

test('inviato ma il Mac non ha ancora unito: riprendendo il vecchio archivio resta tutto', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.send();
    const sent = head(w.phone.sync);
    const r = await w.fetch();
    assert.deepEqual(names(w.phone), ['Anna', 'Bruno', 'Carla']);
    assert.equal(r.sync.chain.includes(sent), true);
    await w.merge();
    assert.equal(w.mac.sync.chain.includes(sent), true); // così il telefono sa che il Mac ha ricevuto
});

test('due invii di fila senza Mac: arrivano entrambi', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.send();
    w.phoneEdit((d) => d.pazienti.push(paz('4', 'Dario')));
    await w.send();
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Bruno', 'Carla', 'Dario']);
});

test('cancellato sul Mac, telefono con altre modifiche: sparisce da solo, il nuovo resta', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.macEdit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); });
    const r = await w.fetch();
    assert.equal(r.removals.length, 1);
    await w.send();
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Carla']);
    assert.deepEqual(names(w.phone), ['Anna', 'Carla']);
});

test('riprendendo per sbaglio un archivio vecchio non si cancella niente', async () => {
    const w = await world();
    const old = w.dir.read(MAIN);
    await w.macEdit((d) => d.pazienti.push(paz('4', 'Dario')));
    await w.fetch();
    for (const edit of [false, true]) {
        if (edit) w.phoneEdit((d) => d.pazienti.push(paz('5', 'Elena')));
        const r = receive({ ...w.phone, incoming: await readSource(old, plain) });
        assert.equal(r.old, true);
        assert.equal(r.data, w.phone.data);
    }
});

test('telefono senza antenato: ciò che il Mac ha cancellato non torna sul Mac', async () => {
    const w = await world();
    w.phone.base = undefined;
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.macEdit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); });
    await w.fetch();
    await w.send();
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Carla']);
});

test('il file di un altro studio non entra', async () => {
    const w = await world();
    const other = { data: normalizeDb({ pazienti: [paz('9', 'Zeno')] }), sync: { id: 'altro', chain: ['x'] }, sameKey: false };
    assert.throws(() => receive({ ...w.phone, incoming: other }), { code: 'ALTRO_ARCHIVIO' });
});

test('il nome del file non si ripete e non è quello dell’archivio', () => {
    assert.equal(phoneFileName(new Date(2026, 11, 23, 9, 5, 7)), 'URBIOS_iphone_2026-12-23_09-05-07.json');
});

// mosse a caso: qualunque ordine, nulla di aggiunto va perso
test('giri a caso tra telefono e Mac: nessuna voce persa', async () => {
    let seed = 11;
    const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const w = await world();
    const expected = new Set(['1', '2']);
    for (let i = 0; i < 600; i++) {
        const move = rnd(5);
        const add = (d) => d.pazienti.push(paz(`x${i}`, `N${i}`));
        if (move === 0) { await w.merge(); await w.macEdit(add); expected.add(`x${i}`); }
        if (move === 1) { w.phoneEdit(add); expected.add(`x${i}`); }
        if (move === 2) await w.send();
        if (move === 3) await w.merge();
        if (move === 4) await w.fetch();
    }
    await w.send();
    await w.merge();
    await w.fetch();
    for (const side of [w.mac, w.phone]) {
        const have = new Set(side.data.pazienti.map((p) => p.id));
        assert.deepEqual([...expected].filter((x) => !have.has(x)), []);
    }
});

// Archivi nati senza password: la si mette sul Mac, il telefono ne prende la chiave.
test('password messa sul Mac: il telefono manda in chiaro, poi prende la stessa chiave senza perdere niente', async () => {
    const w = await world();
    w.phoneEdit((d) => d.pazienti.push(paz('3', 'Carla')));
    await w.send();
    const v = await createVault('password-lunga');
    w.mac.crypt = { master: v.master, keyBlock: v.keyBlock };
    w.mac.sync = { ...w.mac.sync, keysRev: 1 };
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Bruno', 'Carla']);
    // tra virgolette, com'è in chiaro: «Anna» da solo ogni tanto esce per caso tra le lettere del testo cifrato
    const inChiaro = /"(Anna|Carla)\\?"/;
    assert.match(await buildText(w.phone.data, w.phone.sync, plain), inChiaro);
    const testo = w.dir.read(MAIN);
    assert.doesNotMatch(testo, inChiaro);
    for (const [, f] of w.dir.dirs.get('Storico').files) assert.doesNotMatch(f.text, inChiaro);

    w.phoneEdit((d) => d.pazienti.push(paz('4', 'Dario'))); // scritto prima di avere la password
    await assert.rejects(readWithPassword(testo, plain), { code: 'SERVE_PASSWORD' });
    await assert.rejects(readWithPassword(testo, plain, 'sbagliata'), { code: 'PASSWORD' });
    const { incoming, key } = await readWithPassword(testo, plain, 'password-lunga');
    assert.deepEqual(key.master, v.master);
    const r = receive({ ...w.phone, incoming });
    assert.deepEqual(names(r), ['Anna', 'Bruno', 'Carla', 'Dario']);
    // da qui il telefono manda con la stessa chiave e il Mac unisce
    w.dir.put('tel_cifrato.json', await buildText(r.data, stamp(r.sync, r.data), key));
    await w.merge();
    assert.deepEqual(names(w.mac), ['Anna', 'Bruno', 'Carla', 'Dario']);
});

test('l’archivio cifrato di un altro non si unisce, nemmeno con la sua password', async () => {
    const w = await world();
    const v = await createVault('password-lunga');
    const altro = normalizeDb({ pazienti: [paz('9', 'Zeno')] });
    const testo = await buildText(altro, stamp({}, altro), { master: v.master, keyBlock: v.keyBlock });
    const { incoming } = await readWithPassword(testo, plain, 'password-lunga');
    assert.throws(() => receive({ ...w.phone, incoming }), { code: 'ALTRO_ARCHIVIO' });
    // chi ha già una chiave sua non può prenderne un'altra
    const x = await createVault('un-altra-password');
    await assert.rejects(readWithPassword(testo, { master: x.master, keyBlock: x.keyBlock }, 'password-lunga'), { code: 'CHIAVE' });
});
