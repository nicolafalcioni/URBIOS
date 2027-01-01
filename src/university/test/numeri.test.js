// Prova d'urto dei calcoli: ogni disegno di studio con ogni test possibile, su dati normali e su dati al limite (costanti, ripetuti, pochissimi, mancanti, enormi, minuscoli).
// Per ogni studio si legge il documento dei risultati per intero e si pretende che:
//   1. non esca mai un valore impossibile (NaN, infinito, «= -», deviazione standard mancante);
//   2. ogni p-value stia tra 0 e 1, abbia la sua statistica e torni rifacendo il conto per un'altra strada (integrale numerico della distribuzione);
//   3. intervallo di confidenza, stima e p-value non si contraddicano;
//   4. le statistiche descrittive tornino ricalcolandole dai valori inseriti.
// I singoli test statistici sono confrontati con R in research/logic/stats/confronto-r.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaStudio, nuovoSoggetto, variabile, outcomeDi } from '../logic/studio.js';
import { DISEGNI } from '../logic/catalogo.js';
import { testPossibili } from '../logic/piano.js';
import { inBreve, risultato } from '../logic/dati.js';
import { documento } from '../logic/risultati.js';

// ---------------- la strada indipendente per i p-value ----------------
const area = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
// parte della distribuzione oltre il valore osservato, sul totale: così non servono la funzione gamma né le formule del programma
const interi = new Map(), quota = (k, f, a, x, b) => { if (!interi.has(k)) interi.set(k, area(f, a, b)); return area(f, x, b) / interi.get(k); };
const pT = (t, df) => quota(`t${df}`, (o) => Math.cos(o) ** (df - 1), 0, Math.atan(Math.abs(t) / Math.sqrt(df)), Math.PI / 2 - 1e-9);
const pF = (F, a, b) => quota(`F${a};${b}`, (o) => Math.sin(o) ** (a - 1) * Math.cos(o) ** (b - 1), 1e-9, Math.asin(Math.sqrt((a * F) / (a * F + b))), Math.PI / 2 - 1e-9);
const pChi = (x, k) => (x <= 0 ? 1 : quota(`c${k}`, (y) => y ** (k - 1) * Math.exp(-(y * y) / 2), 1e-9, Math.sqrt(x), 45));
const ricalcola = (nome, v, df) => (nome === 't' ? pT(v, df) : nome === 'F' ? pF(v, df[0], df[1]) : ['χ²', 'H'].includes(nome) ? pChi(v, df) : null);

