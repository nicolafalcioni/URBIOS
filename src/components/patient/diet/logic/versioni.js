// Le versioni di un piano: 1.0, 1.1, 2.0… Ogni versione è una fotografia (menù, obiettivi, dati di calcolo) in `dettagli.diet_versions`.
// Il numero lo dà URBIOS: cambia la prima cifra se cambiano calorie o macro, la seconda se cambia solo il menù. Pura (niente React).
import { genId } from '../../shared/planCommon.js';

export const MASSIMO = 30; // oltre, si toglie la più vecchia (mai la prima né quella in uso)
const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

export const versioniDi = (visit) => (Array.isArray(visit?.dettagli?.diet_versions) ? visit.dettagli.diet_versions : []);
export const versioneAttiva = (visit) => {
    const lista = versioniDi(visit);
    return lista.find((v) => v.id === visit.dettagli.diet_meta?.versione) || lista[lista.length - 1] || null;
};

const obiettivi = ({ targets: t, calc: c }) => JSON.stringify([Math.round(Number(t?.kcal) || 0), ...['c', 'p', 'f'].map((k) => Math.round(Number(t?.[k]) || 0)), (c?.distribution || []).map((d) => [d.name, Number(d.value) || 0])]);
// conta ciò che finisce nel piano, non gli id
const menu = (days) => JSON.stringify((days || []).map((d) => [d.title, d.type || '', d.targets || null, (d.dist || []).map((x) => [x.name, Number(x.value) || 0]), (d.meals || []).map((m) => [m.title, m.macro || null, (m.items || []).map((i) => [i.name, String(i.weight), (i.subs || []).map((s) => [s.name, String(s.weight)])])])]));
export const uguale = (a, b) => !!a && !!b && obiettivi(a) === obiettivi(b) && menu(a.days) === menu(b.days);

export const nonSalvata = (visit, stato) => !uguale(versioneAttiva(visit), stato);

export const prossimoNumero = (visit, stato) => {
    const lista = versioniDi(visit);
    if (!lista.length) return '1.0';
    const [grande, piccola] = lista.map((v) => String(v.n).split('.').map(Number)).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
    return obiettivi(versioneAttiva(visit)) === obiettivi(stato) ? `${grande}.${piccola + 1}` : `${grande + 1}.0`;
};

// stato: { days, targets, calc }. Se non è cambiato niente la visita resta quella di prima
export const salvaVersione = (visit, stato, { nota = '', adesso = new Date().toISOString() } = {}) => {
    if (!nonSalvata(visit, stato)) return visit;
    const nuova = { id: genId(), n: prossimoNumero(visit, stato), at: adesso, nota: String(nota).trim().slice(0, 300), ...copia({ days: stato.days || [], targets: stato.targets, calc: stato.calc }) };
    let lista = [...versioniDi(visit), nuova];
    while (lista.length > MASSIMO) lista = lista.filter((_, i) => i !== 1);
    return { ...visit, dettagli: { ...visit.dettagli, diet_versions: lista, diet_meta: { ...visit.dettagli?.diet_meta, versione: nuova.id } } };
};

// Torna a una versione: prima salva quello che c'è adesso, così non si perde niente. → { visit, stato } da rimettere nella schermata
export const ripristina = (visit, id, statoOra, opz) => {
    const scelta = versioniDi(visit).find((v) => v.id === id);
    if (!scelta) return null;
    const salvata = salvaVersione(visit, statoOra, { nota: 'Salvata prima di tornare alla ' + scelta.n, ...opz });
    return {
        visit: { ...salvata, dettagli: { ...salvata.dettagli, diet_meta: { ...salvata.dettagli?.diet_meta, versione: id } } },
        stato: copia({ days: scelta.days, targets: scelta.targets, calc: scelta.calc }),
    };
};

export const conNota = (visit, id, nota) => ({ ...visit, dettagli: { ...visit.dettagli, diet_versions: versioniDi(visit).map((v) => (v.id === id ? { ...v, nota: String(nota).trim().slice(0, 300) } : v)) } });

// il nome di un giorno quando lo spazio è poco: «Lunedì» → «Lun», «Giorno 3» → «3». Gli altri nomi restano interi
export const giornoBreve = (titolo) => {
    const t = String(titolo || '').trim(), n = /^giorno\s+(.+)$/i.exec(t);
    return n ? n[1] : /^(luned|marted|mercoled|gioved|venerd)[iì]$|^sabato$|^domenica$/i.test(t) ? t.slice(0, 3) : t;
};
