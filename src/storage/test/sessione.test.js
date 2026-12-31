// node --test src/storage/test/sessione.test.js
// Si esce e si apre un altro archivio mentre un lavoro del primo non è finito: il secondo non deve accorgersene.
// Gira il vero ArchiveProvider con un React ridotto all'osso (solo gli hook che usa) e disco e browser finti.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { fakeDir } from '../sync/test/fakeDir.js';
import { createVault, unlockVault } from '../cryptoVault.js';
import { buildText, readSource } from '../sync/engine.js';
import { stamp } from '../sync/lineage.js';
import { normalizeDb } from '../schema.js';
import { MAIN } from '../folder.js';

const REACT = `
let H = [], i = 0, disegna = null, inFila = false;
const cambiati = (a, b) => !a || !b || a.length !== b.length || a.some((x, k) => !Object.is(x, b[k]));
export const createContext = () => ({ Provider: 'provider' });
export const useContext = () => null;
export const useRef = (v) => { const k = i++; return (H[k] ||= { current: v }); };
export const useMemo = (f, d) => { const k = i++; if (!H[k] || cambiati(H[k].d, d)) H[k] = { d, v: f() }; return H[k].v; };
export const useCallback = (f, d) => useMemo(() => f, d);
export const useEffect = (f, d) => { const k = i++; const h = (H[k] ||= {}); if (!h.d || cambiati(h.d, d)) { h.d = d || []; h.nuovo = f; } };
export const useState = (v) => { const k = i++; const h = (H[k] ||= { v: typeof v === 'function' ? v() : v });
  h.set ||= (x) => { const n = typeof x === 'function' ? x(h.v) : x; if (!Object.is(n, h.v)) { h.v = n; if (!inFila) { inFila = true; setTimeout(() => { inFila = false; disegna(); }); } } }; return [h.v, h.set]; };
export const smonta = () => { H.forEach((h) => h.via?.()); H = []; disegna = () => {}; };
export const monta = (Comp) => { smonta(); let v; disegna = () => { i = 0; v = Comp({}).props.value; for (const h of H) if (h.nuovo) { h.via?.(); const f = h.nuovo; h.nuovo = null; h.via = f(); } }; disegna(); return () => v; };
export const jsx = (type, props) => ({ type, props }); export const jsxs = jsx; export const Fragment = 'f';
export default { createContext, useContext, useRef, useMemo, useCallback, useEffect, useState };`;
const COPIA = `export const copie = new Map(); export const lento = { cancella: null }; export const saveWorking = async (r, k = 'working') => { copie.set(k, r); }; export const loadWorking = async (k = 'working') => copie.get(k) || null; export const clearWorking = async () => { await lento.cancella; copie.clear(); };`;

const qui = dirname(fileURLToPath(import.meta.url));
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
const finche = async (f, che) => { for (let k = 0; k < 300; k++) { if (await f()) return; await attendi(10); } throw new Error(`non è successo: ${che}`); };
const cancello = () => { let apri; const chiuso = new Promise((r) => { apri = r; }); return { chiuso, apri }; };
const paz = (id, nome) => ({ id, nome, cognome: 'Rossi', visite: [] });
const archivio = async (nome, password) => {
    const v = await createVault(password), crypt = { master: v.master, keyBlock: v.keyBlock };
    const data = normalizeDb({ pazienti: [paz(`id-${nome}`, nome)] }), sync = stamp({}, data);
    return { ...crypt, password, codice: v.recoveryCode, id: sync.id, testo: await buildText(data, sync, crypt) };
};
// aperto con la SUA password: se dentro ci sono finite le chiavi di un altro archivio, qui cade
const leggi = async (testo, a) => readSource(testo, { master: await unlockVault(JSON.parse(testo).keys, a.password, 'pwd'), keyBlock: null });
const nomi = async (testo, a) => (await leggi(testo, a)).data.pazienti.map((p) => p.nome).sort();

