// Numerosità del campione, con l'approssimazione normale corretta per la t (n + z²/4 tra gruppi, n + z²/2 appaiato): dà gli stessi numeri
// delle tabelle di Cohen per i casi usuali (d 0,5 all'80% → 64 per gruppo; appaiato → 34).
import { toNum } from '../../dataExchange/util.js';
import { chi2Inv, chi2SfNc, fInv, fSfNc, normCdf, normInv } from '../../research/logic/stats/distributions.js';
import { rapportoDi } from './caso.js';
import { disegnoDi } from './catalogo.js';
import { datiRaccolti, testUsato } from './piano.js';
import { conCluster, variabile } from './studio.js';

export const MODELLI = [
    { id: 'gruppi', label: 'Campioni indipendenti', campi: ['delta', 'ds'] },
    { id: 'prop', label: 'Due proporzioni', campi: ['p1', 'p2'] },
    { id: 'appaiato', label: 'Campioni appaiati', campi: ['delta', 'ds'] },
    { id: 'corr', label: 'Correlazione', campi: ['r'] },
    { id: 'prev', label: 'Prevalenza', campi: ['p', 'e'] },
];
// solo i modelli adatti al tipo di outcome primario
export const modelliDi = (studio) => { const cat = variabile(studio, studio.primario)?.type === 'cat'; return MODELLI.filter((m) => (cat ? m.id === 'prev' || (m.id === 'prop' && studio.gruppi.length > 1) : m.id !== 'prop')); };
export const modelloDi = (studio, d) => { const l = modelliDi(studio), m = usuale(studio, d); return l.some((x) => x.id === m) ? m : l[0].id; };
const usuale = (studio, d) => studio.campione?.modello || (d.appaiato || (d.tempi.length > 1 && !d.gruppi.length) ? 'appaiato' : d.gruppi.length ? 'gruppi' : 'prev');

