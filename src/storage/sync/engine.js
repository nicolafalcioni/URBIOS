// Mac: raccoglie tutto ciò che è cambiato nella cartella (archivio sostituito da un altro dispositivo, file
// salvati lì accanto, versioni che qualcuno ha sovrascritto), lo unisce a ciò che è aperto e lo scrive
// senza cancellare niente. Nessuna dipendenza da React: provato in test/engine.test.js con una cartella finta.
import { buildEncryptedText, buildPlainText, impronta, parseArchiveText, openEncrypted } from '../archiveFile.js';
import { controllaChiavi, decryptJson } from '../cryptoVault.js';
import { normalizeDb, SCHEMA_VERSION } from '../schema.js';
import { MAIN, BACKUP, writeFolder } from '../folder.js';
import { merge3, equal, warnings } from './merge.js';
import { splitSync, stamp, union, head, accorcia, MAX } from './lineage.js';
import { historyDir, readEntry, writeEntry, listVersions, readVersion, saveVersion, versioneIntera, dailyCopy, daUnire, prune, protect } from './history.js';

const fail = (code) => Object.assign(new Error(code), { code });
const stampNow = () => new Date().toISOString().replace(/[:.]/g, '-');
const SKIP = /^URBIOS_(danneggiato|messo_da_parte)/; // copie che URBIOS stesso ha già messo da parte

export const buildText = (data, sync, crypt) => (crypt.master ? buildEncryptedText({ ...data, sync }, crypt.master, crypt.keyBlock) : buildPlainText({ ...data, sync }, { pretty: true }));

// crypt = { master, keyBlock, strip }: `strip` toglie il paziente di esempio (sta in example.js, che qui non si importa)
const clean = (raw, crypt) => {
    if (raw && raw.schemaVersion > SCHEMA_VERSION) throw fail('VERSIONE');
    const { data, sync } = splitSync(normalizeDb(raw));
    return { data: crypt.strip ? crypt.strip(data) : data, sync };
};

// Testo di un file → { data, sync, keys, sameKey }. Errori: CHIAVE | VERSIONE | ILLEGGIBILE
export const readSource = async (text, crypt) => {
    let parsed;
    try {
        parsed = parseArchiveText(text);
    } catch (e) {
        throw fail(e.message === 'TOO_NEW' ? 'VERSIONE' : 'ILLEGGIBILE');
    }
    if (!parsed.encrypted) return { ...clean(parsed.data, crypt), keys: null, sameKey: false };
    if (!crypt.master) throw fail('CHIAVE');
    let raw;
    try {
        raw = await decryptJson(crypt.master, parsed.payload);
    } catch {
        throw fail('CHIAVE');
    }
    return { ...clean(raw, crypt), keys: parsed.keys, sameKey: true };
};

// Archivio del Mac su un telefono che non ha ancora la password: si apre con quella e se ne prende la chiave.
// `sameKey` resta falso: che sia lo stesso archivio lo decidono codice e pazienti. Errori in più: SERVE_PASSWORD | PASSWORD
export const readWithPassword = async (text, crypt, secret) => {
    try {
        return { incoming: await readSource(text, crypt), key: null };
    } catch (e) {
        if (e.code !== 'CHIAVE' || crypt.master) throw e;
    }
    if (!secret) throw fail('SERVE_PASSWORD');
    let key;
    try {
        const { master, keyBlock } = await openEncrypted(parseArchiveText(text), secret);
        key = { master, keyBlock };
    } catch (e) {
        throw fail(e.message === 'WRONG_SECRET' ? 'PASSWORD' : 'ILLEGGIBILE');
    }
    return { incoming: { ...(await readSource(text, { ...crypt, ...key })), sameKey: false }, key };
};

// Salvataggio normale: la versione finisce nello Storico PRIMA dell'archivio. `CAMBIATO` = prima va unito.
export const save = async ({ dir, crypt, data, sync, mtime }) => {
    const main = await fileOf(dir, MAIN);
    if (mtime != null && !main) throw fail('MANCA');
    if (main && main.lastModified !== mtime) throw fail('CAMBIATO'); // mai sopra un archivio che non si è letto
    const versions = await listVersions(dir).catch(() => []);
    const next = accorcia(stamp(sync, data), versions);
    let storico = true;
    try {
        await saveVersion(dir, { ...data, sync: next }, crypt.master);
        await dailyCopy(dir, MAIN);
    } catch (e) {
        console.error('Storico non aggiornato', e); // fermarsi vorrebbe dire non salvare il lavoro di adesso
        storico = false;
    }
    // l'archivio che si sta per coprire è nello Storico, intero? Se no resta nella copia di riserva (mai in chiaro, se c'è la password)
    let precedente = null;
    const coperta = versions.find((v) => v.rev === head(sync));
    if (main && !(storico && coperta && (await versioneIntera(dir, coperta, crypt.master)))) {
        const text = await main.text();
        try { if (!crypt.master || parseArchiveText(text).encrypted) precedente = text; } catch { /* rovinato: non è una copia da tenere */ }
    }
    const written = await writeFolder(dir, await buildText(data, next, crypt), mtime, precedente);
    await prune(dir, next.chain).catch((e) => console.error('Storico non sfoltito', e));
    return { mtime: written, sync: next, storico };
};

