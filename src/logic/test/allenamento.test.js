// Calcoli dell'allenamento: valori attesi ricavati dalle formule del README, non dall'uscita del codice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carica } from './carica.js';

const RM = await carica('components/patient/training/logic/science/oneRm.js');
const FC = await carica('components/patient/training/logic/science/heartRate.js');
const EN = await carica('components/patient/training/logic/science/energy.js');
const LG = await carica('components/patient/training/logic/science/guidelines.js');
const AN = await carica('components/patient/training/logic/analysis.js');
const PE = await carica('components/patient/training/logic/periodization.js');
const TM = await carica('components/patient/training/logic/trainingModel.js');
const README = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');

const circa = (a, b, scarto = 0.005) => assert.ok(Math.abs(a - b) <= scarto, `${a} invece di ${b}`);
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// serie, giorni e schede minime
const serie = (n, dati) => Array.from({ length: n }, () => ({ reps: '10', ...dati }));
const PANCA = 'Panca piana bilanciere';
const es = (name, sets, altro = {}) => ({ name, sets, ...altro });
const giorno = (exercises, altro = {}) => ({ id: 'g', exercises, ...altro });
const settimana = (id, days, altro = {}) => ({ id, title: `Settimana ${id}`, days, ...altro });
const CTX = { massimali: {}, profile: { weightKg: 80 }, extraMin: 10 };

test('massimale: le sette formule pubblicate e la loro media', () => {
    // 100 kg per 5 ripetizioni, conti fatti a mano
    const attesi = { Epley: 116.667, Brzycki: 112.5, Lander: 113.711, Lombardi: 117.462, Mayhew: 119.013, "O'Conner": 112.5, Wathan: 116.583 };
    const r = RM.estimate1RM(100, 5);
    Object.entries(attesi).forEach(([k, v]) => circa(r.byFormula[k], v, 0.01));
    circa(r.average, media(Object.values(attesi)), 0.01);
    assert.equal(r.reliable, true);
    assert.equal(RM.estimate1RM(100, 10).reliable, true);
    assert.equal(RM.estimate1RM(100, 11).reliable, false);
});

test('massimale: casi limite', () => {
    assert.equal(RM.estimate1RM(100, 1).average, 100, 'una ripetizione è già il massimale');
    assert.equal(RM.pctAtReps(1), 1);
    circa(RM.estimate1RM(100, 20).average, 170, 0.5);
    [21, 36, 37, 60].forEach((r) => assert.equal(RM.estimate1RM(100, r), null, `${r} ripetizioni: Brzycki e Lander darebbero migliaia di kg`));
    assert.equal(RM.notaRipetizioni(20), '');
    assert.match(RM.notaRipetizioni(21), /non si può stimare/);
    [[0, 5], ['', 5], [100, 0], [100, ''], [-10, 5]].forEach(([w, r]) => assert.equal(RM.estimate1RM(w, r), null));
});

test('percentuale del massimale: formule invertite, sforzo percepito e ripetizioni possibili', () => {
    const inverse = (r) => [1 / (1 + r / 30), (37 - r) / 36, (101.3 - 2.67123 * r) / 100, r ** -0.1, (52.2 + 41.9 * Math.exp(-0.055 * r)) / 100, 1 / (1 + 0.025 * r), (48.8 + 53.8 * Math.exp(-0.075 * r)) / 100];
    [2, 5, 8, 12].forEach((r) => circa(RM.pctAtReps(r), media(inverse(r)), 1e-9));
    circa(RM.pctFromRepsRpe(5, 8), 100 * media(inverse(7)), 1e-9); // RPE 8 = 2 ripetizioni di riserva
    assert.equal(RM.rirFromRpe(10), 0);
    assert.equal(RM.rirFromRpe(11), 0, 'la riserva non scende sotto zero');
    [62, 75, 90].forEach((p) => circa(RM.pctAtReps(RM.repsAtPct(p)) * 100, p, 1e-6));
    assert.equal(RM.repsAtPct(100), 1);
    assert.equal(RM.repsAtPct(1), 20, 'oltre 20 ripetizioni non si cerca');
    assert.equal(RM.repsAtPct(0), null);
    assert.equal(RM.loadFromPct(120, 72.5), 87.5, '87 kg si arrotonda a 2,5');
    assert.equal(RM.loadFromPct('', 70), null);
});

