// Lo Storico dopo settimane di lavoro: la pulizia non butta ciò che non è ancora unito, e il vecchio non torna da solo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save, collect, mergeSources, commit } from '../engine.js';
import { listVersions, readVersion, saveVersion } from '../history.js';
import { newRev, stamp } from '../lineage.js';
import { normalizeDb } from '../../schema.js';

const GIORNO = 86400000;
const paz = (id, nome) => ({ id, nome, cognome: 'Rossi', visite: [], note: '' });
const nomi = (m) => m.data.pazienti.map((p) => p.nome);
const nuovo = async () => {
    const m = { dir: fakeDir(), crypt: { master: null, keyBlock: null }, data: normalizeDb({ pazienti: [paz('1', 'Anna'), paz('2', 'Bruno'), paz('3', 'Carla')], agenda: [] }), sync: {}, mtime: null };
    return Object.assign(m, await save(m));
};
const scrivi = async (m, fa) => { m.data = structuredClone(m.data); fa(m.data); Object.assign(m, await save(m)); };
const controlla = async (m) => {
    const collected = await collect(m);
    m.sync = collected.sync;
    if (!collected.sources.length) return 0;
    const merged = await mergeSources({ ...m, sources: collected.sources });
    const done = await commit({ ...m, collected, merged });
    Object.assign(m, { data: merged.data, sync: done.sync, mtime: done.mtime });
    return collected.sources.length;
};

for (const vecchia of [false, true]) test(`dopo migliaia di salvataggi un paziente eliminato non ricompare${vecchia ? ' (catena accorciata da una versione vecchia di URBIOS)' : ''}`, async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 9) });
    const m = await nuovo();
    t.mock.timers.tick(GIORNO);
    await scrivi(m, (d) => { d.pazienti.splice(1, 1); });
    for (let g = 0; g < 40; g++) { // ogni giorno 200 salvataggi: di 198 basta la revisione
        t.mock.timers.tick(GIORNO);
        m.sync = { ...m.sync, chain: [...m.sync.chain, ...Array.from({ length: 198 }, newRev)] };
        if (vecchia) m.sync.chain = m.sync.chain.slice(-2000);
        for (const k of [1, 2]) await scrivi(m, (d) => { d.pazienti[0].note = `${g}-${k}`; });
        assert.equal(await controlla(m), 0, `giorno ${g}: niente da recuperare`);
        assert.deepEqual(nomi(m), ['Anna', 'Carla']);
    }
    // e le versioni vecchie ci sono ancora, leggibili
    const prima = await readVersion(m.dir, (await listVersions(m.dir))[0], null);
    assert.deepEqual(prima.pazienti.map((p) => p.nome), ['Anna', 'Bruno', 'Carla']);
});

test('la versione di un altro Mac arriva tardi: la pulizia la lascia finché non è unita', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1, 9) });
    const m = await nuovo();
    const altro = structuredClone(m.data);
    altro.pazienti[2].note = 'scritto offline';
    const sync = stamp(m.sync, altro), quando = Date.now() + 1000;
    for (let k = 0; k < 170; k++) { t.mock.timers.tick(20000); await scrivi(m, (d) => { d.pazienti[0].note = `${k}`; }); }
    await saveVersion(m.dir, { ...altro, sync }, null, quando);
    t.mock.timers.tick(2000);
    await scrivi(m, (d) => { d.pazienti[0].note = 'ultima'; }); // salva (e pulisce) prima di guardare che cosa è arrivato
    assert.equal(await controlla(m), 1);
    assert.deepEqual(m.data.pazienti.map((p) => p.note), ['ultima', '', 'scritto offline']);
    const c = await listVersions(m.dir);
    assert.ok(c.length <= 151, `sfoltito: ${c.length}`);
});