// ---------------- studi di ogni forma ----------------
let seme = 11;
const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
const gauss = (m, ds) => m + ds * Math.sqrt(-2 * Math.log(caso())) * Math.cos(2 * Math.PI * caso());
// per ogni caso: valore di x per il partecipante i, visita t, braccio g; undefined = dato mancante
const CASI = {
    normali: (i, t, g, u) => (u.x + t * (g ? 0.5 : 2.5) + gauss(0, 1.5)).toFixed(1),
    costanti: () => '7.3',
    'costanti nel tempo': (i, t, g, u) => u.x.toFixed(1),
    'variazione uguale per tutti': (i, t, g, u) => (u.x + 0.1 * t).toFixed(1),
    'variazione uguale nel braccio': (i, t, g, u) => (u.x + 0.7 * t * (g + 1)).toFixed(1),
    'un braccio costante': (i, t, g, u) => (g ? '70.1' : (u.x + gauss(0, 2)).toFixed(1)),
    ripetuti: () => String(Math.round(3 + 1.2 * caso())),
    'uno solo diverso': (i, t) => (i === 0 && t ? '9' : '4'),
    mancanti: (i, t, g, u) => (caso() < 0.35 ? undefined : (u.x + t + gauss(0, 2)).toFixed(1)),
    'ultima visita quasi vuota': (i, t, g, u) => (t && i > 2 ? undefined : (u.x + gauss(0, 2)).toFixed(1)),
    enormi: (i, t, g, u) => String(Math.round(1e9 + u.x * 1e4 + t * 1e4 * caso())),
    minuscoli: (i, t, g, u) => (u.x * 1e-6 + t * 1e-6 * caso()).toFixed(9),
    asimmetrici: () => Math.exp(gauss(1, 1.4)).toFixed(2),
    negativi: () => gauss(0, 1).toFixed(2),
};
const crea = ({ disegno, bracci, visite, n, dati, random }) => {
    const s = creaStudio({ titolo: 'Prova', disegno, moduli: ['antropometria', 'proprie'], campi: { antropometria: ['peso', 'altezza'] }, primario: 'x', secondari: ['peso', 'fumo'] });
    s.variabili = [{ key: 'x', label: 'Misura', type: 'num', unit: 'u', dec: 1 }, { key: 'fumo', label: 'Fumo', type: 'cat', options: ['Sì', 'No'] }, { key: 'classe', label: 'Classe', type: 'cat', options: ['Bassa', 'Media', 'Alta'] }];
    s.popolazione = 'tutti'; s.target = '40';
    if (visite) s.tempi = Array.from({ length: visite }, (_, i) => ({ id: `t${i}`, nome: `Visita ${i + 1}`, settimana: String(i * 4) }));
    if (bracci) s.gruppi = Array.from({ length: bracci }, (_, i) => ({ id: `g${i}`, nome: `Braccio ${'ABC'[i]}`, cosa: '' }));
    if (random) s.random = { rapporto: {}, seme: '1', strati: [], blocchi: [2], ...random };
    for (let i = 0; i < n; i++) {
        const g = s.gruppi.length ? i % s.gruppi.length : 0, u = { x: gauss(70, 9) }, altezza = gauss(168, 8).toFixed(0), sesso = caso() < 0.5 ? 'F' : 'M';
        const valori = Object.fromEntries(s.tempi.map((t, k) => { const x = CASI[dati](i, k, g, u); return [t.id, { ...(x === undefined ? {} : { x }), peso: gauss(75 - k, 9).toFixed(1), altezza, fumo: caso() < 0.3 ? 'Sì' : 'No', classe: ['Bassa', 'Media', 'Alta'][Math.floor(caso() * 3)] }]; }));
        s.soggetti.push({ ...nuovoSoggetto(s), sesso, eta: String(Math.round(gauss(45, 10))), gruppo: s.gruppi[g]?.id || '', consenso: '2026-01-01', valori, ...(random?.metodo === 'cluster' ? { cluster: `Centro ${1 + (Math.floor(i / s.gruppi.length) % 4) * s.gruppi.length + g}` } : {}), ...(random ? { rnd: { strato: '', n: i + 1, data: '2026-01-01' } } : {}) });
    }
    return s;
};
const FORME = [
    ...DISEGNI.map((d) => ({ disegno: d.id })), { disegno: 'gruppi', bracci: 3 }, { disegno: 'coorte', visite: 2 }, { disegno: 'prepost', visite: 4 }, { disegno: 'prepost_gruppi', bracci: 3 },
    { disegno: 'prepost_gruppi', visite: 4 }, { disegno: 'prepost_gruppi', bracci: 3, visite: 3 }, { disegno: 'prepost_gruppi', random: { metodo: 'cluster' } },
    { disegno: 'prepost_gruppi', random: { metodo: 'blocchi', strati: [{ key: 'sesso' }] } }, { disegno: 'crossover', random: { metodo: 'cluster' } },
];

