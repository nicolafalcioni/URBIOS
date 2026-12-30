// La ripartizione dei pasti: quanta parte delle calorie del giorno va in ognuno. Un numero solo, letto e scritto sia dagli Obiettivi (punto 5) sia dal Menù.
// Con più giornate ognuna ha la sua, indipendente dalle altre; l'elenco dei pasti (nomi e ordine) è lo stesso per tutte.
//
//   calc.distribution  [{ name, value (%), mano, prima }]: l'elenco dei pasti e la ripartizione di chi non ne ha una sua
//   day.dist           lo stesso elenco con le quote di quella giornata
//   mano               quando è stata scritta a mano (1, 2, 3…): l'ultima scritta resta ferma più a lungo
//   prima              quanto valeva prima di finire a zero, per poterci tornare
//
// Le quote fanno sempre 100. Scrivendone una si spostano prima le altre mai toccate, in proporzione, poi quella scritta da più tempo. Pura (niente React).

export const NIENTE = 1e-6; // sotto, è un resto di calcolo e vale zero: dividerci farebbe esplodere le proporzioni
export const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return n > NIENTE ? Math.min(n, 1e6) : 0; };
export const somma = (l) => l.reduce((a, b) => a + b, 0);
const nome = (x) => String(x || '').toLowerCase().trim();
const eMano = (d) => (Number(d?.mano) > 0 ? Number(d.mano) : 0);

