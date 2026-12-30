// "Sistema i grammi": cerca le quantità che centrano kcal, macro e pasti del giorno spostandosi il meno possibile dal menù scritto.
// Pura (niente React). Ogni obiettivo è morbido: se gli alimenti non bastano si avvicina e dice cosa resta fuori, non si inventa grammi.
import { solve } from 'yalps';
import { macroGrams } from './macros.js';

export const PASSO = 5; // si pesa a passi di 5 g, come nel resto della dieta
export const MIN = 0.4, MAX = 2.5, TETTO = 500; // un alimento resta fra il 40% e il 250% di com'era, e non supera 500 g se non li superava già
export const PESO = { kcal: 100, c: 60, p: 60, f: 60, pasto: 8, spostamento: 4, massimo: 1 };
// dentro questo margine l'obiettivo è raggiunto: meglio toccare pochi alimenti che inseguire il grammo
export const AGIO = 0.03, AGIO_PASTO = 0.15;
export const SUO = { peso: 25, agio: 0.04 }; // un pasto con un obiettivo scritto a mano va centrato, non solo avvicinato
export const GIRI = 60; // ritocchi al massimo dopo l'arrotondamento
const TOLLERANZA = 0.08; // la stessa di dayStatus
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const VOCI = ['kcal', 'c', 'p', 'f'];
const SOLITI = (per, g) => [Math.max(PASSO, Math.ceil((g * MIN) / PASSO) * PASSO), Math.max(g, Math.min(TETTO, g * MAX))];