// ---------------- controlli ----------------
const VIETATI = /NaN|undefined|Infinity|∞|\bnull\b|\[object|= -(?![\d])|± -|(?<![\p{L}])-?\d+(,\d+)?e[+-]\d|p = 0,000/u;
const vicini = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-6, Math.abs(b)) + 1e-7;
const provaTest = (t, dove, rigoroso = true) => {
    if (!t || t.error) return 0;
    assert.ok(t.p >= 0 && t.p <= 1, `${dove}: p = ${t.p}`);
    const nome = t.stat?.name || (t.F !== undefined ? 'F' : t.t !== undefined ? 't' : ''), v = t.stat?.value ?? t.F ?? t.t;
    if (nome) assert.ok(Number.isFinite(v), `${dove}: p senza statistica`);
    if (t.effect && t.effect.name !== 'odds ratio') assert.ok(Number.isFinite(t.effect.value), `${dove}: dimensione dell'effetto ${t.effect.value}`);
    const df = [].concat(t.df ?? []), p = ricalcola(nome, v, t.df);
    if (p !== null && df.every((x) => x >= 1)) assert.ok(vicini(t.p, p, 2e-3), `${dove}: p ${t.p}, ricalcolato ${p} da ${nome}(${t.df}) = ${v}`);
    if (t.ci) {
        const [a, b] = t.ci, giu = 1e-9 * Math.max(Math.abs(a), Math.abs(b));
        assert.ok(a - giu <= t.diff && t.diff <= b + giu, `${dove}: la stima ${t.diff} è fuori da [${a}; ${b}]`);
        const fuori = a > giu || b < -giu;
        // stesso test per p e intervallo: con la t devono dire la stessa cosa sempre, con i ranghi a pari merito può cambiare di un soffio attorno a 0,05
        if (Math.abs(t.p - 0.05) > (rigoroso && nome === 't' ? 1e-6 : 0.02)) assert.equal(t.p < 0.05, fuori, `${dove}: p = ${t.p} ma IC [${a}; ${b}]`);
    }
    return 1;
};
const num = (x) => Number(x.replace(/\./g, '').replace(',', '.'));
// ciò che si legge: «t(97) = 2,31, p = 0,023» deve tornare, tenuto conto dell'arrotondamento
const provaScritto = (testo, dove) => {
    let n = 0;
    for (const m of testo.matchAll(/(?<![\p{L}])(t|F|χ²|H)\(([\d.,; ]+?)(?:, N = \d+)?\) = (-?[\d.]+,\d+), p (=|<) (0,\d+|1,000)(?!\d)/gu)) {
        const nome = m[1], cifre = nome === 'F' ? m[2].split(/; |, /).map(num) : [num(m[2])], v = Math.abs(num(m[3])), df = nome === 'F' ? cifre : cifre[0], p = num(m[5]);
        if (cifre.some((x) => x < 1)) continue;
        const alto = ricalcola(nome, Math.max(0, v - 0.0051), df), basso = ricalcola(nome, v + 0.0051, df);
        if (m[4] === '<') assert.ok(basso < p + 0.0001, `${dove}: «${m[0]}», ricalcolato ${basso}`);
        else assert.ok(p >= basso - 0.0015 && p <= alto + 0.0015, `${dove}: «${m[0]}», atteso tra ${basso} e ${alto}`);
        n += 1;
    }
    return n;
};
const provaDescrittive = (s, doc, dove) => {
    const t = doc.find((b) => b.tipo === 'tabella' && b.titolo === 'Statistiche descrittive'); if (!t || s.random?.metodo === 'cluster') return 0;
    const pulita = (x) => x.replace(/\u00a0/g, ' '); let da = false, n = 0;
    t.righe.forEach((r, i) => {
        if (!t.rientri[i]) { da = r[0].startsWith('Misura'); return; }
        if (!da || s.disegno === 'crossover') return;
        const [nomeT, nomeG] = s.tempi.length > 1 ? r[0].split(', ') : [s.tempi[0].nome, r[0]], tempo = s.tempi.find((x) => x.nome === nomeT), g = s.gruppi.find((x) => x.nome === nomeG);
        const xs = s.soggetti.filter((x) => !g || x.gruppo === g.id).map((x) => x.valori[tempo.id].x).filter((x) => x !== undefined).map(Number), m = xs.reduce((a, b) => a + b, 0) / xs.length, ds = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
        assert.equal(Number(r[1]), xs.length, `${dove}: n in ${r[0]}`);
        const [media, dev] = pulita(r[2]).split(' ± ');
        assert.ok(Math.abs(num(media) - m) <= 0.051 + 1e-9 * Math.abs(m), `${dove}: media ${media}, ricalcolata ${m}`);
        if (xs.length > 1) assert.ok(Math.abs(num(dev) - ds) <= 0.051 + 1e-6 * ds, `${dove}: DS ${dev}, ricalcolata ${ds}`);
        n += 1;
    });
    return n;
};
const provaStudio = (s, dove) => {
    let fatti = 0;
    outcomeDi(s).forEach((v) => {
        const r = risultato(s, v.key), qui = `${dove}, ${v.key}`;
        if (r.manca) { assert.ok(!VIETATI.test(r.manca), `${qui}: ${r.manca}`); return; }
        assert.ok(!VIETATI.test(r.frase), `${qui}: ${r.frase}`);
        inBreve(r, v).forEach((x) => assert.ok(!VIETATI.test(x), `${qui}: ${x}`));
        [['principale', r.res?.main], ['sensibilità', r.res?.alt], ['aggiustata', r.aggiustata], ['misto', r.misto?.main], ...(r.misto?.perVisita || []).map((x) => [x.visita, x.r]), ...(r.coppie?.length ? r.coppie.map((c) => [c.nome, c.r]) : [])].forEach(([nome, t]) => { fatti += provaTest(t, `${qui}, ${nome}`); });
        (r.coppie?.length ? r.coppie : []).forEach((c) => assert.ok(c.p >= c.r.p - 1e-12 && c.p <= 1, `${qui}: p corretto ${c.p} sotto ${c.r.p}`));
    });
    const doc = documento(s);
    doc.forEach((b) => {
        const parole = [b.testo, b.nome, b.titolo, b.nota, b.dati?.extra, ...(b.righe || []).flat(), ...(b.testa || [])].filter((x) => typeof x === 'string');
        parole.forEach((x) => { assert.ok(!VIETATI.test(x.replace(/\u00a0/g, ' ')), `${dove}, ${b.titolo || b.nome || 'testo'}: «${x.slice(0, 160)}»`); fatti += provaScritto(x.replace(/\u00a0/g, ' '), dove); });
        // un p in tabella vuole la sua statistica accanto (o l'intervallo, nei confronti a coppie)
        const iP = (b.testa || []).indexOf('p'), iS = (b.testa || []).indexOf('Statistica');
        if (iP > 0 && iS > 0) b.righe.forEach((r) => { if (/\d/.test(r[iP]) && !/Fisher/.test(r[0])) { assert.match(r[iS], /\d/, `${dove}, ${b.titolo}: p senza statistica in «${r[0]}»`); fatti += provaScritto(`${r[iS]}, p ${/^</.test(r[iP]) ? r[iP] : `= ${r[iP]}`}`.replace(/\u00a0/g, ' '), `${dove}, ${b.titolo}`); } });
    });
    return fatti + provaDescrittive(s, doc, dove);
};

