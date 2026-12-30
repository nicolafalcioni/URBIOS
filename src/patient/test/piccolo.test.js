// Telefoni piccoli: quali si adattano, quanto, e che gli altri restino com'erano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { adattaPiccolo, larghezzaPiccolo } from '../piccolo.js';

test('si adattano iPhone SE (nuovo e vecchio) e simili, non gli altri', () => {
    assert.equal(larghezzaPiccolo(375, 667), 412); assert.equal(larghezzaPiccolo(667, 375), 412, 'anche coricato');
    assert.equal(larghezzaPiccolo(320, 568), 380); assert.equal(larghezzaPiccolo(360, 640), 412);
    assert.equal(larghezzaPiccolo(320, 693), 380, 'iPhone con lo schermo ingrandito');
    for (const [w, h] of [[375, 812], [390, 844], [393, 852], [402, 874], [430, 932], [414, 736], [360, 800], [768, 1024], [1440, 900], [0, 0], [NaN, NaN]]) assert.equal(larghezzaPiccolo(w, h), null, `${w}x${h}`);
});
test('la scala riempie lo schermo senza uscirne e i tasti restano toccabili', () => {
    for (const [w, h] of [[375, 667], [320, 568], [360, 640]]) {
        let content = '', classe = '';
        globalThis.document = { querySelector: () => ({ setAttribute: (_, v) => { content = v; } }), documentElement: { classList: { add: (c) => { classe = c; } } } };
        assert.equal(adattaPiccolo(w, h), true);
        const largo = +content.match(/width=(\d+)/)[1], scala = +content.match(/maximum-scale=([\d.]+)/)[1];
        assert.ok(largo * scala <= w && largo * scala > w - 1, content);
        assert.ok(scala >= 0.84, 'niente testi microscopici'); assert.equal(classe, 'piccolo'); assert.match(content, /viewport-fit=cover/);
    }
    delete globalThis.document;
});
