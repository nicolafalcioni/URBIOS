// node --test src/logic/test/referto.test.js   (referti inventati, scritti come fanno laboratori diversi)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { DEFAULT_RANGE_EMATO } from '../db_defaults.js';
import { dataReferto, leggiReferto, nomeNelReferto } from '../referto.js';

const unitaDi = (k) => DEFAULT_RANGE_EMATO[k]?.unit;
const leggi = (t) => Object.fromEntries(leggiReferto(t.trim().split('\n'), unitaDi).map((x) => [x.chiave, x]));
const attesi = (r, v) => Object.entries(v).forEach(([k, n]) => { assert.ok(r[k], `manca ${k}`); assert.equal(r[k].valore, n, k); assert.equal(r[k].sicuro, true, `${k}: ${r[k].nota}`); });

test('referto a colonne: esame, risultato, unità, riferimento', () => {
    const r = leggi(`
Laboratorio Analisi San Marco
Cognome e nome: ROSSI MARIO    Data prelievo: 12/11/2026
EMOCROMO
Globuli bianchi (WBC) 6,45 10^3/µL 4,00 - 10,00
Globuli rossi (RBC) 5,12 10^6/µL 4,50 - 5,90
Emoglobina (HGB) 15,1 g/dL 13,5 - 17,5
Ematocrito (HCT) 44,8 % 41,0 - 53,0
MCV 87,5 fL 80,0 - 96,0
MCH 29,5 pg 27,0 - 33,0
MCHC 33,7 g/dL 32,0 - 36,0
RDW-CV 13,1 % 11,5 - 14,5
Piastrine (PLT) 238 10^3/µL 150 - 400
Neutrofili 55,2 % 3,56 10^3/µL 1,80 - 7,70
Linfociti 32,1 % 2,07 10^3/µL
CHIMICA CLINICA
Glucosio 92 mg/dL 70 - 100
Colesterolo totale 212 * mg/dL < 200
Colesterolo HDL 51 mg/dL > 40
Colesterolo LDL (calcolato) 138 * mg/dL < 115
Rapporto colesterolo totale/HDL 4,2
Trigliceridi 115 mg/dL < 150
Creatinina 0,98 mg/dL 0,70 - 1,20
eGFR (CKD-EPI 2021) 96 mL/min/1.73 m2 > 60
AST (GOT) 24 U/L < 40
ALT (GPT) 31 U/L < 41
Gamma-GT 22 U/L 8 - 61
Emoglobina glicata (HbA1c) 5,4 % 4,0 - 6,0
TSH 2,150 mUI/L 0,270 - 4,200
FT4 1,21 ng/dL 0,93 - 1,70
Ferritina 88 ng/mL 30 - 400
Vitamina D (25-OH) 24,6 ng/mL 30 - 100
Vitamina B12 412 pg/mL 197 - 771
ESAME URINE
Glucosio 0 mg/dL
Emoglobina 0,03 mg/dL
Proteine 5 mg/dL`);
    attesi(r, { wbc: 6.45, rbc: 5.12, emoglobina: 15.1, hct: 44.8, mcv: 87.5, mch: 29.5, mchc: 33.7, rdw_cv: 13.1, piastrine: 238, globuli_bianchi_neutrofili: 55.2, granulociti_neutrofili_assoluti: 3.56, globuli_bianchi_linfociti: 32.1, granulociti_linfociti_assoluti: 2.07,
        bg_glicemia: 92, bl_col_tot: 212, bl_hdl: 51, bl_ldl: 138, bl_trig: 115, br_crea: 0.98, br_egfr: 96, br_ast: 24, br_alt: 31, br_gamma_gt: 22, bg_hba1c: 5.4, br_tsh: 2.15, br_ft4: 1.21, br_ferritina: 88, br_vitamina_d25oh: 24.6, br_vitamina_b12: 412 });
});

test('altre grafie e unità da convertire', () => {
    attesi(leggi(`
S-GLICEMIA 5,2 mmol/L 3,9 - 5,6
P-COLESTEROLO 5,00 mmol/L
PIASTRINE 238.000 /mm3 150.000 - 400.000
LEUCOCITI 6.450 /µL
ERITROCITI 5.120.000 /mmc
EMOGLOBINA 151 g/L
HbA1c 36 mmol/mol
25-OH VITAMINA D 50 nmol/L
PROTEINA C REATTIVA 0,3 mg/dL
SODIO 140 mmol/L
TRIIODOTIRONINA LIBERA (FT3) 3,1 pg/mL
V.E.S. 8 mm/h
INR 1,02`), { bg_glicemia: 93.68, bl_col_tot: 193.4, piastrine: 238, wbc: 6.45, rbc: 5.12, emoglobina: 15.1, bg_hba1c: 5.45, br_vitamina_d25oh: 20.03, br_proteina_c_reattiva: 3, br_sodio: 140, br_ft3: 3.1, br_ves: 8, br_inr: 1.02 });
});

test('quello che non è chiaro non si spunta da solo', () => {
    const r = leggi('Proteina C reattiva < 0,5 mg/L\nFerritina 88\nGlicemia 92 zz/L');
    ['br_proteina_c_reattiva', 'br_ferritina', 'bg_glicemia'].forEach((k) => { assert.equal(r[k].sicuro, false, k); assert.ok(r[k].nota); });
});
test('niente scambi fra esami simili', () => {
    const r = leggi('Colesterolo non-HDL 161 mg/dL\nCreatinina urinaria 120 mg/dL\nBilirubina diretta 0,2 mg/dL\nPSA libero 0,3 ng/mL\nTestosterone libero 12 pg/mL\nMicroalbumina 12 mg/L\nCurva glicemia 120\' 110 mg/dL\nAnti-insulina 3 U/mL\nCalcio ionizzato 1,2 mmol/L');
    assert.deepEqual(Object.keys(r), []);
});
test('il riferimento da solo non è un risultato', () => assert.deepEqual(leggi('Glucosio 70 - 100 mg/dL'), {}));
test('nome e data', () => {
    const righe = ['Sig. ROSSI MARIO', 'Data di nascita 01/01/1990', 'Data prelievo 12/11/2026'];
    assert.equal(nomeNelReferto(righe, { cognome: 'Rossi' }), true);
    assert.equal(nomeNelReferto(righe, { cognome: 'Bianchi' }), false);
    assert.equal(nomeNelReferto(righe, {}), null);
    assert.equal(dataReferto(righe), '2026-11-12');
    assert.equal(dataReferto(['Data di nascita 01/01/1990']), null);
});
test('testo a caso: mai errori, solo numeri veri', async () => {
    const pezzo = fc.oneof(fc.string(), fc.constantFrom('Glucosio', 'HDL', 'mg/dL', '%', '<', '-', '5,4', '1.250.000', '/mm3', 'Neutrofili', '10^3/µL', '(', ')'));
    await fc.assert(fc.property(fc.array(fc.array(pezzo).map((x) => x.join(' '))), (righe) => leggiReferto(righe, unitaDi).every((x) => Number.isFinite(x.valore) && DEFAULT_RANGE_EMATO[x.chiave])), { numRuns: 1000 });
});
