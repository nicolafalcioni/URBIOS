// Dal diario del paziente al piano: portare un suo cambio nella dieta aperta, iniziare una dieta nuova con i cibi di una vecchia. PURO.
import { normalize } from '../../../../ai/foodMatcher.js';
import { NOMI_SEMPLICI } from '../../../../patient/data/nomiSemplici.js';
import { chiave } from '../../shared/datiPaziente.js';
import { addSub, computeTdee, datiDaVisita, dayTotals, fixDays, planDateInfo, scaleDayTo, swapSub } from '../guided/guidedLogic.js';

const clona = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// nell'app l'alimento può avere un nome semplice («Pera»): qui torna alla sua voce del database
const VOCI = new Map(NOMI_SEMPLICI.map(([n, voce]) => [normalize(n), normalize(voce)]));
const nomiDi = (n) => [normalize(n), VOCI.get(normalize(n))].filter(Boolean);

// Dove il cambio si può fare: stesso pasto, stesso alimento, e quello nuovo è nel database con le sue calorie.
// Solo nomi uguali: un alimento «simile» scelto da solo sarebbe un errore nel piano.
const posti = (days, { tipo, pasto, da, a }, foodDB) => {
    if (tipo !== 'cambiato') return { food: null, dove: [] };
    const food = nomiDi(a).map((nome) => (foodDB || []).find((f) => normalize(f.name) === nome)).find(Boolean) || null;
    const dove = (days || []).flatMap((d) => (d.meals || []).filter((m) => chiave(m.title) === chiave(pasto)).flatMap((m) => (m.items || []).filter((i) => !i.recipeId && normalize(i.name) === normalize(da)).map((i) => ({ d: d.id, m: m.id, i }))));
    return { food, dove };
};

// L'alimento nuovo prende il posto del vecchio con le stesse calorie; il vecchio resta come alternativa.
// → { days, quanti }; quanti = 0 se non c'è niente da cambiare
export const portaCambio = (days, cambio, foodDB) => {
    const { food, dove } = posti(days, cambio, foodDB);
    const nuovo = nomiDi(cambio.a), e = (x) => nuovo.includes(normalize(x.name));
    let out = days, quanti = 0;
    for (const { d, m, i } of dove) {
        const leggi = () => out.find((x) => x.id === d).meals.find((x) => x.id === m).items.find((x) => x.id === i.id);
        let sub = (i.subs || []).find(e);
        let prova = out;
        if (!sub && food) { prova = addSub(out, d, m, i.id, food); sub = prova.find((x) => x.id === d).meals.find((x) => x.id === m).items.find((x) => x.id === i.id).subs.at(-1); }
        if (!(sub?.weight > 0)) continue; // senza calorie non si sa quanti grammi mettere
        out = swapSub(prova, d, m, i.id, sub.id);
        if (e(leggi())) quanti++;
    }
    return { days: quanti ? out : days, quanti };
};

const dataDi = (v) => String(planDateInfo(v).iso || v.data || '');
const piena = (v) => (v.dettagli?.diet_plan_data || []).some((d) => (d.meals || []).some((m) => (m.items || []).length));
// le diete già scritte da cui si può partire, dalla più recente
export const dieteDiPartenza = (visite, aperta) => (visite || []).filter((v) => v.id !== aperta && piena(v)).sort((a, b) => dataDi(b).localeCompare(dataDi(a)));

const kcalDi = (d, targets) => num(d.targets?.kcal) || num(targets?.kcal);
const num = (x) => { const n = parseFloat(x); return n > 0 ? n : 0; };

// Il contenuto di una dieta già fatta, per iniziarne una nuova: stessi cibi, pasti e kcal, con le misure di adesso. Le kcal le cambia poi il professionista.
// `guided.daDieta` ricorda da quali kcal si parte: quando cambiano, `adegua` porta i grammi alle nuove.
export const partiDa = (visita, visite) => {
    const x = clona(visita.dettagli || {}), targets = x.diet_targets || {}, days = fixDays(x.diet_plan_data || []);
    const { dataVisitId, dataScelta, ...prima } = x.diet_calc_data || {}; // eslint-disable-line no-unused-vars
    const kcal = Object.fromEntries(days.map((d) => [d.id, kcalDi(d, targets)]));
    const calc = { ...prima, ...datiDaVisita(visite), guided: { ...(prima.guided || {}), daDieta: { visita: visita.id, kcal, prima: num(targets.kcal) } } };
    // con un altro peso le stesse kcal sono un'altra percentuale del fabbisogno
    if (num(targets.kcal) && computeTdee(calc) && computeTdee(calc) !== targets.kcal) {
        calc.kcalAdjustPct = percentoPer(targets.kcal, calc);
        calc.guided.goal = obiettivoDi(calc.kcalAdjustPct);
    }
    return { calc, targets, days, supplementi: x.diet_supplements || [], note: x.diet_notes || [] };
};

// I grammi seguono le kcal: ogni giorno arriva al suo obiettivo nuovo con gli stessi cibi. Un giorno scritto a metà (lontano oltre un quarto dal suo
// obiettivo di prima) non si gonfia: si scala soltanto di quanto è cambiato l'obiettivo.
// → null se non c'è niente da fare
export const adegua = (days, calc, targets) => {
    const da = calc?.guided?.daDieta;
    if (!da || !targets?.isConfigured || !(days || []).some((d) => da.kcal?.[d.id] !== undefined)) return null;
    const kcal = Object.fromEntries((days || []).map((d) => [d.id, kcalDi(d, targets)]));
    const nuovi = (days || []).map((d) => {
        const k = num(da.kcal?.[d.id]), tot = dayTotals(d).kcal;
        return !(k > 0 && kcal[d.id] > 0 && tot > 0) || k === kcal[d.id] ? d : scaleDayTo(d, Math.abs(tot / k - 1) <= 0.25 ? kcal[d.id] : (tot * kcal[d.id]) / k);
    });
    if (JSON.stringify(kcal) === JSON.stringify(da.kcal)) return null;
    return { days: nuovi, calc: { ...calc, guided: { ...calc.guided, daDieta: { ...da, kcal } } } };
};

export const obiettivoDi = (pct) => (pct < 0 ? 'dim' : pct > 0 ? 'mass' : 'man');
// la percentuale da mettere negli Obiettivi perché escano proprio queste kcal
export const percentoPer = (kcal, calc) => {
    const base = computeTdee({ ...calc, kcalAdjustPct: 0 });
    return base > 0 && kcal > 0 ? Math.max(-50, Math.min(50, Math.round((kcal / base - 1) * 10000) / 100)) : 0;
};

// il cambio c'è già: in quel pasto l'alimento nuovo ha preso il posto del vecchio
export const giaNelPiano = (days, { pasto, da, a }) => {
    const nomi = (days || []).flatMap((d) => (d.meals || []).filter((m) => chiave(m.title) === chiave(pasto)).flatMap((m) => (m.items || []).map((i) => normalize(i.name))));
    return !!a && nomiDi(a).some((n) => nomi.includes(n)) && !nomi.includes(normalize(da));
};
