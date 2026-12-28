// Indici nutrizionali del piano (funzioni pure, niente React). Tabelle e fonti: ../data/indexTables.js
// Stesse regole di onestà di drvEngine: un dato mancante non vale zero. Ogni indice dice su quanta parte del piano è calcolato
// (`known`, 0–1) e sotto MIN_KNOWN non dà un giudizio.
import { analyzePlan, buildFoodMap, expandItem, normName, num } from './drvEngine.js';
import { DII_TOTAL, FAMILIES, INFLAMMATION, giOf, maiGroupOf, oracOf } from '../data/indexTables.js';

export const MIN_KNOWN = 0.7;

const ANIMAL = new Set(['Carni fresche', 'Carni trasformate e conservate', 'Frattaglie', 'Prodotti della pesca', 'Latte e yogurt', 'Formaggi e latticini', 'Uova']);
const PLANT = new Set(['Cereali e derivati', 'Legumi', 'Verdure e ortaggi', 'Frutta', 'Frutta secca a guscio e semi oleaginosi']);
const has = (v) => num(v) > 0 || String(v).trim().toLowerCase() === 'tr';

// Grammi di acidi grassi per 100 g di alimento. Nel database sono in % dei grassi e il totale dei saturi manca: si sommano le catene.
export const fattyAcids = (food) => {
    const fat = num(food.lipids) / 100;
    const mufa = num(food.monounsaturated_fatty_acids);
    const pufa = num(food.polyunsaturated_fatty_acids);
    const chains = Object.keys(food).filter((k) => /^C\d+:0_/.test(k)).reduce((s, k) => s + num(food[k]), 0);
    const sfa = num(food.Saturated_fatty_acids) || chains;
    if (!(sfa + mufa + pufa > 0)) return null; // profilo assente
    const g = (k) => num(food[k]) * fat;
    return {
        sfa: sfa * fat, mufa: mufa * fat, pufa: pufa * fat,
        c12: g('C12:0_lauric_acid'), c14: g('C14:0_myristic_acid'), c16: g('C16:0_palmitic_acid'), c18: g('C18:0_stearic_acid'),
        n3: g('C18:3_linolenic_acid') + g('C20:5_eicosapentaenoic_acid_EPA') + g('C22:6_docosahexaenoic_acid_DHA'),
        n6: g('C18:2_linoleic_acid') + g('C20:4_arachidonic_acid'),
    };
};

const ratio = (a, b) => (b > 0 ? a / b : null);
// Ulbricht e Southgate 1991
const atherogenic = (f) => ratio(f.c12 + 4 * f.c14 + f.c16, f.mufa + f.pufa);
// Il termine n3/n6 non ha unità: gli altri vanno in % degli acidi grassi, non in grammi, o il risultato cambia con la porzione.
const thrombogenic = (f) => {
    const pc = 100 / (f.sfa + f.mufa + f.pufa || 1);
    return ratio((f.c14 + f.c16 + f.c18) * pc, (0.5 * f.mufa + 0.5 * f.n6 + 3 * f.n3) * pc + (f.n6 > 0 ? f.n3 / f.n6 : 0));
};

// Carico acido di 100 g (Remer e Manz 1995). null se mancano fosforo o potassio.
export const pralOf = (food) => {
    if (food.category !== 'Oli e grassi' && !(has(food.phosphorus) && has(food.potassium))) return null;
    return 0.49 * num(food.proteins) + 0.037 * num(food.phosphorus) - 0.021 * num(food.potassium) - 0.026 * num(food.magnesium) - 0.013 * num(food.calcium);
};

// Distribuzione normale cumulata (Abramowitz e Stegun 7.1.26, errore < 1e-6)
const normalCdf = (z) => {
    const x = Math.abs(z) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * x);
    const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return z < 0 ? (1 - erf) / 2 : (1 + erf) / 2;
};
// Contributo di un parametro all'indice infiammatorio: percentile centrato tra −1 e +1, per l'effetto
export const inflammationPart = (p, intake) => p.effect * (2 * normalCdf((intake - p.mean) / p.sd) - 1);

