import test from 'node:test';
import assert from 'node:assert/strict';
import { corti, virgole } from '../trattini.js';

test('i trattini lunghi diventano corti', () => {
    assert.equal(corti('8–10 rip'), '8-10 rip');
    assert.equal(corti('−9,9 kg'), '-9,9 kg');
    assert.equal(corti('Mesociclo 1 — Forza'), 'Mesociclo 1 - Forza');
    assert.equal(corti('bene—anzi'), 'bene - anzi');
    assert.equal(corti('—'), '-');
    assert.equal(corti(null), null);
});

test('i decimali col punto si stampano con la virgola', () => {
    assert.equal(virgole(9.4), '9,4');
    assert.equal(virgole('72.5 / 41.25'), '72,5 / 41,25');
    assert.equal(virgole('122/78'), '122/78');
    assert.equal(virgole('fine. Poi 3'), 'fine. Poi 3');
    assert.equal(virgole(null), '');
});
