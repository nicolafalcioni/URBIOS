// Dall'archivio pazienti allo studio, solo per scelta di chi usa il programma: si copiano sesso, età e misure, mai il nome.
// Il partecipante ricorda da quale paziente viene (`paziente`), per poter prendere altre visite; quel legame non entra in file e analisi.
import { sessoNoto } from '../../logic/sesso.js';
import { arruolamentoChiuso } from './caso.js';
import { campi, nuovoSoggetto, riportaAltezza } from './studio.js';

export const etaDa = (nascita, oggi = new Date()) => {
    const b = nascita ? new Date(nascita) : null;
    if (!b || Number.isNaN(b.getTime())) return '';
    const e = oggi.getFullYear() - b.getFullYear() - (oggi.getMonth() < b.getMonth() || (oggi.getMonth() === b.getMonth() && oggi.getDate() < b.getDate()) ? 1 : 0);
    return e >= 0 && e < 120 ? String(e) : '';
};
const pieno = (x) => String(x ?? '').trim() !== '';
const giorno = (v) => { const t = String(v.data || ''); return /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : t.replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4}).*$/, (_, g, m, a) => `${a}-${m.padStart(2, '0')}-${g.padStart(2, '0')}`); };
// le visite con almeno una misura che lo studio raccoglie, dalla più recente
export const visiteUtili = (studio, paziente, tempo) => {
    const chiavi = campi(studio, sessoNoto(paziente.sesso), tempo).filter((c) => c.type === 'num').map((c) => c.key);
    return (paziente.visite || []).map((v) => {
        const tutte = { ...v.dettagli, peso: v.peso ?? v.dettagli?.peso };
        return { id: v.id, data: giorno(v), valori: Object.fromEntries(chiavi.filter((k) => pieno(tutte[k]) && typeof tutte[k] !== 'object').map((k) => [k, String(tutte[k])])) };
    }).filter((v) => Object.keys(v.valori).length).sort((a, b) => b.data.localeCompare(a.data));
};
const iso = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '');
// scrive sul partecipante le misure di una visita; ciò che c'è già resta, se non si chiede di sostituirlo
export const prendiVisita = (studio, sogg, tempo, visita, sostituisci) => {
    const ora = sogg.valori?.[tempo] || {}, nuovi = Object.fromEntries(Object.entries(visita.valori).filter(([k]) => sostituisci || !pieno(ora[k])));
    return riportaAltezza(studio, { ...sogg, date: { ...sogg.date, [tempo]: sogg.date?.[tempo] || iso(visita.data) }, valori: { ...sogg.valori, [tempo]: { ...ora, ...nuovi } } });
};
export const arruola = (studio, pazienti) => (arruolamentoChiuso(studio) ? [] : pazienti).reduce((st, p) => {
    const primo = st.tempi[0].id, base = { ...nuovoSoggetto(st), sesso: sessoNoto(p.sesso), eta: etaDa(p.dataNascita), paziente: p.id }, visita = visiteUtili(st, p, primo)[0];
    return { ...st, soggetti: [...st.soggetti, visita ? prendiVisita(st, base, primo, visita) : base] };
}, studio);

// toglie dallo studio ogni legame con l'archivio: da qui in poi chi è chi lo dice solo l'elenco codici-nomi custodito a parte
export const scollega = (studio) => ({ ...studio, soggetti: studio.soggetti.map(({ paziente, ...s }) => s) });

// La cartella: Dieta e Allenamento di URBIOS lavorano su un paziente dell'archivio, qui ne ricevono uno finto col solo codice.
// Ciò che scrivono sul paziente torna in `soggetto.cartella`; database alimenti, esercizi e libri restano quelli comuni.
export const pazienteFinto = (studio, sogg) => {
    const ultimo = [...studio.tempi].reverse().map((t) => sogg.valori?.[t.id]).find((v) => pieno(v?.peso)) || {}, anno = new Date().getFullYear() - Number(sogg.eta);
    return {
        id: sogg.id, nome: sogg.codice, cognome: '', sesso: sogg.sesso, visite: [], ...sogg.cartella,
        // l'età è l'unica cosa che si sa: la data serve solo ai conti e non si salva
        ...(Number(sogg.eta) > 0 ? { dataNascita: `${anno}-01-01` } : {}),
        bozza: Object.fromEntries(['peso', 'altezza', 'cm_vita_min', 'cm_fianchi_max'].filter((k) => pieno(ultimo[k])).map((k) => [k, ultimo[k]])),
    };
};
const DA_TENERE = ['visite', 'allenamento'];
export const archivioFinto = (db, studioId, soggId) => {
    const studio = db.studi.find((s) => s.id === studioId), sogg = studio.soggetti.find((s) => s.id === soggId);
    return { ...db, pazienti: [pazienteFinto(studio, sogg)] };
};
export const scriviCartella = (prev, studioId, soggId, fn) => {
    const finto = archivioFinto(prev, studioId, soggId), dopo = fn(finto);
    if (dopo === finto) return prev;
    const { pazienti, ...resto } = dopo, cartella = Object.fromEntries(DA_TENERE.filter((k) => pazienti[0]?.[k] !== undefined).map((k) => [k, pazienti[0][k]]));
    return { ...resto, pazienti: prev.pazienti, studi: resto.studi.map((s) => (s.id !== studioId ? s : { ...s, soggetti: s.soggetti.map((x) => (x.id === soggId ? { ...x, cartella } : x)) })) };
};
