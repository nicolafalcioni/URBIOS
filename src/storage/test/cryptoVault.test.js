import test from 'node:test';
import assert from 'node:assert/strict';
import { b64, createVault, unlockVault, rewrapPassword } from '../cryptoVault.js';
import { buildEncryptedText, parseArchiveText, openEncrypted } from '../archiveFile.js';

const PWD = 'una password lunga', db = { pazienti: [{ id: 'p1', nome: 'Prova' }] };
const cassa = await createVault(PWD);
const file = parseArchiveText(await buildEncryptedText(db, cassa.master, cassa.keyBlock));
const copia = () => structuredClone(file);
// cambia un byte in fondo al testo base64
const tocca = (t) => { const b = Buffer.from(t, 'base64'); b[b.length - 1] ^= 1; return b.toString('base64'); };

test('si apre con la password e con il codice di recupero', async () => {
    assert.deepEqual((await openEncrypted(copia(), PWD)).db, db);
    assert.deepEqual((await openEncrypted(copia(), cassa.recoveryCode.toLowerCase(), 'rec')).db, db);
});

test('password sbagliata; cambiata, vale solo la nuova', async () => {
    await assert.rejects(unlockVault(cassa.keyBlock, 'sbagliata'), /WRONG_SECRET/);
    const nuovo = await rewrapPassword(cassa.keyBlock, cassa.master, 'un’altra password');
    assert.deepEqual(await unlockVault(nuovo, 'un’altra password'), cassa.master);
    await assert.rejects(unlockVault(nuovo, PWD), /WRONG_SECRET/);
});

test('parametri della chiave fuori misura: rifiutati prima del calcolo', async () => {
    for (const kdf of [undefined, {}, { name: 'PBKDF2-SHA1', iterations: 600000 }, ...[0, -1, 1, 599999, 1e12, 600000.5, '600000', null].map((iterations) => ({ name: 'PBKDF2-SHA256', iterations }))]) {
        await assert.rejects(unlockVault({ ...cassa.keyBlock, kdf }, PWD), /CORRUPTED/, JSON.stringify(kdf));
    }
});

test('blocco chiavi mancante, tagliato o non base64: rifiutato', async () => {
    const b = cassa.keyBlock.pwd;
    for (const pwd of [undefined, {}, { ...b, salt: b.salt.slice(0, 8) }, { ...b, iv: '' }, { ...b, wrapped: b.wrapped.slice(0, 40) }, { ...b, salt: '***' }, { ...b, iv: 12 }]) {
        await assert.rejects(unlockVault({ ...cassa.keyBlock, pwd }, PWD), /CORRUPTED/);
    }
});

test('un byte cambiato nella chiave o nei dati: non si apre', async () => {
    const a = copia(); a.keys.pwd.wrapped = tocca(a.keys.pwd.wrapped);
    await assert.rejects(openEncrypted(a, PWD), /WRONG_SECRET/);
    const c = copia(); c.payload.ct = tocca(c.payload.ct);
    await assert.rejects(openEncrypted(c, PWD), /CORRUPTED/);
    const d = copia(); d.payload.ct = d.payload.ct.slice(0, 20);
    await assert.rejects(openEncrypted(d, PWD), /CORRUPTED/);
});

test('un archivio più grande di 170 MB si rilegge', () => {
    const gruppi = Math.ceil(2 ** 27 / 3) + 1; // 4 lettere = 3 byte; in tutto oltre il massimo di voci di un elenco
    assert.equal(b64.dec('AAAA'.repeat(gruppi)).length, gruppi * 3);
    assert.deepEqual([...b64.dec(b64.enc(new Uint8Array([0, 1, 127, 128, 255])))], [0, 1, 127, 128, 255]);
});
