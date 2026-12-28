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
const COPIA = `export const copie = new Map(); export const saveWorking = async (r, k = 'working') => { copie.set(k, r); }; export const loadWorking = async (k = 'working') => copie.get(k) || null; export const clearWorking = async () => { copie.clear(); };`;

const qui = dirname(fileURLToPath(import.meta.url));
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
const finche = async (f, che) => { for (let k = 0; k < 300; k++) { if (await f()) return; await attendi(10); } throw new Error(`non è successo: ${che}`); };
const cancello = () => { let apri; const chiuso = new Promise((r) => { apri = r; }); return { chiuso, apri }; };
const paz = (id, nome) => ({ id, nome, cognome: 'Rossi', visite: [] });
const archivio = async (nome, password) => {
    const v = await createVault(password), crypt = { master: v.master, keyBlock: v.keyBlock };
    const data = normalizeDb({ pazienti: [paz(`id-${nome}`, nome)] }), sync = stamp({}, data);
    return { ...crypt, password, id: sync.id, testo: await buildText(data, sync, crypt) };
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
        stdin: { contents: `export { ArchiveProvider } from './ArchiveProvider.jsx'; export { monta, smonta } from 'react'; export { copie } from './workingCopy';`, resolveDir: join(qui, '..') },
        bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', outfile, logLevel: 'error', external: ['*/URBIOS_demo.json'], define: { 'import.meta.env': '{}' },
        plugins: [finto('react', /^react(\/jsx-runtime)?$/, REACT), finto('copia', /\/workingCopy(\.js)?$/, COPIA), finto('install', /\/install(\.js)?$/, 'export const isIos = () => false;')],
    });
    M = await import(pathToFileURL(outfile).href);
    await rm(dir, { recursive: true, force: true });
    [A, B] = [await archivio('Anna', 'password-di-anna'), await archivio('Bruno', 'password-di-bruno')];
});
after(() => M?.smonta()); // ferma il controllo periodico della cartella
beforeEach(() => { M.copie.clear(); app = M.monta(M.ArchiveProvider); });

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
