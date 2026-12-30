// I grammi degli alimenti di un pasto a partire da un numero: i macro voluti, un totale scritto, il valore di un alimento. Gli obiettivi sono in obiettiviPasti.js.
// macro: { unita: 'g' | '%', p, c, f } dove un campo vuoto vuol dire «libero»; la % è delle calorie del pasto. Pura (niente React).
import { sistemaGrammi } from './grammi.js';
import { tondi } from './ripartizione.js';

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
const PER_G = { p: 4, c: 4, f: 9 };
export const MACRO = [['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi']];
export const TOLLERANZA = 0.08; // la stessa del giorno

export const haMacro = (macro) => MACRO.some(([k]) => num(macro?.[k]) > 0);

// l'obiettivo del pasto in grammi (0 = libero): ciò che è scritto viene prima di tutto
export const obiettivoPasto = (macro, kcalPasto = 0) => {
    if (!haMacro(macro) || (macro.unita === '%' && !(kcalPasto > 0))) return null;
    return { kcal: 0, ...Object.fromEntries(MACRO.map(([k]) => [k, macro.unita === '%' ? (num(macro[k]) * kcalPasto) / 100 / PER_G[k] : num(macro[k])])) };
};

// «Di questo alimento voglio 20 g di proteine» → i grammi che servono. `troppi`: più di quanto si mangi davvero
export const grammiPer = (item, k, valore) => {
    const per100 = num(item[k]), voluto = num(valore);
    if (!per100 || !voluto) return null;
    const grammi = Math.max(1, Math.round((voluto * 100) / per100));
    return { grammi, troppi: grammi > 1000 };
};

export const totaliPasto = (meal, grammi = {}) => meal.items.reduce((t, i) => {
    const g = num(grammi[i.id] ?? i.weight) / 100;
    ['kcal', 'c', 'p', 'f'].forEach((k) => { t[k] += num(i[k]) * g; });
    return t;
}, { kcal: 0, c: 0, p: 0, f: 0 });

export const fuoriObiettivo = (tot, goal) => ['kcal', 'c', 'p', 'f'].filter((k) => goal[k] > 0 && Math.abs(tot[k] - goal[k]) / goal[k] > TOLLERANZA).map((k) => ({ k, manca: goal[k] - tot[k] }));

// oli e frutta secca (oltre 550 kcal per 100 g) restano porzioni da condimento e si pesano al grammo, il resto fino a 400 g, le verdure fino a 500
export const limiti = (per, g) => (per.kcal > 5.5 ? [5, Math.max(g, 50), 1] : [Math.max(5, Math.ceil((g * 0.2) / 5) * 5), Math.max(g, per.kcal < 0.6 ? 500 : 400)]);

// Gli stessi alimenti, i grammi che centrano i macro del pasto. → null se non c'è obiettivo o non c'è niente da spostare
export const calcolaPasto = ({ meal, macro = meal.macro, kcalPasto = 0, fermi = [] }) => {
    const goal = obiettivoPasto(macro, kcalPasto);
    if (!goal) return null;
    // un alimento messo senza grammi parte da una porzione qualunque: la quantità la decide il calcolo
    const items = meal.items.map((i) => (num(i.weight) || fermi.includes(i.id) ? i : { ...i, weight: num(i.kcal) > 550 ? 10 : 100 }));
    // un macro libero si riempie guardando alle calorie previste per il pasto, ma senza togliere niente a quelli scritti
    const scritte = MACRO.reduce((s, [k]) => s + goal[k] * PER_G[k], 0), libero = MACRO.some(([k]) => !goal[k]);
    const r = sistemaGrammi({ day: { meals: [{ ...meal, items }] }, goal, fermi, limiti, budget: () => (libero && kcalPasto > scritte ? kcalPasto : 0) });
    if (!r) return null;
    const dopo = totaliPasto(meal, r.grammi);
    return { grammi: r.grammi, prima: totaliPasto(meal), dopo, goal, fuori: fuoriObiettivo(dopo, goal) };
};

