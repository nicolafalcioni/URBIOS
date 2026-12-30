// Gli obiettivi di ogni pasto: quota del giorno, calorie, grammi e % dei macro. Ogni numero si scrive e gli altri si ricalcolano. Pura (niente React).
//
// La quota sta nella ripartizione (ripartizione.js), la stessa che si vede negli Obiettivi per quella giornata. Nel pasto si salvano solo i macro scritti a mano, in percentuale e senza arrotondare:
//   meal.macro  { unita: '%', c, p, f, ordine: [ultimo scritto, penultimo] }, % delle calorie del pasto
// Il resto si ricava ogni volta, così non può scollarsi.
//
// Regole
//   1. il giorno non cambia: se un pasto prende di più, gli altri prendono di meno
//   2. calorie = 4 × carboidrati + 4 × proteine + 9 × grassi, e le tre % fanno sempre 100
//   3. cambiando le calorie le % dei macro restano; cambiando un macro restano le calorie e l'altro scritto per ultimo; si sposta il terzo (se nessuno era scritto, gli altri due insieme)
//   4. un numero impossibile si ferma al massimo e lo dice (`limite`)
import { haMacro } from './macroPasto.js';
import { NIENTE, assegna, cambiaQuota, num, quoteDi, somma, tondi } from './ripartizione.js';

export const PER_G = { c: 4, p: 4, f: 9 };
export const NUTRIENTI = ['c', 'p', 'f'];
const stringi = (v) => (v > NIENTE ? Math.min(100, v) : 0);
const terna = (fn) => Object.fromEntries(NUTRIENTI.map((k) => [k, fn(k)]));
// porta tre numeri a fare 100, nelle stesse proporzioni; se sono tutti zero vale `altrimenti`
const aCento = (x, altrimenti) => { const s = somma(NUTRIENTI.map((k) => num(x?.[k]))); return s > 0 ? terna((k) => (num(x[k]) * 100) / s) : altrimenti; };
const PARI = { c: 50, p: 20, f: 30 };

// i macro scritti nel pasto, in % che fanno 100: anche quelli salvati in grammi o a metà. null = segue il giorno
const macroScritti = (macro, kcal, giorno) => {
    if (!haMacro(macro)) return null;
    const dato = terna((k) => (macro.unita === '%' ? num(macro[k]) : kcal > 0 ? (num(macro[k]) * PER_G[k] * 100) / kcal : num(macro[k]) * PER_G[k]));
    const vuoti = NUTRIENTI.filter((k) => macro[k] === '' || macro[k] === undefined || macro[k] === null), resto = 100 - somma(Object.values(dato));
    if (vuoti.length && resto > 0) { const g = somma(vuoti.map((k) => giorno[k])); vuoti.forEach((k) => { dato[k] = g > 0 ? (resto * giorno[k]) / g : resto / vuoti.length; }); }
    return aCento(dato, giorno);
};

// Gli obiettivi esatti di tutti i pasti: [{ id, quota, kcal, c, p, f, pct: { c, p, f }, suaQuota, suoiMacro }], dove suaQuota e suoiMacro dicono se sono scritti a mano
// kcal: calorie del giorno; macro: % del giorno; dist: la ripartizione della giornata
export const obiettiviPasti = ({ meals = [], kcal = 0, macro, dist = [] }) => {
    const voci = assegna(meals, dist), K = num(kcal), giorno = aCento(macro, PARI), quote = quoteDi(meals, dist), k = quote.map((q) => (K * q) / 100);
    const suoi = meals.map((m, i) => macroScritti(m.macro, k[i], giorno));
    // chi segue il giorno si divide quello che resta: così la somma dei pasti torna uguale agli obiettivi del giorno
    const resta = terna((x) => Math.max(0, somma(quote.map((q, i) => q * (giorno[x] - (suoi[i] ? suoi[i][x] : 0)))))), libero = aCento(resta, giorno);
    return meals.map((m, i) => {
        const pct = suoi[i] || libero;
        return { id: m.id, quota: quote[i], kcal: k[i], ...terna((x) => (k[i] * pct[x]) / 100 / PER_G[x]), pct: { ...pct }, suaQuota: Number(dist[voci[i]]?.mano) > 0, suoiMacro: !!suoi[i] };
    });
};

// quello che si legge: calorie, quote e % che sommate tornano anche da arrotondate
export const daMostrare = (obiettivi) => {
    const kcal = tondi(obiettivi.map((o) => o.kcal)), quota = tondi(obiettivi.map((o) => o.quota), 0.1);
    return obiettivi.map((o, i) => { const p = tondi(NUTRIENTI.map((k) => o.pct[k])); return { ...o, kcal: kcal[i], quota: quota[i], ...terna((k) => Math.round(o[k])), pct: terna((k) => p[NUTRIENTI.indexOf(k)]) }; });
};

const metti = (meals, id, patch) => meals.map((m) => (m.id === id ? { ...m, ...patch } : m));