// Una riga per alimento del piano, in quantità medie al giorno.
const partsOf = (days, foodDB) => {
    const map = buildFoodMap(foodDB);
    const n = Math.max(1, days.length);
    const byName = new Map();
    days.forEach((d) => d.meals.forEach((m) => m.items.forEach((it) => expandItem(it, map).forEach((p) => {
        if (!p.food || !(p.grams > 0)) return;
        const key = normName(p.name);
        const row = byName.get(key) || { key, name: p.food.name, food: p.food, q: 0 };
        row.q += p.grams / 100 / n; // etti al giorno
        byName.set(key, row);
    }))));
    return [...byName.values()].map((r) => ({ ...r, fa: fattyAcids(r.food), gi: giOf(r.key, r.food.category), orac: oracOf(r.key), pral: pralOf(r.food), mai: maiGroupOf(r.key, r.food.category) }));
};

const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const share = (part, whole) => (whole > 0 ? Math.min(1, part / whole) : 0);
// Gli alimenti che pesano di più su un indice
const top = (parts, f, n = 4) => parts.map((p) => ({ name: p.name, value: f(p) })).filter((x) => Math.abs(x.value) > 0.005).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, n);

const inflammationOf = (parts) => {
    const weight = sum(parts, (p) => p.q);
    const fat = sum(parts, (p) => num(p.food.lipids) * p.q);
    const faKnown = share(sum(parts, (p) => (p.fa ? num(p.food.lipids) * p.q : 0)), fat);
    const used = [];
    INFLAMMATION.forEach((par) => {
        let known = 1;
        let intake;
        if (['sfa', 'n3', 'n6'].includes(par.k)) {
            known = faKnown;
            intake = sum(parts, (p) => (p.fa ? p.fa[par.k] * p.q : 0));
        } else if (par.k === 'kcal') intake = sum(parts, (p) => num(p.food.energy_kcal) * p.q);
        else {
            intake = sum(parts, (p) => num(p.food[par.k]) * p.q);
            const macro = ['proteins', 'available_carbohydrates', 'lipids'].includes(par.k);
            const zeroOk = par.zeroIn === 'animal' ? ANIMAL : par.zeroIn === 'plant' ? PLANT : null;
            // olio, zucchero e simili non portano micronutrienti che contino: lo zero è vero
            if (!macro) known = share(sum(parts, (p) => (has(p.food[par.k]) || zeroOk?.has(p.food.category) || p.food.category === 'Oli e grassi' ? p.q : 0)), weight);
        }
        if (known >= MIN_KNOWN) used.push({ name: par.label, value: inflammationPart(par, intake) });
    });
    const max = sum(INFLAMMATION.filter((p) => used.some((u) => u.name === p.label)), (p) => Math.abs(p.effect));
    return { value: sum(used, (u) => u.value), max, used: used.length, total: DII_TOTAL, parts: used.sort((a, b) => Math.abs(b.value) - Math.abs(a.value)) };
};

const inqOf = (analysis) => {
    const need = analysis.macros.kcalTarget || 2000;
    const energy = analysis.macros.kcal / need;
    const list = energy > 0
        ? analysis.nutrients
              .filter((n) => n.target && !n.def.limitOnly && ['ok', 'mid', 'low', 'high'].includes(n.status))
              .map((n) => ({ name: n.def.label, value: n.value / n.target / energy }))
              .sort((a, b) => a.value - b.value)
        : [];
    return { need, assumed: !analysis.macros.kcalTarget, list, good: list.filter((x) => x.value >= 1).length };
};

// Carico glicemico di ogni pasto (media dei giorni, pasti uniti per nome)
const mealLoads = (days, foodDB) => {
    const map = buildFoodMap(foodDB);
    const meals = new Map();
    days.forEach((d) => d.meals.forEach((m, i) => {
        const name = m.title || `Pasto ${i + 1}`;
        const load = sum(m.items.flatMap((it) => expandItem(it, map)), (p) => {
            const gi = p.food && p.grams > 0 && giOf(normName(p.name), p.food.category);
            return gi ? (num(p.food.available_carbohydrates) * p.grams * gi.value) / 10000 : 0;
        });
        meals.set(name, (meals.get(name) || 0) + load / days.length);
    }));
    return [...meals].map(([name, value]) => ({ name, value }));
};

