// A quale piano (dieta o scheda) si riferisce ciò che il paziente ha mandato. PURO, comune a dieteSeguite e schedeSeguite.
import { idDocumento, PARTI } from '../../../connect/offline/idDocumento.js';

const GIORNO = 86400000;
export const distanza = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / GIORNO);
export const docDi = (r) => String(r.id || '').split('|')[0];

// codici dei documenti → piani. Quasi sempre basta il primo pezzo; i successivi si calcolano solo se qualcosa resta senza piano
export const riconosci = (codici, pazienteId, tipo, piani) => {
    const out = new Map(), manca = new Set(codici);
    const prova = (codice, x) => { if (manca.delete(codice)) out.set(codice, x); };
    for (const x of piani) { prova(String(x.id), x); if (manca.size) prova(idDocumento(pazienteId, tipo, x.id), x); }
    for (const x of piani) for (let i = 1; manca.size && i <= PARTI; i++) prova(idDocumento(pazienteId, tipo, x.id, i), x);
    return out;
};

const VICINO = 7; // giorni
// Per ciò che non dice di quale piano parla: quello seguito in quei giorni (a pari distanza il più recente);
// lontano da ogni giorno segnato, il piano in vigore allora. `lista` = gruppi con `date` (Set); `vigente(data)` → gruppo o null
export const perData = (lista, vigente) => {
    const estremi = new Map(lista.map((g) => { const s = [...g.date].sort(); return [g, [s[0] || '', s.at(-1) || '']]; }));
    const lontano = (g, data) => { const [dal, al] = estremi.get(g); return !dal ? 0 : data < dal ? distanza(data, dal) : data > al ? distanza(al, data) : 0; };
    return (data, tra = lista) => {
        const g = [...tra].sort((a, b) => lontano(a, data) - lontano(b, data) || estremi.get(b)[1].localeCompare(estremi.get(a)[1]))[0];
        return g && lontano(g, data) <= VICINO ? g : vigente(data) || g || null;
    };
};

// il piano che valeva quel giorno: l'ultimo consegnato fino ad allora (se nessuno è segnato come consegnato, l'ultimo scritto)
export const inVigore = (piani, data, dataDi, consegnato) => {
    const prima = piani.filter((x) => dataDi(x) && dataDi(x) <= data).sort((a, b) => dataDi(b).localeCompare(dataDi(a)));
    return prima.find(consegnato) || prima[0] || null;
};
