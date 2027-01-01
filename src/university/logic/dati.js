// Dallo studio alle analisi e ai file. `datiStudio` ha la stessa forma del dataset di research/logic/dataset.js, così i pannelli
// di statistica (già verificati con R) funzionano senza modifiche ai conti.
import { toNum } from '../../dataExchange/util.js';
import { compareGroups, comparePaired, fmt, fmtP, sentence } from '../../research/logic/report.js';
import { clean, describe, frequencies, scarto, variance } from '../../research/logic/stats/descriptive.js';
import { fSf } from '../../research/logic/stats/distributions.js';
import { linearRegression } from '../../research/logic/stats/regression.js';
import { chiSquare, crosstab, mannWhitney, shapiroWilk, tTestIndependent } from '../../research/logic/stats/tests.js';
import { conCaso, livelliDi } from './caso.js';
import { coppiaP, risultatoCategorie } from './categorie.js';
import { conUnita, disegnoDi } from './catalogo.js';
import { modelloMisto } from './misto.js';
import { testUsato } from './piano.js';
import { basaliDi, campi, cellaDi, conCategorie, conCluster, derivateDi, derivati, incluso, inPeriodi, leggi, nomeCluster, sequenzaDi, uscito, variabile } from './studio.js';

export const DELTA = 'delta';
const FISSE = [{ key: 'sesso', label: 'Sesso', type: 'cat' }, { key: 'eta', label: 'Età', unit: 'anni', type: 'num' }];
const fisseDi = (studio) => [...FISSE, ...(studio.gruppi.length && !studio.muto ? [{ key: 'gruppo', label: 'Gruppo', type: 'cat' }] : []), ...(conCluster(studio) ? [{ key: 'cluster', label: 'Cluster', type: 'cat' }] : [])];
// le date non escono: servono solo a calcolare il giorno del ciclo
const variabiliDi = (studio) => [...campi(studio), ...derivateDi(studio)].filter((v) => v.type !== 'data');
const nomeGruppo = (studio, id) => studio.gruppi.find((g) => g.id === id)?.nome || '';

const fisse = (studio, s) => ({ sesso: s.sesso || '', eta: toNum(s.eta), gruppo: nomeGruppo(studio, s.gruppo), ...(conCluster(studio) ? { cluster: nomeCluster(s) } : {}) });
// le stesse misure servono a ogni test: si leggono una volta sola per ogni versione dello studio, che non si modifica mai sul posto
const lette = new WeakMap();
export const misure = (studio, s, tempo) => {
    if (!lette.has(studio)) lette.set(studio, new WeakMap());
    const di = lette.get(studio); if (!di.has(s)) di.set(s, {});
    return { ...(di.get(s)[tempo] ||= calcolaMisure(studio, s, tempo)) };
};
const calcolaMisure = (studio, s, tempo) => {
    const d = derivati(studio, s, tempo), basali = basaliDi(studio);
    return Object.fromEntries(variabiliDi(studio).map((v) => [v.key, v.key in d ? d[v.key] : leggi(v, s.valori?.[basali.has(v.key) ? studio.tempi[0].id : tempo]?.[v.key])]));
};
export const presente = (x) => (typeof x === 'number' ? Number.isFinite(x) : x !== '' && x !== undefined && x !== null);

