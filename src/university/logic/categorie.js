// Outcome a categorie: frequenze per braccio, chi quadro di Pearson o test esatto di Fisher, rischio relativo e differenza tra rischi.
// L'evento è la categoria di interesse: con più di due categorie è facoltativo, e se c'è l'outcome si legge come evento contro tutte le altre.
import { fmt, fmtP } from '../../research/logic/report.js';
import { chiSquare, dueRischi, fisherRC, wilson } from '../../research/logic/stats/tests.js';

const SI = /^(s[iì]|yes|presente|positivo)$/i;
export const TUTTE = '*'; // evento dichiarato: nessuno, si confrontano tutte le categorie
export const eventoDi = (studio, v) => {
    const o = v.options || [], scelto = v.key === studio.primario ? studio.evento : '';
    if (o.includes(scelto)) return scelto;
    return o.length === 2 ? o.find((x) => SI.test(x)) || o[1] : '';
};
export const breveP = (p) => fmtP(p).replace(/^= /, '');
export const perc = (x, dec = 1) => `${fmt(x * 100, dec)}%`;
const conP = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${breveP(p)}`);
export const coppiaP = ([a, b], dec = 1) => `${fmt(a * 100, dec)}; ${fmt(b * 100, dec)}`;

// Regola di Cochran (1954): nelle 2×2 ogni frequenza attesa ≥ 5; nelle altre nessuna < 1 e al massimo il 20% < 5
const attese = (tab) => {
    const c = chiSquare({ table: tab });
    if (c.error) return { error: c.error };
    const l = c.expected.flat(), basse = l.filter((x) => x < 5).length, min = Math.min(...l);
    return { chi: c, min, basse, celle: l.length, ok: l.length === 4 ? !basse : min >= 1 && basse / l.length <= 0.2 };
};
// tab = righe per braccio, colonne per categoria. force = 'chi' | 'fisher' | 'auto'
const memo = new Map(); // il test esatto su tabelle grandi costa: si calcola una volta sola
export const confronta = (grezza, force = 'auto') => {
    const righe = grezza.filter((r) => r.some(Boolean)), usate = (righe[0] || []).map((_, j) => j).filter((j) => righe.some((r) => r[j])), tab = righe.map((r) => usate.map((j) => r[j])), k = `${force}${JSON.stringify(tab)}`;
    if (memo.has(k)) return memo.get(k);
    const a = tab.length > 1 && usate.length > 1 ? attese(tab) : { error: 'Una sola categoria osservata: test non calcolabile.' };
    const chi = !a.error && { ...a.chi, test: 'Chi quadro di Pearson', notes: [] }, f = !a.error && fisherRC(tab), esatto = force === 'fisher' || (force !== 'chi' && !a.ok);
    const out = a.error ? { error: a.error } : {
        main: esatto ? f : chi, alt: esatto ? chi : f,
        checks: [`Frequenze attese: minima ${fmt(a.min, 1)}, ${a.basse} ${a.basse === 1 ? 'cella' : 'celle'} su ${a.celle} sotto 5.`, `Chi quadro: ${a.ok ? 'approssimazione adeguata secondo la regola di Cochran.' : 'approssimazione non adeguata secondo la regola di Cochran, indicato il test esatto di Fisher.'}`],
    };
    if (memo.size > 200) memo.clear();
    memo.set(k, out);
    return out;
};

const statistica = (r) => (r.stat ? `${r.test}: χ²(${r.df}, N = ${r.n}) = ${fmt(r.stat.value)}, ${conP(r.p)}` : `Test esatto di Fisher${r.simulato ? ' (simulazione Monte Carlo)' : ''}: ${conP(r.p)}`);
// bracci = [{ name, values: [categoria] }]. caso = studio caso-controllo: i rischi non sono stimabili, si riporta l'odds ratio
export const risultatoCategorie = ({ studio, v, bracci, force, quando = '', caso, holm }) => {
    const evento = eventoDi(studio, v), osservate = bracci.flatMap((g) => g.values), ordine = [...(v.options || []), ...new Set(osservate)].filter((x, i, l) => l.indexOf(x) === i && osservate.includes(x));
    const livelli = evento ? [evento, 'Altro'] : ordine, conta = (xs) => (evento ? [xs.filter((x) => x === evento).length, xs.filter((x) => x !== evento).length] : ordine.map((o) => xs.filter((x) => x === o).length));
    const gruppi = bracci.filter((g) => g.values.length).map((g) => ({ nome: g.name, n: g.values.length, parti: conta(g.values) })), nome = v.label, dove = quando ? ` a ${quando}` : '';
    if (evento) gruppi.forEach((g) => { g.eventi = g.parti[0]; g.ic = wilson(g.eventi, g.n); });
    const celle = (g) => (evento ? `${g.eventi}/${g.n} (${perc(g.eventi / g.n)})` : livelli.map((l, i) => `${l} ${g.parti[i]} (${perc(g.parti[i] / g.n)})`).join(', '));
    const n = gruppi.reduce((a, g) => a + g.n, 0), base = { modo: 'categorie', nome, evento, livelli, gruppi, n };
    if (bracci.length < 2) {
        // senza bracci: prevalenza di ogni categoria
        if (!n) return { manca: 'Dati non ancora disponibili.' };
        const voci = ordine.map((o) => { const x = osservate.filter((y) => y === o).length; return { nome: o, eventi: x, n, ic: wilson(x, n) }; });
        return { ...base, modo: 'prevalenza', nome: v.label, titolo: 'Prevalenza nel campione', voci, frase: `${v.label}, n = ${n}: ${voci.map((x) => `${x.nome} ${x.eventi} (${perc(x.eventi / n)}, IC 95% ${coppiaP(x.ic)})`).join('; ')}.` };
    }
    if (gruppi.length < 2) return { manca: 'Dati insufficienti: serve almeno un partecipante per braccio.' };
    const res = confronta(gruppi.map((g) => g.parti), force);
    if (res.error) return { manca: res.error };
    const due = gruppi.length === 2, m = due && evento ? dueRischi(gruppi[0].eventi, gruppi[0].n, gruppi[1].eventi, gruppi[1].n) : null;
    const coppie = due ? [] : holm(gruppi.flatMap((x, a) => gruppi.slice(a + 1).map((y, k) => {
        const r = confronta([x.parti, y.parti], force), rd = evento && !caso ? dueRischi(x.eventi, x.n, y.eventi, y.n).rd.value * 100 : NaN;
        return { a, b: a + 1 + k, nome: `${x.nome} - ${y.nome}`, r: r.error ? r : { ...r.main, diff: rd } };
    })).filter((c) => !c.r.error));
    const ic = (x) => `${fmt(x.value)} (IC 95% ${fmt(x.ci[0])}; ${fmt(x.ci[1])})`;
    const misura = !m ? '' : caso ? (m.or ? ` Odds ratio ${ic(m.or)}.` : '') : `${m.rr ? ` Rischio relativo ${ic(m.rr)},` : ''} ${m.rr ? 'differenza' : 'Differenza'} tra rischi ${fmt(m.rd.value * 100, 1)} punti percentuali (IC 95% ${coppiaP(m.rd.ci)}).`;
    return { ...base, titolo: due ? `${gruppi[0].nome} - ${gruppi[1].nome}` : 'Tra i bracci', res, misura: m, caso, coppie, frase: `${nome}${evento ? ` (evento: ${evento})` : ''}${dove}. ${gruppi.map((g) => `${g.nome}: ${celle(g)}`).join('; ')}.${misura} ${statistica(res.main)}.` };
};
