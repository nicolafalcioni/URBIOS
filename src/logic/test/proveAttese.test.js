// fc.assert restituisce una promessa: senza await (o return) un errore trovato non fa fallire il test, che risulta verde lo stesso.
//   node --test src/logic/test/proveAttese.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

test('ogni prova a caso è attesa', () => {
    const src = fileURLToPath(new URL('../../', import.meta.url));
    const file = readdirSync(src, { recursive: true }).filter((f) => /\.test\.m?js$/.test(f) && !f.startsWith('lab') && !f.endsWith('proveAttese.test.js'));
    assert.ok(file.length > 20);
    const senza = file.flatMap((f) => readFileSync(join(src, f), 'utf8').split('\n').flatMap((r, i) => (/\bfc\.assert\(/.test(r) && !/(await|return) fc\.assert\(/.test(r) ? [`${f}:${i + 1}`] : [])));
    assert.deepEqual(senza, []);
});
