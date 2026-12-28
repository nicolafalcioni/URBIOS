// node --test src/logic/test/biva.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stimaBiva, gruppiBiva, leggiVettore, notaBiva, phaAtteso, popolazioneDi } from '../biva.js';
import { graficiBiva, colonneSvg, vettoreSvg } from '../bivaGrafici.js';
import { POPULATIONS } from '../db_defaults.js';

const uomo = { peso: '75', altezza: '178', biva_rz: '480', biva_xc: '55' };
const donna = { peso: 60, altezza: 165, biva_rz: 580, biva_xc: 55 };
const vicino = (a, b, t = 0.05) => assert.ok(Math.abs(a - b) <= t, `${a} non è ${b}`);

test('adulti: i conti fatti a mano sulle equazioni pubblicate', () => {
    const u = stimaBiva(uomo, { sesso: 'M', eta: 35 }).stime; // H²/R = 66,008
    vicino(u.tbw, 1.2 + 29.704 + 13.5);
    vicino(u.ffm, -10.68 + 42.905 + 19.5 + 9.6);
    vicino(u.ecw, 1.03 + 12.476 + 3.9 - 0.115);
    vicino(u.smm, 26.469 + 3.825 - 2.485 + 5.102);
    vicino(u.asmm, -4.211 + 17.624 + 7.125 + 1.909 - 0.42 + 3.19);
    vicino(u.bcm, (u.tbw - u.ecw) / 0.7);
    const f = stimaBiva(donna, { sesso: 'F', eta: 35 }).stime; // H²/R = 46,940
    vicino(f.tbw, 3.75 + 21.123 + 6.6);
    vicino(f.ffm, -9.53 + 32.389 + 10.2 + 11.6);
    vicino(f.smm, 18.823 - 2.485 + 5.102, 0.01); // nella donna il termine del sesso (3,825) è zero
});
test('le parti tornano: acqua, massa magra e grassa, valori plausibili', () => {
    for (const [d, sesso] of [[uomo, 'M'], [donna, 'F']]) for (const eta of [20, 45, 70]) for (const biva_sport of ['', '1']) {
        const s = stimaBiva({ ...d, biva_sport }, { sesso, eta }).stime;
        vicino(s.ecw + s.icw, s.tbw, 1e-9);
        vicino(s.ffm + s.fm, Number(d.peso), 1e-9);
        vicino(s.bcm + s.ecm, s.ffm, 1e-9);
        assert.ok(s.tbw / s.ffm > 0.66 && s.tbw / s.ffm < 0.78, `idratazione ${s.tbw / s.ffm}`);
        assert.ok(s.ecwPct > 36 && s.ecwPct < 50, `extracellulare ${s.ecwPct}`);
        assert.ok(s.asmm < s.smm && s.smm < s.ffm);
    }
});
test('virgola italiana, dati mancanti, bambini, sesso ignoto, numeri impossibili', () => {
    vicino(stimaBiva({ ...uomo, peso: '75,0', biva_xc: '55,0' }, { sesso: 'M', eta: 35 }).stime.tbw, 44.4);
    assert.equal(stimaBiva({ peso: 75 }, { sesso: 'M', eta: 35 }), null);
    assert.match(stimaBiva({ ...uomo, peso: '' }, { sesso: 'M', eta: 35 }).manca, /peso e altezza/);
    assert.match(stimaBiva(uomo, { sesso: '', eta: 35 }).manca, /sesso/);
    assert.match(stimaBiva(uomo, { sesso: 'M', eta: 9 }).manca, /12 anni/);
    assert.match(stimaBiva(uomo, { sesso: 'M', eta: null }).manca, /nascita/);
    assert.match(stimaBiva({ ...uomo, biva_rz: 150 }, { sesso: 'M', eta: 35 }).manca, /non tornano/);
    assert.equal(stimaBiva(uomo, { sesso: 'M', eta: 15 }).stime.bcm, undefined);
    for (const g of gruppiBiva(stimaBiva(uomo, { sesso: 'M', eta: 15 }))) for (const r of g.righe) assert.doesNotMatch(`${r.v}${r.nota}`, /NaN|undefined/);
});
test('vettore: corto = più liquidi, in alto a sinistra = più cellule', () => {
    const p = POPULATIONS[0];
    assert.equal(leggiVettore(p.mx, p.my, p).fascia, 50);
    assert.equal(leggiVettore(p.mx - 2 * p.sx, p.my - 2 * p.sy, p).liquidi, 'più della media');
    assert.equal(leggiVettore(p.mx + 2 * p.sx, p.my + 2 * p.sy, p).liquidi, 'meno della media');
    assert.equal(leggiVettore(p.mx - 1.5 * p.sx, p.my + 1.5 * p.sy, p).cellule, 'più della media');
});
test('popolazione di confronto: sesso, sport ed età, scritta accanto alla posizione', () => {
    [['M', 30, 0, 1], ['F', 30, 0, 2], ['M', 64, 0, 1], ['F', 64, 0, 2], ['M', 65, 0, 6], ['F', 65, 0, 8], ['F', 90, 0, 8], ['M', 30, 1, 5], ['F', 30, 1, 7]].forEach(([s, eta, sport, id]) => assert.equal(popolazioneDi(s, eta, !!sport), id, `${s} ${eta} ${sport}`));
    const nota = (d, sesso, eta) => gruppiBiva(stimaBiva(d, { sesso, eta })).at(-1).righe.find((r) => r.k === 'pos').nota;
    assert.equal(nota({ ...donna, biva_sport: '1' }, 'F', 25), 'confronto con donne sportive');
    assert.equal(nota(donna, 'F', 88), 'confronto con donne da 65 anni');
    // l'angolo di fase al centro di ogni ellisse deve essere quello di persone vere (prima gli sportivi erano a 9,8°)
    for (const p of POPULATIONS) { const a = (Math.atan2(p.my, p.mx) * 180) / Math.PI; assert.ok(a > 4.5 && a < 8, `${p.desc}: ${a}`); }
});
test('resistenza e reattanza scambiate, peso o altezza negativi: nessuna stima', () => {
    const b = stimaBiva({ ...uomo, biva_rz: 55, biva_xc: 480 }, { sesso: 'M', eta: 35 });
    assert.match(b.manca, /scambiate/);
    assert.equal(b.vettore, null);
    for (const d of [{ peso: -75 }, { altezza: -178 }, { peso: -75, altezza: -178 }]) {
        const x = stimaBiva({ ...uomo, ...d }, { sesso: 'M', eta: 35 });
        assert.equal(x.stime, null);
        assert.match(x.manca, /peso e altezza/);
    }
    assert.equal(stimaBiva({ ...uomo, altezza: -178 }, { sesso: 'M', eta: 35 }).vettore, null);
});
test('disegni: completi per gli adulti, mai numeri rotti', () => {
    const casi = [[uomo, 'M', 35, 6], [donna, 'F', 70, 6], [{ ...donna, biva_sport: '1' }, 'F', 25, 6], [uomo, 'M', 15, 2], [{ ...uomo, peso: '' }, 'M', 35, 2]];
    for (const [d, sesso, eta, quanti] of casi) {
        const b = stimaBiva(d, { sesso, eta });
        const g = graficiBiva(b);
        assert.equal(g.length, quanti);
        assert.doesNotMatch(JSON.stringify(g) + vettoreSvg([b, b], b.pop), /NaN|undefined|Infinity/);
    }
    assert.deepEqual(graficiBiva(null), []);
    const s = stimaBiva(uomo, { sesso: 'M', eta: 35 }).stime;
    assert.equal((colonneSvg([{ nome: 'a', s }, { nome: 'b', s }]).match(/<rect/g) || []).length, 6);
});
test('età fuori da quella dello studio: il numero resta, ma è scritto accanto', () => {
    const note = (eta, sport = '') => {
        const b = stimaBiva({ ...uomo, biva_sport: sport }, { sesso: 'M', eta });
        const righe = Object.fromEntries(gruppiBiva(b).flatMap((g) => g.righe).map((r) => [r.k, r]));
        assert.equal(/studiata a/.test(notaBiva(b)), Object.keys(b.fuori).length > 0);
        Object.values(righe).forEach((r) => assert.ok(r.v));
        return ['tbw', 'ffm', 'fm', 'ecw', 'icw', 'bcm', 'smm', 'asmm'].filter((k) => /studiata a/.test(righe[k]?.nota || ''));
    };
    const casi = [[12, []], [17, []], [18, ['ecw', 'icw', 'bcm', 'asmm']], [19, ['ecw', 'icw', 'bcm', 'asmm']], [20, ['asmm']], [21, ['asmm']], [22, []], [59, []], [60, []], [73, []], [74, ['ecw', 'icw', 'bcm']], [85, ['ecw', 'icw', 'bcm']], [86, ['ecw', 'icw', 'bcm', 'asmm']], [87, ['ecw', 'icw', 'bcm', 'smm', 'asmm']], [94, ['ecw', 'icw', 'bcm', 'smm', 'asmm']], [95, ['tbw', 'ffm', 'fm', 'ecw', 'icw', 'bcm', 'smm', 'asmm']]];
    casi.forEach(([eta, attese]) => assert.deepEqual(note(eta), attese, `${eta} anni`));
    assert.deepEqual(note(19, '1'), ['asmm']);
    assert.equal(stimaBiva(uomo, { sesso: 'M', eta: 80 }).fuori.ecw, '20-73');
});

