// «Aggiungi al piano» dall'analisi: quanti grammi di un alimento servono per coprire ciò che manca, e dove metterli. Pura.
import { foodValues } from '../../../../ai/foodMatcher';
import { genId } from '../../shared/planCommon';
import { withGrams } from '../guided/guidedLogic';

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const nome = (x) => String(x || '').toLowerCase().trim();
// una porzione vera: tanta verdura, poca frutta secca
export const porzioneMassima = (kcal) => (kcal < 60 ? 300 : kcal < 200 ? 200 : kcal < 400 ? 120 : kcal < 550 ? 60 : 30);

// n: la voce dell'analisi ({ value, target, ul }), per100: quanto ne ha l'alimento. Mai oltre una porzione, mai oltre il limite massimo
export const grammiPerColmare = ({ n, per100, kcal100 = 0 }) => {
    const manca = num(n?.target) - num(n?.value);
    if (!(manca > 0) || !(per100 > 0)) return null;
    const servono = Math.ceil((manca / per100) * 20) * 5;
    const porzione = porzioneMassima(kcal100);
    const limite = n.ul > 0 ? Math.floor(((n.ul - num(n.value)) / per100) * 20) * 5 : Infinity;
    const g = Math.min(servono, porzione, limite);
    if (g < 5) return null;
    return { g, kcal: Math.round((g * kcal100) / 100), copre: Math.round(((num(n.value) + (g * per100) / 100) / n.target) * 100), basta: g >= servono, motivo: g >= servono ? '' : limite <= porzione ? 'limite' : 'porzione' };
};

// nei giorni scelti, nel pasto con quel nome; se l'alimento c'è già se ne aumentano i grammi
export const aggiungiAlPiano = (days, { dayIds, pasto, food, g }) => {
    const v = foodValues(food);
    return days.map((d) => (!dayIds.includes(d.id) ? d : {
        ...d,
        meals: d.meals.map((m) => {
            if (nome(m.title) !== nome(pasto)) return m;
            const gia = m.items.find((i) => nome(i.name) === nome(food.name));
            return { ...m, items: gia ? m.items.map((i) => (i === gia ? withGrams(i, num(i.weight) + g) : i)) : [...m.items, { id: genId(), name: food.name, weight: g, kcal: v.kcal, p: v.p, c: v.c, f: v.f }] };
        }),
    }));
};