let M, app, A, B;
before(async () => {
    const finto = (nome, resolve, contents) => ({ name: nome, setup: (b) => { b.onResolve({ filter: resolve }, () => ({ path: nome, namespace: nome })); b.onLoad({ filter: /.*/, namespace: nome }, () => ({ contents, loader: 'js' })); } });
    const dir = await mkdtemp(join(tmpdir(), 'urbios-prova-')), outfile = join(dir, 'app.mjs');
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Macintosh Chrome', platform: 'MacIntel', maxTouchPoints: 0 } });
    const eventi = { addEventListener() {}, removeEventListener() {} };
    Object.assign(globalThis, { window: globalThis, document: { ...eventi, visibilityState: 'visible', querySelector: () => null, querySelectorAll: () => [] }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, alert() {}, ...eventi });
    globalThis.showDirectoryPicker = async () => null;
    await build({
        stdin: { contents: `export { ArchiveProvider } from './ArchiveProvider.jsx'; export { monta, smonta } from 'react'; export { copie, lento } from './workingCopy';`, resolveDir: join(qui, '..') },
        bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', outfile, logLevel: 'error', external: ['*/URBIOS_demo.json'], define: { 'import.meta.env': '{}' },
        plugins: [finto('react', /^react(\/jsx-runtime)?$/, REACT), finto('copia', /\/workingCopy(\.js)?$/, COPIA), finto('install', /\/install(\.js)?$/, 'export const isIos = () => false;')],
    });
    M = await import(pathToFileURL(outfile).href);
    await rm(dir, { recursive: true, force: true });
    [A, B] = [await archivio('Anna', 'password-di-anna'), await archivio('Bruno', 'password-di-bruno')];
});
after(() => M?.smonta()); // ferma il controllo periodico della cartella
beforeEach(() => { M.copie.clear(); M.lento.cancella = null; app = M.monta(M.ArchiveProvider); });

const apri = async (x) => { await app().openFileText(x.testo, 'archivio.json', x.password); await finche(() => app().status === 'open' && app().db, 'archivio aperto'); };
const aggiungi = async (nome) => { app().setDb((d) => ({ ...d, pazienti: [...d.pazienti, paz(`id-${nome}`, nome)] })); await finche(() => app().db.pazienti.some((p) => p.nome === nome), 'paziente aggiunto'); };
const cartella = (x) => { const dir = fakeDir(); dir.put(MAIN, x.testo); dir.queryPermission = dir.requestPermission = async () => 'granted'; return dir; };
const apriCartella = async (dir, x) => { const f = dir.files.get(MAIN); await app().openFromFolder({ dir, testo: f.text, riserva: null, mtime: f.mtime }, x.password); await finche(() => app().folderActive && app().db, 'cartella aperta'); };
// la prossima scrittura dell'archivio si ferma a metà finché non si apre il cancello
const ferma = (dir) => {
    const c = cancello(), vero = dir.getFileHandle; let preso = false;
    dir.getFileHandle = async (n, o) => { const h = await vero(n, o); return n === MAIN && o?.create && !preso ? { ...h, createWritable: async () => { const w = await h.createWritable(); return { ...w, write: async (t) => { preso = true; await c.chiuso; await w.write(t); } }; } } : h; };
    return { ...c, iniziata: () => preso };
};

test('salvataggio a mano in corso, poi un altro archivio: il file del primo resta suo', async () => {
    const file = [], scelte = [];
    const c = cancello();
    globalThis.showSaveFilePicker = async () => { const n = file.push('') - 1; scelte.push(n); return { name: `f${n}.json`, createWritable: async () => ({ write: async (t) => { if (n === 0 && !file[0]) await c.chiuso; file[n] = t; }, close: async () => {}, abort: async () => {} }) }; };
    await apri(A);
    const lento = app().saveFile();
    await finche(() => scelte.length === 1, 'file scelto');
    await app().logout();
    await apri(B);
    c.apri();
    assert.equal((await lento).ok, false); // chi aspettava questo salvataggio non deve agire sull'archivio nuovo
    await app().saveFile();
    assert.equal(scelte.length, 2, 'il file si sceglie di nuovo');
    assert.deepEqual(await nomi(file[0], A), ['Anna']);
    assert.deepEqual(await nomi(file[1], B), ['Bruno']);
});

