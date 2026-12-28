// Dal NOME di un esercizio ai suoi muscoli e sottomuscoli. PURO e leggero (senza figure): lo usano il programma e l'app paziente.
// Ordine: quello che il professionista ha indicato per il suo esercizio, poi il catalogo (nome esatto o alias). Altrimenti niente: mai a indovinare.
import { TUTTI } from '../data/catalogo.js';
import { ALTRI, LAVORO, PESI, SOTTO } from '../data/sottomuscoli.js';

export const normName = (s) =>
    String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

const INDEX = new Map();
const segna = (n, e) => { const k = normName(n); if (k && !INDEX.has(k)) INDEX.set(k, e); };
TUTTI.forEach((e) => segna(e.name, e));   // prima i nomi veri: il sinonimo di uno non copre il nome di un altro
TUTTI.forEach((e) => [e.en, ...(e.aliases || [])].forEach((n) => segna(n, e)));
// «Affondi con manubri» e «Affondi manubri» sono lo stesso nome
const senzaCon = (k) => k.replace(/ con (?=\S)/g, ' ');
[...INDEX].forEach(([k, e]) => { if (!INDEX.has(senzaCon(k))) INDEX.set(senzaCon(k), e); });
export const findCatalogEntry = (name) => INDEX.get(normName(name)) || INDEX.get(senzaCon(normName(name))) || null;

// voce del database dell'utente per un esercizio (per nome)
// L'indice si rifà quando cambia l'elenco (ogni modifica ne crea uno nuovo): con centinaia di esercizi scorrerlo ogni volta si sente.
const perNome = new WeakMap();
export const findDbEntry = (name, exerciseDB) => {
    const k = normName(name);
    if (!k || !Array.isArray(exerciseDB)) return null;
    if (!perNome.has(exerciseDB)) { const m = new Map(); exerciseDB.forEach((x) => { const n = normName(x.name); if (!m.has(n)) m.set(n, x); }); perNome.set(exerciseDB, m); }
    return perNome.get(exerciseDB).get(k) || null;
};

export const GRUPPI = Object.keys(SOTTO);
export const gruppoDi = Object.fromEntries(GRUPPI.flatMap((g) => SOTTO[g].map((s) => [s, g])));
const NOMI = new Set([...Object.keys(gruppoDi), ...ALTRI]);

const letti = new Map([...TUTTI.filter((e) => e.sotto).map((e) => [e.name, e.sotto]), ...Object.entries(LAVORO).map(([nome, t]) => [nome, Object.fromEntries(t.split('|').flatMap((g, i) => g.split(',').map((s) => s.trim()).filter(Boolean).map((s) => [s, PESI[i]])))])]);
const valido = (x) => x && typeof x === 'object' && Object.fromEntries(Object.entries(x).filter(([s, p]) => NOMI.has(s) && PESI.includes(p)));

// { sottomuscolo: peso } oppure null
export const sottoDi = (name, exerciseDB) => {
    const suoi = valido(findDbEntry(name, exerciseDB)?.sotto);
    if (suoi && Object.keys(suoi).length) return suoi;
    const e = findCatalogEntry(name);
    return (e && letti.get(e.name)) || null;
};
// dai sottomuscoli ai gruppi: principale se ne ha uno che lavora molto, secondario se aiuta
export const gruppiDi = (sotto) => {
    const max = {};
    Object.entries(sotto || {}).forEach(([s, p]) => { const g = gruppoDi[s]; if (g) max[g] = Math.max(max[g] || 0, p); });
    const ord = Object.entries(max).sort((a, b) => b[1] - a[1]);
    return { p: ord.filter(([, p]) => p >= .75).map(([g]) => g), s: ord.filter(([, p]) => p === .5).map(([g]) => g) };
};
// { p, s } di un esercizio
export const muscoliDi = (name, exerciseDB) => {
    const x = findDbEntry(name, exerciseDB), suoi = valido(x?.sotto), g = suoi && gruppiDi(suoi);
    if (g && g.p.length) return g;
    const e = findCatalogEntry(name);
    return e ? (e.muscles ? { p: e.muscles.p, s: e.muscles.s || [] } : gruppiDi(e.sotto)) : null;
};
// allungamenti e mobilità hanno i loro muscoli, ma non sono serie di lavoro: nei conti dei muscoli non entrano
export const eMobilita = (name) => findCatalogEntry(name)?.type === 'Mobilità';
// quando di un esercizio si conoscono solo i gruppi, tutto il gruppo vale uguale
export const daiGruppi = ({ p = [], s = [] }) => Object.fromEntries([...s.map((g) => [g, .5]), ...p.map((g) => [g, 1])].flatMap(([g, v]) => (SOTTO[g] || []).map((n) => [n, v])));

// il gruppo del catalogo a cui appartiene un muscolo
const GRUPPO_DI = {
    Petto: 'Petto', Dorso: 'Dorso', Lombari: 'Dorso', Spalle: 'Spalle', Trapezi: 'Spalle', Bicipiti: 'Braccia', Tricipiti: 'Braccia', Avambracci: 'Braccia', Addome: 'Addome', Glutei: 'Glutei',
    Quadricipiti: 'Gambe', Femorali: 'Gambe', Adduttori: 'Gambe', Abduttori: 'Gambe', Polpacci: 'Gambe',
};
// muscoli, tipo e attrezzo indicati dal professionista per un esercizio (crea la voce se non c'è). `sotto` null = torna a valere il catalogo
export const conDettagli = (lista, ex, { sotto, ...dati }) => {
    const k = normName(ex.name), gruppo = GRUPPO_DI[gruppiDi(sotto).p[0]] || 'Altro';
    if (!k) return lista;
    const nuova = ({ sotto: _, ...x }) => ({ ...x, ...dati, ...(sotto && { sotto }) });
    return lista.some((x) => normName(x.name) === k)
        ? lista.map((x) => (normName(x.name) === k ? nuova({ ...x, group: x.group || gruppo }) : x))
        : [...lista, nuova({ name: ex.name.trim(), group: ex.group || gruppo })];
};
