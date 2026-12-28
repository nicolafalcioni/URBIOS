// Mac e iPhone lavorano nello stesso momento sugli stessi pazienti: niente si perde in silenzio e niente finisce alla persona sbagliata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { merge3, equal } from '../merge.js';

const demo = JSON.parse(readFileSync(new URL('../../../../archivio_demo/URBIOS_demo.json', import.meta.url), 'utf8'));
const copia = (x) => structuredClone(x);
const paz = (id, nome, extra = {}) => ({ id, nome, cognome: 'Prova', visite: [], ...extra });
const app = (id, pid) => ({ id, pid, start: '2026-05-01T09:00', titolo: '' });
const nomeDi = (db, a) => db.pazienti.find((p) => p.id === a.pid)?.nome;

test('chi prende un codice nuovo si porta dietro appuntamenti, menù e preferiti', () => {
    const mac = { pazienti: [paz('x', 'Mario')], agenda: [app('a1', 'x')], chef_menus: [{ id: 'm1', patientId: 'x' }], terminale: { preferiti: [] } };
    const tel = { pazienti: [paz('x', 'Luca')], agenda: [app('a2', 'x')], chef_menus: [{ id: 'm2', patientId: 'x' }], terminale: { preferiti: ['x'] } };
    const { data } = merge3({ pazienti: [], agenda: [], chef_menus: [], terminale: { preferiti: [] } }, mac, tel);
    assert.deepEqual(data.agenda.map((a) => [a.id, nomeDi(data, a)]), [['a1', 'Mario'], ['a2', 'Luca']]);
    assert.deepEqual(data.chef_menus.map((m) => [m.id, m.patientId]), [['m1', 'x'], ['m2', 'x-2']]);
    assert.deepEqual(data.terminale.preferiti, ['x-2']);
    // il telefono manda ancora, senza aver ripreso dal Mac: gli appuntamenti di Luca restano di Luca
    const ancora = copia(tel);
    ancora.agenda.push(app('a3', 'x'));
    const r = merge3(tel, data, ancora);
    assert.deepEqual(r.data.agenda.map((a) => [a.id, nomeDi(r.data, a)]).sort(), [['a1', 'Mario'], ['a2', 'Luca'], ['a3', 'Luca']]);
});

test('paziente eliminato di qua, di là un appuntamento nuovo o un dato cambiato: torna tutto intero', () => {
    const base = { pazienti: [paz('1', 'Anna'), paz('2', 'Bruno')], agenda: [app('a1', '1'), app('b1', '2')] };
    const via = { pazienti: [base.pazienti[1]], agenda: [base.agenda[1]] };
    const conApp = { ...copia(base), agenda: [...base.agenda, app('a2', '1')] };
    const conDato = copia(base);
    conDato.pazienti[0].telefono = '333';
    for (const [x, y, attesi] of [[via, conApp, 3], [conApp, via, 3], [via, conDato, 2], [conDato, via, 2]]) {
        const { data } = merge3(base, x, y);
        assert.deepEqual(data.pazienti.map((p) => p.nome).sort(), ['Anna', 'Bruno']);
        assert.equal(data.agenda.length, attesi);
        data.agenda.forEach((a) => assert.ok(nomeDi(data, a)));
    }
    // nessuno l'ha toccato: resta eliminato, con i suoi appuntamenti
    const { data } = merge3(base, via, copia(base));
    assert.deepEqual([data.pazienti.length, data.agenda.length], [1, 1]);
});

test('paziente eliminato di qua, di là il suo menù cambiato o nuovo: torna; il menù ritoccato da chi l’ha eliminato no', () => {
    const menu = (titolo, id = 'm1') => ({ id, patientId: '1', titolo });
    const base = { pazienti: [paz('1', 'Anna'), paz('2', 'Bruno')], chef_menus: [menu('Cena')] };
    const via = { ...base, pazienti: [base.pazienti[1]] };
    for (const menus of [[menu('Cena nuova')], [menu('Cena'), menu('Pranzo', 'm2')]])
        for (const [x, y] of [[via, { ...base, chef_menus: menus }], [{ ...base, chef_menus: menus }, via]]) {
            const { data } = merge3(base, x, y);
            assert.deepEqual(data.pazienti.map((p) => p.nome).sort(), ['Anna', 'Bruno']);
            assert.deepEqual(data.chef_menus, menus);
        }
    const ritoccato = { ...via, chef_menus: [menu('Cena del 3 maggio')] };
    for (const [x, y] of [[ritoccato, base], [base, ritoccato], [via, base]]) assert.deepEqual(merge3(base, x, y).data.pazienti.map((p) => p.nome), ['Bruno']);
});

test('codici ripetuti accanto a un codice che somiglia al numero messo dall’unione: nessuna voce sparisce', () => {
    const db = { agenda: [{ id: 'x#1', v: 'A' }, { id: 'x', v: 'B' }, { id: 'x', v: 'C' }] };
    const { data } = merge3(db, { agenda: [...db.agenda, { id: 'y', v: 'D' }] }, { agenda: [...db.agenda, { id: 'z', v: 'E' }] });
    assert.deepEqual(data.agenda.map((a) => a.v).sort(), ['A', 'B', 'C', 'D', 'E']);
});

