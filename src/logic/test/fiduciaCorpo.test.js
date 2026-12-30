import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { figuraAffidabile, formaDaDisegnare, modelloPrecedente, righeMisure } from '../../views/analisi/logic/fiduciaCorpo.js';

// M di riferimento; `bmi` scala i giri come nella realtà
const uomo = (bmi = 22, extra = {}) => ({
    sesso: 'M', altezza: 175, peso: (bmi * 1.75 * 1.75),
    collo: 37 + (bmi - 22) * 0.55, torace: 95 + (bmi - 22) * 1.9, vita: 80 + (bmi - 22) * 2.6, fianchi: 95 + (bmi - 22) * 1.9,
    braccio: 30 + (bmi - 22) * 0.8, coscia: 54 + (bmi - 22) * 1.1, polpaccio: 37 + (bmi - 22) * 0.6, pl: {}, ...extra,
});
const donna = (bmi) => ({
    sesso: 'F', altezza: 165, peso: bmi * 1.65 * 1.65,
    collo: 32 + (bmi - 22) * 0.45, torace: 86 + (bmi - 22) * 1.8, vita: 68 + (bmi - 22) * 2.4, fianchi: 95 + (bmi - 22) * 2.3,
    braccio: 27 + (bmi - 22) * 0.85, coscia: 56 + (bmi - 22) * 1.2, polpaccio: 35 + (bmi - 22) * 0.6,
});

test('dentro l’intervallo la figura si disegna', () => {
    for (const bmi of [16, 22, 30, 38, 44, 52]) {
        assert.deepEqual(figuraAffidabile(uomo(bmi)).motivi, [], `M ${bmi}`);
        assert.deepEqual(figuraAffidabile(donna(bmi)).motivi, [], `F ${bmi}`);
    }
});

test('oltre l’intervallo no', () => {
    for (const m of [uomo(13), uomo(66), donna(64), uomo(24, { altezza: 120 }), uomo(24, { altezza: 220 })]) assert.equal(figuraAffidabile(m).ok, false);
});

test('dati mancanti: si disegna, si stima', () => {
    for (const m of [{}, { sesso: 'F' }, { sesso: 'M', altezza: 175, peso: 70 }, { sesso: 'M', vita: 90 }, undefined]) assert.equal(figuraAffidabile(m).ok, true);
});

test('una misura fuori scala o in mm ferma la figura', () => {
    for (const [k, v] of [['vita', 170], ['fianchi', 200], ['collo', 70], ['braccio', 80], ['coscia', 110], ['vita', 720], ['collo', 340], ['torace', 9]])
        assert.ok(figuraAffidabile(uomo(22, { [k]: v })).motivi.includes(k), `${k} ${v}`);
    assert.equal(figuraAffidabile({ sesso: 'F', altezza: 1.65, peso: 60 }).ok, false); // altezza in metri
    assert.equal(figuraAffidabile({ sesso: 'M', altezza: 175, peso: 700 }).ok, false);
});

test('quando non è affidabile si disegna il corpo di base', () => {
    assert.deepEqual(formaDaDisegnare(uomo(66)), { sesso: 'M' });
    const m = uomo(25);
    assert.equal(formaDaDisegnare(m), m);
});

test('tabella: valori, unità e variazione dalla visita precedente', () => {
    const patient = { visite: [{ data: '2026-01-10', peso: 90, dettagli: { cm_vita_min: '100', altezza: '175' } }, { data: '2026-03-10', peso: 88, dettagli: { cm_vita_min: '98,5' } }, { data: '2026-09-01', peso: 1, dettagli: {} }] };
    const prima = modelloPrecedente(patient, '2026-06-01', 'M');
    assert.equal(prima.vita, 98.5);
    assert.equal(modelloPrecedente(patient, '2025-01-01', 'M'), null);
    const righe = righeMisure({ peso: 89, vita: 97, collo: 40, pl: { pl_addome: 20 } }, prima, [{ key: 'pl_addome', label: 'Addominale' }]);
    assert.deepEqual(righe.map((r) => [r.nome, r.valore, r.unita, r.variazione]), [
        ['Peso', '89', 'kg', '+1'], ['Collo', '40', 'cm', ''], ['Vita', '97', 'cm', '-1,5'], ['Plica addominale', '20', 'mm', ''],
    ]);
});