// correzione di Holm (1979) per confronti multipli. voci: [{ r: { p } }] → le stesse con p corretto
// Un risultato si riporta solo se è intero: p tra 0 e 1, statistica e intervallo calcolabili. Tutto ciò che si mostra passa di qui
export const sano = (t) => !!t && !t.error && t.p >= 0 && t.p <= 1 && (!t.stat || Number.isFinite(t.stat.value)) && (!t.ci || t.ci.every(Number.isFinite));
export const holm = (voci) => { let max = 0; const p = new Map([...voci].sort((a, b) => a.r.p - b.r.p).map((v, i, l) => { max = Math.max(max, Math.min(1, (l.length - i) * v.r.p)); return [v, max]; })); return voci.map((v) => ({ ...v, p: p.get(v) })); };
// confronti a coppie dopo ANOVA o Kruskal-Wallis, con p corretto: [{ a, b (posizioni), nome, r, p }]
export const postHoc = (gruppi, parametric) => (gruppi.length < 3 ? [] : holm(gruppi.flatMap((x, a) => gruppi.slice(a + 1).map((y, k) => ({ a, b: a + 1 + k, nome: `${x.name} - ${y.name}`, r: parametric ? tTestIndependent(x.values, y.values) : mannWhitney(x.values, y.values) }))).filter((c) => sano(c.r))));
const nomiCoppia = (studio) => (inPeriodi(studio) ? ['Trattamento A', 'Trattamento B'] : [studio.tempi[0].nome, studio.tempi[studio.tempi.length - 1].nome]);
// quando = id di un tempo, oppure DELTA (ultima misurazione meno la prima, solo numeri)
// randomizzazione iniziata: chi non ha ancora un braccio non fa parte del campione descritto
export const conBraccio = (studio) => (disegnoDi(studio).caso && studio.soggetti.some((s) => s.gruppo || s.assegnato) ? { ...studio, soggetti: studio.soggetti.filter((s) => s.gruppo || s.assegnato) } : studio);
export const datiStudio = (studio, quando) => {
    const soggetti = studio.soggetti.filter((s) => incluso(studio, s));
    const primo = studio.tempi[0].id, ultimo = studio.tempi[studio.tempi.length - 1].id;
    const delta = quando === DELTA;
    const basali = basaliDi(studio);
    const elenco = variabiliDi(studio).filter((v) => !delta || (v.type === 'num' && !basali.has(v.key)));
    const rows = soggetti.map((s) => {
        const a = misure(studio, s, delta ? primo : quando), b = delta && misure(studio, s, ultimo);
        const valori = delta ? Object.fromEntries(elenco.map((v) => [v.key, scarto(a[v.key], b[v.key])])) : a;
        return { _code: s.codice, _pid: s.id, _date: '', ...fisse(studio, s), ...valori };
    });
    const vars = [...fisseDi(studio), ...elenco.map((v) => (delta ? { ...v, label: `Variazione ${v.label}` } : v))]
        .map((v) => {
            const pieni = rows.map((r) => r[v.key]).filter(presente);
            return { key: v.key, label: conUnita(v), type: v.type, dec: v.dec ?? 1, n: pieni.length, distinct: new Set(pieni.map(String)).size };
        })
        .filter((v) => v.n);
    return {
        level: quando, rows, vars, cluster: conCluster(studio), caso: conCaso(studio), nPatients: rows.length, nVisits: rows.length, tempi: nomiCoppia(studio),
        pairs: (key) => {
            // nel crossover la coppia è trattamento A e trattamento B, non primo e secondo periodo; senza sequenza il trattamento è ignoto
            const c = soggetti.filter((s) => !inPeriodi(studio) || (studio.periodi ? sequenzaDi(studio, s) : !studio.muto)).map((s) => { const x = [primo, ultimo].map((t) => misure(studio, s, t)[key]); return [...(cellaDi(studio, s, 0)?.trattamento === 'B' ? x.reverse() : x), s.codice, sequenzaDi(studio, s)]; }).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
            return { pre: c.map((x) => x[0]), post: c.map((x) => x[1]), codes: c.map((x) => x[2]), seq: c.map((x) => x[3]) };
        },
    };
};

const testoP = (p) => fmtP(p).replace(/^= /, '').replace(/(^| ),/, '$10,'); // «0,026», «< 0,001»

export { testoP };

