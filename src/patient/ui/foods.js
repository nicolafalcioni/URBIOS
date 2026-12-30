// Prontuario alimenti: i 900 del database del professionista (tabelle CREA), solo nome e kcal per 100 g (data/foods.json, generato da
// src/components/patient/diet/data/foodDB.json). Il paziente sceglie l'alimento e i grammi, le kcal le calcola l'app.
import { NOMI_SEMPLICI } from '../data/nomiSemplici.js';
let cache = null;
export const loadFoods = () => (cache ? Promise.resolve(cache) : import('../data/foods.json').then((m) => {
    const db = new Map(m.default), fr = NOMI_SEMPLICI.filter(([, d]) => db.has(d)).map(([n, d]) => ({ n, k: db.get(d), f: true, d }));
    const hide = new Set(fr.map((x) => x.d));
    return (cache = [...fr, ...m.default.filter(([n]) => !hide.has(n)).map(([n, k]) => ({ n, k }))]);
}));
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const findFoods = (list, q, max = 6) => {
    const w = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
    if (!w.length || !list) return [];
    // 0: parola quasi uguale (mela ~ mele), 1: parola che inizia così, 2: contenuto in qualche punto
    const one = (words, x) => { const s = x.length > 3 ? x.slice(0, -1) : x; let m = 3; for (const k of words) { if (k.startsWith(s) && k.length <= x.length + 1) return 0; if (k.startsWith(x)) m = Math.min(m, 1); else if (k.includes(x)) m = Math.min(m, 2); } return m; };
    const res = [];
    for (const f of list) { const words = norm(f.n).split(/[^a-z0-9]+/).filter(Boolean); let s = 0, ok = true; for (const x of w) { const m = one(words, x); if (m > 2) { ok = false; break; } s += m; } if (ok) res.push([s, words[0] && w[0] && one(words.slice(0, 1), w[0]) < 1 ? 0 : 1, f.n.length, f]); }
    return res.sort((a, b) => (a[3].f ? 0 : 1) - (b[3].f ? 0 : 1) || a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, max).map((r) => r[3]);
};
// Alimento non trovato: stima prudente per categoria, scelta dal paziente.
export const GENERIC = [{ n: 'Piatto di verdure', k: 40 }, { n: 'Piatto di carne o pesce', k: 180 }, { n: 'Piatto di pasta o riso', k: 160 }, { n: 'Dolce', k: 380 }, { n: 'Snack salato', k: 450 }];


// Prodotti scansionati dal paziente (Spesa): valgono come alimenti, con i macro per 100 g, e compaiono per primi nella ricerca.
export const prodFoods = (prods) => Object.values(prods || {}).filter((x) => x && x.n).map((x) => ({ n: x.br ? x.n + ' · ' + x.br : x.n, k: x.kcal || 0, f: true, mm: { p: x.p || 0, c: x.c || 0, f: x.f || 0 }, prod: true }));