test('riscaldamento: percentuali, bilanciere e carico di lavoro', () => {
    const gradini = (w, r) => RM.warmupSets(w, r).map((s) => [s.load, s.reps]);
    assert.deepEqual(gradini(100, 5), [[40, 8], [60, 5], [75, 3], [87.5, 1]]);
    assert.deepEqual(gradini(100, 6), [[40, 10], [60, 6], [80, 3]]);
    assert.deepEqual(gradini(30, 8), [[20, 10], [25, 3]], 'mai sotto il bilanciere, mai due volte lo stesso carico');
    assert.deepEqual(gradini(20, 8), [], 'col solo bilanciere non c’è riscaldamento');
    assert.deepEqual(gradini('', 8), []);
});

test('frequenza massima e zone', () => {
    assert.deepEqual(['tanaka', 'gellish', 'nes', 'fox'].map((f) => FC.hrMax(50, f)), [173, 172, 179, 170]);
    assert.equal(FC.hrMax(''), null, 'senza età non si calcola');
    assert.equal(FC.hrMax(50, 'altra'), null);
    assert.deepEqual([17, 18, ''].map((a) => !!FC.notaFcMax(a)), [true, false, false]);
    const bpm = (z) => z.map((x) => [x.bpmFrom, x.bpmTo]);
    assert.deepEqual(bpm(FC.karvonenZones(180, 60)), [[120, 132], [132, 144], [144, 156], [156, 168], [168, 180]]);
    assert.deepEqual(bpm(FC.percentMaxZones(180)), [[90, 108], [108, 126], [126, 144], [144, 162], [162, 180]]);
    assert.equal(FC.karvonenZones(180, ''), null);
    assert.equal(FC.karvonenZones(60, 60), null);
});

test('TRIMP, VO2max e indice di Hooper', () => {
    const d = { minutes: 45, hrAvg: 150, hrRest: 60, hrMax: 180 }; // riserva cardiaca usata: 0,75
    circa(FC.trimp({ ...d, sex: 'M' }), 45 * 0.75 * 0.64 * Math.exp(1.44), 1e-9);
    circa(FC.trimp({ ...d, sex: 'F' }), 45 * 0.75 * 0.86 * Math.exp(1.2525), 1e-9);
    assert.equal(FC.trimp({ ...d, hrRest: '' }), null);
    circa(FC.cooperVo2(2400), 42.367);
    const r = { weightKg: 70, age: 40, minutes: 14, hr: 130 };
    circa(FC.rockportVo2({ ...r, sex: 'M' }), 45.7389, 0.001);
    circa(FC.rockportVo2({ ...r, sex: 'M' }) - FC.rockportVo2({ ...r, sex: 'F' }), 6.315, 1e-9);
    assert.equal(FC.cooperVo2(''), null);
    // sotto il consumo a riposo il risultato non esiste: 400 m darebbero -2,3
    [400, 504.9, 660].forEach((m) => assert.equal(FC.cooperVo2(m), null, `${m} m`));
    circa(FC.cooperVo2(700), 4.3617);
    assert.equal(FC.rockportVo2({ weightKg: 120, age: 60, sex: 'F', minutes: 25, hr: 160 }), null);
    ['', undefined, 'X'].forEach((sex) => { assert.equal(FC.rockportVo2({ ...r, sex }), null, 'senza sesso non si sceglie'); assert.equal(FC.trimp({ ...d, sex }), null); });
    assert.deepEqual([29, 30, 69, 70].map((a) => !!FC.notaRockport(a)), [true, false, false, true]); // Kline 1987: 30-69 anni
    assert.equal(FC.rockportVo2({ ...r, age: '' }), null);
    assert.deepEqual([24.9, 25, 34.9, 35, 44.9, 45, 54.9, 55].map(FC.vo2Class), ['molto basso', 'basso', 'basso', 'medio', 'medio', 'buono', 'buono', 'ottimo']);
    const h = (sonno, stress, fatica, dolori) => FC.hooper({ sonno, stress, fatica, dolori });
    assert.deepEqual([h(3, 3, 3, 3), h(4, 3, 3, 3), h(5, 5, 5, 4), h(5, 5, 5, 5)].map((x) => [x.total, x.level]), [[12, 'buono'], [13, 'attenzione'], [19, 'attenzione'], [20, 'elevato']]);
    assert.equal(h(0, 3, 3, 3), null);
    assert.equal(h(8, 3, 3, 3), null);
});