// come sopra per la cifratura: 32 byte = la chiave dell'archivio (cambio password), di più = l'archivio
const fermaCifra = (chiave) => {
    const c = cancello(), vero = crypto.subtle.encrypt; let preso = false;
    crypto.subtle.encrypt = async (a, k, dati) => { if (!preso && (dati.byteLength === 32) === chiave) { preso = true; await c.chiuso; } return vero.call(crypto.subtle, a, k, dati); };
    return { ...c, iniziata: () => preso, fine: () => { delete crypto.subtle.encrypt; } };
};
const salvaBruno = async (dir) => {
    await aggiungi('Berta');
    await finche(async () => (await nomi(dir.read(MAIN), B)).includes('Berta'), 'Berta salvata');
    assert.deepEqual(await nomi(dir.read(MAIN), B), ['Berta', 'Bruno']);
    assert.equal((await leggi(dir.read(MAIN), B)).sync.id, B.id, 'resta lo stesso archivio per gli altri dispositivi');
    assert.equal(app().folderProblem, null);
};

for (const unione of [false, true]) test(`cartella: ${unione ? 'unione' : 'salvataggio'} in corso, poi un'altra cartella: ognuna tiene i suoi pazienti e la sua password`, async () => {
    const [da, db] = [cartella(A), cartella(B)];
    let f;
    if (unione) { // dall'iPhone è arrivata una paziente: si unisce appena si apre
        const s = await leggi(A.testo, A), data = { ...s.data, pazienti: [...s.data.pazienti, paz('id-Carla', 'Carla')] };
        da.put('URBIOS_telefono.json', await buildText(data, stamp(s.sync, data), A));
        f = ferma(da);
        await apriCartella(da, A);
    } else {
        await apriCartella(da, A);
        await attendi(50);
        f = ferma(da);
        await aggiungi('Aldo');
    }
    await finche(f.iniziata, 'scrittura iniziata');
    await app().logout();
    await apriCartella(db, B);
    f.apri();
    await salvaBruno(db);
    assert.deepEqual(await nomi(da.read(MAIN), A), ['Anna', unione ? 'Carla' : 'Aldo'].sort()); // quello iniziato è arrivato in fondo
});

test('cambio password in corso, poi un altro archivio: si apre ancora con la sua', async () => {
    const dir = cartella(B);
    await apri(A);
    await attendi(350); // la copia di lavoro è già a posto
    const f = fermaCifra(true);
    try {
        const cambio = app().changePassword(A.password, 'nuova-password-di-anna').catch((e) => e.message);
        await finche(f.iniziata, 'cambio iniziato');
        await app().logout();
        await apriCartella(dir, B);
        f.apri();
        const esito = await cambio;
        await salvaBruno(dir);
        assert.equal(esito, 'ARCHIVIO_CHIUSO');
    } finally { f.fine(); }
});

test('«Esci» mentre si prepara la copia di lavoro: nel browser non resta niente', async () => {
    await apri(A);
    const f = fermaCifra(false);
    try {
        await finche(f.iniziata, 'copia iniziata');
        await app().logout();
        f.apri();
        await attendi(50);
        assert.equal(M.copie.size, 0);
    } finally { f.fine(); }
});

