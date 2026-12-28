// La cartella Storico non si riesce a scrivere, o la cifratura delle copie vecchie si ferma a metà.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save } from '../engine.js';
import { historyDir, listVersions, protect, readVersion, saveVersion } from '../history.js';
import { stamp } from '../lineage.js';
import { BACKUP, MAIN } from '../../folder.js';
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