// la mesh importa i .obj con `?raw`: per node si impacchetta al volo
const caricaCorpo = async () => {
    const qui = path.dirname(fileURLToPath(import.meta.url));
    const root = path.resolve(qui, '../../..');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'corpo-'));
    const outfile = path.join(dir, 'corpo.mjs');
    const raw = {
        name: 'raw',
        setup(b) {
            b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.slice(0, -4)), namespace: 'raw' }));
            b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8'), loader: 'text' }));
        },
    };
    await build({ entryPoints: [path.join(root, 'src/views/analisi/sections/humanBody.js')], outfile, bundle: true, format: 'esm', plugins: [raw], logLevel: 'error' });
    const mod = await import(pathToFileURL(outfile).href);
    fs.rmSync(dir, { recursive: true, force: true });
    return mod;
};

test('mesh: la testa non cambia, le cosce non si attraversano, il metro torna', async () => {
    const { buildHumanGeometry, attenua } = await caricaCorpo();
    for (const [sesso, mk, H] of [['M', uomo, 1.75], ['F', donna, 1.65]]) {
        const base = buildHumanGeometry({ sesso, altezza: H * 100 }).geo.attributes.position.array;
        const testa = [];
        for (let i = 0; i < base.length; i += 3) if (base[i + 1] / H > 0.9 && Math.abs(base[i]) / H < 0.09) testa.push(i);
        assert.ok(testa.length > 100);
        for (const bmi of [16, 30, 44]) {
            const m = mk(bmi);
            const { geo, sites } = buildHumanGeometry(m);
            const p = geo.attributes.position.array;
            assert.ok(p.every(Number.isFinite));
            const scarto = Math.max(...testa.flatMap((i) => [0, 1, 2].map((c) => Math.abs(p[i + c] - base[i + c]))));
            assert.ok(scarto < 1e-6, `testa ${sesso} ${bmi}: ${scarto}`);
            for (let i = 0; i < p.length; i += 3) {
                const u = base[i + 1] / H;
                if (u > 0.2 && u < 0.4 && Math.abs(base[i]) / H < 0.15 && Math.abs(base[i]) > 0.005) assert.ok(p[i] * base[i] > -0.01 * Math.abs(base[i]), `cosce ${sesso} ${bmi}`);
            }
            // il giro disegnato (nastro appena fuori dalla pelle, +1,5%) è quello scritto
            if (bmi <= 25) for (const k of ['collo', 'vita', 'fianchi']) {
                const ring = sites[k].ring;
                const giro = ring.reduce((t, q, i) => t + q.distanceTo(ring[(i + 1) % ring.length]), 0) / 1.015 * 100;
                assert.ok(Math.abs(giro / m[k] - 1) < 0.04, `${k} ${sesso} ${bmi}: ${giro.toFixed(1)} invece di ${m[k].toFixed(1)}`);
            }
        }
    }
    // corpi grandi: nessuna parte si gonfia da sola. Vita e fianchi restano nell'ordine vero e la figura sotto +42%
    const largo = (m, k) => { const r = buildHumanGeometry(m).sites[k].ring; return r.reduce((t, q, i) => t + q.distanceTo(r[(i + 1) % r.length]), 0); };
    for (const m of [{ sesso: 'F', altezza: 165, peso: 118, vita: 125, fianchi: 150 }, { sesso: 'F', vita: 125, fianchi: 150 }, { ...uomo(44), vita: 140 }, donna(55)]) {
        assert.ok(figuraAffidabile(m).ok, JSON.stringify(figuraAffidabile(m).motivi));
        const rif = { sesso: m.sesso, altezza: m.altezza };
        const [v, f] = ['vita', 'fianchi'].map((k) => largo(m, k) / largo(rif, k));
        assert.ok(v > 1.15 && v < 1.42 && f > 1.12 && f < 1.42, `vita ${v.toFixed(2)} fianchi ${f.toFixed(2)}`);
        assert.ok(Math.abs(v - f) < 0.16, 'niente gradino tra vita e fianchi');
    }
    let prima = 0;
    for (let r = 0.7; r < 3; r += 0.05) { const a = attenua(r); assert.ok(a > prima && a <= r + 1e-9 && a < 1.41); prima = a; }
});