// ---- il primo archivio (o la sua chiusura) finisce quando Bruno è già aperto: Bruno resta com'è ----
const fermaDecifra = () => {
    const c = cancello(), vero = crypto.subtle.decrypt; let preso = false;
    crypto.subtle.decrypt = async (...x) => { if (!preso) { preso = true; await c.chiuso; } return vero.apply(crypto.subtle, x); };
    return { ...c, iniziata: () => preso, fine: () => { delete crypto.subtle.decrypt; } };
};
const brunoIntatto = async () => {
    await attendi(50);
    assert.equal(app().status, 'open');
    assert.deepEqual(app().db.pazienti.filter((p) => p.cognome === 'Rossi').map((p) => p.nome), ['Bruno']);
    let scritto = '';
    globalThis.showSaveFilePicker = async () => ({ name: 'b.json', createWritable: async () => ({ write: async (t) => { scritto = t; }, close: async () => {}, abort: async () => {} }) });
    assert.equal((await app().saveFile()).ok, true);
    assert.deepEqual(await nomi(scritto, B), ['Bruno']); // con la sua password
    assert.equal((await leggi(scritto, B)).sync.id, B.id);
};
const bloccaA = async () => { await apri(A); await app().lock(); await finche(() => app().status === 'locked', 'bloccato'); };
for (const [nome, prima, avvia, quale] of [
    ['riprendere il lavoro', bloccaA, () => app().resumeWorking(A.password), fermaDecifra],
    ['riprendere il lavoro con il codice', bloccaA, () => app().recoverWorking(A.codice, 'nuova-di-anna'), fermaDecifra],
    ['aprire un file', null, () => app().openFileText(A.testo, 'a.json', A.password), fermaDecifra],
    ['aprire un file con il codice', null, () => app().recoverFromText(A.testo, 'a.json', A.codice, 'nuova-di-anna'), fermaDecifra],
    ['creare un archivio', null, () => app().createArchive({ password: 'archivio-nuovo' }), () => fermaCifra(true)],
]) test(`${nome}, lento: non sostituisce l'archivio aperto nel frattempo`, async () => {
    await prima?.();
    const f = quale();
    try {
        const esito = avvia().then(() => 'aperto', (e) => e.message);
        await finche(f.iniziata, 'operazione iniziata');
        await apri(B);
        f.apri();
        assert.equal(await esito, 'ARCHIVIO_CHIUSO');
        await brunoIntatto();
    } finally { f.fine(); }
});

test('demo lenta: non sostituisce l’archivio aperto nel frattempo', async () => {
    const demo = app().enterDemo();
    await app().openFileText(JSON.stringify(normalizeDb({ pazienti: [paz('id-Bruno', 'Bruno')] })), 'b.json');
    await demo;
    await attendi(50);
    assert.equal(app().ephemeral, false);
    assert.ok(app().db.pazienti.some((p) => p.nome === 'Bruno'));
});

test('uscire dalla demo chiude la demo e lascia la copia di lavoro dell’archivio vero', async () => {
    const vera = { text: 'cifrata', encrypted: true, fileHash: 'a', currentHash: 'b', savedAt: 1 };
    await app().enterDemo();
    await finche(() => app().status === 'open' && app().ephemeral, 'demo aperta');
    M.copie.set('working', vera);
    const chiavi = [...M.copie.keys()];
    await app().logout();
    await finche(() => app().status === 'start', 'demo chiusa');
    assert.equal(app().ephemeral, false); assert.equal(app().db, null);
    assert.deepEqual([...M.copie.keys()], chiavi);
});

test('«Esci» dalla schermata bloccata mentre si riprende: non si riapre da solo', async () => {
    await bloccaA();
    const f = fermaDecifra();
    try {
        const esito = app().resumeWorking(A.password).catch((e) => e.message);
        await finche(f.iniziata, 'ripresa iniziata');
        await app().logout();
        f.apri();
        assert.equal(await esito, 'ARCHIVIO_CHIUSO');
        await attendi(400);
        assert.equal(app().status, 'start');
        assert.equal(M.copie.size, 0);
    } finally { f.fine(); }
});

test('blocco lento: non chiude l’archivio aperto nel frattempo', async () => {
    await apri(A);
    const f = fermaCifra(false);
    try {
        const blocco = app().lock();
        await finche(f.iniziata, 'blocco iniziato');
        await app().openFileText(B.testo, 'b.json', B.password);
        f.apri();
        await blocco;
        await brunoIntatto();
    } finally { f.fine(); }
});

test('«Esci» lento a cancellare: non svuota l’archivio aperto nel frattempo', async () => {
    await apri(A);
    const c = cancello();
    M.lento.cancella = c.chiuso;
    const uscita = app().logout();
    await finche(() => app().status === 'start', 'uscito');
    await apri(B);
    c.apri();
    await uscita;
    await brunoIntatto();
});

