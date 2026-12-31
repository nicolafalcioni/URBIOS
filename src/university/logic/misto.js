// Modello misto per misure ripetute (MMRM) sull'outcome di uno studio con tre o più visite (conti in research/logic/stats/mixed.js).
// Con i bracci: visite dopo la basale ~ braccio × visita + valore basale × visita + fattori di stratificazione; confronto principale all'ultima visita.
// Senza bracci: tutte le visite ~ visita; confronto principale ultima - prima.
// Covarianza non strutturata; se la stima non converge, simmetria composta. Usa anche chi ha visite mancanti (valido se mancano at random, MAR).
import { toNum } from '../../dataExchange/util.js';
import { fmt, fmtP } from '../../research/logic/report.js';
import { stimaMisto } from '../../research/logic/stats/mixed.js';
import { shapiroWilk } from '../../research/logic/stats/tests.js';
import { conCaso, livelliDi } from './caso.js';
import { disegnoDi } from './catalogo.js';
import { conCluster, incluso, variabile } from './studio.js';

export const MMRM = 'Modello misto per misure ripetute (MMRM)';
export const conMisto = (studio) => studio.tempi.length > 2 && !conCluster(studio) && disegnoDi(studio).id !== 'crossover' && (!disegnoDi(studio).appaiato || studio.gruppi.length < 2);

