// Le formule dell'archivio: stessi risultati di prima, ma il testo non è mai eseguito come codice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEquation } from '../calculations.js';
import { erroreFormula } from '../espressione.js';
import { DEFAULT_FORMULAS } from '../db_defaults.js';

const dati = { peso: 80, altezza: 180, eta: 40, sesso: 'M', dc: 1.06, sommaPliche: 90, logSomma: Math.log10(90), zero: 0 };
['pl_pettorale', 'pl_tricipite', 'pl_bicipite', 'pl_sottoscap', 'pl_ascellare', 'pl_addome', 'pl_sovrailiaca', 'pl_coscia', 'pl_polpaccio'].forEach((k, i) => { dati[k] = 7 + i * 1.5; });
// come si calcolava prima, solo per confronto su testi scritti qui
const primaEra = (t, d) => { const v = new Function('data', ...Object.keys(d), 'util', 'Math', `return ${t};`)(d, ...Object.values(d), Math, Math); return Number.isFinite(v) ? v : null; };
const zitto = (t) => t.mock.method(console, 'error', () => {});

test('le formule di serie danno gli stessi numeri di JavaScript, a ogni età', () => {
    for (const f of DEFAULT_FORMULAS) for (let eta = 12; eta <= 90; eta++) {
        const d = { ...dati, eta };
        assert.equal(erroreFormula(f.equazione), '');
        assert.equal(calculateEquation(f.equazione, d), primaEra(f.equazione, d), `${f.titolo}, ${eta} anni`);
    }
});

test('formule scritte a mano o da un assistente: stessi numeri di JavaScript', () => {
    [
        '370 + 21.6 * peso', 'data.peso / util.pow(data.altezza / 100, 2)', "data['peso'] * 2", '-peso + -(-3) - +2', '2 + 3 * 4 - 10 / 4 % 2', '2 ** 3 ** 2', '1e3 + .5 + 2.', 'Math.max(peso, 90, 3) + Math.PI',
        "data.sesso === 'M' ? 66.5 + 13.75 * data.peso : 655", "(data.sesso === 'F') * 5 + (sesso != \"F\") * 7", 'peso > 70 && eta < 50 || zero ? 1 : 2', 'zero || 4', '!zero ? peso > 100 ? 1 : 2 : 3', 'util.log10(sommaPliche) * 1.5;', 'Number(peso) + parseFloat(altezza)',
        'peso >= 80 && peso <= 80 && peso !== 81 && peso == 80 ? 1 : 0', 'data.eta < 20 ? 1 : data.eta < 30 ? 2 : data.eta < 50 ? 3 : 4',
        "(function(){ const h = data.altezza / 100, w = data.peso; let x; if (data.sesso === 'M') { x = w / (h * h); } else if (w > 3) x = 1; else { return 0; } return x + 1; })()",
        '(function(){ var a = 1; if (peso > 70) return a + 1; return a; })()', '(() => { let a = peso; a = a + 1; return a; })()', '(() => peso * 2)()', '(function(){ return peso }())',
    ].forEach((t) => {
        assert.equal(erroreFormula(t), '', t);
        assert.equal(calculateEquation(t, dati), primaEra(t, dati), t);
    });
    assert.equal(calculateEquation('BMR = 370 + (21.6 * peso)', dati), 370 + 21.6 * 80);
});

test('unioni a caso di operazioni e parentesi: sempre come JavaScript', () => {
    let seme = 7;
    const caso = (n) => { seme = (seme * 48271) % 2147483647; return seme % n; };
    const voce = (p) => {
        if (p <= 0 || caso(5) === 0) return ['peso', 'data.eta', '3', '0.25', 'zero', 'data.altezza', '1e2'][caso(7)];
        const [a, b, c] = [voce(p - 1), voce(p - 1), voce(p - 2)];
        return [`${a} ${['+', '-', '*', '/', '%'][caso(5)]} ${b}`, `(${a} ${['+', '-', '*', '/'][caso(4)]} ${b})`, `(${a} ${['<', '>', '<=', '>=', '===', '!=='][caso(6)]} ${b} ? ${c} : ${a})`, `(${a} ${['&&', '||'][caso(2)]} ${b})`, `Math.${['abs', 'sqrt', 'min', 'round'][caso(4)]}(${a})`, `(-${c})`][caso(6)];
    };
    let numeri = 0;
    for (let k = 0; k < 3000; k++) {
        const t = voce(5), atteso = primaEra(t, dati), ora = calculateEquation(t, dati);
        assert.ok(Object.is(ora, atteso) || ora === atteso || (typeof atteso === 'boolean' && ora === null), `${t}: ${ora} invece di ${atteso}`);
        if (typeof ora === 'number') numeri++;
    }
    assert.ok(numeri > 1500, `la prova non prova: ${numeri}`);
});

test('ciò che non è un conto non si esegue', (t) => {
    zitto(t);
    globalThis.toccato = 0;
    const rifiutate = [
        'globalThis.toccato = 1', 'toccato = 1, 5', '(function(){ toccato = 1; return 5; })()', 'eval("toccato = 1")', 'new Function("toccato = 1")()', 'Function("toccato = 1")()', 'data.constructor.constructor("toccato = 1")()', "data['constructor']['constructor']('toccato = 1')()",
        'Math.constructor.constructor("toccato = 1")()', 'util.abs.constructor("toccato = 1")()', '(() => {}).constructor("toccato = 1")()', '"".constructor.constructor("toccato = 1")()', '[].constructor', '`${toccato = 1}`', 'fetch("https://example.org")', 'document.cookie', 'window', 'this', 'import("x")', 'process.exit()',
        '(function(){ while (true) {} })()', '(function(){ for (;;) {} })()', '(function f(){ return f(); })()', 'peso; toccato = 1', 'peso // x', 'peso /* x */', '(function(){ data.peso = 1; return 5; })()', '(function(){ const Math = 1; return 5; })()', '__proto__', 'data.__proto__', 'toString', 'data.toString', 'data.hasOwnProperty',
        '', '   ', '3 +', '(3', '3)', '1 2', '1..2', '3px', "'a' + 1", "sesso + ''", '('.repeat(30000), `${'1+'.repeat(15000)}1`, '('.repeat(9000) + '1' + ')'.repeat(9000), null, undefined, {}, 5,
    ];
    rifiutate.filter((x) => x !== 5).forEach((x) => assert.equal(calculateEquation(x, dati), null, String(x).slice(0, 60)));
    assert.equal(globalThis.toccato, 0);
    assert.equal(dati.peso, 80);
    delete globalThis.toccato;
});

test('senza età, o con misure mancanti, non esce nessun numero', (t) => {
    const errori = zitto(t);
    const pliche = DEFAULT_FORMULAS.filter((f) => f.categoria === 'Densità Corporea');
    assert.equal(pliche.length, 6);
    for (const f of pliche) for (const eta of [0, null, undefined, NaN]) assert.equal(calculateEquation(f.equazione, { ...dati, eta }), null, f.titolo);
    assert.equal(errori.mock.callCount(), 0);
    assert.equal(calculateEquation('peso * 2', { altezza: 180 }), null);
    assert.equal(calculateEquation('data.peso * 2', { altezza: 180 }), null);
});
