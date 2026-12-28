// Salute della donna e fatture: soglie e conti scritti nel README.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica } from './carica.js';

const { lettura } = await carica('logic/womenClinical.js');
const F = await carica('invoices/invoiceLogic.js');
const C = await carica('invoices/accountingLogic.js');

const OGGI = new Date('2026-06-30T12:00:00Z');
const giorniFa = (n) => new Date(Date.parse('2026-06-30') - n * 864e5).toISOString().slice(0, 10);
const legge = (scheda, dati) => lettura(dati, scheda, OGGI).join(' ');

test('salute della donna: ogni soglia, da una parte e dall’altra', () => {
    const casi = [
        ['ciclo', 'f_ciclo_durata', /fuori norma/, [24, 38], [23, 39]],
        ['ciclo', 'f_flusso_giorni', /prolungato/, [8], [9]],
        ['ciclo', 'f_ultima_mestruazione', /amenorrea/, [giorniFa(89)], [giorniFa(90)]],
        ['perimenopausa', 'f_intervallo_max', /transizione avanzata/, [59], [60]],
        ['menopausa', 'f_ultima_mestruazione', /non è ancora definibile/, [giorniFa(365)], [giorniFa(364)]],
        ['menopausa', 'f_menopausa_eta', /precoce/, [45], [44]],
        ['menopausa', 'f_moc', /osteoporosi/, ['-2,4'], ['-2,5', '-3']],
        ['menopausa', 'f_moc', /osteopenia/, ['-1', '-2,5', '0'], ['-1,1', '-2,4']],
    ];
    casi.forEach(([s, campo, re, no, si]) => {
        no.forEach((v) => assert.doesNotMatch(legge(s, { [campo]: v }), re, `${campo} ${v}`));
        si.forEach((v) => assert.match(legge(s, { [campo]: v }), re, `${campo} ${v}`));
    });
});

test('salute della donna: dati mancanti o impossibili non dicono niente', () => {
    ['ciclo', 'perimenopausa', 'menopausa', 'amenorrea', 'gravidanza', 'allattamento'].forEach((s) => assert.equal(legge(s, {}), ''));
    assert.equal(legge('ciclo', { f_ultima_mestruazione: giorniFa(-5) }), '', 'data nel futuro');
    assert.equal(legge('gravidanza', { f_ultima_mestruazione: giorniFa(100) }), '');
    const visita = (peso) => ({ visite: [{ data: '2026-01-01', peso: '80', dettagli: { altezza: '170' } }, { data: '2026-05-01', peso, dettagli: { altezza: '170' } }] });
    assert.match(legge('amenorrea', visita('52')), /BMI 18\.0/); // 52 / 1,7²
    assert.equal(legge('amenorrea', visita('54')), ''); // 18,7
});

const conti = (x) => F.computeTotals({ righe: [{ qta: 2, prezzo: '50,50' }, { qta: '', prezzo: 99 }], ...x });
test('fattura: imponibile, rivalsa, IVA sulla rivalsa e bollo', () => {
    const t = conti({ rivalsaPerc: '4', ivaPerc: '22', bollo: true });
    assert.deepEqual([t.imponibile, t.rivalsa, t.base, t.bollo], [200, 8, 208, 2]);
    assert.ok(Math.abs(t.iva - 45.76) < 1e-9 && Math.abs(t.totale - 255.76) < 1e-9);
    assert.equal(conti({}).totale, 200, 'senza aliquote resta l’imponibile');
    assert.equal(F.computeTotals({}).totale, 0);
});

test('nuova fattura: scadenza a 30 giorni, IVA e bollo secondo il regime', () => {
    const f = F.draftInvoice({}, { regime_fiscale: 'Forfettario' }), o = F.draftInvoice({}, {});
    assert.equal((new Date(f.scadenza) - new Date(f.data)) / 864e5, 30);
    assert.deepEqual([f.ivaPerc, f.bollo, o.ivaPerc, o.bollo], ['0', true, '22', false]);
});

const fatt = (numero, stato, prezzo, altro = {}) => ({ id: `f${numero}`, numero, anno: 2026, data: '2026-03-10', stato, ivaPerc: 22, rivalsaPerc: 4, righe: [{ qta: 1, prezzo }], ...altro });
const DB = {
    pazienti: [
        { id: 1, nome: 'A', cognome: 'Uno', visite: [{ id: 10, data: '2026-01-01' }, { id: 11, data: '2026-02-01' }], fatture: [fatt(1, 'pagata', 100, { dataPag: '2026-04-02', visitaId: '10' }), fatt(2, 'da_incassare', 200)] },
        { id: 2, nome: 'B', cognome: 'Due', fatture: [fatt(3, 'annullata', 1000), fatt(9, 'pagata', 500, { anno: 2025, data: '2025-12-01' })] },
    ],
    spese: [{ data: '2026-01-05', importo: 10 }, { data: '2025-01-05', importo: 20 }],
};
test('contabilità: le annullate non contano, i ricavi sono imponibile più rivalsa delle pagate', () => {
    const righe = C.rowsOf(DB, 2026), s = C.summarize(righe), tondo = (x) => Math.round(x * 100) / 100;
    assert.deepEqual([s.n, tondo(s.fatturato), tondo(s.incassato), tondo(s.daIncassare), tondo(s.ricavi), tondo(s.iva), tondo(s.media)], [2, 380.64, 126.88, 253.76, 104, 68.64, 190.32]);
    const mesi = C.monthly(righe);
    assert.deepEqual([tondo(mesi[2].fatturato), tondo(mesi[2].incassato), tondo(mesi[3].incassato)], [380.64, 0, 126.88], 'l’incasso va nel mese del pagamento');
    assert.equal(C.expensesOf(DB, 2026).length, 1);
    assert.equal(C.summarize([]).media, 0);
    assert.equal(C.SOGLIA_FORFETTARIO, 85000);
});

test('contabilità: numeri progressivi per anno e visite ancora da fatturare', () => {
    assert.deepEqual([F.nextNumber(DB, 2026), F.nextNumber(DB, 2025), F.nextNumber(DB, 2024)], [4, 10, 1], 'il numero di una fattura annullata non si riusa');
    assert.deepEqual(C.unbilledVisits(DB).map((x) => [x.visit.id, x.service]), [[11, 'controllo']]);
});
