// iCloud Drive: ogni dispositivo ha la SUA copia della cartella. I file viaggiano uno per uno, in ritardo e in disordine;
// se due hanno cambiato lo stesso file, vince uno e l'altro diventa «nome 2», o sparisce del tutto (il caso peggiore).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save, collect, mergeSources, commit, readSource, buildText } from '../engine.js';
import { historyDir } from '../history.js';
import { stamp } from '../lineage.js';
import { MAIN } from '../../folder.js';
import { buildPlainText, parseArchiveText, openEncrypted } from '../../archiveFile.js';
import { createVault, rewrapPassword } from '../../cryptoVault.js';
import { normalizeDb } from '../../schema.js';

const copy = (x) => structuredClone(x);
const inizio = () => normalizeDb({
    pazienti: ['Anna', 'Bruno', 'Carla'].map((nome, i) => ({ id: `${i + 1}`, nome, cognome: 'Rossi', visite: [{ id: 1, data: '2026-01-10', peso: 60, note: nome }] })),
    agenda: [],
});
const v = await createVault('password');
const crypt = { master: v.master, keyBlock: v.keyBlock };

const conta = { conflitti: 0, gare: 0 };
const nuvola = () => {
    const su = new Map(); // percorso → testo (assente = eliminato)
    let copie = 0;
    const cartelle = async (dir) => [['', dir], ['Storico/', await historyDir(dir)]];
    // un file alla volta, in ordine sparso; `quanti` = quanti ne passano prima che cada la rete
    const passa = async (d, caso, conflitto, quanti = Infinity) => {
        const qui = new Map();
        for (const [pre, c] of await cartelle(d.dir)) for (const [n, f] of c.files) qui.set(pre + n, f.text);
        const nomi = [...new Set([...qui.keys(), ...su.keys(), ...d.visto.keys()])].map((n) => [caso(1e6), n]).sort((a, b) => a[0] - b[0]);
        for (const [, n] of nomi.slice(0, quanti)) {
            const [io, la, prima] = [qui.get(n), su.get(n), d.visto.get(n)];
            const c = n.startsWith('Storico/') ? await historyDir(d.dir) : d.dir, corto = n.replace('Storico/', '');
            const scendi = () => { if (la === undefined) c.files.delete(corto); else if (la !== io) c.put(corto, la); d.visto.set(n, la); };
            const sali = () => { if (io === undefined) su.delete(n); else su.set(n, io); d.visto.set(n, io); };
            if (io === la) d.visto.set(n, io);
            else if (io === prima) scendi();
            else if (la === prima) sali();
            else if (io === undefined || la === undefined) { if (io === undefined) scendi(); else sali(); } // chi elimina perde
            else { conta.conflitti++; if (conflitto === 'copia') c.put(corto.replace(/(\.\w+)$/, ` ${++copie + 1}$1`), io); scendi(); }
        }
    };
    // l'archivio dell'altro arriva fra il controllo della data e la scrittura: il salvataggio gli passa sopra
    const intanto = (d) => { if (d.dir.read(MAIN) === d.visto.get(MAIN) && su.has(MAIN)) { if (su.get(MAIN) !== d.visto.get(MAIN)) conta.gare++; d.visto.set(MAIN, su.get(MAIN)); } };
    return { passa, intanto };
};

const salva = (m) => save(m).then((r) => Object.assign(m, r), (e) => { if (e.code !== 'CAMBIATO') throw e; });
const controlla = async (m) => {
    const collected = await collect(m);
    if (!collected.sources.length) return;
    const merged = await mergeSources({ ...m, sources: collected.sources });
    const done = await commit({ ...m, collected, merged });
    Object.assign(m, { data: merged.data, sync: done.sync, mtime: done.mtime });
};