const fra0e1 = (x) => x > 0 && x < 1;
// Studio a cluster: `cluster` = { m: persone per cluster, icc }. L'effetto del disegno 1 + (m - 1)·ICC aumenta le persone, e la correzione per la t
// vale sul numero di cluster, che è l'unità di analisi.
// `rapporto` = allocazione, per esempio [2, 1]: conta la coppia di bracci più piccola, con numerosità efficace 2/(1/n₁ + 1/n₂). `base` e `perGruppo` valgono per ogni unità del rapporto.
// → { base, perGruppo, totale } : base = valutabili per braccio, perGruppo = da arruolare contando le perdite. null se mancano i dati
const pesi = (rapporto, bracci) => (rapporto?.length > 1 ? rapporto : Array(Math.max(2, bracci || 2)).fill(1));
// quante volte serve la numerosità di un braccio 1:1, per ogni unità del rapporto
// due proporzioni (Julious e Campbell 2012, come R `power.prop.test`): [errore standard sotto H₀, sotto H₁] per un partecipante per unità del rapporto,
// sulla coppia di bracci più piccola e, se il rapporto non è 1:1, nel verso meno favorevole
const erroriProp = (p1, p2, rapporto) => {
    const [a, b] = rapporto?.length > 1 ? [...rapporto].sort((x, y) => x - y) : [1, 1];
    return [[a, b], [b, a]].map(([n1, n2]) => { const p = (n1 * p1 + n2 * p2) / (n1 + n2); return [Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2)), Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2)]; });
};
const sbilancio = (rapporto) => { if (!(rapporto?.length > 1)) return 1; const [a, b] = [...rapporto].sort((x, y) => x - y); return (1 / a + 1 / b) / 2; };
// Tre o più bracci: potenza del test complessivo, F (medie, come R `power.anova.test`) o χ² (proporzioni), con distribuzione non centrale.
// Δ, o p₁ e p₂, separa i due bracci più distanti e gli altri stanno a metà: è la configurazione meno favorevole. Con bracci diseguali conta la coppia peggiore.
const decentra = ({ modello, delta, ds, p1, p2 }, unita, w) => {
    const W = w.reduce((a, b) => a + b, 0), k = w.length, N = unita * W, medie = modello === 'prop', [alto, basso, mezzo] = medie ? [p1, p2, (p1 + p2) / 2] : [Math.abs(delta) / ds, 0, Math.abs(delta) / ds / 2];
    let lambda = Infinity;
    w.forEach((_, i) => w.forEach((__, j) => { if (i === j) return; const mu = w.map((___, h) => (h === i ? alto : h === j ? basso : mezzo)), m = mu.reduce((a, x, h) => a + w[h] * x, 0) / W; lambda = Math.min(lambda, (unita * mu.reduce((a, x, h) => a + w[h] * (x - m) ** 2, 0)) / (medie ? m * (1 - m) : 1)); }));
    return { lambda, k, N, prop: medie };
};
const potenzaPiu = (dati, unita, w) => {
    const { lambda, k, N, prop } = decentra(dati, unita, w);
    if (prop) return chi2SfNc(chi2Inv(dati.alfa, k - 1), k - 1, lambda);
    return N - k < 1 ? 0 : fSfNc(fInv(dati.alfa, k - 1, N - k), k - 1, N - k, lambda);
};
const cercaPiu = (dati, potenza, w) => { if (dati.modello === 'prop' ? dati.p1 === dati.p2 : !(Math.abs(dati.delta) / dati.ds > 0)) return NaN; let lo = 1, hi = 2; while (potenzaPiu(dati, hi, w) < potenza) { lo = hi; hi *= 2; if (hi > 1e6) return NaN; } while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (potenzaPiu(dati, m, w) < potenza) lo = m; else hi = m; } return hi; };
export const numerosita = ({ modello, delta, ds, r, p, e, p1, p2, alfa = 0.05, potenza = 0.8, perdita = 0, bracci = 1, cluster, rapporto }) => {
    if (!fra0e1(alfa) || !fra0e1(potenza) || !(perdita >= 0 && perdita < 0.9)) return null;
    const za = normInv(1 - alfa / 2), zb = normInv(potenza), d = Math.abs(delta) / ds, w = pesi(rapporto, bracci), quote = w.reduce((a, b) => a + b, 0), k1 = sbilancio(rapporto), piu = w.length > 2;
    const n = piu && modello === 'gruppi' && !cluster ? cercaPiu({ modello, delta, ds, alfa }, potenza, w)
        : piu && modello === 'prop' ? (fra0e1(p1) && fra0e1(p2) ? cercaPiu({ modello, p1, p2, alfa }, potenza, w) : NaN)
        : modello === 'gruppi' ? (d > 0 ? k1 * ((2 * (za + zb) ** 2) / d ** 2 + za ** 2 / 4) : NaN)
        : modello === 'appaiato' ? (d > 0 ? (za + zb) ** 2 / d ** 2 + za ** 2 / 2 : NaN)
        : modello === 'prop' ? (fra0e1(p1) && fra0e1(p2) && p1 !== p2 ? Math.max(...erroriProp(p1, p2, rapporto).map(([h0, h1]) => ((za * h0 + zb * h1) / (p1 - p2)) ** 2)) : NaN)
        : modello === 'corr' ? (Math.abs(r) > 0 && Math.abs(r) < 1 ? ((za + zb) / Math.atanh(Math.abs(r))) ** 2 + 3 : NaN)
        : fra0e1(p) && fra0e1(e) ? (za ** 2 * p * (1 - p)) / e ** 2 : NaN;
    if (cluster && modello === 'gruppi') {
        const m = cluster.m * (1 - perdita), deff = 1 + (m - 1) * cluster.icc;
        if (!(m >= 1) || !(cluster.icc >= 0 && cluster.icc < 1) || !(d > 0)) return null;
        const k = piu ? cercaPiu({ modello, delta, ds: ds * Math.sqrt(deff / m), alfa }, potenza, w) : Math.max(2, Math.ceil(k1 * (((2 * (za + zb) ** 2) / d ** 2) * (deff / m) + za ** 2 / 4) - 1e-9));
        return { base: Math.round(k * m), perGruppo: k * cluster.m, totale: k * cluster.m * quote, d, cluster: k, deff };
    }
    if (!Number.isFinite(n)) return null;
    const base = Math.max(modello === 'corr' ? 4 : 2, Math.ceil(n - 1e-9)), perGruppo = Math.ceil(base / (1 - perdita) - 1e-9), quanti = ['gruppi', 'prop'].includes(modello) ? quote : 1;
    return { base, perGruppo, totale: perGruppo * quanti, d };
};
// tre o più bracci: [dati con la DS del cluster, unità di analisi], oppure null
const piuBracci = ({ modello, delta, ds, p1, p2, alfa = 0.05, perdita = 0, cluster }, unita, w) => {
    if (!(w.length > 2 && ['gruppi', 'prop'].includes(modello))) return null;
    const m = cluster && cluster.m * (1 - perdita);
    return [{ modello, delta, ds: m ? ds * Math.sqrt((1 + (m - 1) * cluster.icc) / m) : ds, p1, p2, alfa }, m ? unita / m : unita];
};
// la statistica z sotto H₁, in errori standard sotto H₀: { media, ds }
const sottoH1 = ({ modello, delta, ds, r, p1, p2, alfa = 0.05, perdita = 0, cluster, rapporto }, unita) => {
    const za = normInv(1 - alfa / 2), d = Math.abs(delta) / ds, n = modello === 'gruppi' ? unita / sbilancio(rapporto) : unita;
    if (cluster && modello === 'gruppi') { const m = cluster.m * (1 - perdita), deff = 1 + (m - 1) * cluster.icc; return { media: Math.sqrt((Math.max(0, n / m - za ** 2 / 4) * (m / deff)) / 2) * d, ds: 1 }; }
    if (modello === 'prop') return erroriProp(p1, p2, rapporto).map(([h0, h1]) => ({ media: (Math.abs(p1 - p2) * Math.sqrt(unita)) / h0, ds: h1 / h0 })).sort((a, b) => (a.media - za) / a.ds - (b.media - za) / b.ds)[0];
    return { media: modello === 'gruppi' ? Math.sqrt(Math.max(0, n - za ** 2 / 4) / 2) * d : modello === 'appaiato' ? Math.sqrt(Math.max(0, n - za ** 2 / 2)) * d : modello === 'corr' ? Math.sqrt(Math.max(0, n - 3)) * Math.atanh(Math.abs(r)) : NaN, ds: 1 };
};
// potenza raggiunta con n persone valutabili (per braccio, o per unità del rapporto di allocazione), per la curva
export const potenzaCon = (dati, unita) => {
    const w = pesi(dati.rapporto, dati.bracci || 1), piu = piuBracci(dati, unita, w);
    if (piu) return potenzaPiu(...piu, w);
    const h1 = sottoH1(dati, unita);
    return normCdf((h1.media - normInv(1 - (dati.alfa ?? 0.05) / 2)) / h1.ds);
};
// Le distribuzioni della statistica test sotto H₀ e H₁ con n persone valutabili, per la figura: le stesse del calcolo qui sopra.
// → { stat, critico, code, alfa, potenza, punti: [[x, densità H₀, densità H₁]], centri: [H₀, H₁] } o null (la prevalenza non ha un test)
export const distribuzioni = (dati, unita, passi = 240) => {
    if (dati.modello === 'prev') return null;
    const alfa = dati.alfa ?? 0.05, w = pesi(dati.rapporto, dati.bracci || 1), piu = piuBracci(dati, unita, w), potenza = potenzaCon(dati, unita), serie = (lo, hi, f0, f1) => Array.from({ length: passi + 1 }, (_, i) => { const x = lo + ((hi - lo) * i) / passi; return [x, f0(x), f1(x)]; });
    if (!(potenza > 0 && potenza <= 1)) return null;
    if (!piu) {
        const { media, ds } = sottoH1(dati, unita), g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
        return { stat: 'z', critico: normInv(1 - alfa / 2), code: 2, alfa, potenza, centri: [0, media], punti: serie(-3.6, media + 3.6 * ds, (x) => g(x, 0, 1), (x) => g(x, media, ds)) };
    }
    const { lambda, k, N, prop } = decentra(...piu, w), gl = k - 1, sf = prop ? (x, l) => chi2SfNc(x, gl, l) : (x, l) => fSfNc(x, gl, N - k, l), critico = prop ? chi2Inv(alfa, gl) : fInv(alfa, gl, N - k);
    let hi = critico * 2; while (sf(hi, lambda) > 0.002 && hi < critico * 60) hi *= 1.15;
    const e = hi / 2000, dens = (l) => (x) => Math.max(0, (sf(Math.max(0, x - e), l) - sf(x + e, l)) / (x < e ? x + e : 2 * e)), punti = serie(0, hi, dens(0), dens(lambda)), alto = (j) => punti.reduce((a, p) => (p[j] > a[j] ? p : a))[0];
    return { stat: prop ? 'χ²' : 'F', critico, code: 1, alfa, potenza, centri: [alto(1), alto(2)], punti };
};