// Sergi 2015: 296 persone da 60 a 85 anni (tabella 1). A 60 anni compiuti si è già nel campione.
test('muscolo di braccia e gambe: Kyle fino a 59 anni, Sergi da 60', () => {
    const d = { peso: 75, altezza: 175, biva_rz: 480, biva_xc: 55 }, RI = 175 ** 2 / 480;
    const kyle = (eta) => -4.211 + 0.267 * RI + 0.095 * 75 + 1.909 - 0.012 * eta + 0.058 * 55, sergi = -3.964 + 0.227 * RI + 0.095 * 75 + 1.384 + 0.064 * 55;
    [[59, kyle(59)], [60, sergi], [61, sergi], [85, sergi]].forEach(([eta, atteso]) => {
        const b = stimaBiva(d, { sesso: 'M', eta });
        assert.ok(Math.abs(b.stime.asmm - atteso) < 1e-9, `${eta} anni`);
        assert.equal(b.fuori.asmm, undefined);
    });
    assert.equal(stimaBiva(d, { sesso: 'M', eta: 86 }).fuori.asmm, '60-85');
});

test('angolo di fase atteso: la mediana del decennio giusto, per sesso e per sportivi', () => {
    const attesi = { M: [[18, 7.1], [19, 7.1], [20, 7.3], [29, 7.3], [30, 7.4], [39, 7.4], [40, 7.2], [49, 7.2], [50, 6.9], [59, 6.9], [60, 6.2], [65, 6.2]], F: [[18, 6.2], [20, 6.2], [29, 6.2], [30, 6.3], [39, 6.3], [40, 6.2], [49, 6.2], [50, 5.9], [59, 5.9], [60, 5.8], [65, 5.8]] };
    for (const s of ['M', 'F']) for (const [eta, v] of attesi[s]) assert.equal(phaAtteso(s, eta), v, `${s} ${eta}`);
    assert.equal(phaAtteso('M', 30, true), 7.6);
    assert.equal(phaAtteso('F', 30, true), 6.8);
    for (const eta of [17, 66, null, NaN]) assert.equal(phaAtteso('M', eta), 0); // fuori dalle età studiate
});

test('massa grassa sotto il 2%: nessun numero', () => {
    const prova = (peso) => stimaBiva({ peso, altezza: 160, biva_rz: 500, biva_xc: 60 }, { sesso: 'M', eta: 35 });
    assert.match(prova(45.2).manca, /non tornano/); // darebbe 1,9%
    assert.ok(prova(46).stime.fmPct > 2);
});
