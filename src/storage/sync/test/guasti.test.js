// La cartella Storico non si riesce a scrivere, o la cifratura delle copie vecchie si ferma a metà.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { readSource, save } from '../engine.js';
import { historyDir, listVersions, protect, readVersion, saveVersion } from '../history.js';
import { stamp } from '../lineage.js';
import { BACKUP, MAIN, writeText } from '../../folder.js';
import { createVault } from '../../cryptoVault.js';
import { parseArchiveText } from '../../archiveFile.js';
import { normalizeDb } from '../../schema.js';

const inizio = () => normalizeDb({ pazienti: [{ id: '1', nome: 'Anna', cognome: 'Rossi', visite: [], note: 'A' }], agenda: [] });
const nota = (text) => parseArchiveText(text).data.pazienti[0].note;
const scrivi = async (m, note) => { m.data = structuredClone(m.data); m.data.pazienti[0].note = note; const r = await save(m); Object.assign(m, r); return r; };
const guasta = async (dir) => { const h = await historyDir(dir), vero = h.getFileHandle; h.getFileHandle = async (n, o) => { if (o?.create) throw new Error('disco'); return vero(n, o); }; return () => { h.getFileHandle = vero; }; };
const zitto = (t) => t.mock.method(console, 'error', () => {});

test('lo Storico non si scrive: il lavoro si salva lo stesso e la versione di prima resta nella riserva', async (t) => {
    zitto(t);
    const m = { dir: fakeDir(), crypt: { master: null, keyBlock: null }, data: inizio(), sync: {}, mtime: null };
    Object.assign(m, await save(m));
    const ripara = await guasta(m.dir);
    for (const [ora, prima] of [['B', 'A'], ['C', 'B'], ['D', 'C']]) {
        assert.equal((await scrivi(m, ora)).storico, false);
        assert.deepEqual([nota(m.dir.read(MAIN)), nota(m.dir.read(BACKUP))], [ora, prima]);
    }
    ripara();
    // D non è nello Storico: al primo salvataggio riuscito resta ancora nella riserva, poi tutto torna normale
    assert.equal((await scrivi(m, 'E')).storico, true);
    assert.deepEqual([nota(m.dir.read(MAIN)), nota(m.dir.read(BACKUP))], ['E', 'D']);
    await scrivi(m, 'F');
    assert.deepEqual([nota(m.dir.read(MAIN)), nota(m.dir.read(BACKUP))], ['F', 'F']);
});

test('password appena messa con lo Storico guasto: nella riserva non resta una copia in chiaro', async (t) => {
    zitto(t);
    const m = { dir: fakeDir(), crypt: { master: null, keyBlock: null }, data: inizio(), sync: {}, mtime: null };
    Object.assign(m, await save(m));
    const { master, keyBlock } = await createVault('password di prova');
    m.crypt = { master, keyBlock };
    await guasta(m.dir);
    await scrivi(m, 'B');
    [MAIN, BACKUP].forEach((n) => assert.equal(parseArchiveText(m.dir.read(n)).encrypted, true));
});

const storico = async () => {
    const dir = fakeDir(), h = await historyDir(dir);
    let sync = {};
    for (let i = 0; i < 3; i++) { const db = inizio(); db.pazienti[0].note = `v${i}`; sync = stamp(sync, db); await saveVersion(dir, { ...db, sync }, null, 1000 + i); }
    return { dir, h, ...(await createVault('password di prova')) };
};
const inChiaro = (h) => [...h.files.keys()].filter((n) => n.endsWith('.ver'));

test('cifratura dello Storico interrotta in ogni punto: rifarla la completa, senza perdere versioni', async (t) => {
    zitto(t);
    for (let stop = 0; stop < 6; stop++) {
        const { dir, h, master, keyBlock } = await storico();
        let n = 0;
        const veri = { getFileHandle: h.getFileHandle, removeEntry: h.removeEntry };
        h.getFileHandle = async (k, o) => { if (o?.create && n++ >= stop) throw new Error('spento'); return veri.getFileHandle(k, o); };
        h.removeEntry = async (k) => { if (n++ >= stop) throw new Error('spento'); return veri.removeEntry(k); };
        assert.equal(await protect(dir, master, keyBlock), false);
        assert.equal(new Set((await listVersions(dir)).map((v) => v.rev)).size, 3);
        Object.assign(h, veri);
        assert.equal(await protect(dir, master, keyBlock), true);
        assert.deepEqual(inChiaro(h), []);
        const note = [];
        for (const v of await listVersions(dir)) note.push((await readVersion(dir, v, master)).pazienti[0].note);
        assert.deepEqual(note, ['v0', 'v1', 'v2']);
    }
});