test('dispendio: MET, equazioni ACSM e casi senza dati', () => {
    assert.equal(EN.kcalFromMet(8, 70, 60), 560);
    assert.equal(EN.kcalFromMet(8, 70, 60, { net: true }), 490);
    assert.equal(EN.kcalFromMet(8, '', 60), 0);
    [[5, 3.5], [6, 3.5], [7.5, 4.75], [9, 6], [10, 6], ['', 5], [undefined, 5]].forEach(([rpe, met]) => circa(EN.resistanceMet(rpe), met, 1e-9));
    circa(EN.acsmWalkingVo2(5), 11.8333);
    circa(EN.acsmWalkingVo2(5, 10), 26.8333);
    circa(EN.acsmRunningVo2(10), 36.8333);
    circa(EN.acsmRunningVo2(10, 5), 44.3333);
    circa(EN.acsmCyclingVo2(150, 75), 29.032);
    circa(EN.kcalFromVo2(35, 70, 30), 367.5, 1e-9);
    assert.equal(EN.metFromVo2(35), 10);
    const avvisa = (tipo, valori, come) => valori.map((v) => !!EN.notaAcsm(tipo, come(v)));
    assert.deepEqual(avvisa('walk', [2.9, 3, 6, 6.1], (kmh) => ({ kmh, pendenza: 0 })), [true, false, false, true]);
    assert.deepEqual(avvisa('run', [7.9, 8, 15], (kmh) => ({ kmh, pendenza: 0 })), [true, false, false]);
    assert.deepEqual(avvisa('run', [-1, 0, 5], (pendenza) => ({ kmh: 10, pendenza })), [true, false, false]);
    assert.deepEqual(avvisa('bike', [49, 50, 200, 201], (watt) => ({ watt })), [true, false, false, true]);
});

test('dati del cliente: il sesso che manca resta vuoto, non diventa uomo', () => {
    assert.deepEqual(['F', 'm', 'Femmina', '', undefined].map((sesso) => TM.getProfile({ sesso }).sex), ['F', 'M', 'F', '', '']);
});

test('le tabelle del README sono quelle del codice: MET e intervalli di programmazione', () => {
    const nome = (s) => s.replace('(<16', '(sotto 16').trim();
    const righe = [...README.split('Valori MET (Compendium')[1].split('</details>')[0].matchAll(/^\| ([^|]+) \| ([\d.]+) \|$/gm)].map((m) => [m[1], Number(m[2])]);
    assert.deepEqual(EN.MET_ACTIVITIES.map((a) => [nome(a.label), a.met]), righe);
    const coppia = (s) => s.trim().split('-').map(Number);
    const tab = README.split('Intervalli di programmazione')[1].split('### Progressioni')[0];
    const ID = { Forza: 'forza', Ipertrofia: 'ipertrofia', 'Resistenza muscolare': 'resistenza', Potenza: 'potenza', Dimagrimento: 'dimagrimento', Salute: 'salute' };
    const lette = [...tab.matchAll(/^\| ([^|]+) \|(.+)\|$/gm)].filter((m) => ID[m[1]]);
    assert.equal(lette.length, LG.GOALS.length);
    lette.forEach(([, n, resto]) => {
        const g = LG.goalById(ID[n]);
        assert.deepEqual(resto.split('|').map(coppia), [g.reps, g.pct, g.rest, g.rpe, ...['principiante', 'intermedio', 'avanzato'].map((l) => LG.weeklySetsRange(g.id, l))], n);
    });
});

test('seduta: volume, durata, densità, carico interno e dispendio', () => {
    // 3 serie × 10 × 100 kg, RPE 8, recupero 120 s, 80 kg: 3·(40 + 120) s = 8 min, più 10 = 18 min
    const d = AN.analyzeDay(giorno([es(PANCA, serie(3, { load: '100', rpe: '8', rec: '120' }))]), CTX);
    assert.equal(d.volumeLoad, 3000);
    circa(d.minutes, 18, 1e-9);
    circa(d.density, 3000 / 18, 1e-9);
    circa(d.loadAU, 144, 1e-9);
    circa(d.kcal, 124, 1e-9); // MET 5,1667 · 80 kg · 0,3 h
    assert.deepEqual(d.muscles.Petto, { direct: 3, weighted: 3 });
    assert.deepEqual(d.muscles.Tricipiti, { direct: 0, weighted: 1.5 });
});