test('«Metti da parte ed esci» lento: non chiude l’archivio aperto nel frattempo', async () => {
    const da = cartella(A);
    await apriCartella(da, A);
    await attendi(400);
    const f = fermaCifra(false);
    try {
        const uscita = app().setAsideAndExit();
        await finche(f.iniziata, 'copia iniziata');
        await app().logout();
        await apri(B);
        f.apri();
        await uscita;
        await brunoIntatto();
    } finally { f.fine(); }
});

test('cartella scelta per un archivio, finestra ancora aperta: non si collega al successivo', async () => {
    const scelta = cancello(), nuova = fakeDir('Documenti'), chiesta = [];
    nuova.queryPermission = nuova.requestPermission = async () => 'granted';
    globalThis.showDirectoryPicker = async () => { chiesta.push(1); await scelta.chiuso; return nuova; };
    await apri(A);
    const adotta = app().adoptFolder();
    await finche(() => chiesta.length, 'finestra aperta');
    await app().logout();
    await apri(B);
    scelta.apri();
    await adotta;
    await brunoIntatto();
    assert.equal(app().folderActive, false);
    assert.ok(![nuova, ...nuova.dirs.values()].some((d) => d.files.size), 'niente di Bruno nella cartella di Anna');
});

for (const problema of ['manca', 'permesso']) test(`cartella da sistemare (${problema}), finestra ancora aperta: non si collega al successivo`, async () => {
    const scelta = cancello(), chiesta = [], da = cartella(A), db = cartella(B), ritrovata = cartella(A);
    globalThis.showDirectoryPicker = async () => { chiesta.push(1); await scelta.chiuso; return ritrovata; };
    await apriCartella(da, A);
    await attendi(50);
    if (problema === 'manca') await da.removeEntry(MAIN);
    else {
        const vero = da.getFileHandle;
        da.getFileHandle = async (n, o) => { if (o?.create) throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); return vero(n, o); };
        da.queryPermission = async () => 'prompt';
        da.requestPermission = async () => { chiesta.push(1); await scelta.chiuso; return 'granted'; };
    }
    await aggiungi('Aldo');
    await finche(() => app().folderProblem === problema, problema);
    const sistema = app().fixFolder();
    await finche(() => chiesta.length, 'finestra aperta');
    await app().logout();
    await apriCartella(db, B);
    const prima = ritrovata.read(MAIN), { mtime } = db.files.get(MAIN);
    scelta.apri();
    await sistema;
    assert.equal(db.files.get(MAIN).mtime, mtime, 'la riparazione di Anna non salva l’archivio di Bruno');
    await salvaBruno(db);
    assert.equal(ritrovata.read(MAIN), prima);
});

test('iPhone: un invio partito da un archivio non segna come inviato il successivo', async () => {
    await apri(A);
    const p = await app().phone.prepare();
    await app().phone.markSent(p);
    assert.equal(app().phone.unconfirmed(), true); // nello stesso archivio l'invio vale
    await app().logout();
    await apri(B);
    await app().phone.markSent(p);
    assert.equal(app().phone.unconfirmed(), false);
    assert.equal((await app().phone.prepare()).sync.id, B.id);
    await brunoIntatto();
});

test('iPhone: «Prendi dal Mac» unisce; se intanto si è aperto un altro archivio non lo tocca', async () => {
    globalThis.FileReader = class { readAsText(f) { f.text().then((t) => { this.result = t; this.onload({ target: this }); }); } };
    const s = await leggi(A.testo, A), data = { ...s.data, pazienti: [...s.data.pazienti, paz('id-Carla', 'Carla')] };
    const dalMac = new File([await buildText(data, stamp(s.sync, data), A)], 'URBIOS_archivio.json');
    await apri(A);
    await app().phone.take(dalMac);
    await finche(() => app().db.pazienti.some((p) => p.nome === 'Carla'), 'Carla arrivata');
    await app().logout();
    await apri(A);
    const f = fermaDecifra();
    try {
        const esito = app().phone.take(dalMac).then(() => 'unito', (e) => e.code);
        await finche(f.iniziata, 'ricezione iniziata');
        await app().logout();
        await apri(B);
        f.apri();
        assert.equal(await esito, 'CHIUSO');
        await brunoIntatto();
    } finally { f.fine(); }
});
