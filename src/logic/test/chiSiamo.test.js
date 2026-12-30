// Autori e team stanno in un file solo: il sito deve dire le stesse cose e nessuno deve restare fuori.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AUTORI, CITAZIONE, TEAM, TESTI } from '../../brand/chiSiamo.js';
import { PAGINA, riscrivi } from '../../../site/fonte/pagine/chi-siamo.mjs';

test('la pagina «Chi siamo» del sito è aggiornata (se fallisce: node site/fonte/pagine/chi-siamo.mjs)', () => {
    const html = readFileSync(PAGINA, 'utf8');
    assert.equal(riscrivi(html), html);
});

test('nella citazione ci sono tutti, una volta sola, col fondatore per primo', () => {
    assert.ok(AUTORI.every(Boolean));
    assert.deepEqual(AUTORI.map((p) => p.cognome).sort(), TEAM.map((p) => p.cognome).sort());
    assert.equal(new Set(AUTORI).size, TEAM.length);
    assert.equal(AUTORI[0], TEAM[0]);
    for (const p of TEAM) { assert.ok(CITAZIONE.apa[0].includes(`${p.cognome}, ${p.nome[0]}.`)); assert.ok(CITAZIONE.bibtex.includes(`${p.cognome}, ${p.nome}`)); }
    assert.match(TESTI.titolo, /^[A-Z][a-z]+ persone/);
});

test('nessun’altra pagina del programma o dell’app riscrive i nomi del team', () => {
    const file = readdirSync(new URL('../../', import.meta.url), { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !/^lab\/|test\/|brand\/chiSiamo/.test(f));
    const doppi = file.filter((f) => TEAM.slice(1).some((p) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').includes(p.cognome)));
    assert.deepEqual(doppi, []);
});
