// Persone su cui è stata costruita ogni equazione delle pliche: sesso ed età in anni compiuti.
//  Jackson e Pollock 1978: uomini 18-61 · Jackson, Pollock e Ward 1980: donne 18-55
//  Durnin e Womersley 1974, tabella 5: uomini 17-72, donne 16-68 · Durnin e Rahaman 1967: ragazzi 12,7-15,7, ragazze 13,2-16,4.
//  A 16 anni un ragazzo sta tra i due campioni di Durnin: si usano i coefficienti dei ragazzi.
import { calculateEquation } from './calculations.js';
import { DEFAULT_FORMULAS } from './db_defaults.js';
import { sessoNoto } from './sesso.js';

export const ETA_PLICHE = { jp: { M: [18, 61], F: [18, 55] }, dw: { M: [13, 72], F: [13, 68] } };
export const etaStudiata = (metodo, sesso, eta) => { const r = ETA_PLICHE[metodo][sesso]; return !!r && eta >= r[0] && eta <= r[1]; };
// sotto questa età i coefficienti di Durnin sono quelli del 1967, con Rahaman: il nome che si mostra e si salva è il loro
const ADULTI_DW = { M: 17, F: 16 };
export const daRagazzi = (sesso, eta) => eta < ADULTI_DW[sesso];

const DI_SERIE = { 101: ['dw', 'M'], 102: ['dw', 'F'], 103: ['jp', 'M'], 104: ['jp', 'F'], 105: ['jp', 'M'], 106: ['jp', 'F'] };
// la stessa equazione per l'altro sesso (101 uomo ↔ 102 donna…); le formule del professionista restano
export const perSesso = (id, sesso) => (DI_SERIE[id] && sesso && DI_SERIE[id][1] !== sesso ? (sesso === 'F' ? id + 1 : id - 1) : id);

// Densità con la formula scelta nella visita → { dc, titolo, nota }. Le formule scritte o modificate dal professionista non hanno limiti.
// Quelle di serie: sotto l'età studiata non si calcola, sopra il numero resta ma il nome che si salva dice l'età dello studio.
export const densitaPliche = (formula, dati) => {
    if (!formula) return { dc: null, titolo: 'N/A', nota: '' };
    let titolo = formula.titolo;
    const vuoto = (nota) => ({ dc: null, titolo, nota });
    if (!(dati.sommaPliche > 0)) return vuoto('');
    const serie = DEFAULT_FORMULAS.find((f) => f.id === formula.id)?.equazione === formula.equazione && DI_SERIE[formula.id];
    if (!sessoNoto(dati.sesso) && (serie || /\bsesso\b/.test(formula.equazione))) return vuoto('Questa formula dipende dal sesso: indicalo in anagrafica.');
    if (!(dati.eta > 0) && /\beta\b/.test(formula.equazione)) return vuoto('Questa formula dipende dall’età: aggiungi la data di nascita in anagrafica.');
    const [da, a] = serie ? ETA_PLICHE[serie[0]][serie[1]] : [0, Infinity];
    if (dati.eta < da) return vuoto(`Equazione studiata a ${da}-${a} anni: sotto i ${da} non si calcola.`);
    const dc = calculateEquation(formula.equazione, dati), durnin = serie && serie[0] === 'dw';
    if (durnin && daRagazzi(serie[1], dati.eta)) titolo = titolo.replace('Womersley', 'Rahaman');
    if (!(dati.eta > a)) return { dc, titolo, nota: '' };
    const studio = `studiata a ${durnin ? ADULTI_DW[serie[1]] : da}-${a} anni`;
    return { dc, titolo: `${titolo}, ${studio}`, nota: `Equazione ${studio}: a ${dati.eta} il risultato è indicativo.` };
};
