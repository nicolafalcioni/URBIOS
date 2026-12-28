// Memoria del browser piena: il salvataggio deve rispondere con un errore, non restare appeso (fermerebbe anche quelli nella cartella).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveWorking } from '../workingCopy.js';

const finto = (fine) => {
    const tx = { error: null, objectStore: () => ({ put: () => ({}) }) };
    const db = { close() {}, transaction: () => { setTimeout(() => fine(tx)); return tx; } };
    return { open: () => { const r = { result: db }; setTimeout(() => r.onsuccess()); return r; } };
};

test('memoria piena: il browser annulla senza segnalare errori, e chi salva lo viene a sapere', async () => {
    globalThis.indexedDB = finto((tx) => { tx.error = new DOMException('pieno', 'QuotaExceededError'); tx.onabort?.(); });
    const esito = await Promise.race([saveWorking({ text: 'x' }).then(() => 'salvato', (e) => e.name), new Promise((r) => setTimeout(r, 500, 'appeso'))]);
    assert.equal(esito, 'QuotaExceededError');
    globalThis.indexedDB = finto((tx) => tx.oncomplete());
    await saveWorking({ text: 'x' });
});