const GIRI = Number(process.env.GIRI) || 40;
const RAFFICA = Number(process.env.RAFFICA) || 0; // salvataggi di fila, per far scattare la pulizia dello Storico
for (const conflitto of ['copia', 'sparisce']) test(`${GIRI} storie su due Mac e un iPad, conflitto di iCloud: ${conflitto === 'copia' ? 'resta una copia' : 'una delle due sparisce'}`, async () => {
    let seme = Number(process.env.SEME) || 20261228;
    const caso = (n) => { seme = (seme * 48271) % 2147483647; return seme % n; };
    for (let g = 0; g < GIRI; g++) {
        const nube = nuvola(), attesi = new Set();
        const mac = [0, 1].map(() => ({ dir: fakeDir(), crypt, data: null, sync: {}, mtime: null, visto: new Map(), aperto: false }));
        const ipad = { dir: fakeDir(), visto: new Map() };
        Object.assign(mac[0], await save({ ...mac[0], data: inizio() }), { data: inizio(), aperto: true });
        for (const d of [mac[0], mac[1], ipad]) await nube.passa(d, caso, conflitto);
        const leggi = async (d) => readSource(d.dir.read(MAIN), crypt);
        const apri = async (d) => { const s = await leggi(d); Object.assign(d, { data: s.data, sync: s.sync, mtime: d.dir.files.get(MAIN).mtime }); };
        await apri(mac[1]);
        await apri(ipad);
        let n = 0;
        const scrivi = (d) => { // una visita nuova, con la persona a cui appartiene scritta dentro
            const db = copy(d.data), p = db.pazienti[caso(3)], id = `n${++n}`;
            p.visite.push({ id, data: '2026-02-01', peso: 70, note: p.nome });
            db.agenda.push({ id, pid: p.id, titolo: p.nome });
            d.data = db;
            attesi.add(id);
        };
        for (let k = 0; k < 14; k++) {
            const mossa = caso(10), m = mac[caso(2)];
            if (RAFFICA && mossa === 0) for (let r = 0; r < RAFFICA; r++) { m.data = copy(m.data); m.data.pazienti[0].visite[0].peso = 60 + r / 100; await salva(m); }
            if (mossa < 4) { scrivi(m); if (caso(2)) nube.intanto(m); await salva(m); }
            else if (mossa < 5) { scrivi(ipad); ipad.sync = stamp(ipad.sync, ipad.data); ipad.dir.put(`URBIOS_iPhone_${k}.json`, await buildText(ipad.data, ipad.sync, crypt)); }
            else if (mossa < 6) await controlla(m).catch((e) => { if (e.code !== 'ILLEGGIBILE') throw e; });
            else await nube.passa([m, m, ipad][caso(3)], caso, conflitto, 1 + caso(8));
        }
        for (let k = 0; k < 5; k++) { // torna la rete per tutti
            for (const d of [mac[0], mac[1], ipad]) await nube.passa(d, caso, conflitto);
            for (const m of mac) { await controlla(m); await salva(m); await nube.passa(m, caso, conflitto); }
        }
        const dove = `storia ${g}`;
        for (const [i, m] of mac.entries()) for (const db of [m.data, (await leggi(m)).data]) {
            const trovate = db.pazienti.flatMap((p) => p.visite.map((x) => { assert.equal(x.note, p.nome, `${dove}: visita di un altro`); return x.id; }));
            for (const id of attesi) assert.ok(trovate.includes(id), `${dove}: sul Mac ${i + 1} manca ${id}`);
            assert.equal(trovate.length, attesi.size + 3, `${dove}: doppioni`);
            assert.equal(db.agenda.length, attesi.size);
            for (const a of db.agenda) assert.equal(db.pazienti.find((p) => p.id === a.pid)?.nome, a.titolo, `${dove}: appuntamento di un altro`);
        }
    }
    assert.ok(conta.conflitti > GIRI && (RAFFICA || conta.gare > 0), `la prova non prova: ${JSON.stringify(conta)}`);
    if (process.env.GIRI) console.log(JSON.stringify(conta));
    Object.assign(conta, { conflitti: 0, gare: 0 });
});

// ---- chi può scrivere nella cartella, ma non ha la chiave ----
const mac = async () => { const m = { dir: fakeDir(), crypt, data: inizio(), sync: {}, mtime: null }; return Object.assign(m, await save(m)); };

test('un file in chiaro nella cartella di un archivio con la password non si unisce', async () => {
    const falso = inizio();
    falso.pazienti[0].visite.push({ id: 9, data: '2026-02-02', peso: 1 });
    for (const db of [falso, { pazienti: [], agenda: [{ id: 'z' }] }]) {
        const m = await mac();
        m.dir.put('URBIOS_iPhone_x.json', buildPlainText(db));
        (await historyDir(m.dir)).put('v_zzzzzzzzz_abc.ver', JSON.stringify({ z: Buffer.from(await new Response(new Blob([JSON.stringify(db)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()).toString('base64') }));
        const c = await collect(m);
        assert.deepEqual([c.sources.length, c.foreign], [0, ['URBIOS_iPhone_x.json']]);
        m.dir.put(MAIN, buildPlainText(db));
        await assert.rejects(collect(m), { code: 'ALTRO_ARCHIVIO' });
    }
});

test('password cambiata altrove, ma le chiavi arrivano rovinate: si tengono le nostre e il file si ripara', async () => {
    const nuovo = await rewrapPassword(v.keyBlock, v.master, 'nuova');
    const rovinato = { ...nuovo, pwd: { ...nuovo.pwd, wrapped: v.keyBlock.rec.wrapped } };
    for (const [chiavi, buona] of [[nuovo, 'nuova'], [rovinato, 'password'], [v.keyBlock, 'password']]) {
        const m = await mac();
        const o = JSON.parse(await buildText(m.data, { ...m.sync, keysRev: 1 }, { master: v.master, keyBlock: nuovo }));
        m.dir.put(MAIN, JSON.stringify({ ...o, keys: chiavi }));
        await controlla(m);
        const { db } = await openEncrypted(parseArchiveText(m.dir.read(MAIN)), buona);
        assert.equal(db.pazienti.length, 3);
    }
});