// -> null se il piano è vuoto
export const planIndices = ({ days, foodDB, drvDB, profile, mode, targets, analysis }) => {
    const parts = partsOf(days, foodDB);
    if (!parts.length) return null;
    const a = analysis || analyzePlan({ days, foodDB, drvDB, profile, mode, targets });
    const kcal = sum(parts, (p) => num(p.food.energy_kcal) * p.q);

    // glicemia
    const carb = (p) => num(p.food.available_carbohydrates) * p.q;
    const withGi = parts.filter((p) => p.gi && carb(p) > 0);
    const carbs = sum(parts, carb);
    const carbKnown = sum(withGi, carb);
    const load = sum(withGi, (p) => (carb(p) * p.gi.value) / 100);

    // grassi
    const fat = (p) => num(p.food.lipids) * p.q;
    const withFa = parts.filter((p) => p.fa);
    const fa = {};
    ['sfa', 'mufa', 'pufa', 'c12', 'c14', 'c16', 'c18', 'n3', 'n6'].forEach((k) => (fa[k] = sum(withFa, (p) => p.fa[k] * p.q)));
    const fatKnown = share(sum(withFa, fat), sum(parts, fat));
    const saturates = (p) => (p.fa ? (p.fa.c12 + p.fa.c14 + p.fa.c16) * p.q : 0);
    const csiPart = (p) => (1.01 * (p.fa ? p.fa.sfa : 0) + 0.05 * num(p.food.cholesterol)) * p.q; // Connor 1986
    const ofFood = (re, f) => { const x = (foodDB || []).find((y) => re.test(normName(y.name))); const v = x && fattyAcids(x); return v ? f(v) : null; };

    // acidi e basi
    const weight = sum(parts, (p) => p.q);
    const withPral = parts.filter((p) => p.pral !== null);

    // antiossidanti: la tabella riguarda gli alimenti vegetali
    const plants = parts.filter((p) => PLANT.has(p.food.category) || p.orac);
    const withOrac = parts.filter((p) => p.orac);

    // dieta mediterranea
    const energyOf = (g) => sum(parts, (p) => (p.mai === g ? num(p.food.energy_kcal) * p.q : 0));
    const med = energyOf('med');
    const other = energyOf('other');

    const present = FAMILIES.map((f) => ({ ...f, foods: parts.filter((p) => f.re.test(p.key)).map((p) => p.name) }));

    return {
        inq: inqOf(a),
        mai: { value: ratio(med, other), medShare: share(med, kcal), otherShare: share(other, kcal), known: share(med + other, kcal), parts: top(parts.filter((p) => p.mai === 'other'), (p) => ((num(p.food.energy_kcal) * p.q) / kcal) * 100) },
        gi: { value: carbKnown > 0 ? (load / carbKnown) * 100 : null, load, known: share(carbKnown, carbs), meals: mealLoads(days, foodDB), estimated: share(sum(withGi.filter((p) => !p.gi.measured), carb), carbKnown), parts: top(withGi, (p) => (carb(p) * p.gi.value) / 100) },
        ai: { value: atherogenic(fa), known: fatKnown, parts: top(parts, saturates), oil: ofFood(/^olio di oliva extra/, atherogenic), butter: ofFood(/^burro$/, atherogenic) },
        ti: { value: thrombogenic(fa), known: fatKnown, parts: top(parts, (p) => (p.fa ? (p.fa.c14 + p.fa.c16 + p.fa.c18) * p.q : 0)), oil: ofFood(/^olio di oliva extra/, thrombogenic), butter: ofFood(/^burro$/, thrombogenic) },
        csi: { value: sum(parts, csiPart), known: fatKnown, limit: 1.01 * ((kcal * 0.1) / 9) + 0.05 * 300, parts: top(parts, csiPart) },
        pral: { value: sum(withPral, (p) => p.pral * p.q), acid: sum(withPral, (p) => Math.max(0, p.pral * p.q)), base: sum(withPral, (p) => Math.max(0, -p.pral * p.q)), known: share(sum(withPral, (p) => p.q), weight), foods: top(withPral, (p) => p.pral * p.q, 99), parts: top(withPral, (p) => p.pral * p.q) },
        orac: { value: sum(withOrac, (p) => p.orac * p.q), known: share(sum(withOrac, (p) => p.q), sum(plants, (p) => p.q)), parts: top(withOrac, (p) => p.orac * p.q, 8) },
        inflammation: inflammationOf(parts),
        omega: { value: ratio(fa.n6, fa.n3), n3: fa.n3, n6: fa.n6, known: fatKnown, parts: top(withFa, (p) => p.fa.n3 * p.q) },
        families: { all: present, present: present.filter((f) => f.foods.length), missing: present.filter((f) => !f.foods.length), total: FAMILIES.length },
    };
};