// un pasto fuori dalla ripartizione ci entra, in fondo; con lui quelli fuori che vengono prima, a zero: due con lo stesso nome non si scambiano la quota
const conQuota = ({ meals, dist = [] }, id, v) => {
    const i = meals.findIndex((m) => m.id === id), voci = assegna(meals, dist);
    if (voci[i] >= 0) return cambiaQuota(dist, voci[i], v);
    const tutte = [...dist, ...meals.slice(0, i + 1).filter((_, j) => voci[j] < 0).map((m) => ({ id: `m-${m.id}`, name: String(m.title || '').trim() || 'Pasto', value: 0 }))];
    return cambiaQuota(tutte, tutte.length - 1, v);
};

const conPct = (g, id, k, v) => {
    const m = g.meals.find((x) => x.id === id), ora = obiettiviPasti(g).find((o) => o.id === id), q = stringi(v), resto = 100 - q;
    const prima = (Array.isArray(m.macro?.ordine) ? m.macro.ordine : []).filter((x, i, l) => x !== k && NUTRIENTI.includes(x) && l.indexOf(x) === i);
    const [a, b] = NUTRIENTI.filter((x) => x !== k), pct = { [k]: q };
    if (prima.length) { const fermo = prima[0], altro = fermo === a ? b : a; pct[fermo] = Math.min(resto, ora.pct[fermo]); pct[altro] = resto - pct[fermo]; }
    else {
        const giorno = aCento(g.macro, PARI), peso = [ora.pct, giorno].find((x) => x[a] + x[b] > NIENTE) || { [a]: 1, [b]: 1 };
        pct[a] = (resto * peso[a]) / (peso[a] + peso[b]); pct[b] = resto - pct[a];
    }
    return metti(g.meals, id, { macro: { unita: '%', ...terna((x) => pct[x]), ordine: [k, ...prima].slice(0, 2) } });
};

// Scrive un numero nella riga «Obiettivo» di un pasto e ricalcola il resto.
// voce: 'quota' | 'kcal' | 'c' | 'p' | 'f' (grammi) | 'pct.c' | 'pct.p' | 'pct.f'
// → { meals, dist, limite } (meals per i macro, dist per la quota) dove `limite` è il massimo possibile, se si è chiesto di più; null se non c'è niente da cambiare
export const scriviObiettivo = ({ id, voce, valore, ...g }) => {
    const K = num(g.kcal), v = Math.round((typeof valore === 'number' ? valore : parseFloat(String(valore ?? '').replace(',', '.'))) * 1000) / 1000;
    if (!Number.isFinite(v) || v < 0 || !(g.meals || []).some((m) => m.id === id)) return null;
    const quota = (q, tetto) => { const dist = conQuota(g, id, q); return { meals: g.meals, dist, limite: v > tetto || (dist.length === 1 && Math.abs(q - 100) > NIENTE) ? tetto : null }; };
    if (voce === 'quota') return quota(v, 100);
    if (voce === 'kcal') return K > 0 ? quota((v * 100) / K, K) : null;
    const [tipo, sotto] = String(voce).split('.'), k = tipo === 'pct' ? sotto : tipo;
    if (!NUTRIENTI.includes(k)) return null;
    if (tipo === 'pct') return { meals: conPct(g, id, k, v), dist: g.dist, limite: v > 100 ? 100 : null };
    if (!(K > 0)) return null;
    let dist = g.dist, ora = obiettiviPasti(g).find((o) => o.id === id);
    if (!(ora.kcal > NIENTE)) { // un pasto ancora senza calorie: quelle che servono per quei grammi, coi macro che ha già
        if (!v) return null;
        dist = conQuota(g, id, ((v * PER_G[k]) / (ora.pct[k] > 0 ? ora.pct[k] / 100 : 1) / K) * 100);
        ora = obiettiviPasti({ ...g, dist }).find((o) => o.id === id);
    }
    const massimo = ora.kcal / PER_G[k];
    return { meals: conPct({ ...g, dist }, id, k, (v / massimo) * 100), dist, limite: v > massimo + 1e-6 ? Math.floor(massimo + 1e-6) : null };
};

// i macro che i pasti, sommati, chiedono oltre quelli del giorno: succede solo se nessun pasto libero può più compensare → [{ k, chiesti, giorno }] in grammi
export const oltreIlGiorno = (g) => {
    const ob = obiettiviPasti(g), giorno = aCento(g.macro, PARI);
    return NUTRIENTI.map((k) => ({ k, chiesti: Math.round(somma(ob.map((o) => o[k]))), giorno: Math.round((num(g.kcal) * giorno[k]) / 100 / PER_G[k]) })).filter((x) => x.chiesti > x.giorno + 1);
};

// i macro del pasto tornano a seguire il giorno
export const togliMacro = (meals, id) => meals.map((m) => { if (m.id !== id) return m; const { macro: _m, ...resto } = m; return resto; });

// gli stessi macro in tutti i giorni, pasto per pasto. Gli alimenti non si toccano (per le quote: ripartizioneOvunque)
export const macroOvunque = (days, dayId) => {
    const da = days.find((d) => d.id === dayId);
    if (!da) return days;
    return days.map((d) => {
        if (d.id === dayId) return d;
        const voci = assegna(d.meals, da.meals.map((m) => ({ name: m.title })));
        return { ...d, meals: d.meals.map((m, i) => {
            if (voci[i] < 0) return m;
            const { macro: _m, ...via } = m, x = da.meals[voci[i]];
            return { ...via, ...(x.macro && { macro: { ...x.macro } }) };
        }) };
    });
};
