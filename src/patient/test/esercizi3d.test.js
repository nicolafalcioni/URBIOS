// Esercizi in 3D e sottomuscoli: ogni nome ha i suoi file, le sue parole e i suoi muscoli. Se qui si rompe qualcosa, nell'app mancherebbe un pezzo senza dirlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ELENCO, ERRORI, MUSCOLI } from '../../esercizi3d/elenco.js';
import { NOMI } from '../../esercizi3d/nomi.js';
import { fotoDi } from '../../esercizi3d/percorsi.js';
import { INDICE } from '../../esercizi3d/indice.js';
import { fileDi } from '../../esercizi3d/dati.js';
import { EXERCISE_CATALOG } from '../../components/patient/training/data/exerciseCatalog.js';
import { RACCOLTA } from '../../components/patient/training/data/raccolta.js';
import { ALTRI, LAVORO, SOTTO } from '../../components/patient/training/data/sottomuscoli.js';
import { ATTREZZI, attrezzoDi } from '../../components/patient/training/data/attrezzi.js';
import { conDettagli, eMobilita, findCatalogEntry, gruppiDi, muscoliDi, sottoDi } from '../../components/patient/training/logic/muscoli.js';
import { trainingToDocument } from '../../connect/documents/trainingDoc.js';
import { summarizeSets } from '../../components/patient/training/logic/trainingModel.js';
import { leggiMuscoli, setsBySotto } from '../ui/muscles.js';
import { zonaDi } from '../ui/corpo.js';
import DATA from '../ui/bodyData.js';

const nomi = EXERCISE_CATALOG.map((e) => e.name), ids = [...new Set([...Object.values(ELENCO), ...Object.keys(NOMI)])], parti = new Set([...Object.values(SOTTO).flat(), ...ALTRI]);

