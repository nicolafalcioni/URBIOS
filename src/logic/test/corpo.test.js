// node --test src/logic/test/corpo.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { percentile, percentilePhaAtleti, valoreA } from '../crescita.js';
import { graficiCorpo, percentiliSvg, storiaCorpo } from '../corpoGrafici.js';
import { somatotipoBia } from '../somatotipoBia.js';
import { categoriaSomatotipo, computeSomatotype, somatotipoDi } from '../../views/analisi/logic/somatotype.js';

const vicino = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} non è ${b}`);
const pliche = { dm_omero: 7, dm_femore: 9.4, circ_braccio: 33.5, circ_polpaccio: 38, pl_tricipite: 11, pl_sottoscap: 14, pl_sovrailiaca: 15, pl_polpaccio: 9 };
const visita = { peso: 84.6, altezza: 180, biva_rz: 505, biva_xc: 62, ...pliche };

test('percentili OMS: tornano con le tabelle pubblicate', () => {
    vicino(valoreA('bmi', 'M', 120, 0), 16.4433, 0.01);
    vicino(valoreA('altezza', 'F', 228, 0), 163.1548, 0.001);
    ['altezza', 'peso', 'bmi'].forEach((k) => ['M', 'F'].forEach((s) => [0, 7, 23, 60, 91, 120].forEach((m) => [-1.88079, 0, 1.03643].forEach((z) => vicino(percentile(k, s, m, valoreA(k, s, m, z)), { '-1.88079': 3, 0: 50, 1.03643: 85 }[z], 0.05)))));
    assert.equal(percentile('peso', 'M', 130, 30), null);
    assert.equal(percentile('altezza', 'M', 400, 180), null);
});

test('a 24 mesi si passa dalla lunghezza da distesi alla statura in piedi', () => {
    // mediane OMS 2006 all'ultimo giorno da distesi (730) e al primo in piedi (731)
    [['M', 87.8018, 87.1303], ['F', 86.4008, 85.7299]].forEach(([s, disteso, inPiedi]) => {
        vicino(valoreA('altezza', s, 23.99, 0), disteso, 1e-3);
        vicino(valoreA('altezza', s, 24, 0), inPiedi, 1e-3);
        assert.ok(valoreA('altezza', s, 23, 0) < valoreA('altezza', s, 23.9, 0), 'prima dei 24 mesi la curva sale');
    });
    vicino(valoreA('altezza', 'M', 23, 0), 86.94, 0.1); // giorno 700
});

test('percentili adulti: BMI in crescita con il valore, niente oltre gli 82 anni', () => {
    assert.ok(percentile('bmi', 'M', 456, 22) < percentile('bmi', 'M', 456, 26));
    vicino(percentile('bmi', 'M', 456, 26), 50, 8);
    // lo studio comprende le persone fino a 81 anni compiuti: 82 è già fuori
    assert.ok(percentile('bmi', 'F', 82 * 12 - 0.1, 26) > 0);
    [82 * 12, 83 * 12].forEach((m) => assert.equal(percentile('bmi', 'F', m, 26), null));
    const svg = percentiliSvg('bmi', 'M', [{ mesi: 81.9 * 12, v: 27 }]);
    assert.ok(!/NaN|>0</.test(svg), 'la curva si disegna fino al limite, senza cadere a zero');
    [[5, 6.3], [50, 7.6], [95, 9.0], [15, 6.8], [85, 8.5]].forEach(([p, v]) => vicino(percentilePhaAtleti('M', v), p, 2));
});

test('somatotipo da BIA: coefficienti di Bertuccioli e Sisti, ectomorfia di Heath-Carter', () => {
    const b = { rz: 494, stime: { tbwPct: 50 } };
    const F = somatotipoBia({ peso: 67.35, altezza: 162.2 }, b, { sesso: 'F', eta: 40 });
    vicino(F.meso, 5.6, 0.2); // la media misurata nell'articolo, con i valori medi delle donne
    vicino(F.endo, 4.8, 0.5);
    // conti a mano sulle equazioni stampate nell'articolo (BMI 25,6 e 25)
    vicino(F.endo, 4.313 - 2.86 + 0.145 * 25.6001, 0.001);
    vicino(F.meso, 8.91 - 9.55358 - 1.9513 + 0.317 * 25.6001, 0.001);
    const M = somatotipoBia({ peso: 81, altezza: 180 }, { rz: 500, stime: { tbwPct: 60 } }, { sesso: 'M', eta: 30 });
    vicino(M.endo, 10.44 - 5.346 - 4.098 + 3.75, 0.001);
    vicino(M.meso, 11.81 - 9.432 - 3.625 + 5.75, 0.001);
    assert.equal(F.avviso, '');
    assert.match(M.avviso, /endomorfia più alta/);
    assert.equal(somatotipoBia({ peso: 67.35, altezza: 162.2 }, { ...b, sport: true }, { sesso: 'F', eta: 40 }).avviso, 'Lo studio non comprendeva atleti agonisti.');
    assert.equal(somatotipoBia(visita, b, { sesso: 'F', eta: 15 }), null);
    assert.equal(somatotipoBia(visita, { stime: null }, { sesso: 'M', eta: 30 }), null);
});

test('categorie, e valori sempre calcolati', () => {
    [[[4, 4.5, 4], 'Centrale'], [[2, 5, 2.3], 'Mesomorfo bilanciato'], [[3.9, 4.6, 1.4], 'Mesomorfo endomorfico'], [[1.5, 5, 3], 'Mesomorfo ectomorfico'], [[5, 5.3, 1], 'Mesomorfo-endomorfo'], [[6, 3, 1], 'Endomorfo mesomorfico'], [[1.5, 2.8, 5], 'Ectomorfo mesomorfico'], [[2, 2.3, 5], 'Ectomorfo bilanciato']]
        .forEach(([[endo, meso, ecto], c]) => assert.equal(categoriaSomatotipo({ endo, meso, ecto }), c));
    const a = { endo: 9, meso: 1, ecto: 1 };
    assert.equal(somatotipoDi({ ...visita, somatotipo_valori: a }).endo, computeSomatotype(visita).endo);
    assert.equal(somatotipoDi({ peso: 80, somatotipo_valori: a }).endo, 9); // visita vecchia senza misure
});

test('disegni del corpo: quelli giusti a ogni età, mai numeri rotti', () => {
    const k = (v, p) => { const g = graficiCorpo(storiaCorpo(p, v, null, '2026-10-06'), p); g.forEach((x) => assert.doesNotMatch(x.svg + JSON.stringify(x.voci), /NaN|undefined|Infinity|null°/)); return g.map((x) => x.k); };
    const storia = { visite: [{ id: 1, data: '2026-02-10', peso: 94, dettagli: visita }, { id: 2, data: '2027-01-01', peso: 1, dettagli: {} }] };
    assert.deepEqual(k(visita, { ...storia, sesso: 'M', dataNascita: '1988-05-17' }), ['somato', 'somatobia', 'hattori', 'oms-bmi']);
    assert.deepEqual(k({ peso: 33, altezza: 138 }, { sesso: 'F', dataNascita: '2017-10-01' }), ['oms-altezza', 'oms-peso', 'oms-bmi']);
    assert.deepEqual(k({ peso: 9, altezza: 72 }, { sesso: 'F', dataNascita: '2026-01-01' }), ['oms-altezza', 'oms-peso', 'oms-bmi']);
    assert.deepEqual(k({}, {}), []);
    [[30, 150], [300, 150], [84, 0]].forEach(([peso, altezza]) => k({ ...visita, peso, altezza }, { sesso: 'M', dataNascita: '1960-01-01' }));
});

test('misure negative: valgono come mancanti, non entrano nel somatotipo', () => {
    ['peso', 'altezza', 'pl_tricipite', 'pl_polpaccio', 'dm_omero', 'circ_braccio'].forEach((k) => {
        const s = computeSomatotype({ ...visita, [k]: -Math.abs(visita[k]) });
        const tocca = { peso: ['ecto'], altezza: ['endo', 'meso', 'ecto'], pl_tricipite: ['endo', 'meso'], pl_polpaccio: ['meso'], dm_omero: ['meso'], circ_braccio: ['meso'] }[k];
        ['endo', 'meso', 'ecto'].forEach((c) => assert.equal(s[c] === null, tocca.includes(c), `${k} ${c}`));
    });
});