// Arrotonda una lista tenendo la somma (chi ha il resto più grande sale): 33,3 + 33,3 + 33,3 → 34 33 33. Un numero già tondo non si muove
export const tondi = (lista, passo = 1) => {
    const x = lista.map((v) => v / passo), giu = x.map((v) => Math.floor(v + 1e-9));
    let manca = Math.round(somma(x) + 1e-9) - somma(giu);
    x.map((v, i) => [v - giu[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([f, i]) => { if (manca > 0 && f > 1e-9) { giu[i] += 1; manca -= 1; } });
    return giu.map((v) => (passo === 1 ? v : Math.round(v * passo * 1000) / 1000));
};

const pareggia = (dist) => {
    const v = dist.map((d) => num(d.value)), s = somma(v);
    return s > 0 && Math.abs(s - 100) > 1e-9 ? dist.map((d, i) => ({ ...d, value: (v[i] * 100) / s })) : dist.map((d, i) => (d.value === v[i] ? d : { ...d, value: v[i] }));
};

// ogni pasto trova la sua voce: prima per nome, poi (pasti rinominati) nell'ordine. -1 = pasto fuori dalla ripartizione
export const assegna = (meals, dist = []) => {
    const libere = dist.map((_, i) => i);
    const per = meals.map((m) => { const j = libere.findIndex((i) => nome(dist[i].name) === nome(m.title)); return j < 0 ? -1 : libere.splice(j, 1)[0]; });
    return per.map((i) => (i < 0 ? libere.shift() ?? -1 : i));
};
export const quoteDi = (meals, dist = []) => { const d = pareggia(dist); return assegna(meals, d).map((i) => (i < 0 ? 0 : d[i].value)); };

// Scrive la quota di una voce e sistema le altre. Con un pasto solo la quota è per forza 100
export const cambiaQuota = (dist, indice, valore) => {
    const d = pareggia(dist);
    if (!d[indice] || !Number.isFinite(valore) || valore < 0) return dist;
    if (d.length === 1) return [{ ...d[0], value: 100 }];
    const q = Math.min(100, num(valore)), v = d.map((x) => x.value), altri = d.map((_, i) => i).filter((i) => i !== indice);
    let resta = 100 - q - somma(altri.map((i) => v[i])); // > 0 da distribuire, < 0 da togliere
    v[indice] = q;
    const liberi = altri.filter((i) => !eMano(d[i])), L = somma(liberi.map((i) => v[i]));
    if (L > NIENTE) { const nuovo = Math.max(0, L + resta); resta += L - nuovo; liberi.forEach((i) => { v[i] = (v[i] * nuovo) / L; }); }
    // le altre scritte a mano, dalla più vecchia
    altri.filter((i) => eMano(d[i]) && v[i] > 0).sort((a, b) => eMano(d[a]) - eMano(d[b])).forEach((i) => { const nuovo = Math.max(0, v[i] + resta); resta += v[i] - nuovo; v[i] = nuovo; });
    if (resta > NIENTE) { // erano tutte a zero: tornano com'erano prima di finirci (un 100 scritto per sbaglio non cancella le proporzioni), o in parti uguali
        const pesi = altri.map((i) => num(d[i].prima)), P = somma(pesi);
        altri.forEach((i, j) => { v[i] = P > 0 ? (resta * pesi[j]) / P : resta / altri.length; });
    }
    const primo = 1 + Math.max(0, ...d.map(eMano));
    const grande = altri.reduce((a, i) => (v[i] > v[a] ? i : a), altri[0]);
    v[grande] = Math.max(0, v[grande] + 100 - somma(v)); // i resti di calcolo non si accumulano
    return d.map(({ prima, ...x }, i) => ({ ...x, value: v[i], ...(i === indice ? { mano: primo } : v[i] === 0 && (x.value || prima) && { prima: x.value || prima }) }));
};

// quello che si legge, uguale ovunque: quote al decimo (sommano 100) e calorie intere (sommano a quelle del giorno)
export const mostraRipartizione = (dist, kcal) => {
    const d = pareggia(dist), q = tondi(d.map((x) => x.value), 0.1), k = tondi(d.map((x) => (num(kcal) * x.value) / 100));
    return d.map((x, i) => ({ name: x.name, quota: q[i], kcal: k[i] }));
};

// la ripartizione da far leggere altrove (richieste all'AI, anteprime): stesse voci, quote al decimo
export const quoteTonde = (dist) => { const q = tondi(pareggia(dist || []).map((x) => x.value), 0.1); return (dist || []).map((x, i) => ({ ...x, value: q[i] })); };

// ---- giornate ----
const comune = (calc) => calc?.distribution || [];
export const fa100 = (dist) => dist.length > 0 && Math.abs(somma(dist.map((d) => num(d.value))) - 100) < 0.05 && !dist.some((d) => Number(d.value) < 0);
// vale solo se ha gli stessi pasti dell'elenco comune (una dieta presa da un altro piano può averne altri)
const sua = (calc, day) => { const l = comune(calc), d = day?.dist; return Array.isArray(d) && d.length === l.length && d.every((x, i) => nome(x?.name) === nome(l[i].name)) && fa100(d) ? d : null; };
export const ripartizioneDi = (calc, day) => sua(calc, day) || comune(calc);
const senzaSua = (days) => (days.some((d) => 'dist' in d) ? days.map(({ dist: _d, ...d }) => d) : days);

// Salva la ripartizione cambiata in una giornata: con più giornate solo lì. → { calc, days }
// `dist` può avere pasti in più in fondo (aggiunti dal Menù): entrano nell'elenco di tutti, a zero nelle altre giornate
export const salvaRipartizione = ({ calc, days, dayId, dist }) => {
    const base = comune(calc), piu = dist.slice(base.length).map((x) => ({ id: x.id, name: x.name, value: 0 }));
    if (days.length < 2 || !fa100(base)) return { calc: { ...calc, distribution: dist }, days: senzaSua(days) }; // un elenco che non fa ancora 100 si sistema per tutti
    return {
        calc: piu.length ? { ...calc, distribution: [...base, ...piu] } : calc,
        days: days.map((d) => (d.id === dayId ? { ...d, dist } : piu.length && sua(calc, d) ? { ...d, dist: [...d.dist, ...piu] } : d)),
    };
};
// le quote di una giornata in tutte
export const ripartizioneOvunque = ({ calc, days, dayId }) => ({ calc: { ...calc, distribution: ripartizioneDi(calc, days.find((d) => d.id === dayId)) }, days: senzaSua(days) });
// aggiungere, rinominare o togliere un pasto vale per tutte; ogni giornata torna a fare 100 con le sue proporzioni
export const modificaPasti = ({ calc, days }, fn) => {
    const f = (l) => { const x = pareggia(fn(l)); return x.length && !fa100(x) ? cambiaQuota(x, 0, 100) : x; }; // tolto l'unico pasto che aveva una quota
    return { calc: { ...calc, distribution: f(comune(calc)) }, days: days.some((d) => 'dist' in d) ? days.map((d) => { const { dist: _d, ...resto } = d; return sua(calc, d) ? { ...resto, dist: f(d.dist) } : resto; }) : days };
};
// un piano nuovo al posto di quello di prima tiene le quote già decise per ogni giornata (1ª con 1ª, 2ª con 2ª…)
export const conQuoteDi = (calc, vecchi, nuovi) => (nuovi.length < 2 ? nuovi : nuovi.map((d, i) => { const dist = sua(calc, vecchi[i]); return dist ? { ...d, dist } : d; }));
// le quote delle giornate per la richiesta all'AI: solo se non sono tutte uguali, senza i titoli scritti a mano
export const quotePerAi = (calc, days) => (days.length < 2 || quoteUguali(calc, days) ? null : days.map((d) => quoteTonde(ripartizioneDi(calc, d))));
export const quoteUguali = (calc, days) => { const l = days.map((d) => JSON.stringify(mostraRipartizione(ripartizioneDi(calc, d), 0))); return l.every((x) => x === l[0]); };