// day: il giorno del menù; target: { kcal, c, p, f } con i macro in %; budget: (pasto) → kcal previste (0 = nessuna); fermi: id da non toccare
// pesi e agio: quanto conta ogni voce e quanto ci si può fermare prima (il valore scritto a mano va centrato)
// suoi: (pasto) → { kcal, c, p, f } se il pasto ha un obiettivo scritto a mano, altrimenti null
// goal: obiettivo già in grammi (un pasto solo), al posto di target; limiti: (per grammo, g) → [min, max, passo] dell'alimento
// → null se non c'è niente da calcolare, altrimenti { grammi: { id: g }, prima, dopo, fuori: [{ k, verso }] }
export const sistemaGrammi = ({ day, target, goal: dato, budget = () => 0, suoi = () => null, fermi = [], limiti = SOLITI, pesi, agio = AGIO }) => {
    const peso = { ...PESO, ...pesi };
    const kcal = dato ? day.meals.reduce((s, m) => s + num(budget(m)), 0) || 1 : num(target?.kcal);
    if (dato ? !VOCI.some((k) => dato[k] > 0) : !(kcal > 0)) return null;
    const goal = dato || { kcal, ...macroGrams(kcal, { c: num(target.c), p: num(target.p), f: num(target.f) }) };
    const voci = day.meals.flatMap((m, pasto) => m.items.map((it) => {
        const g = num(it.weight), per = Object.fromEntries(VOCI.map((k) => [k, num(it[k]) / 100]));
        // acqua, caffè, spezie e voci bloccate restano come sono, ma contano nei totali
        const libero = g >= PASSO && per.kcal >= 0.05 && !fermi.includes(it.id);
        const [lo, hi, passo = PASSO] = limiti(per, g);
        return { id: it.id, pasto, g, per, libero, lo, hi, passo };
    }));
    const liberi = voci.filter((v) => v.libero);
    if (!liberi.length) return null;
    const kcalPasti = day.meals.map((m) => num(budget(m)));

    const quote = day.meals.flatMap((m, i) => { const s = suoi(m); return s ? VOCI.filter((k) => s[k] > 0).map((k) => ({ i, k, v: s[k], peso: SUO.peso, agio: s[k] * SUO.agio, su: s[k] })) : kcalPasti[i] > 0 ? [{ i, k: 'kcal', v: kcalPasti[i], peso: PESO.pasto, agio: kcalPasti[i] * AGIO_PASTO, su: kcal }] : []; });

    const variables = {}, constraints = {};
    const obiettivo = (nome, valore, su, peso, agio) => {
        constraints[nome] = { min: valore - agio, max: valore + agio };
        variables[`meno_${nome}`] = { [nome]: 1, costo: peso / su };
        variables[`piu_${nome}`] = { [nome]: -1, costo: peso / su };
    };
    const fisso = (k, dove = () => true) => voci.filter((v) => !v.libero && dove(v)).reduce((s, v) => s + v.per[k] * v.g, 0);
    VOCI.forEach((k) => goal[k] > 0 && obiettivo(k, goal[k] - fisso(k), goal[k], peso[k], goal[k] * agio));
    quote.forEach((q) => obiettivo(`pasto${q.i}${q.k}`, q.v - fisso(q.k, (v) => v.pasto === q.i), q.su, q.peso, q.agio));
    variables.massimo = { costo: PESO.massimo };
    liberi.forEach((v, i) => {
        const x = { [`lim${i}`]: 1, [`sp${i}`]: 1 };
        VOCI.forEach((k) => { if (goal[k] > 0) x[k] = v.per[k]; });
        quote.forEach((q) => { if (q.i === v.pasto) x[`pasto${q.i}${q.k}`] = v.per[q.k]; });
        variables[`x${i}`] = x;
        constraints[`lim${i}`] = { min: Math.min(v.lo, v.g), max: v.hi };
        // x − su + giù = grammi di partenza; il più spostato di tutti pesa in più, così la correzione si divide fra gli alimenti
        constraints[`sp${i}`] = { equal: v.g };
        constraints[`mx${i}`] = { max: 0 };
        const costo = PESO.spostamento / (liberi.length * v.g);
        variables[`su${i}`] = { [`sp${i}`]: -1, [`mx${i}`]: 1 / v.g, costo };
        variables[`giu${i}`] = { [`sp${i}`]: 1, [`mx${i}`]: 1 / v.g, costo };
        variables.massimo[`mx${i}`] = -1;
    });
    const esito = solve({ direction: 'minimize', objective: 'costo', constraints, variables }, { includeZeroVariables: true, checkCycles: true });
    if (esito.status !== 'optimal') return null;
    const trovati = new Map(esito.variables);

    const grammi = new Map(voci.map((v) => [v, v.g]));
    const entro = (v, g) => g >= Math.min(v.lo, v.g) && g <= v.hi;
    liberi.forEach((v, i) => {
        const x = trovati.get(`x${i}`) ?? v.g;
        const g = Math.abs(x - v.g) < v.passo / 2 ? v.g : Math.round(x / v.passo) * v.passo; // chi si sposta di un niente resta com'era scritto
        grammi.set(v, entro(v, g) ? g : v.g);
    });
    const somma = (con) => Object.fromEntries(VOCI.map((k) => [k, voci.reduce((s, v) => s + v.per[k] * con(v), 0)]));
    const errore = () => {
        const t = somma((v) => grammi.get(v));
        let e = VOCI.reduce((s, k) => s + (goal[k] > 0 ? peso[k] * Math.max(0, Math.abs(t[k] - goal[k]) / goal[k] - agio) : 0), 0);
        quote.forEach((q) => { const ha = voci.reduce((s, v) => (v.pasto === q.i ? s + v.per[q.k] * grammi.get(v) : s), 0); e += (q.peso * Math.max(0, Math.abs(ha - q.v) - q.agio)) / q.su; });
        return e + liberi.reduce((s, v) => s + (PESO.spostamento * Math.abs(grammi.get(v) - v.g)) / (liberi.length * v.g), 0);
    };
    // l'arrotondamento sposta i conti: si ritocca di 5 g l'alimento che aiuta di più, finché serve
    for (let giro = 0, ora = errore(); giro < GIRI; giro++) {
        let meglio = null;
        liberi.forEach((v) => [-1, 1].forEach((d) => {
            const g = grammi.get(v), x = d > 0 ? (Math.floor(g / v.passo) + 1) * v.passo : (Math.ceil(g / v.passo) - 1) * v.passo; // chi cambia finisce su un multiplo del passo
            if (!entro(v, x)) return;
            grammi.set(v, x);
            const e = errore();
            if (e < ora - 1e-6 && (!meglio || e < meglio.e)) meglio = { v, g: x, e };
            grammi.set(v, g);
        }));
        if (!meglio) break;
        grammi.set(meglio.v, meglio.g);
        ora = meglio.e;
    }
    const dopo = somma((v) => grammi.get(v));
    return {
        grammi: Object.fromEntries(liberi.map((v) => [v.id, grammi.get(v)])),
        prima: somma((v) => v.g), dopo, goal,
        fuori: VOCI.filter((k) => goal[k] > 0 && Math.abs(dopo[k] - goal[k]) / goal[k] > TOLLERANZA).map((k) => ({ k, verso: dopo[k] < goal[k] ? 'sotto' : 'sopra' })),
    };
};
