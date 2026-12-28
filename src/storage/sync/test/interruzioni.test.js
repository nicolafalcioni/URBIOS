// Il computer si spegne mentre URBIOS scrive: si interrompe ogni singola scrittura (prima, a metà, subito dopo),
// poi si riapre come fa il programma. Ciò che era già salvato c'è sempre; ciò che era in corso torna dalla copia di lavoro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save, collect, mergeSources, commit, readSource, buildText } from '../engine.js';
import { historyDir, protect } from '../history.js';
import { stamp } from '../lineage.js';
import { MAIN, readFolder } from '../../folder.js';
import { createVault } from '../../cryptoVault.js';
import { normalizeDb } from '../../schema.js';

const copy = (x) => structuredClone(x);
const P = (db, id) => db.pazienti.find((p) => p.id === id);
const inizio = () => normalizeDb({
    pazienti: [{ id: '1', nome: 'Anna', cognome: 'Rossi', note: '', visite: [{ id: 10, data: '2026-01-10', peso: 60 }] }, { id: '2', nome: 'Bruno', cognome: 'Rossi', note: '', visite: [] }],
    agenda: [{ id: 'a1', pid: '1', titolo: 'Controllo' }],
});

const SPENTO = 'SPENTO';
// alla scrittura numero `quale` si spegne tutto; da lì in poi non risponde più niente, finché non si riaccende
const corrente = async (dir, quale = Infinity, come = 'prima') => {
    const st = { n: 0, spento: false };
    const cartelle = [dir, await historyDir(dir)];
    const veri = cartelle.map(({ files }) => ({ files, set: Map.prototype.set.bind(files), del: Map.prototype.delete.bind(files) }));
    const passo = (fa, meta) => {
        if (st.spento) throw new Error(SPENTO);
        if (++st.n !== quale) return fa();
        st.spento = true;
        if (come === 'dopo') fa();
        if (come === 'meta') meta();
        throw new Error(SPENTO);
    };
    for (const v of veri) {
        v.files.set = (k, f) => passo(() => v.set(k, f), () => v.set(k, { ...f, text: f.text.slice(0, f.text.length >> 1) }));
        v.files.delete = (k) => passo(() => v.del(k), () => {});
    }
    st.riaccendi = () => veri.forEach(({ files }) => { delete files.set; delete files.delete; });
    return st;
};

const salva = async (m) => Object.assign(m, await save(m));
const unisci = async (m) => {
    const collected = await collect(m);
    if (!collected.sources.length) return m;
    const merged = await mergeSources({ ...m, sources: collected.sources });
    const done = await commit({ ...m, collected, merged });
    return Object.assign(m, { data: merged.data, sync: done.sync, mtime: done.mtime });
};
// come `openFromFolder`: l'archivio, o la riserva se è rovinato; poi si guarda che cosa c'è nella cartella e si salva
const riapri = async (dir, crypt) => {
    const f = await readFolder(dir);
    const s = await readSource(f.testo, crypt).catch(() => readSource(f.riserva, crypt));
    return salva(await unisci({ dir, crypt, data: s.data, sync: s.sync, mtime: f.mtime }));
};

const chiavi = async () => { const { master, keyBlock } = await createVault('prova'); return { master, keyBlock }; };

// prepara → { m, lavoro } ; azione(m) = ciò che viene interrotto ; dopo(db, conCopia) = che cosa ci deve essere
const ovunque = async (prepara, azione, dopo) => {
    const prova = async (quale, come) => {
        const m = await prepara();
        const st = await corrente(m.dir, quale, come);
        const copiaDiLavoro = { ...m, data: copy(m.data), sync: copy(m.sync) };
        await azione(m).catch((e) => { if (!st.spento) throw e; });
        st.riaccendi();
        return { m, st, copiaDiLavoro };
    };
    const totale = (await prova()).st.n;
    assert.ok(totale > 2);
    for (let k = 1; k <= totale; k++) for (const come of ['prima', 'meta', 'dopo']) for (const conCopia of [false, true]) {
        const { m, copiaDiLavoro } = await prova(k, come);
        const dove = `scrittura ${k}/${totale}, ${come}, ${conCopia ? 'copia di lavoro' : 'solo cartella'}`;
        try {
            // con la copia di lavoro l'archivio può essere rovinato: in quel caso il programma lo segnala e si apre dalla cartella
            let r = conCopia ? await unisci(copiaDiLavoro).then(salva).catch((e) => { if (e.code !== 'ILLEGGIBILE') throw e; return null; }) : null;
            r ||= await riapri(m.dir, m.crypt);
            dopo(r.data, conCopia);
            const f = await readFolder(m.dir);
            for (const t of [f.testo, f.riserva]) assert.deepEqual((await readSource(t, m.crypt)).data, r.data);
            const prima = copy(r.data);
            assert.deepEqual((await riapri(m.dir, m.crypt)).data, prima, 'riaprendo ancora non cambia più niente');
        } catch (e) {
            e.message = `${dove}: ${e.message}`;
            throw e;
        }
    }
    return totale;
};

const crypt = await chiavi();
const aperto = async () => {
    const dir = fakeDir();
    const m = await salva({ dir, crypt, data: inizio(), sync: {}, mtime: null });
    m.data = copy(m.data); P(m.data, '1').note = 'già salvata';
    await salva(m);
    m.data = copy(m.data); P(m.data, '2').note = 'in corso';
    return m;
};
const salvato = (db) => {
    assert.equal(P(db, '1').note, 'già salvata');
    assert.equal(db.pazienti.length, 2);
    assert.equal(P(db, '1').visite[0].peso, 60);
    assert.deepEqual(db.agenda, inizio().agenda);
};

test('spegnimento durante un salvataggio', async () => {
    await ovunque(aperto, salva, (db, conCopia) => {
        salvato(db);
        const nota = P(db, '2').note;
        assert.ok(nota === 'in corso' || (!conCopia && nota === ''), `nota: «${nota}»`);
    });
});

test('spegnimento durante l’unione con l’iPhone', async () => {
    const prepara = async () => {
        const m = await aperto();
        const s = await readSource(m.dir.read(MAIN), crypt);
        const tel = copy(s.data); P(tel, '1').visite.push({ id: 11, data: '2026-02-10', peso: 58 });
        m.dir.put('URBIOS_iPhone_2026-02-10.json', await buildText(tel, stamp(s.sync, tel), crypt));
        return m;
    };
    await ovunque(prepara, unisci, (db, conCopia) => {
        assert.equal(P(db, '1').note, 'già salvata');
        assert.deepEqual(P(db, '1').visite.map((v) => v.peso).sort(), [58, 60]);
        const nota = P(db, '2').note;
        assert.ok(nota === 'in corso' || (!conCopia && nota === ''), `nota: «${nota}»`);
    });
});

test('spegnimento mentre si mette la password', async () => {
    const prepara = async () => {
        const dir = fakeDir();
        const m = await salva({ dir, crypt: { master: null, keyBlock: null }, data: inizio(), sync: {}, mtime: null });
        m.data = copy(m.data); P(m.data, '1').note = 'già salvata';
        await salva(m);
        return Object.assign(m, { crypt });
    };
    const cifra = async (m) => { await salva(m); await protect(m.dir, crypt.master, crypt.keyBlock); };
    await ovunque(prepara, cifra, salvato);
});