test('seduta: riscaldamento, superserie, cambio di esercizio e durata scritta', () => {
    const w = AN.analyzeDay(giorno([es(PANCA, [{ reps: '10', load: '40', tipo: 'riscaldamento', rec: '60' }, ...serie(1, { load: '100', rec: '60' })])]), CTX);
    assert.equal(w.volumeLoad, 1000, 'il riscaldamento non è volume');
    circa(w.minutes, 10 + 200 / 60, 1e-9);
    // due giri di A1 + A2: 40 + 15 + 40 + 60 = 155 s l'uno; poi 45 s e una serie da 100 s
    const s = AN.analyzeDay(giorno([es(PANCA, serie(2, { rec: '60' }), { ss: 'A' }), es('Rematore', serie(2, { rec: '60' }), { ss: 'A' }), es('Curl', serie(1, { rec: '60' }))]), CTX);
    circa(s.minutes, 10 + (155 * 2 + 45 + 100) / 60, 1e-9);
    // tempo di esecuzione 3-1-1-0 = 5 s per ripetizione; senza recupero scritto 90 s, con ipertrofia la media di 60-150
    circa(AN.analyzeDay(giorno([es(PANCA, serie(1, { tempo: '3-1-1-0' }))]), CTX).minutes, 10 + 140 / 60, 1e-9);
    circa(AN.analyzeDay(giorno([es(PANCA, serie(1))]), { ...CTX, goal: LG.goalById('ipertrofia') }).minutes, 10 + 145 / 60, 1e-9);
    assert.equal(AN.analyzeDay(giorno([es(PANCA, serie(1))], { minutes: '50' }), CTX).minutes, 50);
});

test('seduta: carico e percentuale si ricavano l’uno dall’altra', () => {
    const c = { ...CTX, massimali: { [PANCA.toLowerCase()]: { kg: 120 } } };
    const d = (x) => AN.analyzeDay(giorno([es(PANCA, serie(1, x))]), c);
    assert.equal(d({ pct: '75' }).volumeLoad, 900);
    circa(d({ load: '90' }).avgPct, 75, 1e-9);
    assert.equal(AN.analyzeDay(giorno([es(PANCA, serie(1, { pct: '75' }))]), CTX).volumeLoad, 0, 'senza massimale il carico non si inventa');
});

test('seduta: sforzo non scritto, aerobica e paziente senza peso', () => {
    const rpe = (goal) => AN.analyzeDay(giorno([es(PANCA, serie(1))]), { ...CTX, goal: LG.goalById(goal) }).sessionRpe;
    assert.deepEqual(['forza', 'ipertrofia', 'resistenza', 'potenza', 'dimagrimento', 'salute', null].map(rpe), [7, 7, 6, 6, 6, 5, 6]);
    const corsa = AN.analyzeDay(giorno([es('Corsa di prova', [{ reps: '30' }], { group: 'cardio', met: '8' })]), CTX);
    assert.equal(corsa.cardioMin, 30);
    circa(corsa.kcal, 320, 1e-9);
    assert.equal(corsa.sessionRpe, 5);
    circa(AN.analyzeDay(giorno([es('Attività ignota', [{ reps: '30' }], { group: 'cardio' })]), CTX).kcal, 240, 1e-9); // MET 6
    assert.equal(AN.analyzeDay(giorno([es(PANCA, serie(1))]), { ...CTX, profile: null }).kcal, null);
    assert.equal(AN.analyzeDay(giorno([]), CTX).loadAU, 0);
});

