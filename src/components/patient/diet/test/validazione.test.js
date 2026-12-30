// Il capitolo «Verifica» del libro delle formule dice il vero: gli esperimenti si rifanno e i numeri scritti sono quelli ottenuti.
// Se cambia il calcolo (o la banca dati) e questa prova fallisce, aggiorna RISULTATI in logic/validazione.js coi numeri nuovi, dopo aver capito perché.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIGURE } from '../logic/figureDati.js';
import { PROVE, RISULTATI as R } from '../logic/validazione.js';
import { bancaDati, equazioni, figure, grammature, incertezza, inversa, totali, vincoli } from './esperimenti.js';

const tondo = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
test('equazioni e vincoli: solo l’errore di rappresentazione', () => {
    const e = equazioni(), v = vincoli();
    assert.equal(e.casi, R.equazioni.casi); assert.ok(e.scarto < 1e-9);
    assert.deepEqual({ casi: v.casi, schermo: v.schermo, riletti: v.riletti }, R.vincoli); assert.ok(Math.max(v.quote, v.energia, v.macro) < 1e-9);
    const i = inversa(); assert.deepEqual({ casi: i.casi, grammi: tondo(i.grammi, 1) }, R.inversa);
});
test('ricalcolo delle quantità: i risultati scritti sono quelli ottenuti', () => {
    const g = grammature(), t = totali();
    assert.deepEqual({ ...g, ...Object.fromEntries(['medianaPrima', 'mediana', 'p95Prima', 'p95'].map((k) => [k, tondo(g[k], 1)])) }, R.grammature);
    assert.deepEqual({ ...t, mediana: tondo(t.mediana, 2), p95: tondo(t.p95, 1) }, R.totali);
});
test('banca dati e incertezza: i numeri scritti sono quelli misurati', () => {
    const b = bancaDati(); assert.deepEqual({ ...b, scarto: tondo(b.scarto, 1) }, R.banca);
    const i = incertezza(); assert.deepEqual(Object.fromEntries(Object.entries(i).map(([k, x]) => [k, tondo(x, 1)])), R.incertezza);
});
test('figure: i dati disegnati sono quelli ottenuti rifacendo gli esperimenti', () => { assert.deepEqual(figure(), FIGURE); });
test('le prove citate esistono e generano almeno i casi dichiarati', () => {
    PROVE.forEach(([, casi, file, titolo]) => {
        const s = readFileSync(new URL(`./${file}.test.js`, import.meta.url), 'utf8'), da = s.indexOf(`test('${titolo}'`);
        assert.ok(da >= 0, titolo);
        const fine = s.indexOf('\ntest(', da + 1), pezzo = s.slice(da, fine < 0 ? undefined : fine), n = pezzo.match(/numRuns: (Math\.min\(N, )?(\w+)/), N = Number(s.match(/PROVE\) \|\| (\d+)/)?.[1]);
        assert.equal(n ? (n[2] === 'N' ? N : n[1] ? Math.min(N, Number(n[2])) : Number(n[2])) : 0, casi, titolo);
    });
});