const prova = (nome, v) => ({ nome, F: v.F, df: v.df, p: v.p });
const calcola = (studio, key, { misure, holm }) => {
    const { tempi } = studio, con = studio.gruppi.length > 1, strati = con && conCaso(studio) ? studio.random?.strati || [] : [], chi = studio.soggetti.filter((s) => incluso(studio, s));
    const dati = chi.map((s) => ({ s, y: tempi.map((t) => misure(studio, s, t.id)[key]), livelli: strati.length ? livelliDi(studio, s) : [] })).filter((x) => !con || (Number.isFinite(x.y[0]) && !x.livelli.includes(null)));
    const errore = (error) => ({ error }), haDopo = (x) => x.y.slice(1).some(Number.isFinite);
    const bracci = con ? studio.gruppi.filter((g) => dati.some((x) => x.s.gruppo === g.id && haDopo(x))) : [null], di = (g) => dati.filter((x) => !g || x.s.gruppo === g.id);
    if (con && bracci.length < 2) return errore('servono almeno due bracci con dati.');
    // una visita entra nel modello se in ogni braccio ci sono almeno due valori
    const visite = tempi.map((_, i) => i).slice(con ? 1 : 0).filter((i) => bracci.every((g) => di(g).filter((x) => Number.isFinite(x.y[i])).length > 1)), T = visite.length, ultima = tempi.length - 1;
    if (!visite.includes(ultima) || (!con && !visite.includes(0))) return errore(`servono almeno due rilevazioni ${con ? 'per braccio all’ultima visita' : 'alla prima e all’ultima visita'}.`);
    if (T < (con ? 2 : 3)) return errore(`servono dati in almeno tre visite${con ? ', compresa quella basale' : ''}.`);
    const nel = dati.filter((x) => (con ? bracci.some((g) => g.id === x.s.gruppo) : true) && visite.some((i) => Number.isFinite(x.y[i]))), basale = nel.reduce((a, x) => a + x.y[0], 0) / nel.length, conBasale = con && nel.some((x) => x.y[0] !== nel[0].y[0]);
    // fattori di stratificazione come indicatori centrati: i coefficienti di braccio × visita sono già le medie aggiustate
    const dummy = strati.flatMap((_, k) => [...new Set(nel.map((x) => x.livelli[k]))].sort().slice(1).map((l) => { const f = nel.filter((x) => x.livelli[k] === l).length / nel.length; return (x) => (x.livelli[k] === l ? 1 : 0) - f; }));
    const nCelle = bracci.length * T, p = nCelle + (conBasale ? T : 0) + dummy.length, cella = (g, j) => g * T + j;
    const soggetti = nel.map((x) => {
        const t = visite.map((_, j) => j).filter((j) => Number.isFinite(x.y[visite[j]])), g = con ? bracci.findIndex((b) => b.id === x.s.gruppo) : 0;
        return { t, y: t.map((j) => x.y[visite[j]]), X: t.map((j) => { const r = new Array(p).fill(0); r[cella(g, j)] = 1; if (conBasale) r[nCelle + j] = x.y[0] - basale; dummy.forEach((f, k) => { r[p - dummy.length + k] = f(x); }); return r; }) };
    });
    let m = stimaMisto(soggetti, T, 'UN');
    const ripiego = !!m.error;
    if (ripiego) m = stimaMisto(soggetti, T, 'CS');
    if (m.error) return errore(m.error.replace(/^\p{Lu}/u, (c) => c.toLowerCase()));
    const riga = (...voci) => { const r = new Array(p).fill(0); voci.forEach(([i, v]) => { r[i] += v; }); return r; }, diff = (a, b, j) => riga([cella(a, j), 1], [cella(b, j), -1]), J = T - 1, tra = (j) => bracci.slice(1).map((_, i) => diff(i, bracci.length - 1, j));
    const settimane = tempi.map((t, i) => (i === 0 && !String(t.settimana ?? '').trim() ? 0 : toNum(t.settimana))), conSettimane = settimane.every((x, i) => Number.isFinite(x) && (!i || x > settimane[i - 1])), x = (i) => (conSettimane ? settimane[i] : i);
    const medie = bracci.map((g, a) => ({ nome: g ? g.nome : '', punti: [...(con ? [{ i: 0, x: x(0), media: basale }] : []), ...visite.map((i, j) => { const c = m.contrasto(riga([cella(a, j), 1])); return { i, x: x(i), media: c.diff, ci: c.ci, n: di(g).filter((s) => Number.isFinite(s.y[i])).length }; })] }));
    const nomi = strati.map((s) => variabile(studio, s.key)?.label || { sesso: 'Sesso', eta: 'Età' }[s.key]).filter(Boolean).map((s) => s.toLowerCase()), covariate = [...(conBasale ? ['valore basale'] : []), ...(dummy.length ? nomi : [])];
    const attese = nel.length * T, mancanti = attese - m.N, sw = shapiroWilk(m.residui);
    const comune = { test: MMRM, n: m.soggetti, osservazioni: m.N, covariate, notes: [] };
    const daT = (c, stima) => ({ ...comune, stat: { name: 't', value: c.t }, df: c.df, p: c.p, stima, diff: c.diff, ci: c.ci });
    let main, perVisita, globale, coppie = [];
    if (!con) {
        const j0 = visite.indexOf(0), da = (j) => m.contrasto(riga([j, 1], [j0, -1])), F = m.prova(visite.slice(1).map((_, k) => riga([k + 1, 1], [0, -1])));
        main = daT(da(J), 'Variazione media stimata');
        perVisita = holm(visite.map((i, j) => ({ i, j })).filter((v) => v.j !== j0).map(({ i, j }) => ({ visita: tempi[i].nome, r: da(j) })));
        globale = prova('Effetto della visita', F);
    } else {
        const due = bracci.length === 2, F = m.prova(bracci.slice(1).flatMap((_, a) => visite.slice(0, -1).map((__, j) => diff(a, bracci.length - 1, j).map((v, k) => v - diff(a, bracci.length - 1, J)[k]))));
        globale = prova('Interazione braccio × visita', F);
        const f = due ? null : m.prova(tra(J));
        main = { ...(due ? daT(m.contrasto(diff(0, 1, J)), 'Differenza aggiustata') : { ...comune, stat: { name: 'F', value: f.F }, df: f.df, p: f.p }), aggiustate: medie.map((g) => ({ nome: g.nome, media: g.punti.at(-1).media, n: g.punti.at(-1).n })) };
        perVisita = visite.map((i, j) => { if (due) { const r = m.contrasto(diff(0, 1, j)); return { visita: tempi[i].nome, r, p: r.p }; } const r = m.prova(tra(j)); return { visita: tempi[i].nome, r, p: r.p }; });
        if (!due) coppie = holm(bracci.flatMap((g, a) => bracci.slice(a + 1).map((h, k) => ({ x: g.nome, y: h.nome, nome: `${g.nome} - ${h.nome}`, r: m.contrasto(diff(a, a + 1 + k, J)) }))));
    }
    return {
        main, medie, perVisita, globale, coppie, asse: conSettimane ? 'Settimane' : 'Visita', tacche: [...new Set([0, ...visite])].map((i) => ({ x: x(i), nome: conSettimane ? fmt(settimane[i], Number.isInteger(settimane[i]) ? 0 : 1) : tempi[i].nome })), basaleComune: con,
        checks: [
            `Covarianza: ${ripiego ? 'simmetria composta, perché la stima con matrice non strutturata non converge' : 'matrice non strutturata'}.`,
            `Residui normalizzati: ${sw.error ? 'numerosità insufficiente per il test di normalità' : `Shapiro-Wilk W = ${fmt(sw.stat.value, 3)}, p ${fmtP(sw.p)} (normalità ${sw.p >= 0.05 ? 'non rifiutata' : 'rifiutata'})`}.`,
            `Dati mancanti: ${mancanti} rilevazioni su ${attese}${mancanti ? ` (${fmt((mancanti / attese) * 100, 1)}%), assunte missing at random (MAR)` : ''}.`,
            ...(covariate.length ? [`Covariate: ${covariate.map((c) => (c === 'valore basale' ? 'valore basale × visita' : c)).join(', ')}.`] : []),
        ],
    };
};
// la stima costa: una volta sola per ogni versione dello studio
const memo = new WeakMap();
export const modelloMisto = (studio, key, aiuti) => {
    if (studio.muto || !conMisto(studio)) return null;
    if (!memo.has(studio)) memo.set(studio, new Map());
    const m = memo.get(studio);
    if (!m.has(key)) m.set(key, calcola(studio, key, aiuti));
    return m.get(key);
};
