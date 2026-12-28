// node --test src/logic/test/codiceFiscale.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { calculateFiscalCode } from 'codice-fiscale-ts';
import { avvisoCf } from '../codiceFiscale.js';

const MARIO = { nome: 'Mario', cognome: 'Rossi', dataNascita: '1990-01-01', sesso: 'M' };
const CF = 'RSSMRA90A01H501W';

test('giusto, vuoto, minuscolo, con spazi, provvisorio', () => {
    [CF, '', null, 'rss mra 90a01 h501w', '12345678901'].forEach((x) => assert.equal(avvisoCf(x, MARIO), null, String(x)));
    assert.equal(avvisoCf(CF, {}), null);
});
test('errori', () => {
    assert.match(avvisoCf('RSSMRA90A01H501', MARIO), /15 caratteri/);
    assert.match(avvisoCf('RSSMRA90A01H501X', MARIO), /battitura/);
    assert.match(avvisoCf(CF, { ...MARIO, cognome: 'Bianchi' }), /il cognome\.$/);
    assert.match(avvisoCf(CF, { ...MARIO, dataNascita: '1991-01-01', sesso: 'F' }), /la data di nascita e il sesso\.$/);
});
test('persone a caso: il loro codice non dà mai avvisi, con una lettera cambiata sì', async () => {
    const nome = fc.constantFrom('Anna', 'Niccolò', 'Maria Teresa', 'Gianfranco', 'Al', 'Io', 'D’Angelo', 'Fo', 'Xu', 'De Luca', 'Müller');
    await fc.assert(fc.asyncProperty(nome, nome, fc.date({ min: new Date('1920-01-02'), max: new Date('2024-12-30'), noInvalidDate: true }), fc.constantFrom('M', 'F'), async (nome, cognome, d, sesso) => {
        const dataNascita = d.toISOString().slice(0, 10);
        const cf = await calculateFiscalCode({ firstName: nome, lastName: cognome, birthDate: dataNascita, gender: sesso, birthPlace: 'Roma' });
        assert.equal(avvisoCf(cf, { nome, cognome, dataNascita, sesso }), null, cf);
        assert.ok(avvisoCf(cf.slice(0, 15) + (cf[15] === 'A' ? 'B' : 'A'), {}));
    }), { numRuns: 300 });
});