// ---- modifiche a caso ----
const conId = (l) => l.length > 0 && l.every((x) => x && typeof x === 'object' && x.id !== undefined);
// archivio → percorso → valore (gli elenchi con codice si seguono per codice, gli altri sono un valore solo)
const piatto = (v, p = '', out = new Map()) => {
    if (Array.isArray(v) && (conId(v) || !v.length)) v.forEach((x) => piatto(x, `${p}/#${x.id}`, out));
    else if (v && typeof v === 'object' && !Array.isArray(v)) Object.entries(v).forEach(([k, x]) => piatto(x, `${p}/${k}`, out));
    else out.set(p, v);
    return out;
};
const inizio = () => {
    const p = copia((demo.data || demo).pazienti[0]);
    const uno = (id, nome) => {
        const q = copia({ ...p, id, nome });
        q.visite.forEach((v) => { v.note = `${nome} ${v.note}`; });
        return q;
    };
    return { pazienti: [uno('1', 'Anna'), uno('2', 'Bruno'), uno('3', 'Carla')], agenda: ['1', '2', '3'].flatMap((id) => [app(`a${id}`, id), app(`b${id}`, id)]), chef_menus: ['1', '2', '3'].map((id) => ({ id: `m${id}`, patientId: id, titolo: `Menù ${id}` })) };
};

const GIRI = Number(process.env.GIRI) || 300;
test(`${GIRI} coppie di modifiche a caso: ogni cambiamento c’è, o è segnalato`, () => {
    let seme = Number(process.env.SEME) || 20261228;
    const caso = (n) => { seme = (seme * 48271) % 2147483647; return seme % n; };
    const base = inizio();
    let n = 0;
    const modifica = (db, chi) => {
        const d = copia(db);
        for (let k = 1 + caso(4); k > 0; k--) {
            const voci = [], elenchi = [];
            (function giro(v) {
                if (Array.isArray(v)) { if (conId(v) && v !== d.pazienti) elenchi.push(v); v.forEach((x) => x && typeof x === 'object' && giro(x)); }
                else Object.entries(v).forEach(([c, x]) => (x && typeof x === 'object' ? giro(x) : !['id', 'pid', 'patientId'].includes(c) && voci.push([v, c])));
            })(d);
            const mossa = caso(10), l = elenchi[caso(elenchi.length)];
            n++;
            if (mossa < 6) { const [v, c] = voci[caso(voci.length)]; v[c] = typeof v[c] === 'number' ? 10000 + n : `${chi}${n}`; }
            else if (mossa < 8) l.push({ ...copia(l[0]), id: `${chi}-${n}` });
            else if (mossa < 9) l.splice(caso(l.length), 1);
            else if (d.pazienti.length > 1) { const [p] = d.pazienti.splice(caso(d.pazienti.length), 1); d.agenda = d.agenda.filter((a) => a.pid !== p.id); }
        }
        return d;
    };
    for (let i = 0; i < GIRI; i++) {
        const m = modifica(base, 'M'), t = modifica(base, 'T');
        const r = merge3(base, m, t);
        const [B, M, T, R] = [base, m, t, r.data].map((x) => piatto(x));
        const dove = (p) => `giro ${i}, ${p}: base ${B.get(p)}, mac ${M.get(p)}, telefono ${T.get(p)}, unito ${R.get(p)}`;
        for (const p of new Set([...B.keys(), ...M.keys(), ...T.keys(), ...R.keys()])) {
            const [b, x, y, o] = [B, M, T, R].map((z) => z.get(p));
            const qui = !equal(x, b), la = !equal(y, b);
            if (!qui && !la) assert.ok(equal(o, b), dove(p));
            else if (x !== undefined && qui && !la) assert.ok(equal(o, x), dove(p)); // cambiato o aggiunto da uno solo: c'è
            else if (y !== undefined && la && !qui) assert.ok(equal(o, y), dove(p));
            else if (x !== undefined && y !== undefined) assert.ok(equal(o, x) || (String(o).includes(x) && String(o).includes(y)), dove(p));
            else assert.ok([x, y, b].some((z) => equal(o, z)), dove(p)); // cancellato da uno: sparito, o tornato intero
            if (x !== undefined && y !== undefined && !equal(x, y) && qui && la) assert.ok(r.conflicts.length, dove(p)); // scelta mai in silenzio
        }
        const ids = r.data.pazienti.map((p) => p.id);
        assert.equal(new Set(ids).size, ids.length);
        r.data.agenda.forEach((a) => assert.ok(ids.includes(a.pid), `giro ${i}: appuntamento ${a.id} senza paziente`));
        // un menù senza paziente c'è solo se il paziente è stato eliminato e di là nessuno aveva toccato quel menù
        const di = (db, id) => db.chef_menus.find((x) => x.id === id);
        r.data.chef_menus.filter((x) => !ids.includes(x.patientId)).forEach((x) => [m, t].forEach((db) => {
            if (db.pazienti.some((p) => p.id === x.patientId)) assert.ok(!di(db, x.id) || equal(di(db, x.id), di(base, x.id)), `giro ${i}: menù ${x.id} senza paziente`);
        }));
        // il telefono riprende dal Mac: i due sono uguali e rifare l'unione non cambia niente
        assert.ok(equal(merge3(t, r.data, t).data, r.data), `giro ${i}: rifare l'unione cambia qualcosa`);
    }
});
