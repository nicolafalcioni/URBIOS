// Gli esperimenti numerici riportati nel libro delle formule (logic/validazione.js). Generatore con seme fisso: rifacendoli si ottengono gli stessi numeri.
import { readFileSync } from 'node:fs';
import { NUTRIENTS } from '../analysis/drvEngine.js';
import { calculateRMR } from '../logic/clinicalFormulas.js';
import { METABOLISMO, applicaMetabolismo } from '../logic/metabolismo.js';
import { PERSONE } from '../logic/figureDati.js';
import { sistemaGrammi } from '../logic/grammi.js';
import { grammiPer, scriviTotale, totaliPasto } from '../logic/macroPasto.js';
import { NUTRIENTI, daMostrare, obiettiviPasti, scriviObiettivo } from '../logic/obiettiviPasti.js';

const banca = JSON.parse(readFileSync(new URL('../data/foodDB.json', import.meta.url), 'utf8'));
const foodDB = banca.map((f) => ({ name: f.name, kcal: Number(f.energy_kcal) || 0, c: Number(f.available_carbohydrates) || 0, p: Number(f.proteins) || 0, f: Number(f.lipids) || 0 })).filter((f) => f.kcal >= 5);
const caso = (seme) => { let a = seme; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { r, tra: (x, y) => x + r() * (y - x), intero: (x, y) => x + Math.floor(r() * (y - x + 1)), uno: (l) => l[Math.floor(r() * l.length)] }; };
const somma = (l) => l.reduce((a, b) => a + b, 0), VOCI = ['kcal', 'c', 'p', 'f'];
const centile = (l, q) => { const o = [...l].sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.floor(q * o.length))]; };
const porzione = (f, g) => (f.kcal > 550 ? g.intero(5, 20) : f.kcal < 60 ? g.intero(100, 300) : g.intero(40, 180));