// Il totale scritto a mano nella tabella: «qui voglio 30 g di proteine» → i grammi nuovi del pasto.
// `fissi` sono i totali già scritti prima ({ kcal, p, c, f }): si tengono finché il pasto li rispetta ancora, gli altri si muovono il meno possibile.
// → { grammi, dopo, fissi, centrato } oppure null se non c'è niente da spostare
export const PESO_TOTALE = { scritto: 1000, prima: 150, resto: 10 }; // il numero appena scritto, quelli scritti prima, la composizione di partenza
export const scriviTotale = ({ meal, k, valore, fissi = {} }) => {
    const voluto = num(valore);
    if (!voluto || !meal.items.length) return null;
    const prima = totaliPasto(meal);
    const tiene = Object.fromEntries(Object.entries(fissi).filter(([x, v]) => x !== k && Math.abs(prima[x] - v) <= Math.max(1.5, v * 0.03)));
    // calorie e tre macro insieme non sono liberi: chi scrive il quarto valore lascia andare gli altri
    if (k === 'kcal' && MACRO.every(([x]) => x in tiene)) MACRO.forEach(([x]) => delete tiene[x]);
    else if (MACRO.every(([x]) => x === k || x in tiene)) delete tiene.kcal;
    const scritti = { ...tiene, [k]: voluto };
    const goal = { kcal: 0, p: 0, c: 0, f: 0, ...scritti }, pesi = Object.fromEntries(Object.keys(tiene).map((x) => [x, PESO_TOTALE.prima]));
    pesi[k] = PESO_TOTALE.scritto;
    // cambiando solo le calorie il pasto resta composto com'è: i macro salgono e scendono insieme
    if (k === 'kcal' && prima.kcal > 0) MACRO.forEach(([x]) => { if (!(x in tiene)) { goal[x] = (prima[x] * voluto) / prima.kcal; pesi[x] = PESO_TOTALE.resto; } });
    const items = meal.items.map((i) => (num(i.weight) ? i : { ...i, weight: num(i.kcal) > 550 ? 10 : 100 }));
    const calcola = (passo) => {
        const r = sistemaGrammi({ day: { meals: [{ ...meal, items }] }, goal, pesi, agio: 0, limiti: (per, g) => { const [lo, hi, p] = limiti(per, g); return [lo, hi, passo || p]; } });
        if (!r) return null;
        const grammi = Object.fromEntries(items.map((i) => [i.id, r.grammi[i.id] ?? num(i.weight)])), dopo = totaliPasto(meal, grammi);
        return { grammi, dopo, fissi: scritti, centrato: Math.abs(dopo[k] - voluto) <= Math.max(1, voluto * 0.01) };
    };
    const tondi = calcola(); // di 5 in 5; al grammo solo se serve per centrare il numero scritto
    if (!tondi || tondi.centrato) return tondi;
    const fini = calcola(1);
    return fini && Math.abs(fini.dopo[k] - voluto) < Math.abs(tondi.dopo[k] - voluto) - 0.5 ? fini : tondi;
};

// Quanta parte delle calorie del pasto viene da ogni alimento: sommate fanno 100 → { id: % }
export const partiDelPasto = (meal) => {
    const k = meal.items.map((i) => (num(i.kcal) * num(i.weight)) / 100), tot = k.reduce((a, b) => a + b, 0);
    const q = tot > 0 ? tondi(k.map((x) => (x * 100) / tot)) : k.map(() => 0);
    return Object.fromEntries(meal.items.map((i, j) => [i.id, q[j]]));
};
// I macro in % delle loro calorie, interi che sommano 100. Senza macro null
export const percentualiMacro = (t) => {
    const e = ['c', 'p', 'f'].map((k) => num(t[k]) * PER_G[k]), tot = e.reduce((a, b) => a + b, 0);
    if (!(tot > 0)) return null;
    const [c, p, f] = tondi(e.map((x) => (x * 100) / tot));
    return { c, p, f };
};