// Quando non si può unire: il lavoro aperto va nello Storico, sia per l'unione (versione) sia da aprire a mano.
export const park = async ({ dir, crypt, data, sync }) => {
    const next = stamp(sync, data);
    await saveVersion(dir, { ...data, sync: next }, crypt.master);
    await writeEntry(await historyDir(dir), `URBIOS_messo_da_parte_${stampNow()}.json`, await buildText(data, next, crypt));
};

const person = (p) => `${p.id}|${String(p.nome).trim().toLowerCase()}|${String(p.cognome).trim().toLowerCase()}`;
// stesso archivio? Stesso codice, stessa chiave, oppure almeno un paziente in comune
export const sameArchive = (mine, other) => {
    if (other.sameKey || (mine.sync.id && mine.sync.id === other.sync.id)) return true;
    const ours = new Set((mine.data.pazienti || []).map(person));
    return !other.data.pazienti.length || (other.data.pazienti || []).some((p) => ours.has(person(p)));
};

// Un archivio con la password non si fida di un file in chiaro: potrebbe averlo messo lì chiunque.
// Vale solo se porta il codice dell'archivio, che sta dentro i dati cifrati e da fuori non si vede.
const fidato = (mine, other, inChiaro, crypt) => (crypt.master && inChiaro ? !!mine.sync.id && mine.sync.id === other.sync.id : sameArchive(mine, other));

// versione dello Storico, se è nostra
const versione = async (dir, v, crypt, mine) => {
    const raw = await readVersion(dir, v, crypt.master);
    const s = raw && clean(raw, crypt);
    return s && fidato(mine, s, !v.encrypted, crypt) ? s : null;
};

// Le chiavi arrivate con un file sono intere? (un dispositivo fermo alla 1.0.7 cambia password senza rifare l'impronta: lì si guarda solo la forma)
const chiaviIntere = async ({ keys, sync }) => {
    try {
        controllaChiavi(keys, 'pwd');
        controllaChiavi(keys, 'rec');
        return sync.chiavi?.rev !== (sync.keysRev || 0) || sync.chiavi.impronta === (await impronta(keys));
    } catch {
        return false;
    }
};

const fileNames = async (dir) => {
    const out = [];
    for await (const [name, h] of dir.entries()) if (h.kind === 'file' && /\.json$/i.test(name) && name !== MAIN && name !== BACKUP && !SKIP.test(name) && !name.startsWith('.')) out.push(name);
    return out.sort();
};

const fileOf = async (dir, name) => {
    try {
        return await (await dir.getFileHandle(name)).getFile();
    } catch (e) {
        if (e && e.name === 'NotFoundError') return null;
        throw e;
    }
};

// Che cosa c'è di nuovo? `mtime` = data dell'archivio che conosciamo.
export const collect = async ({ dir, crypt, data, sync, mtime }) => {
    const mine = { data, sync };
    const main = [];
    const extras = [];
    const foreign = [];

    // l'archivio stesso, se è cambiato da quando l'abbiamo letto
    const file = await fileOf(dir, MAIN);
    if (!file && mtime != null) throw fail('MANCA');
    if (file && file.lastModified !== mtime) {
        const s = await readSource(await file.text(), crypt); // se non si legge ci si ferma: mai sovrascrivere alla cieca
        if (!fidato(mine, s, !s.keys, crypt)) throw fail('ALTRO_ARCHIVIO');
        main.push({ kind: 'main', key: 'main', name: MAIN, ...s });
    }

    // altri archivi salvati nella cartella (iPhone, copie in conflitto di iCloud)
    for (const name of await fileNames(dir)) {
        const extra = await fileOf(dir, name);
        if (!extra) continue;
        const text = await extra.text();
        try {
            const s = await readSource(text, crypt);
            if (!fidato(mine, s, !s.keys, crypt)) foreign.push(name);
            else extras.push({ kind: 'extra', key: name, name, text, ...s });
        } catch {
            foreign.push(name); // non nostro, o ancora in arrivo da iCloud: resta dov'è
        }
    }

    // versioni nostre che nessuno di quelli sopra contiene: qualcuno le ha coperte (es. l'iPhone ha sostituito il file)
    const chain = new Set([sync, ...[...main, ...extras].map((s) => s.sync)].flatMap((s) => s.chain || []));
    const lost = [];
    const antenate = [];
    for (const v of daUnire(await listVersions(dir), sync.chain).reverse()) { // dalla più recente: contiene già le precedenti
        if (chain.has(v.rev)) continue;
        const s = await versione(dir, v, crypt, mine);
        if (!s) continue;
        // fino alla 1.0.8 la catena perdeva le più vecchie: una versione senza niente in comune è una di quelle, già unita
        if ((sync.chain || []).length >= MAX && !(s.sync.chain || []).some((r) => chain.has(r))) { antenate.unshift(v.rev); continue; }
        lost.push({ kind: 'version', key: v.rev, name: 'una versione sovrascritta', ...s });
        (s.sync.chain || []).forEach((r) => chain.add(r));
    }
    return { sources: [...main, ...lost, ...extras], foreign, mainMtime: file ? file.lastModified : null, sync: antenate.length ? { ...sync, chain: union(antenate, sync.chain) } : sync };
};

