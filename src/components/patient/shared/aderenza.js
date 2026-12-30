// Quanto il paziente ha seguito una dieta, letto da ciò che ha segnato. PURO.
// Regola che vale ovunque: un pasto non segnato non è un pasto sbagliato. Le percentuali contano solo i pasti segnati.
import { giornate, tutteLeNote } from '../../../connect/scambio/letture.js';
import { distanza, docDi, inVigore, perData, riconosci } from './attribuzione.js';
import { chiave } from './datiPaziente.js';
import { consegnato, dataPiano } from './noteDelPiano.js';

const GIORNO = 86400000;
const piu = (d, n) => new Date(Date.parse(d) + n * GIORNO).toISOString().slice(0, 10);
const mediana = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

// ---- un alimento, un pasto ----
// tolto · aggiunto · cambiato (con uno suo) · alternativa (tra quelle date dal professionista: è nel piano) · quantita · piano
export const statoVoce = (v) => (v.a ? 'aggiunto' : v.g === 0 && v.p > 0 ? 'tolto' : v.was && chiave(v.was) !== chiave(v.n) ? (v.piano ? 'alternativa' : 'cambiato') : v.p > 0 && v.g !== v.p ? 'quantita' : 'piano');
// piano = come scritto (o con una tua alternativa) · ritocco = stessi alimenti, altre quantità · cambio = alimenti diversi
export const statoPasto = (voci) => {
    const s = (voci || []).map(statoVoce);
    return s.some((x) => ['aggiunto', 'tolto', 'cambiato'].includes(x)) ? 'cambio' : s.includes('quantita') ? 'ritocco' : 'piano';
};

// ---- a quale dieta si riferisce ----
const giornoPiano = (r) => +String(r.id || '').split('|')[1] || 0;

// Le diete di cui il paziente ha mandato qualcosa, dalla più recente: [{ k, visita (null se non c'è più), dal, al, giorni, note, generali }]
export const dieteSeguite = (patient) => {
    const d = patient?.dallApp;
    const giorni = giornate(d).reverse();
    const note = tutteLeNote(d).filter((n) => n.tipo !== 'esercizio');
    const visiteConDieta = (patient?.visite || []).filter((v) => v.dettagli?.diet_plan_data?.length);
    const visite = riconosci(new Set([...giorni.flatMap((g) => g.pasti.map(docDi)), ...note.map((n) => n.piano).filter(Boolean)]), patient?.id, 'diet', visiteConDieta);
    const gruppi = new Map();
    const gruppo = (k, v) => gruppi.get(k) || gruppi.set(k, { k, visita: v, date: new Set(), pasti: [], extra: [], note: [], generali: [] }).get(k);
    const di = (doc) => { const v = visite.get(doc); return v ? gruppo(`v${v.id}`, v) : gruppo(doc, null); };
    for (const g of giorni) for (const p of g.pasti) { const x = di(docDi(p)); x.pasti.push(p); x.date.add(p.data); }
    // i giorni di una dieta sono quelli dei pasti; se non ne ha segnati, quelli delle sue note
    const conPasti = new Set(gruppi.values());
    for (const n of note) if (n.piano && !conPasti.has(di(n.piano))) di(n.piano).date.add(n.data);
    const lista = [...gruppi.values()];
    // senza indicazione: la dieta di quei giorni (attribuzione.js)
    const vicina = perData(lista, (data) => { const v = inVigore(visiteConDieta, data, dataPiano, consegnato); return v && gruppo(`v${v.id}`, v); });
    const quale = (data, tra) => vicina(data, tra) || di('');
    for (const g of giorni) for (const x of g.extra) quale(g.data).extra.push(x);
    for (const n of note) {
        const k = chiave(n.su), delPasto = n.tipo === 'pasto' && k;
        const con = delPasto && !n.piano ? lista.filter((g) => g.pasti.some((p) => chiave(p.pasto) === k)) : [];
        const g = n.piano ? di(n.piano) : quale(n.data, con.length ? con : lista);
        (delPasto ? g.note : g.generali).push(n);
    }
    return [...gruppi.values()].map(({ date, ...g }) => {
        const s = (date.size ? [...date] : [...g.extra, ...g.note, ...g.generali].map((x) => x.data)).sort();
        return { ...g, dal: s[0] || null, al: s.at(-1) || null };
    }).sort((a, b) => String(b.al || '').localeCompare(String(a.al || '')));
};

