// Equazioni delle pliche. Una è la principale e dà la massa grassa dello studio; le altre stanno accanto, per confrontarle.
// Jackson-Pollock e Durnin-Womersley si calcolano con le stesse funzioni delle visite di URBIOS (views/analisi/logic/composition.js).
// Coefficienti: Evans 2005, dall'abstract (10.1249/01.mss.0000176682.54071.5c) · Withers 1987 e Reilly 2009, dalla tabella 1 di PMC5872598
// (10.1055/s-0029-1202353 per Reilly) · Slaughter 1988, Hum Biol 60:709: coefficienti da fonte secondaria (topendsports.com).
import { estimateFromSkinfolds } from '../../views/analisi/logic/composition.js';
import { valuta, nomi } from './formule.js';

export const SITI = { pl_tricipite: 'Tricipite', pl_bicipite: 'Bicipite', pl_sottoscap: 'Sottoscapolare', pl_pettorale: 'Pettorale', pl_ascellare: 'Ascellare', pl_sovrailiaca: 'Sovrailiaca', pl_sovraspinale: 'Sovraspinale', pl_addome: 'Addome', pl_coscia: 'Coscia', pl_polpaccio: 'Polpaccio' };
const SETTE = ['pl_pettorale', 'pl_ascellare', 'pl_tricipite', 'pl_sottoscap', 'pl_addome', 'pl_sovrailiaca', 'pl_coscia'];
const TRE = { M: ['pl_pettorale', 'pl_addome', 'pl_coscia'], F: ['pl_tricipite', 'pl_sovrailiaca', 'pl_coscia'] };
const somma = (p, k) => k.reduce((a, x) => a + p[x], 0);
const tra = (eta, da, a) => eta >= da && eta <= a;

// siti: per sesso, o uguali per tutti · dens: esce la densità, poi si converte · solo: sesso studiato
export const EQUAZIONI = [
    { id: 'jp7', label: 'Jackson-Pollock, 7 pliche', per: 'Uomini 18-61 anni, donne 18-55', siti: SETTE, dens: true, urbios: true },
    { id: 'jp3', label: 'Jackson-Pollock, 3 pliche', per: 'Uomini 18-61 anni, donne 18-55', siti: TRE, dens: true, urbios: true },
    { id: 'dw', label: 'Durnin-Womersley, 4 pliche', per: 'Uomini 13-72 anni, donne 13-68', siti: ['pl_bicipite', 'pl_tricipite', 'pl_sottoscap', 'pl_sovrailiaca'], dens: true, urbios: true },
    { id: 'evans7', label: 'Evans, 7 pliche', per: 'Atleti universitari. Senza il termine per gli atleti neri', siti: SETTE, calc: (p, { uomo }) => 10.566 + 0.12077 * somma(p, SETTE) - 8.057 * uomo },
    { id: 'evans3', label: 'Evans, 3 pliche', per: 'Atleti universitari. Senza il termine per gli atleti neri', siti: ['pl_addome', 'pl_coscia', 'pl_tricipite'], calc: (p, { uomo }) => 8.997 + 0.24658 * somma(p, ['pl_addome', 'pl_coscia', 'pl_tricipite']) - 6.343 * uomo },
    { id: 'withers', label: 'Withers, 7 pliche', per: 'Atleti uomini', solo: 'M', dens: true, siti: ['pl_tricipite', 'pl_sottoscap', 'pl_bicipite', 'pl_sovraspinale', 'pl_addome', 'pl_coscia', 'pl_polpaccio'], calc(p) { return 1.0988 - 0.0004 * somma(p, this.siti); } },
    { id: 'reilly', label: 'Reilly, 4 pliche', per: 'Calciatori professionisti', solo: 'M', siti: ['pl_coscia', 'pl_addome', 'pl_tricipite', 'pl_polpaccio'], calc: (p) => 5.174 + 0.124 * p.pl_coscia + 0.147 * p.pl_addome + 0.196 * p.pl_tricipite + 0.13 * p.pl_polpaccio },
    { id: 'slaughter', label: 'Slaughter, 2 pliche', per: 'Ragazzi da 8 a 18 anni', siti: ['pl_tricipite', 'pl_polpaccio'], calc: (p, { uomo, eta }) => (!tra(eta, 8, 18.99) ? NaN : uomo ? 0.735 * somma(p, ['pl_tricipite', 'pl_polpaccio']) + 1 : 0.61 * somma(p, ['pl_tricipite', 'pl_polpaccio']) + 5.1) },
];
export const CONVERSIONI = { siri: ['Siri', (d) => 495 / d - 450], brozek: ['Brozek', (d) => 457 / d - 414.2] };

const sitiDi = (e, sesso) => (Array.isArray(e.siti) ? e.siti : sesso ? e.siti[sesso] : [...new Set([...e.siti.M, ...e.siti.F])]);
export const tutteEquazioni = (studio) => [...EQUAZIONI, ...(studio.formule || []).filter((f) => f.esce).map((f) => ({ id: f.id, label: f.label, per: f.equazione, siti: nomi(f.equazione).filter((k) => SITI[k]), dens: f.esce === 'densita', mia: f }))];
// quelle scelte, la principale per prima
export const equazioniDi = (studio) => {
    const tutte = tutteEquazioni(studio), l = (studio.equazioni || [studio.pliche || 'jp7']).map((id) => tutte.find((e) => e.id === id)).filter(Boolean);
    return l.length ? l : [EQUAZIONI[0]];
};
export const sitiServono = (studio, sesso) => new Set(equazioniDi(studio).filter((e) => !e.solo || !sesso || e.solo === sesso).flatMap((e) => sitiDi(e, sesso)));

// % di massa grassa con una equazione · dati: numeri della visita più { sesso, eta, uomo }
export const massaGrassa = (studio, e, dati) => {
    if (!dati.sesso && !e.mia) return NaN;
    if (e.solo && dati.sesso !== e.solo) return NaN;
    const siti = sitiDi(e, dati.sesso);
    if (siti.some((k) => !(dati[k] > 0))) return NaN;
    const converti = CONVERSIONI[studio.conversione]?.[1] || CONVERSIONI.siri[1];
    let fm;
    if (e.urbios) { // solo le pliche di questa equazione: con le altre URBIOS ne sceglierebbe una diversa
        const x = estimateFromSkinfolds(Object.fromEntries(siti.map((k) => [k, String(dati[k])])), dati.sesso, dati.eta > 0 ? dati.eta : null);
        fm = x ? converti(495 / (x.fm + 450)) : NaN; // URBIOS rende già la percentuale di Siri: si torna alla densità
    } else { const v = e.mia ? valuta(e.mia.equazione, dati) : e.calc(dati, dati); fm = e.dens ? converti(v) : v; }
    return fm > 2 && fm < 70 ? fm : NaN;
};