test('una versione rovinata non impedisce di cifrare le altre', async (t) => {
    zitto(t);
    const { dir, h, master, keyBlock } = await storico();
    const [prima] = inChiaro(h);
    h.put(prima, h.read(prima).slice(0, 40));
    assert.equal(await protect(dir, master, keyBlock), false);
    assert.deepEqual(inChiaro(h), [prima]);
});

test('nello Storico la versione di prima c’è ma è rovinata: resta nella riserva', async (t) => {
    zitto(t);
    for (const password of [false, true]) for (const guasto of [(x) => x.slice(0, x.length >> 1), () => '', (x) => x.replace(/(.{40})(.)/, (_, a, c) => a + (c === 'A' ? 'B' : 'A'))]) {
        const { master, keyBlock } = password ? await createVault('password di prova') : { master: null, keyBlock: null };
        const nota2 = async (text) => { const p = parseArchiveText(text); return (p.encrypted ? (await readSource(text, { master, keyBlock })).data : p.data).pazienti[0].note; };
        const m = { dir: fakeDir(), crypt: { master, keyBlock }, data: inizio(), sync: {}, mtime: null };
        Object.assign(m, await save(m));
        const h = await historyDir(m.dir), [v] = await listVersions(m.dir);
        h.put(v.name, guasto(h.read(v.name)));
        await scrivi(m, 'B');
        assert.deepEqual([await nota2(m.dir.read(MAIN)), await nota2(m.dir.read(BACKUP))], ['B', 'A']);
        await scrivi(m, 'C'); // la versione B è intera: tutto torna normale
        assert.deepEqual([await nota2(m.dir.read(MAIN)), await nota2(m.dir.read(BACKUP))], ['C', 'C']);
    }
});

test('una versione rovinata si riscrive, una intera no', async () => {
    const dir = fakeDir(), h = await historyDir(dir), db = inizio(), sync = stamp({}, db);
    await saveVersion(dir, { ...db, sync }, null);
    const [v] = await listVersions(dir), buona = h.files.get(v.name);
    await saveVersion(dir, { ...db, sync }, null);
    assert.equal(h.files.get(v.name), buona);
    h.put(v.name, buona.text.slice(0, 50));
    await saveVersion(dir, { ...db, sync }, null);
    assert.equal((await listVersions(dir)).length, 1);
    assert.equal((await readVersion(dir, v, null)).pazienti[0].note, 'A');
});

test('scrittura fermata a metà: si annulla davvero, il file resta com’era e si legge l’errore vero', async () => {
    const guasto = (dove) => { const dir = fakeDir(), vero = dir.getFileHandle; dir.put('a.json', 'prima'); dir.getFileHandle = async (n, o) => { const h = await vero(n, o); return { ...h, createWritable: async () => Object.assign(await h.createWritable(), dove && { [dove]: async () => { throw new Error('disco pieno'); } }) }; }; return dir; };
    for (const [dove, prima, errore] of [[null, async () => { throw new Error('CAMBIATO'); }, 'CAMBIATO'], ['write', null, 'disco pieno'], ['close', null, 'disco pieno']]) {
        const dir = guasto(dove);
        await assert.rejects(writeText(dir, 'a.json', 'dopo', prima), { message: errore });
        assert.equal(dir.aperte.size, 0, `${dove || 'prima'}: la scrittura è rimasta aperta`);
        assert.equal(dir.read('a.json'), 'prima');
    }
    const dir = guasto();
    await writeText(dir, 'a.json', 'dopo');
    assert.equal(dir.aperte.size, 0);
    assert.equal(dir.read('a.json'), 'dopo');
});