// ---- il piano ----
const pianoDi = (g) => g.visita?.dettagli?.diet_plan_data || [];
const kcalPiano = (pasti) => Math.round((pasti || []).reduce((t, m) => t + (m.items || []).reduce((s, i) => s + ((parseFloat(i.kcal) || 0) * (parseFloat(i.weight) || 0)) / 100, 0), 0));
// i nomi dei pasti: nell'ordine del piano, poi quelli segnati che non ci sono più
const nomiPasti = (g) => {
    const m = new Map();
    for (const x of [...pianoDi(g).flatMap((d) => (d.meals || []).map((p) => p.title)), ...g.pasti.map((p) => p.pasto), ...g.note.map((n) => n.su)]) if (chiave(x) && !m.has(chiave(x))) m.set(chiave(x), String(x).trim());
    return m;
};

// ---- la settimana ----
const unisci = (l) => {
    if (!l.length) return null;
    const voci = l.flatMap((p) => p.voci || []);
    return { voci, stato: statoPasto(voci), kcal: Math.round(l.reduce((t, p) => t + (p.kcal || 0), 0)), ora: l.map((p) => p.ora).find(Number.isInteger) ?? null };
};
const raccogliCambi = (pasti) => {
    const m = new Map();
    for (const p of pasti) for (const v of p.voci || []) {
        const s = statoVoce(v), da = s === 'cambiato' ? v.was : s === 'aggiunto' ? '' : v.n;
        if (!['cambiato', 'tolto', 'aggiunto'].includes(s)) continue;
        const a = s === 'tolto' ? '' : v.n, k = `${chiave(p.pasto)}|${chiave(da)}|${chiave(a)}`;
        const x = m.get(k) || m.set(k, { tipo: s, pasto: p.pasto, da, a, date: new Set() }).get(k);
        x.date.add(p.data);
    }
    return [...m.values()].map(({ date, ...x }) => ({ ...x, n: date.size, su: new Set(pasti.filter((p) => chiave(p.pasto) === chiave(x.pasto)).map((p) => p.data)).size })).sort((a, b) => b.n - a.n || a.pasto.localeCompare(b.pasto));
};

// di un giorno segnato si sa quali pasti erano previsti: quelli del giorno di dieta seguito
const pastiPrevisti = (g, miei) => (miei.length ? pianoDi(g)[giornoPiano(miei[0])]?.meals || [] : []);

// Un giorno per volta, dal più recente: ogni pasto con ciò che ha mangiato e tutte le note scritte quel giorno.
// [{ data, righe: [{ k, nome, c (null = non segnato), note }], extra, generali, note (quante), kcal, piano }]
export const giorniDi = (g) => {
    const nomi = nomiPasti(g);
    const per = (l, d) => l.filter((x) => x.data === d);
    return [...new Set([...g.pasti, ...g.extra, ...g.note, ...g.generali].map((x) => x.data))].sort().reverse().map((data) => {
        const pasti = per(g.pasti, data), note = per(g.note, data).sort((a, b) => a.il - b.il), extra = per(g.extra, data), generali = per(g.generali, data).sort((a, b) => a.il - b.il);
        const previsti = pastiPrevisti(g, pasti), attesi = new Set(previsti.map((m) => chiave(m.title)));
        const righe = [...nomi].map(([k, nome]) => ({ k, nome, c: unisci(pasti.filter((p) => chiave(p.pasto) === k)), note: note.filter((n) => chiave(n.su) === k) })).filter((r) => r.c || r.note.length || attesi.has(r.k));
        return { data, righe, extra, generali, note: note.length + generali.length, kcal: Math.round([...pasti, ...extra].reduce((t, x) => t + (x.kcal || 0), 0)), piano: kcalPiano(previsti) };
    });
};