// le equazioni trascritte in due punti diversi del programma, su una griglia di pesi, altezze ed età
export const equazioni = () => {
    let casi = 0, scarto = 0;
    Object.entries(METABOLISMO).forEach(([formula, x]) => ['M', 'F'].forEach((sex) => { for (let w = 5; w <= 200; w += 15) for (let h = 60; h <= 210; h += 15) for (let a = 1; a <= 96; a += 5) { casi += 1; scarto = Math.max(scarto, Math.abs(applicaMetabolismo(x[sex], { w, h, a }) - calculateRMR({ formula, sex, weight: w, height: h, age: a }))); } }));
    return { casi, scarto };
};
// modifiche a caso degli obiettivi: quanto si allontanano le somme dai vincoli esatti
export const vincoli = (N = 2000, passi = 10) => {
    const g = caso(1), out = { casi: 0, quote: 0, energia: 0, macro: 0, schermo: 0, riletti: 0 };
    for (let n = 0; n < N; n++) {
        const k = g.intero(2, 7), dist = Array.from({ length: k }, (_, i) => ({ name: `P${i}`, value: 100 / k })), c = g.intero(20, 60), p = g.intero(10, 30);
        let s = { kcal: g.intero(900, 4500), macro: { c, p, f: 100 - c - p }, dist, meals: dist.map((d, i) => ({ id: `m${i}`, title: d.name, items: [] })) };
        for (let j = 0; j < passi; j++) {
            const voce = g.uno(['quota', 'kcal', 'pct.c', 'pct.p', 'pct.f']), valore = voce === 'kcal' ? g.intero(0, s.kcal) : g.intero(0, 100), id = `m${g.intero(0, k - 1)}`;
            const r = scriviObiettivo({ ...s, id, voce, valore }); s = { ...s, meals: r.meals, dist: r.dist }; out.casi += 1;
            const o = obiettiviPasti(s), d = daMostrare(o), letto = d.find((x) => x.id === id);
            out.quote = Math.max(out.quote, Math.abs(somma(o.map((x) => x.quota)) - 100)); out.energia = Math.max(out.energia, Math.abs(somma(o.map((x) => x.kcal)) - s.kcal));
            out.macro = Math.max(out.macro, ...o.map((x) => Math.abs(4 * x.c + 4 * x.p + 9 * x.f - x.kcal)));
            out.schermo += somma(d.map((x) => x.kcal)) === s.kcal && d.every((x) => somma(NUTRIENTI.map((y) => x.pct[y])) === 100) ? 0 : 1;
            out.riletti += (voce.startsWith('pct') ? letto.pct[voce.slice(4)] : letto[voce]) === valore ? 0 : 1;
        }
    }
    return out;
};
// soluzione costruita: gli obiettivi sono i totali di un menù noto, le quantità di partenza lo stesso menù alterato. Una soluzione esatta esiste, il calcolo deve arrivarci vicino
export const grammature = (N = 500, scarti = []) => {
    const g = caso(2), prima = [], dopo = [], out = { casi: 0, entro3: 0, entro8: 0, entro8prima: 0, limiti: 0 };
    for (let n = 0; n < N; n++) {
        const menu = Array.from({ length: g.intero(3, 5) }, (_, m) => Array.from({ length: g.intero(2, 5) }, (_, i) => { const f = g.uno(foodDB); return { ...f, id: `${m}-${i}`, vero: porzione(f, g) }; }));
        const goal = Object.fromEntries(VOCI.map((k) => [k, somma(menu.flat().map((i) => (i[k] * i.vero) / 100))])); if (VOCI.some((k) => goal[k] < 10)) continue;
        const day = { meals: menu.map((items) => ({ items: items.map((i) => ({ ...i, weight: Math.max(5, Math.round(i.vero * g.tra(0.6, 1.6))) })) })) };
        const r = sistemaGrammi({ day, goal }); out.casi += 1;
        const max = (t) => Math.max(...VOCI.map((k) => (100 * Math.abs(t[k] - goal[k])) / goal[k])), a = max(r.prima), b = max(r.dopo), di = (t) => Object.fromEntries(VOCI.map((k) => [k, (100 * Math.abs(t[k] - goal[k])) / goal[k]]));
        scarti.push([di(r.prima), di(r.dopo)]);
        prima.push(a); dopo.push(b); out.entro8prima += a <= 8; out.entro3 += b <= 3.5; out.entro8 += b <= 8;
        day.meals.flatMap((m) => m.items).forEach((i) => { const x = r.grammi[i.id]; if (x !== undefined && x !== i.weight && (x < Math.min(i.weight, 0.4 * i.weight) - 1e-9 || x > Math.max(i.weight, Math.min(500, 2.5 * i.weight)) + 1e-9)) out.limiti += 1; });
    }
    return { ...out, medianaPrima: centile(prima, 0.5), mediana: centile(dopo, 0.5), p95Prima: centile(prima, 0.95), p95: centile(dopo, 0.95) };
};
// un totale del pasto scritto a mano, fra -30% e +30%
export const totali = (N = 500) => {
    const g = caso(3), scarti = [], out = { casi: 0, centrati: 0 };
    for (let n = 0; n < N; n++) {
        const meal = { items: Array.from({ length: g.intero(2, 6) }, (_, i) => { const f = g.uno(foodDB); return { ...f, id: `i${i}`, weight: porzione(f, g) }; }) }, k = g.uno(VOCI), valore = Math.round(totaliPasto(meal)[k] * g.tra(0.7, 1.3));
        if (valore < 5) continue;
        const r = scriviTotale({ meal, k, valore }); out.casi += 1; out.centrati += r.centrato; scarti.push((100 * Math.abs(r.dopo[k] - valore)) / valore);
    }
    return { ...out, mediana: centile(scarti, 0.5), p95: centile(scarti, 0.95) };
};
// dal valore ai grammi e ritorno: l'errore è quello del mezzo grammo
export const inversa = (N = 5000) => {
    const g = caso(4), out = { casi: 0, grammi: 0 };
    for (let n = 0; n < N; n++) { const f = g.uno(foodDB), k = g.uno(VOCI.filter((x) => f[x] > 0)), voluto = g.tra(1, 60), r = grammiPer(f, k, voluto); if (r.grammi === 1) continue; out.casi += 1; out.grammi = Math.max(out.grammi, Math.abs(r.grammi - (100 * voluto) / f[k])); }
    return out;
};
// la banca dati: con quali fattori è calcolata l'energia dichiarata, e per quanti alimenti c'è il dato di ogni nutriente
export const bancaDati = () => {
    const n = (f, k) => Number(f[k]) || 0, amidi = banca.filter((f) => n(f, 'starch') > 0 && n(f, 'soluble_sugars') > 0);
    const scarto = Math.max(...banca.map((f) => Math.abs(3.75 * n(f, 'available_carbohydrates') + 4 * n(f, 'proteins') + 9 * n(f, 'lipids') + 2 * n(f, 'total_fiber') + 7 * n(f, 'alcohol') - n(f, 'energy_kcal'))));
    const quota = NUTRIENTS.map((x) => [x.label, (100 * banca.filter((f) => n(f, x.key) > 0).length) / banca.length]);
    return { alimenti: banca.length, scarto, amidi: amidi.length, amidiEsatti: amidi.filter((f) => Math.abs(1.1 * n(f, 'starch') + n(f, 'soluble_sugars') - n(f, 'available_carbohydrates')) <= 0.2).length, nutrienti: quota.length, scarsi: quota.filter(([, q]) => q < 25).map(([l]) => l) };
};
// quanto si sposta l'energia di una giornata se la composizione (dev. st. 10%) e la pesata (5%) di ogni alimento sono incerte, e quanto dista la somma 4-4-9 dall'energia dichiarata
export const incertezza = (N = 500, giri = 40) => {
    const g = caso(5), normale = () => Math.sqrt(-2 * Math.log(1 - g.r())) * Math.cos(2 * Math.PI * g.r()), scarti = [], attesi = [], fattori = [];
    for (let n = 0; n < N; n++) {
        const cibi = Array.from({ length: g.intero(8, 20) }, () => { const f = g.uno(foodDB); return { ...f, g: porzione(f, g) }; }), y = cibi.map((f) => (f.kcal * f.g) / 100), tot = somma(y);
        attesi.push((100 * Math.sqrt(somma(y.map((x) => (x * Math.sqrt(0.1 ** 2 + 0.05 ** 2)) ** 2)))) / tot); fattori.push((100 * Math.abs(somma(cibi.map((f) => ((4 * f.c + 4 * f.p + 9 * f.f) * f.g) / 100)) - tot)) / tot);
        for (let i = 0; i < giri; i++) scarti.push((100 * Math.abs(somma(y.map((x) => x * (1 + 0.1 * normale()) * (1 + 0.05 * normale()))) - tot)) / tot);
    }
    return { casi: scarti.length, menu: N, atteso: centile(attesi, 0.5), tipico: Math.sqrt(somma(scarti.map((x) => x * x)) / scarti.length), p95: centile(scarti, 0.95), entro8: (100 * scarti.filter((x) => x <= 8).length) / scarti.length, fattori: centile(fattori, 0.5), fattori95: centile(fattori, 0.95) };
};
// ---- i dati delle figure (logic/figureDati.js): medie e deviazioni standard, a una cifra decimale
const media = (l) => somma(l) / l.length, ds = (l) => { const m = media(l); return Math.sqrt(somma(l.map((x) => (x - m) ** 2)) / (l.length - 1)); };
const arr = (x) => Math.round(x * 10) / 10 || 0, mds = (l) => [arr(media(l)), arr(ds(l))];
export const figure = () => {
    const g = caso(6), normale = () => Math.sqrt(-2 * Math.log(1 - g.r())) * Math.cos(2 * Math.PI * g.r());
    // 1000 uomini e 1000 donne simulati, 30-59 anni, indice di massa corporea 19-32: la stessa persona in ogni equazione
    const persone = (sex) => Array.from({ length: PERSONE.n }, () => { const height = g.tra(...PERSONE[sex].h), bmi = g.tra(...PERSONE.bmi); return { sex, height, weight: (bmi * height * height) / 10000, age: g.intero(...PERSONE.eta), fatPct: g.tra(...PERSONE[sex].grasso) }; });
    const M = persone('M'), F = persone('F'), formule = ['mifflin', 'harris', 'katch', 'schofield_30_59', 'schofield_wh_30_59'].map((formula) => [formula, ...[M, F].map((l) => mds(l.map((p) => calculateRMR({ ...p, formula }))).map(Math.round))]);
    // (4C + 4P + 9G) rispetto all'energia dichiarata, per categoria con almeno 30 alimenti
    const n = (f, k) => Number(f[k]) || 0, per = {};
    banca.filter((f) => n(f, 'energy_kcal') >= 5).forEach((f) => { (per[f.category] ||= []).push((100 * (4 * n(f, 'available_carbohydrates') + 4 * n(f, 'proteins') + 9 * n(f, 'lipids') - n(f, 'energy_kcal'))) / n(f, 'energy_kcal')); });
    const categorie = Object.entries(per).filter(([, l]) => l.length >= 30).map(([k, l]) => [k, l.length, ...mds(l)]).sort((a, b) => a[2] - b[2]);
    const copertura = NUTRIENTS.map((x) => [x.label, arr((100 * banca.filter((f) => n(f, x.key) > 0).length) / banca.length)]).sort((a, b) => b[1] - a[1]);
    // scarto dall'obiettivo prima e dopo il ricalcolo delle quantità: gli stessi 500 menù di `grammature`
    const scarti = []; grammature(500, scarti);
    const ricalcolo = VOCI.map((k) => [k, mds(scarti.map((x) => x[0][k])), mds(scarti.map((x) => x[1][k]))]);
    // incertezza dell'energia in funzione del numero di alimenti: 200 menù per ogni numero, 100 perturbazioni ciascuno
    const errore = (y) => { const t = somma(y); return (100 * (somma(y.map((x) => x * (1 + 0.1 * normale()) * (1 + 0.05 * normale()))) - t)) / t; };
    const menu = (k) => Array.from({ length: k }, () => { const f = g.uno(foodDB); return (f.kcal * porzione(f, g)) / 100; });
    const numero = [1, 2, 4, 8, 16, 32].map((k) => [k, ...mds(Array.from({ length: 200 }, () => { const y = menu(k); return ds(Array.from({ length: 100 }, () => errore(y))); }))]);
    // distribuzione dello scarto su 20.000 giornate perturbate (8-20 alimenti), in classi di 2 punti fra -16 e +16
    const e = Array.from({ length: 500 }, () => { const y = menu(g.intero(8, 20)); return Array.from({ length: 40 }, () => errore(y)); }).flat();
    const classi = Array.from({ length: 16 }, (_, i) => arr((100 * e.filter((x) => x >= -16 + 2 * i && x < -14 + 2 * i).length) / e.length));
    return { formule, categorie, copertura, ricalcolo, numero, distribuzione: { classi, media: arr(media(e)), ds: arr(ds(e)) } };
};