FORME.forEach((forma) => {
    const nome = `${DISEGNI.find((d) => d.id === forma.disegno).label}${forma.bracci ? `, ${forma.bracci} bracci` : ''}${forma.visite ? `, ${forma.visite} visite` : ''}${forma.random ? `, ${forma.random.metodo}` : ''}`;
    test(`numeri: ${nome}`, () => {
        let fatti = 0; const guasti = [], prova = (s, dove) => { try { fatti += provaStudio(s, dove); } catch (e) { guasti.push(e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : e.stack.slice(0, 400)); } };
        Object.keys(CASI).forEach((dati) => [3, 7, 26].forEach((n) => {
            const s = crea({ ...forma, dati, n }), prove = testPossibili(s).map(([id]) => id);
            // ogni test dichiarabile sui casi più difficili; altrove basta la scelta automatica
            (n === 26 ? [...new Set(['auto', ...prove])] : ['auto', ...(prove.length ? [prove[Math.floor(caso() * prove.length)]] : [])]).forEach((t) => prova({ ...s, test: t }, `${nome}, ${dati}, n = ${n}, ${t}`));
            ['fumo', 'classe'].forEach((primario) => { if (n === 7 && dati === 'normali') prova({ ...s, primario, secondari: ['x'] }, `${nome}, ${primario}`); });
        }));
        assert.equal(guasti.length, 0, `${guasti.length} guasti\n${guasti.slice(0, 40).join('\n')}`);
        assert.ok(fatti > 40, `controllati solo ${fatti} numeri`);
    });
});