test('ogni movimento ha tutti i suoi file, uomo e donna, e nessun file avanza', () => {
    for (const id of ids) {
        assert.ok(INDICE[id], 'manca nell’indice: ' + id);
        for (const donna of [false, true]) for (const f of fileDi([id], donna)) assert.ok(existsSync(new URL('../../esercizi3d/dati/' + f, import.meta.url)), id + ': ' + f);
    }
    const servono = new Set([...ids.flatMap((id) => [...fileDi([id], false), ...fileDi([id], true)]), ...Object.keys(NOMI).flatMap((id) => fotoDi(id).map((f) => f.split('/').slice(2).join('/')))]), dati = new URL('../../esercizi3d/dati/', import.meta.url);
    const ci = readdirSync(dati, { recursive: true, withFileTypes: true }).filter((x) => x.isFile() && !x.name.startsWith('.')).map((x) => x.parentPath.split('/dati').pop().replace(/^\//, '') + '/' + x.name);
    assert.deepEqual(ci.filter((f) => !servono.has(f)), []);
    assert.deepEqual([...servono].filter((f) => !ci.includes(f)), []);
    assert.deepEqual(Object.keys(INDICE).sort(), ids.sort());
});
test('muscoli ed errori sono tutti in italiano', () => {
    for (const [id, { muscoli, errori }] of Object.entries(INDICE)) {
        assert.ok(muscoli.length, id);
        for (const [m] of muscoli) assert.ok(MUSCOLI[m], id + ': ' + m);
        for (const [, , e] of errori) assert.ok(ERRORI[e], id + ': ' + e);
    }
});
test('i nomi con il 3D sono quelli del catalogo; resta fuori solo l’Ab wheel', () => {
    for (const n of Object.keys(ELENCO)) assert.ok(nomi.includes(n), n);
    assert.deepEqual(nomi.filter((n) => !ELENCO[n]), ['Ab wheel']);
});
test('ogni esercizio del catalogo ha sottomuscoli veri, d’accordo con i suoi gruppi, e un attrezzo', () => {
    assert.deepEqual(Object.keys(LAVORO).sort(), [...nomi].sort());
    for (const e of EXERCISE_CATALOG) {
        const s = sottoDi(e.name), g = gruppiDi(s);
        for (const n of Object.keys(s)) assert.ok(parti.has(n), e.name + ': ' + n);
        assert.deepEqual([...g.p].sort(), [...e.muscles.p].sort(), e.name + ', principali');
        assert.deepEqual([...g.s].sort(), [...(e.muscles.s || [])].sort(), e.name + ', secondari');
        assert.notEqual(attrezzoDi(e.name, e.name), 'Altro', e.name);
    }
});
test('tutta la raccolta si può scegliere: nomi diversi, muscoli veri, attrezzo, e ogni nome trova il suo movimento', () => {
    assert.equal(RACCOLTA.length + new Set(Object.values(ELENCO)).size, 680);
    const visti = new Set();
    for (const e of RACCOLTA) {
        assert.equal(findCatalogEntry(e.name), e, e.name);   // né un doppione né il sinonimo di un altro
        assert.ok(!visti.has(e.name), e.name); visti.add(e.name);
        assert.ok(e.group && e.type, e.name);
        assert.ok(ATTREZZI.includes(attrezzoDi(e.name, e.name)), e.name + ': ' + e.attrezzo);
        const s = sottoDi(e.name);
        assert.ok(Object.values(s).includes(1), e.name + ' non ha un muscolo principale');
        for (const n of Object.keys(s)) assert.ok(parti.has(n), e.name + ': ' + n);
        assert.ok(!ELENCO[e.name], e.name);
    }
});
test('gli allungamenti non contano come serie di lavoro', () => {
    const oggi = new Date(2026, 5, 10).getTime(), h = (n) => ({ [n]: [{ date: '2026-06-10', sets: [{ reps: 10 }] }] });
    assert.ok(eMobilita('Gatto e cammello')); assert.ok(!eMobilita('Squat'));
    assert.deepEqual(setsBySotto(h('Gatto e cammello'), 7, oggi), {});
    assert.equal(setsBySotto(h('Stacco sumo'), 7, oggi)['Grande gluteo'], 1);
});
test('«con» in mezzo al nome non cambia l’esercizio, le altre parole sì', () => {
    assert.equal(findCatalogEntry('Affondi con manubri')?.name, 'Affondi');
    assert.equal(findCatalogEntry('Panca piana con bilanciere')?.name, 'Panca piana bilanciere');
    assert.equal(findCatalogEntry('Squat bulgaro con bilanciere olimpico'), null);
});
const MUTI = ['ankles', 'feet', 'hair', 'hands', 'head', 'knees'];   // parti che nessun esercizio colora
test('ogni pezzo del disegno del corpo ha un sottomuscolo che esiste', () => {
    const muti = new Set();
    let pezzi = 0;
    for (const f of Object.values(DATA)) for (const p of f.parts) p.d.forEach((_, j) => {
        const z = zonaDi(f, p, j);
        if (!z) { muti.add(p.slug); return; }
        pezzi++;
        assert.ok(z.k || ALTRI.includes(z.voci[0]), p.slug); assert.ok(z.voci.length, p.slug);
        for (const n of z.voci) assert.ok(parti.has(n), p.slug + ': ' + n);
    });
    assert.ok(pezzi > 150, 'pezzi con un muscolo: ' + pezzi);
    assert.deepEqual([...muti].sort(), MUTI);
});
test('i muscoli scelti dal professionista valgono nel programma e arrivano sul telefono', () => {
    const db = conDettagli([], { name: 'Pullover al cavo' }, { sotto: { 'Gran dorsale': 1, 'Tricipite capo lungo': .5 }, type: 'Isolamento', attrezzo: 'Cavi' });
    assert.equal(db[0].group, 'Dorso');
    assert.deepEqual(muscoliDi('Pullover al cavo', db), { p: ['Dorso'], s: ['Tricipiti'] });
    const scheda = { titolo: 'A', weeks: [{ id: 'w', title: 'S1', days: [{ id: 'd', title: 'G', exercises: [{ id: 'e', name: 'Pullover al cavo', sets: [{ id: 's', reps: '10' }] }, { id: 'f', name: 'Squat', sets: [{ id: 't', reps: '10' }] }] }] }] };
    const doc = trainingToDocument({ scheda, summarizeSets, muscoliDi: (n) => (n === 'Squat' ? null : sottoDi(n, db)) }), es = (doc.body || doc).settimane[0].giorni[0].esercizi;
    assert.deepEqual(leggiMuscoli(es[0].muscoli), { 'Gran dorsale': 1, 'Tricipite capo lungo': .5 });
    assert.equal('muscoli' in es[1], false);
    assert.equal('sotto' in conDettagli(db, { name: 'Pullover al cavo' }, { sotto: null, type: 'x' })[0], false);
});
test('le licenze sono intere', () => {
    for (const f of ['esercizi3d-MIT.txt', 'gym3d-MIT.txt']) assert.match(readFileSync(new URL('../../esercizi3d/licenze/' + f, import.meta.url), 'utf8'), /Permission is hereby granted[\s\S]*WITHOUT WARRANTY/);
});
