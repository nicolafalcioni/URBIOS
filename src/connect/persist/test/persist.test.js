import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from '../../crypto/random.js';
import { createPersistence } from '../persistence.js';
import { memoryKv } from '../kv.js';

const parte = (ref) => ({ sessionBound: false, snapshot: () => ref.v, restore: (x) => { ref.v = x; }, reset: () => { ref.v = null; } });

test('salva e riapre; parti sconosciute di versioni vecchie ignorate', async () => {
    const kv = memoryKv(), dek = randomBytes(32), a = { v: { n: 1 } }, vecchia = { v: 'peers' };
    await createPersistence({ kv, parts: { dati: parte(a), vecchia: parte(vecchia) }, getDek: () => dek }).save();
    const b = { v: null };
    assert.equal((await createPersistence({ kv, parts: { dati: parte(b) }, getDek: () => dek }).load()).status, 'ok');
    assert.deepEqual(b.v, { n: 1 });
});

test('chiave sbagliata o dati toccati ⇒ errore, mai dati a metà', async () => {
    const kv = memoryKv(), dek = randomBytes(32), a = { v: 1 };
    await createPersistence({ kv, parts: { dati: parte(a) }, getDek: () => dek }).save();
    await assert.rejects(createPersistence({ kv, parts: { dati: parte(a) }, getDek: () => randomBytes(32) }).load());
    const b = await kv.get('state'); b[b.length - 1] ^= 1; await kv.put('state', b);
    await assert.rejects(createPersistence({ kv, parts: { dati: parte(a) }, getDek: () => dek }).load());
});

test('sparito solo il blocco dei dati: non è un primo avvio, e la numerazione non torna indietro', async () => {
    const kv = memoryKv(), dek = randomBytes(32), a = { v: 1 };
    const nuova = () => createPersistence({ kv, parts: { dati: parte(a) }, getDek: () => dek });
    assert.equal((await nuova().load()).status, 'empty');
    const p = nuova(); await p.save(); await p.save();
    await kv.delete('state');
    const q = nuova();
    assert.equal((await q.load()).status, 'lost');
    assert.equal(q.generation, 2);
    await q.save();
    assert.equal((await nuova().load()).status, 'ok');
});