// «Tabella 1»: come è fatto il campione, in tutto e per gruppo
export const tabella1 = (ds) => {
    const gruppi = ds.vars.some((v) => v.key === 'gruppo') ? [...new Set(ds.rows.map((r) => r.gruppo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it')) : [];
    const di = (key, g) => ds.rows.filter((r) => g === undefined || r.gruppo === g).map((r) => r[key]);
    const colonne = [`Totale (n = ${ds.rows.length})`, ...gruppi.map((g) => `${g} (n = ${di('gruppo', g).length})`)];
    const normale = (xs) => { const x = clean(xs); if (x.length >= 30) return true; const w = x.length >= 3 ? shapiroWilk(x) : null; return !!w && !w.error && w.p >= 0.05; };
    const righe = [];
    ds.vars.filter((v) => !['gruppo', 'cluster'].includes(v.key) && !/^(medas_|ipaq_\w+_[gm]$|q_.*_\d+$)/.test(v.key)).forEach((v) => {
        if (v.type === 'num') {
            const cf = gruppi.length > 1 ? compareGroups(gruppi.map((g) => ({ name: g, values: di(v.key, g) }))) : null;
            const media = cf && !cf.error ? cf.parametric : normale(di(v.key));
            const dec = Math.max(1, v.dec ?? 1), cella = (xs) => { const d = describe(xs); return !d.n ? '' : media ? `${fmt(d.mean, dec)}${d.n > 1 ? ` ± ${fmt(d.sd, dec)}` : ''}` : `${fmt(d.median, dec)} [${fmt(d.q1, dec)}; ${fmt(d.q3, dec)}]`; }; // un decimale almeno, come nelle altre tabelle: «6 ± 2» su una scala 0-10 dice poco
            const ok = cf && !cf.error && !cf.main.error;
            righe.push({ nome: v.label, n: v.n, celle: [cella(di(v.key)), ...gruppi.map((g) => cella(di(v.key, g)))], p: ok ? testoP(cf.main.p) : '', test: ok ? cf.main.test : '' });
            return;
        }
        let p = '', test = '';
        if (gruppi.length > 1) {
            const c = chiSquare(crosstab(di(v.key), di('gruppo')));
            const t = c.fisher || c;
            if (!c.error) { p = testoP(t.p); test = t.test; }
        }
        const conta = [undefined, ...gruppi].map((g) => frequencies(di(v.key, g)));
        righe.push({ nome: v.label, n: v.n, celle: conta.map(() => ''), p, test });
        conta[0].rows.forEach(({ value }) => righe.push({ nome: value, rientro: true, celle: conta.map((f) => { const r = f.rows.find((x) => x.value === value); return `${r?.count || 0} (${fmt(r?.pct || 0, 0)}%)`; }), p: '', test: '' }));
    });
    return { colonne, righe, conP: gruppi.length > 1 && !ds.cluster && !ds.caso }; // niente p nei cluster (persone non indipendenti) e nei trial randomizzati (le differenze basali sono dovute al caso per costruzione)
};

const coppieCluster = (ds, key) => {
    const c = ds.pairs(key), di = new Map(ds.rows.map((r) => [r._code, (r.cluster || '').toLowerCase()])), m = new Map(), seq = new Map();
    c.codes.forEach((x, i) => { const k = di.get(x); if (k) seq.set(k, c.seq[i]); if (k) m.set(k, [...(m.get(k) || []), [c.pre[i], c.post[i]]]); });
    const media = (l, j) => l.reduce((a, x) => a + x[j], 0) / l.length;
    return { pre: [...m.values()].map((l) => media(l, 0)), post: [...m.values()].map((l) => media(l, 1)), codes: [...m.keys()], seq: [...m.keys()].map((k) => seq.get(k)) };
};
// Crossover 2×2 (Hills e Armitage 1979; Senn 2002; Jones e Kenward 2014). Con d = B - A di ogni partecipante, τ = effetto del trattamento e π = periodo 2 - periodo 1:
// media di d in AB = τ + π, in BA = τ - π. Quindi τ è la semisomma e π la semidifferenza delle due medie; varianza comune, n1 + n2 - 2 gradi di libertà.
// È lo stesso risultato del modello lineare con soggetto, periodo e trattamento. Se le differenze non sono normali: Mann-Whitney tra le sequenze (Koch 1972).
export const crossover22 = (tutte, force = 'auto') => {
    const con = tutte.seq.map((q, i) => (q ? i : -1)).filter((i) => i >= 0), c = { pre: con.map((i) => tutte.pre[i]), post: con.map((i) => tutte.post[i]), seq: con.map((i) => tutte.seq[i]) };
    const di = (q) => c.pre.flatMap((a, i) => (c.seq[i] === q ? [scarto(a, c.post[i])] : [])), ab = di('AB'), ba = di('BA'), opposti = ba.map((x) => -x);
    if (ab.length < 2 || ba.length < 2) return null;
    const meta = (t) => ({ stat: t.stat, df: t.df, p: t.p, diff: t.diff / 2, ci: t.ci.map((x) => x / 2) }), opz = { welch: false };
    const tau = meta(tTestIndependent(ab, opposti, opz)), sp = Math.sqrt(((ab.length - 1) * variance(ab) + (ba.length - 1) * variance(ba)) / (ab.length + ba.length - 2));
    const groups = [['Trattamento A', c.pre], ['Trattamento B', c.post]].map(([name, x]) => { const d = describe(x); return { name, n: d.n, mean: d.mean, sd: d.sd, median: d.median, q1: d.q1, q3: d.q3 }; });
    const t = { ...tau, test: 't di Student per crossover 2×2, corretto per l’effetto periodo', effect: { name: 'dz di Cohen', value: tau.diff / sp }, groups, notes: [] };
    const w = mannWhitney(ab, opposti), u = { ...w, diff: w.diff / 2, ...(w.ci ? { ci: w.ci.map((x) => x / 2) } : {}), test: 'Mann-Whitney U per crossover 2×2 (Koch), corretto per l’effetto periodo', groups };
    const scelta = compareGroups([{ name: 'Sequenza AB', values: ab }, { name: 'Sequenza BA', values: opposti }], { force }), [main, alt] = scelta.parametric ? [t, u] : [u, t];
    return { n: con.length, res: { main, alt, checks: scelta.checks, parametric: scelta.parametric }, periodo: meta(tTestIndependent(ab, ba, opz)) };
};
// Il risultato dell'outcome, scelto dal disegno: con i bracci e più visite si confrontano le variazioni, nella stessa persona le due visite.
// → { modo, titolo, gruppi, res, coppie, frase } oppure { modo:'descrittivo', d } o { manca }
const frasePeriodo = (p, va) => { if (!sano(p)) return 'Effetto periodo (periodo 2 - periodo 1) non stimabile: varianza nulla.'; const dec = Math.max(1, va.dec ?? 1); return `Effetto periodo (periodo 2 - periodo 1): ${fmt(p.diff, dec)}${va.unit ? ` ${va.unit}` : ''}, IC 95% [${fmt(p.ci[0], dec)}; ${fmt(p.ci[1], dec)}], p ${/^</.test(testoP(p.p)) ? '' : '= '}${testoP(p.p)}.`; };
const conZero = (t) => t.replace(/([<=]) ,(\d)/g, '$1 0,$2'); // «p = ,003» → «p = 0,003», come nelle tabelle
// Nello studio a cluster l'unità di analisi è il cluster: una media per ciascuno, poi il confronto usuale
const mediePer = (rows, key) => {
    const m = new Map();
    rows.forEach((r) => { if (Number.isFinite(r[key]) && r.cluster) { const k = r.cluster.toLowerCase(); m.set(k, [...(m.get(k) || []), r[key]]); } });
    return [...m.values()].map((x) => x.reduce((a, b) => a + b, 0) / x.length);
};
// ANCOVA: valore all'ultima visita, aggiustato per valore basale e fattori usati per assegnare (a livelli, come nella randomizzazione).
// Bracci indipendenti. Con una visita sola restano i fattori; senza covariate non c'è niente da aggiustare → null
// Due bracci: t sulla differenza aggiustata. Tre o più: F parziale del braccio (modello con e senza braccio), medie aggiustate e contrasti a coppie con Holm
export const ancova = (studio, key) => {
    const d = disegnoDi(studio), piu = studio.tempi.length > 1, fattoriStrati = conCaso(studio) ? studio.random?.strati || [] : [];
    if (studio.muto || studio.gruppi.length < 2 || conCluster(studio) || d.appaiato || (!piu && !fattoriStrati.length)) return null;
    const chi = studio.soggetti.filter((s) => incluso(studio, s) && studio.gruppi.some((g) => g.id === s.gruppo)), primo = studio.tempi[0].id, ultimo = studio.tempi[studio.tempi.length - 1].id;
    const y = chi.map((s) => misure(studio, s, ultimo)[key]), base = piu ? chi.map((s) => misure(studio, s, primo)[key]) : null, livelli = chi.map((s) => livelliDi(studio, s));
    const X = base ? { basale: base } : {}, buoni = chi.map((_, i) => i).filter((i) => Number.isFinite(y[i]) && (!base || Number.isFinite(base[i])) && !livelli[i].includes(null));
    (livelli[0] || []).forEach((_, k) => [...new Set(buoni.map((i) => livelli[i][k]))].sort().slice(1).forEach((l) => { X[`f${k}_${l}`] = livelli.map((x) => (x[k] === null ? NaN : x[k] === l ? 1 : 0)); }));
    const bracci = studio.gruppi.filter((g) => buoni.some((i) => chi[i].gruppo === g.id));
    if (bracci.length < 2) return { test: 'ANCOVA', error: 'Servono almeno due bracci con dati completi.' };
    const yb = y.map((v, i) => (buoni.includes(i) ? v : NaN));
    // il modello con un braccio come riferimento: i coefficienti sono le differenze aggiustate da quello
    const modello = (rif) => linearRegression(yb, { ...Object.fromEntries(bracci.filter((g) => g !== rif).map((g) => [`g_${g.id}`, chi.map((s) => (s.gruppo === g.id ? 1 : 0))])), ...X });
    const m = modello(bracci.at(-1)), due = bracci.length === 2;
    if (m.error) return { test: 'ANCOVA', error: m.error };
    const c = m.coefs.find((x) => x.name === `g_${bracci[0].id}`), nomi = fattoriStrati.map((x) => variabile(studio, x.key)?.label || { sesso: 'Sesso', eta: 'Età' }[x.key]).filter(Boolean).map((x) => x.toLowerCase());
    const comune = { test: 'ANCOVA', n: m.n, resid: m.resid, covariate: [...(base ? ['valore basale'] : []), ...nomi], notes: [] };
    if (due) return { ...comune, stat: { name: 't', value: c.t }, df: m.df[1], p: c.p, stima: 'Differenza aggiustata', diff: c.b, ci: c.ci };
    const covariate = Object.keys(X);
    if (!covariate.length) return { test: 'ANCOVA', error: 'Fattori di stratificazione costanti nel campione: nessuna covariata da usare.' };
    const senza = linearRegression(yb, X), sq = (r) => r.resid.reduce((a, e) => a + e * e, 0), ssE = sq(m), ssB = sq(senza) - ssE, df = [bracci.length - 1, m.df[1]], F = ssB / df[0] / (ssE / df[1]);
    const medie = m.coefs.reduce((a, k) => a + (k.name === '(Intercetta)' ? k.b : covariate.includes(k.name) ? k.b * (buoni.reduce((s, i) => s + X[k.name][i], 0) / buoni.length) : 0), 0);
    const aggiustate = bracci.map((g) => ({ nome: g.nome, media: medie + (m.coefs.find((k) => k.name === `g_${g.id}`)?.b || 0), n: buoni.filter((i) => chi[i].gruppo === g.id).length }));
    const coppie = holm(bracci.slice(1).flatMap((rif, k) => { const r = modello(rif); return bracci.slice(0, k + 1).map((g) => { const q = r.coefs.find((x) => x.name === `g_${g.id}`); return { nome: `${g.nome} - ${rif.nome}`, x: g.nome, y: rif.nome, r: { p: q.p, diff: q.b, ci: q.ci } }; }); }));
    return { ...comune, stat: { name: 'F', value: F }, df, p: fSf(F, ...df), effect: { name: 'η² parziale', value: ssB / (ssB + ssE) }, aggiustate, coppie };
};
// l'outcome primario usa il test dichiarato nel protocollo (piano.js); gli altri la selezione automatica
export const risultato = (studio, key) => {
    const r = calcolaRisultato(studio, key), buono = (t) => (sano(t) ? t : null);
    if (!r.res) return r;
    if (!sano(r.res.main)) return { manca: `${studio.tempi.length > 1 ? 'La variazione è uguale in tutti i partecipanti' : 'Il valore è uguale in tutti i partecipanti di ogni gruppo'}: varianza nulla, test non applicabile.` };
    return { ...r, res: { ...r.res, alt: buono(r.res.alt) }, ...('aggiustata' in r ? { aggiustata: buono(r.aggiustata) } : {}), ...(r.misto ? { misto: sano(r.misto.main) && r.misto.perVisita.every((v) => sano(v.r)) ? r.misto : null } : {}) };
};
const calcolaRisultato = (studio, key) => {
    const force = key === studio.primario ? testUsato(studio) : 'auto';
    const va = variabile(studio, key);
    if (!va) return { manca: 'Outcome non definito.' };
    const d = disegnoDi(studio), piu = studio.tempi.length > 1, primo = studio.tempi[0], ultimo = studio.tempi[studio.tempi.length - 1], cl = conCluster(studio), unita = cl ? ' Unità di analisi: cluster (medie di cluster).' : '';
    if (studio.periodi && d.id === 'crossover' && !inPeriodi(studio)) return { manca: 'Analisi disponibile per il crossover 2×2: due sequenze (AB, BA) e due periodi.' };
    if (studio.muto && (studio.gruppi.length > 1 || d.appaiato)) return { chiuso: true, manca: `${studio.muto} I risultati per braccio si vedono dopo l’apertura del cieco dello studio, da fare a raccolta conclusa.` };
    if (va.type === 'cat') {
        if (!conCategorie(studio)) return { manca: `Un outcome a categorie richiede bracci indipendenti: con ${cl ? 'l’assegnazione a cluster' : 'misure ripetute sulla stessa persona'} servono modelli per dati correlati, non disponibili.` };
        const { rows } = datiStudio(studio, ultimo.id), bracci = studio.gruppi.length > 1 ? studio.gruppi.map((g) => ({ name: g.nome, values: rows.filter((r) => r.gruppo === g.nome).map((r) => r[key]).filter(presente) })) : [{ name: 'Campione', values: rows.map((r) => r[key]).filter(presente) }];
        return risultatoCategorie({ studio, v: va, bracci, force, quando: piu ? ultimo.nome : '', caso: d.id === 'gruppi', holm });
    }
    if (piu && (d.appaiato || !studio.gruppi.length)) {
        const tutte = datiStudio(studio, primo.id), c = cl ? coppieCluster(tutte, key) : tutte.pairs(key), nomi = nomiCoppia(studio), due = inPeriodi(studio) && crossover22(c, force), misto = modelloMisto(studio, key, { misure, holm }), conMmrm = force === 'mmrm';
        if (conMmrm && misto.error) return { manca: `Modello misto: ${misto.error}` };
        const usuale = due ? due.res : comparePaired(c.pre, c.post, { names: nomi, force: conMmrm ? 'parametric' : force }), res = conMmrm ? { main: misto.main, alt: usuale.main, parametric: true, checks: misto.checks } : usuale;
        return res.error ? { manca: `Dati insufficienti: almeno due ${cl ? 'cluster' : 'partecipanti'} con entrambe le rilevazioni.` } : { modo: 'appaiato', titolo: `${nomi[1]} - ${nomi[0]}`, nomi, res, misto: misto?.error ? null : misto, dichiarato: conMmrm, coppie: c, n: conMmrm ? misto.main.n : due ? due.n : c.pre.length, frase: conZero(sentence(res.main, { outcome: conUnita(va) })) + unita + (due && !studio.coperto ? ` ${frasePeriodo(due.periodo, va)}` : ''),
            ...(due && !studio.coperto ? { periodo: frasePeriodo(due.periodo, va) } : {}), ...(d.id === 'crossover' && !due ? { avviso: `Stima non corretta per l’effetto periodo: servono almeno due ${cl ? 'cluster' : 'partecipanti'} per sequenza.` } : {}) };
    }
    const quando = piu ? DELTA : primo.id, ds = datiStudio(studio, quando);
    if (studio.gruppi.length > 1) {
        const gruppi = studio.gruppi.map((g) => ({ name: g.nome, values: cl ? mediePer(ds.rows.filter((r) => r.gruppo === g.nome), key) : ds.rows.filter((r) => r.gruppo === g.nome).map((r) => r[key]) })).filter((g) => clean(g.values).length);
        const agg = ancova(studio, key), dichiarata = force === 'ancova' && agg;
        const misto = modelloMisto(studio, key, { misure, holm }), conMmrm = force === 'mmrm';
        if (conMmrm && misto.error) return { manca: `Modello misto: ${misto.error}` };
        if (dichiarata?.error) return { manca: `ANCOVA: ${agg.error}` };
        const usuale = compareGroups(gruppi, { force: dichiarata || conMmrm ? 'parametric' : force }), sw = dichiarata && shapiroWilk(agg.resid);
        const res = conMmrm ? { main: misto.main, alt: agg && !agg.error ? agg : usuale.main, parametric: true, checks: misto.checks } : !dichiarata || usuale.error ? usuale : { main: agg, alt: usuale.main, parametric: true, checks: [`Residui: ${sw.error ? 'numerosità insufficiente per il test di normalità' : `Shapiro-Wilk W = ${fmt(sw.stat.value, 3)}, p ${fmtP(sw.p)} (normalità ${sw.p >= 0.05 ? 'non rifiutata' : 'rifiutata'})`}.`, `Covariate: ${agg.covariate.join(', ')}.`] };
        const contrasti = conMmrm ? misto.coppie : dichiarata?.coppie, aggiustata = conMmrm ? misto.main : dichiarata;
        const due = gruppi.length === 2 ? `${gruppi[0].name} - ${gruppi[1].name}` : 'Tra i bracci';
        return res.error || res.main.error ? { manca: `Dati insufficienti: almeno due ${cl ? 'cluster' : 'partecipanti'} per braccio.` } : { modo: 'gruppi', titolo: due, res, gruppi, misto: misto?.error ? null : misto, dichiarato: conMmrm, aggiustata: dichiarata ? null : agg, contrasti: contrasti?.length > 0, coppie: contrasti ? contrasti.map((c) => ({ ...c, a: gruppi.findIndex((g) => g.name === c.x), b: gruppi.findIndex((g) => g.name === c.y) })) : postHoc(gruppi, res.parametric), n: gruppi.reduce((a, g) => a + clean(g.values).length, 0), frase: conZero(sentence(res.main, { outcome: aggiustata ? `${conUnita(va)}${piu ? ` a ${ultimo.nome}` : ''}${aggiustata.covariate.length ? `, aggiustat${conMmrm ? 'o' : 'a'} per ${aggiustata.covariate.join(' e ')}` : ''}` : `${piu ? 'variazione di ' : ''}${conUnita(va)}` })) + unita };
    }
    const x = describe(ds.rows.map((r) => r[key]));
    return x.n ? { modo: 'descrittivo', titolo: 'Media del campione', d: x, valori: clean(ds.rows.map((r) => r[key])), n: x.n, frase: `${conUnita(va)}: M = ${fmt(x.mean, va.dec ?? 1)}, DS = ${fmt(x.sd, va.dec ?? 1)}, n = ${x.n}.` } : { manca: 'Dati non ancora disponibili.' };
};

// stima, intervallo e p di un risultato, per la tabella di tutti gli outcome
export const inBreve = (r, v) => {
    if (r.manca) return ['-', '-', '-'];
    if (r.modo === 'prevalenza') return ['-', '-', '-'];
    if (r.modo === 'categorie') return r.misura && !r.caso ? [`${r.misura.rd.value > 0 ? '+' : ''}${fmt(r.misura.rd.value * 100, 1)}`, coppiaP(r.misura.rd.ci), testoP(r.res.main.p), 'differenza tra rischi, p.p.'] : r.misura?.or ? [fmt(r.misura.or.value), `${fmt(r.misura.or.ci[0])}; ${fmt(r.misura.or.ci[1])}`, testoP(r.res.main.p), 'odds ratio'] : ['-', '-', testoP(r.res.main.p)];
    // stima e p vengono dallo stesso test: differenza tra medie per i parametrici, di Hodges-Lehmann per quelli per ranghi
    const dec = Math.max(1, v.dec ?? 1), t = r.res && Number.isFinite(r.res.main.diff) ? r.res.main : null;
    if (r.modo === 'descrittivo') return [fmt(r.d.mean, dec), `${fmt(r.d.ci95[0], dec)}; ${fmt(r.d.ci95[1], dec)}`, '-'];
    return [t ? `${t.diff > 0 ? '+' : ''}${fmt(t.diff, dec)}` : '-', t?.ci ? `${fmt(t.ci[0], dec)}; ${fmt(t.ci[1], dec)}` : '-', testoP(r.res.main.p), r.res.main.stima ? r.res.main.stima.replace(/^Differenza /, '') : ''];
};

// Fogli per Excel e CSV: `largo` = una riga per soggetto, `lungo` = una riga per soggetto e misurazione
export const fogli = (studio) => {
    const soggetti = studio.soggetti.filter((s) => incluso(studio, s));
    const gen = fisseDi(studio), mis = variabiliDi(studio), piu = studio.tempi.length > 1;
    const col = (key, label = key) => ({ key, label, width: 16 });
    const nudo = (x) => (typeof x === 'number' ? (Number.isFinite(x) ? Number(x.toPrecision(12)) : '') : x);
    const riga = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, nudo(v)]));
    const nomeCol = (v, t) => (piu ? `${v.key}_${t.id}` : v.key);
    const celle = inPeriodi(studio) && !studio.coperto ? ['periodo', 'trattamento'] : []; // servono ai modelli misti; con il cieco svelerebbero la sequenza
    const persi = soggetti.some(uscito), DROP = { key: 'drop_out', label: 'Uscito dallo studio (sì, no)', type: 'cat', options: ['sì', 'no'] }, chi = (s) => ({ codice: s.codice, ...fisse(studio, s), ...(persi ? { drop_out: uscito(s) ? 'sì' : 'no' } : {}) });
    if (persi) gen.push(DROP); // con l'intention-to-treat chi è uscito c'è: si deve poter riconoscere
    const base = [col('codice'), ...gen.map((v) => col(v.key))];
    const largo = {
        name: 'Partecipanti',
        columns: [...base, ...studio.tempi.flatMap((t) => mis.map((v) => col(nomeCol(v, t))))],
        rows: soggetti.map((s) => riga({ ...chi(s), ...Object.assign({}, ...studio.tempi.map((t) => { const m = misure(studio, s, t.id); return Object.fromEntries(mis.map((v) => [nomeCol(v, t), m[v.key]])); })) })),
    };
    const lungo = { name: 'Misurazioni', columns: [...base, col('tempo'), ...celle.map((k) => col(k)), ...mis.map((v) => col(v.key))], rows: soggetti.flatMap((s) => studio.tempi.map((t, i) => riga({ ...chi(s), tempo: t.nome, ...(celle.length ? cellaDi(studio, s, i) || {} : {}), ...misure(studio, s, t.id) }))) };
    const calcolate = new Set(derivateDi(studio).map((v) => v.key));
    const voce = (colonna, v, tempo = '') => ({ colonna, descrizione: v.domanda || v.label, unita: v.unit || '', tipo: v.type === 'num' ? 'numerica' : 'categorica', valori: (v.options || []).join(' | '), tempo, origine: calcolate.has(v.key) ? 'calcolata da URBIOS' : 'raccolta' });
    const dizionario = {
        name: 'Codebook',
        columns: [['colonna', 'Colonna', 22], ['descrizione', 'Descrizione', 60], ['unita', 'Unità', 12], ['tipo', 'Tipo', 12], ['valori', 'Valori', 28], ['tempo', 'Misurazione', 16], ['origine', 'Origine', 20]].map(([key, label, width]) => ({ key, label, width })),
        rows: [{ colonna: 'codice', descrizione: 'Codice del partecipante', tipo: 'testo', origine: 'raccolta' }, ...gen.map((v) => voce(v.key, v)), ...studio.tempi.flatMap((t) => mis.map((v) => voce(nomeCol(v, t), v, piu ? t.nome : '')))],
    };
    return { largo, lungo, dizionario };
};