// ---------------- la numerosità dello studio, dal protocollo ----------------
// campo → [nome, divisore, unità, valore iniziale]
export const CAMPI = { delta: ['Differenza attesa (Δ)', 1], ds: ['Deviazione standard (DS)', 1], rho: ['Correlazione con il valore basale (ρ)', 1, '', '0,5'], r: ['Correlazione attesa (r)', 1], p1: ['Proporzione attesa (p₁)', 100, '%'], p2: ['Proporzione attesa (p₂)', 100, '%'], p: ['Prevalenza attesa', 100, '%'], e: ['Margine di errore', 100, '%'], alfa: ['Errore di I tipo (α)', 100, '%', '5'], potenza: ['Potenza (1 - β)', 100, '%', '80'], perdita: ['Tasso di drop-out', 100, '%', '10'], m: ['Partecipanti per cluster', 1], icc: ['ICC', 1] };
export const EFFETTI = [['', 'Δ e DS'], ['0.2', 'Piccolo, d = 0,2'], ['0.5', 'Medio, d = 0,5'], ['0.8', 'Grande, d = 0,8']]; // valori convenzionali di Cohen (1992)
const CONVENZIONALI = { delta: 0.5, ds: 1, r: 0.3, p: 0.5, e: 0.05 }; // finché mancano i dati dell'utente: stima provvisoria, che non diventa mai il numero dello studio da sola
export const medie = (modello) => ['gruppi', 'appaiato'].includes(modello);
// il test dichiarato aggiusta per il valore basale? Allora conta la DS residua, DS √(1 - ρ²) (Borm 2007). Per il modello misto è prudente: con dati mancanti rende di più
export const aggiustato = (studio, modello) => modello === 'gruppi' && studio.tempi.length > 1 && ['ancova', 'mmrm'].includes(testUsato(studio));
const EFFICIENZA_RANGHI = 3 / Math.PI; // efficienza asintotica relativa dei test per ranghi con dati normali
// → { modello, dati, r, provvisoria } : r = numerosita(...) o null; provvisoria = stesso calcolo con valori convenzionali (`finti`), solo se mancano quelli dell'utente
export const calcolo = (studio, c = studio.campione || {}) => {
    const modello = modelloDi({ ...studio, campione: c }, disegnoDi(studio)), campi = MODELLI.find((x) => x.id === modello).campi;
    const v = Object.fromEntries(Object.keys(CAMPI).map((k) => [k, toNum(String(c[k] ?? '').trim() ? c[k] : CAMPI[k][3]) / CAMPI[k][1]]));
    if (medie(modello) && c.effetto) Object.assign(v, { delta: Number(c.effetto), ds: 1 });
    const cluster = conCluster(studio) ? { m: v.m, icc: v.icc } : undefined, base = { ...v, modello, bracci: studio.gruppi.length, rapporto: rapportoDi(studio), perdita: v.perdita || 0, cluster };
    const conDs = (x) => (medie(modello) ? { ...x, ds: x.ds * (aggiustato(studio, modello) ? (Math.abs(x.rho) < 1 ? Math.sqrt(1 - x.rho ** 2) : NaN) : 1) / (testUsato(studio) === 'nonparametric' ? Math.sqrt(EFFICIENZA_RANGHI) : 1) } : x);
    const dati = conDs(base), r = numerosita(dati), vuoti = campi.every((k) => !Number.isFinite(v[k])) && campi.every((k) => k in CONVENZIONALI);
    const finti = !r && vuoti ? conDs({ ...base, ...Object.fromEntries(campi.map((k) => [k, CONVENZIONALI[k]])) }) : null;
    return { modello, dati, r, provvisoria: finti && numerosita(finti), finti };
};
// c'è un calcolo con un test, da disegnare?
export const conPotenza = (studio) => { const { modello, r } = calcolo(studio); return !!r && modello !== 'prev'; };
const CONTA = ['campione', 'gruppi', 'test', 'primario', 'tempi', 'disegno', 'random', 'periodi'];
// Il numero calcolato segue il protocollo (bracci, test, outcome, allocazione) finché non lo si scrive a mano e la raccolta non è iniziata.
// Cambiando outcome, Δ e DS dell'altra variabile non valgono più
export const seguiProtocollo = (prima, dopo) => {
    if (prima === dopo || prima.id !== dopo.id || CONTA.every((k) => prima[k] === dopo[k]) || datiRaccolti(dopo) || dopo.soggetti.some((s) => s.rnd)) return dopo;
    const n = prima.primario && prima.primario !== dopo.primario && dopo.campione ? { ...dopo, campione: { ...dopo.campione, delta: '', ds: '', p1: '', p2: '' } } : dopo;
    if (n.target !== prima.target || !String(prima.target || '').trim()) return n;
    const era = calcolo(prima).r;
    if (!era || String(era.totale) !== String(prima.target)) return n;
    const ora = calcolo(n).r;
    return { ...n, target: ora ? String(ora.totale) : '' };
};