// Unisce (senza scrivere)
export const mergeSources = async ({ dir, crypt, data, sync, sources }) => {
    const byRev = new Map((await listVersions(dir)).map((v) => [v.rev, v]));
    const out = { data, chain: sync.chain || [], id: sync.id, keysRev: sync.keysRev || 0, keyBlock: crypt.keyBlock, conflicts: [], removals: [], recovered: [], additions: [], kept: [] };
    const deleted = new Map();
    for (const source of sources) {
        // l'antenato comune più recente di cui abbiamo ancora il contenuto; se manca, non si cancella nulla
        let base;
        for (const rev of [...(source.sync.chain || [])].reverse()) {
            if (!out.chain.includes(rev)) continue;
            const v = byRev.get(rev);
            const nostra = v && (await versione(dir, v, crypt, { data, sync }));
            const other = !nostra && sources.find((s) => s !== source && head(s.sync) === rev);
            base = nostra ? nostra.data : other ? other.data : undefined;
            if (base) break;
        }
        const r = merge3(base, out.data, source.data, source.key, deleted);
        out.data = r.data;
        out.chain = union(out.chain, source.sync.chain);
        out.id = out.id || source.sync.id;
        const intere = !source.keys || (await chiaviIntere(source));
        if (!intere) out.chiaviRotte = true; // si tengono le nostre: la chiave dei dati è la stessa
        else if (source.keys && (source.sync.keysRev || 0) > out.keysRev) {
            out.keysRev = source.sync.keysRev; // password cambiata sull'altro dispositivo
            out.keyBlock = source.keys;
        }
        out.conflicts.push(...r.conflicts);
        out.removals.push(...r.removals);
        out.kept.push(...r.kept);
        out.recovered.push(...r.recovered);
        out.additions.push(...r.additions);
    }
    out.changed = !equal(out.data, data);
    out.warnings = out.changed ? warnings(out.data) : [];
    return out;
};

// si toglie dalla cartella solo se la copia nello Storico è identica e nel frattempo il file non è cambiato
export const moveToHistory = async (dir, files, prefix) => {
    const history = await historyDir(dir);
    for (const f of files) {
        const kept = `${prefix}_${f.name}`;
        await writeEntry(history, kept, f.text);
        if ((await readEntry(history, kept)) === f.text && (await readEntry(dir, f.name)) === f.text) await dir.removeEntry(f.name);
    }
};

// Scrive il risultato. Prima mette al sicuro tutte le parti; i file arrivati si spostano nello Storico.
export const commit = async ({ dir, crypt, data, sync, collected, merged }) => {
    const { sources, mainMtime } = collected;
    const history = await historyDir(dir);
    const when = stampNow();
    for (const s of sources) if (head(s.sync)) await saveVersion(dir, { ...s.data, sync: s.sync }, crypt.master);

    // l'archivio contiene già tutto (es. salvato da un altro Mac): si adotta senza riscriverlo
    // (se la password è stata cambiata qui, il file ha ancora le chiavi di prima: allora si riscrive)
    const [only] = sources;
    if (!merged.chiaviRotte && sources.length === 1 && only.kind === 'main' && merged.keysRev === (only.sync.keysRev || 0) && head(only.sync) && equal(merged.data, only.data)) {
        const chain = union((sync.chain || []).filter((r) => !only.sync.chain.includes(r)), only.sync.chain);
        return { mtime: mainMtime, sync: { ...only.sync, chain, keysRev: merged.keysRev }, keyBlock: merged.keyBlock };
    }
    const crypto2 = { master: crypt.master, keyBlock: merged.keyBlock };

    const onDisk = await readEntry(dir, MAIN);
    if (onDisk !== null) await writeEntry(history, `prima_di_unire_${when}.json`, onDisk);
    const open = stamp(sync, data);
    await writeEntry(history, `prima_di_unire_${when}_aperto.json`, await buildText(data, open, crypt));
    await saveVersion(dir, { ...data, sync: open }, crypt.master);

    const next = accorcia(stamp({ id: merged.id, chain: union(merged.chain, open.chain), keysRev: merged.keysRev }, merged.data), await listVersions(dir));
    await saveVersion(dir, { ...merged.data, sync: next }, crypt.master);
    const mtime = await writeFolder(dir, await buildText(merged.data, next, crypto2), mainMtime);

    await moveToHistory(dir, sources.filter((x) => x.kind === 'extra'), `importato_${when}`);
    if (crypt.master) await protect(dir, crypt.master, merged.keyBlock); // nessuna copia in chiaro di un archivio cifrato
    await prune(dir, next.chain).catch((e) => console.error('Storico non sfoltito', e));
    return { mtime, sync: next, keyBlock: merged.keyBlock };
};
