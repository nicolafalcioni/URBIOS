// Codice ostile in ogni testo e numero dell'archivio: nei documenti da stampare resta sempre scritta, mai HTML.
// Si passa da Vite perché i documenti importano JSX e file senza estensione.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const OSTILE = '"><img src=x onerror=alert(1)>';
const CHIAVI = /^(id|pid|.*Id|data.*|tipo|sesso|categoria|kind|type|view|images?|url|key|slot|unit.*|equazione)$/i; // decidono la forma, non si stampano
const punge = (v, k = '') => {
    if (Array.isArray(v)) return v.map((x) => punge(x, k));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, punge(b, a)]));
    return CHIAVI.test(k) || !['string', 'number'].includes(typeof v) || String(v).startsWith('data:') ? v : v + OSTILE;
};

test('testi ostili nei documenti da stampare: nessuno diventa HTML', async (t) => {
    const vite = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
    t.after(() => vite.close());
    const { TYPE_ORDER, DOC_VIEWS, buildHtml, defaultOptions } = await vite.ssrLoadModule('/src/components/reports/printCenter/catalog.jsx');
    const { freshExample, withExample, isExample } = await vite.ssrLoadModule('/src/storage/example/example.js');
    const { createEmptyDb } = await vite.ssrLoadModule('/src/storage/schema.js');
    const vero = withExample(createEmptyDb(), freshExample());
    const patient = punge(vero.pazienti.find(isExample));
    patient.fatture = [{ id: 'f1', numero: '1', anno: 2026, data: '2026-01-01', emittente: { nome: OSTILE, titolo: OSTILE, albo: OSTILE, logo: OSTILE }, cliente: { nome: OSTILE, indirizzo: OSTILE, cf: OSTILE }, righe: [{ descrizione: OSTILE, quantita: 1, prezzo: 10 }], note: OSTILE }];
    const prof = Object.fromEntries(['nome', 'cognome', 'titolo_professionale', 'logo_url', 'indirizzo_studio', 'email', 'telefono', 'testo_incarico', 'testo_privacy'].map((k) => [k, k + OSTILE]));
    const ctx = { patient, prof, db: { ...vero, chef_menus: punge(vero.chef_menus), diet_meal_library: punge(vero.diet_meal_library), pazienti: [patient] } };
    let protetti = 0;
    for (const type of TYPE_ORDER) for (const { id: view } of DOC_VIEWS[type] || [{}]) {
        const html = String(buildHtml({ type, opts: { ...defaultOptions(type, ctx, {}), ...(view && { view }) } }, ctx) ?? '');
        const i = html.indexOf('<img src=x');
        assert.ok(i < 0, `${type} ${view || ''}: ${html.slice(Math.max(0, i - 120), i + 20)}`);
        assert.ok(!/"&gt;&lt;img src=x/.test(html), `${type} ${view || ''}: virgolette non protette`);
        protetti += html.split('&lt;img src=x').length - 1;
    }
    assert.ok(protetti > 500, 'i testi ostili devono esserci, resi innocui');
});