// ---- l'aderenza ----
const ALBA = 240; // chi mangia dopo mezzanotte sta ancora finendo il giorno prima
const inSera = (m) => (m < ALBA ? m + 1440 : m);

export const aderenza = (g, ultimi = 0) => {
    const al = g.pasti.map((p) => p.data).sort().at(-1);
    if (!al) return null;
    const dal = [ultimi ? piu(al, 1 - ultimi) : '', g.pasti.map((p) => p.data).sort()[0]].sort().at(-1);
    const pasti = g.pasti.filter((p) => p.data >= dal && p.data <= al), piano = pianoDi(g);
    const date = [...new Set(pasti.map((p) => p.data))].sort();
    const nomi = nomiPasti({ ...g, pasti, note: [] });
    const previsti = (d) => {
        const miei = pasti.filter((p) => p.data === d);
        return new Set([...pastiPrevisti(g, miei).map((m) => chiave(m.title)), ...miei.map((p) => chiave(p.pasto))].filter(Boolean));
    };
    const righe = [...nomi].map(([k, nome]) => {
        const miei = pasti.filter((p) => chiave(p.pasto) === k), giorni = [...new Set(miei.map((p) => p.data))].map((d) => unisci(miei.filter((p) => p.data === d)));
        const conta = (s) => giorni.filter((x) => x.stato === s).length;
        const ore = giorni.map((x) => x.ora).filter((x) => x !== null).map(inSera).sort((a, b) => a - b);
        return {
            k, nome, segnati: giorni.length, piano: conta('piano'), ritocco: conta('ritocco'), cambio: conta('cambio'),
            vuoti: date.filter((d) => previsti(d).has(k) && !miei.some((p) => p.data === d)).length,
            // giorno per giorno: 'piano' · 'ritocco' · 'cambio' · 'vuoti' (previsto, non segnato) · '' (non previsto)
            serie: date.map((d) => unisci(miei.filter((p) => p.data === d))?.stato || (previsti(d).has(k) ? 'vuoti' : '')),
            kcal: giorni.length ? Math.round(giorni.reduce((t, x) => t + x.kcal, 0) / giorni.length) : 0,
            ore: ore.length ? { tutte: ore, tipica: mediana(ore), prima: ore[0], ultima: ore.at(-1) } : null,
        };
    }).filter((r) => r.segnati || r.vuoti);
    const somma = (c) => righe.reduce((t, r) => t + r[c], 0), segnati = somma('segnati');
    // stessi alimenti, altre quantità: di quanto, in media
    const quanto = new Map();
    for (const p of pasti) for (const v of p.voci || []) if (statoVoce(v) === 'quantita') { const k = `${chiave(p.pasto)}|${chiave(v.n)}`, x = quanto.get(k) || quanto.set(k, { pasto: p.pasto, nome: v.n, g: 0, p: 0, n: 0 }).get(k); x.g += v.g; x.p += v.p; x.n++; }
    return {
        dal, al, date, giorni: distanza(dal, al) + 1, giorniSegnati: date.length,
        segnati, piano: somma('piano'), ritocco: somma('ritocco'), cambio: somma('cambio'), vuoti: somma('vuoti'),
        percento: segnati ? Math.round((somma('piano') / segnati) * 100) : 0,
        righe,
        cambi: raccogliCambi(pasti),
        quantita: [...quanto.values()].map((x) => ({ ...x, g: Math.round(x.g / x.n), p: Math.round(x.p / x.n) })).sort((a, b) => b.n - a.n),
        extra: g.extra.filter((x) => x.data >= dal && x.data <= al).length,
        // le calorie si confrontano solo nei giorni segnati per intero: gli altri sembrerebbero digiuni
        kcal: date.map((d) => { const miei = pasti.filter((p) => p.data === d); return {
            data: d, kcal: Math.round(miei.reduce((t, p) => t + (p.kcal || 0), 0) + g.extra.filter((x) => x.data === d).reduce((t, x) => t + (x.kcal || 0), 0)),
            intero: [...previsti(d)].every((k) => miei.some((p) => chiave(p.pasto) === k)), piano: kcalPiano(piano[giornoPiano(miei[0])]?.meals),
        }; }),
    };
};

export const inOre = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