const conCarico = (...coppie) => coppie.map(([rpe, minuti]) => giorno([es(PANCA, serie(1))], { sessionRpe: String(rpe), minutes: String(minuti) }));
test('settimana: monotonia, strain, acuto:cronico e variazione', () => {
    // carichi 360 e 560, cinque giorni a zero: media 131,43, deviazione standard 214,57
    const w = AN.analyzeWeek(settimana(1, conCarico([6, 60], [7, 80])), CTX);
    assert.equal(w.weekLoad, 920);
    circa(w.monotony, 0.6125, 0.0001);
    circa(w.strain, 563.52, 0.05);
    const s = AN.analyzeScheda({ weeks: [100, 100, 100, 100, 200, 150].map((m, i) => settimana(i + 1, conCarico([5, m]))) }).weeks;
    assert.equal(s[0].acwr, null);
    assert.equal(s[4].acwr, 2); // 1000 / media(500 × 4)
    circa(s[5].acwr, 750 / 625, 1e-9); // solo le quattro precedenti
    assert.equal(s[4].change, 100);
    assert.equal(s[5].change, -25);
});

const sett = (x = {}) => ({ id: 1, title: 'S', kind: '', trainingDays: 1, muscles: {}, days: [], cardioMin: 200, monotony: null, acwr: null, change: null, ...x });
const avvisi = (x, goal = null, livello = '') => AN.buildWarnings([sett(x)], goal && LG.goalById(goal), livello).map((a) => a.text).join('\n');
const m = (direct, days = 2, maxPerSession = Math.min(direct, 10)) => ({ direct, days, maxPerSession });
test('avvisi: ognuno scatta oltre la sua soglia e non prima', () => {
    const casi = [
        [/Monotonia/, { monotony: 2 }, { monotony: 2.1 }],
        [/sale più in fretta/, { acwr: 1.3 }, { acwr: 1.31 }],
        [/picco di carico/, { acwr: 1.5 }, { acwr: 1.51 }],
        [/carico in calo/, { acwr: 0.8 }, { acwr: 0.79 }],
        [/Carico settimanale \+/, { change: 10, acwr: 1 }, { change: 10.1, acwr: 1 }],
        [/in una sola seduta/, { muscles: { Petto: m(10, 2, 10) } }, { muscles: { Petto: m(11, 2, 11) } }],
        [/durata stimata/, { days: [{ trains: true, minutes: 120, reps: [], rests: [] }] }, { days: [{ trains: true, minutes: 121, reps: [], rests: [] }] }],
        [/Più spinta/, { muscles: { Petto: m(9), Dorso: m(6) } }, { muscles: { Petto: m(10), Dorso: m(6) } }],
        [/Nessun lavoro di trazione/, { muscles: { Petto: m(5) } }, { muscles: { Petto: m(6) } }],
        [/Pochi femorali/, { muscles: { Quadricipiti: m(10), Femorali: m(4) } }, { muscles: { Quadricipiti: m(10), Femorali: m(3) } }],
        [/Pochi femorali/, { muscles: { Quadricipiti: m(7) } }, { muscles: { Quadricipiti: m(8) } }],
        [/Attività aerobica/, { cardioMin: 150 }, { cardioMin: 149 }, 'salute'],
        [/una sola volta/, { muscles: { Petto: m(7, 1) } }, { muscles: { Petto: m(8, 1) } }, 'forza'],
        [/sotto il minimo/, { muscles: { Petto: m(10) } }, { muscles: { Petto: m(9) } }, 'ipertrofia', 'intermedio'],
        [/oltre l'intervallo/, { muscles: { Petto: m(16) } }, { muscles: { Petto: m(17) } }, 'ipertrofia', 'intermedio'],
        [/range di ripetizioni/, { days: [{ reps: [8, 8, 8, 20, 20], rests: [] }] }, { days: [{ reps: [8, 8, 8, 20, 20, 20], rests: [] }] }, 'ipertrofia'],
        [/s: breve/, { days: [{ reps: [], rests: Array(6).fill(42) }] }, { days: [{ reps: [], rests: Array(6).fill(41) }] }, 'ipertrofia'],
        [/s: lungo/, { days: [{ reps: [], rests: Array(6).fill(225) }] }, { days: [{ reps: [], rests: Array(6).fill(226) }] }, 'ipertrofia'],
    ];
    casi.forEach(([re, prima, oltre, goal, livello]) => {
        assert.doesNotMatch(avvisi(prima, goal, livello), re);
        assert.match(avvisi(oltre, goal, livello), re);
    });
    assert.doesNotMatch(avvisi({ kind: 'deload', acwr: 0.5, muscles: { Petto: m(2) } }, 'ipertrofia', 'intermedio'), /in calo|sotto il minimo/, 'lo scarico non è un errore');
});

test('avviso: aumento del carico oltre il 10% e oltre il 30%, in una scheda vera', () => {
    const dopo = (minuti) => AN.analyzeScheda({ weeks: [100, minuti].map((x, i) => settimana(i + 1, conCarico([5, x]))) }).warnings.filter((a) => /Carico settimanale/.test(a.text)).map((a) => [a.level, a.text.match(/\+\d+%/)[0]]);
    assert.deepEqual([110, 111, 130, 131].map(dopo), [[], [['info', '+11%']], [['info', '+30%']], [['alert', '+31%']]]);
});

const base = (dati = {}, n = 3) => settimana('b', [giorno([es(PANCA, serie(n, { load: '100', ...dati }))])]);
const genera = (b, opts) => PE.generateWeeks(b, { deload: false, ...opts });
const prime = (weeks, k) => weeks.map((w) => w.days[0].exercises[0].sets[0][k]);
const M120 = { [PANCA.toLowerCase()]: { kg: 120 } };
test('progressione lineare: in kg, in percentuale e sulla percentuale del massimale', () => {
    assert.deepEqual(prime(genera(base(), { model: 'lineare', increment: 2.5 }), 'load'), ['100', '102.5', '105', '107.5']);
    assert.deepEqual(prime(genera(base(), { model: 'lineare', increment: 5, unit: 'pct' }), 'load'), ['100', '105', '110', '115']);
    const p = genera(base({ load: '', pct: '70' }), { model: 'lineare', total: 3, increment: 2.5, massimali: M120 });
    assert.deepEqual(prime(p, 'pct'), ['70', '72.5', '75']);
    assert.deepEqual(prime(p, 'load').slice(1), ['87.5', '90']);
});

test('doppia progressione: 8-12, sale il carico dopo cinque settimane', () => {
    const w = genera(base({ reps: '8-12' }), { model: 'doppia', total: 7 });
    assert.deepEqual(prime(w, 'load'), ['100', '100', '100', '100', '100', '102.5', '102.5']);
    assert.deepEqual(prime(w, 'note').slice(1), [9, 10, 11, 12, 8, 9].map((r) => `target ${r} rip.`));
});

test('onda 5/3/1: percentuali sul 90% del massimale', () => {
    const w = genera(base(), { model: 'onda531', massimali: { [PANCA.toLowerCase()]: { kg: 100 } } });
    const col = (k) => w.map((x) => x.days[0].exercises[0].sets.map((s) => s[k]).join(' '));
    assert.deepEqual(col('pct'), ['58.5 67.5 76.5', '63 72 81', '67.5 76.5 85.5', '36 45 54']);
    assert.deepEqual(col('load'), ['57.5 67.5 77.5', '62.5 72.5 80', '67.5 77.5 85', '35 45 55']);
    assert.deepEqual(col('reps'), ['5 5 5+', '3 3 3+', '5 3 1+', '5 5 5']);
    assert.equal(w[3].kind, 'deload');
});

test('progressione per sforzo e scarico', () => {
    assert.deepEqual(prime(genera(base(), { model: 'rpe', total: 6 }), 'rpe'), ['7', '7.5', '8', '8.5', '9', '9']);
    const [, s] = PE.generateWeeks(base({}, 5), { model: 'rpe', total: 2 });
    const sets = s.days[0].exercises[0].sets;
    assert.equal(sets.length, 3, '60% di 5 serie');
    assert.equal(sets[0].load, '90');
    assert.equal(sets[0].rpe, '6'); // 7,5 - 1,5
    assert.equal(s.kind, 'deload');
    assert.equal(PE.generateWeeks(base({}, 4), { model: 'rpe', total: 2 })[1].days[0].exercises[0].sets.length, 3, '2,4 serie si arrotondano a 3');
    const [, basso] = PE.generateWeeks(base({}, 1), { model: 'rpe', total: 2, baseRpe: 5 });
    assert.deepEqual([basso.days[0].exercises[0].sets.length, basso.days[0].exercises[0].sets[0].rpe], [1, '5'], 'mai meno di una serie né di RPE 5');
});
