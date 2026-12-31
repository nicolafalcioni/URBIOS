// L'analisi dell'outcome primario dichiarata nel protocollo. studio.test = 'parametric' | 'student' | 'welch' | 'nonparametric' | 'ancova' | 'mmrm' | 'auto', con un outcome a categorie 'chi' | 'fisher' | 'auto'; assente = non dichiarata.
// Anche la popolazione di analisi (studio.popolazione) si dichiara qui.
// A raccolta iniziata outcome primario, test e popolazione si cambiano solo con un motivo, che resta nel registro (voci con su: 'piano').
import { annota } from './caso.js';
import { disegnoDi } from './catalogo.js';
import { eventoDi, TUTTE } from './categorie.js';
import { conMisto, MMRM } from './misto.js';
import { conCategorie, conCluster, inPeriodi, variabile } from './studio.js';

// disegno → [parametrico, per ranghi], ognuno [nome, quando è indicato, voce del glossario]. Stessi casi di `risultato` in dati.js
const TEST = {
    due: [['Test t di Welch', 'Confronta le medie di due gruppi indipendenti, senza assumere varianze uguali.', 'welch'], ['Test U di Mann-Whitney', 'Confronta due gruppi per ranghi. Per variabili ordinali o distribuzioni asimmetriche.', 'mannwhitney']],
    piu: [['ANOVA a una via', 'Confronta le medie di tre o più gruppi. Assume normalità dei residui e omoschedasticità.', 'anova'], ['Test di Kruskal-Wallis', 'Confronta tre o più gruppi per ranghi. Per variabili ordinali o asimmetriche.', 'kruskal']],
    appaiato: [['Test t per dati appaiati', 'Verifica la media delle differenze entro soggetto. Assume la normalità delle differenze.', 'appaiato'], ['Test di Wilcoxon per ranghi con segno', 'Verifica le differenze entro soggetto per ranghi. Assume differenze simmetriche attorno alla mediana.', 'wilcoxon']],
    crossover: [['Test t per crossover 2×2', 'Stima l’effetto del trattamento corretto per il periodo. Assume la normalità delle differenze.', 'crossover'], ['Mann-Whitney per crossover 2×2 (Koch)', 'Confronta per ranghi le differenze entro soggetto delle due sequenze, corretto per il periodo.', 'koch']],
};
// quelli in più, dopo il parametrico usuale: [valore, nome, quando è indicato, voce]
const ALTRI = {
    due: [['student', 'Test t di Student', 'Confronta le medie di due gruppi indipendenti, assumendo varianze uguali.', 'student']],
    piu: [['welch', 'ANOVA di Welch', 'Confronta le medie di tre o più gruppi, senza assumere varianze uguali.', 'anovawelch']],
};
const CATEGORIE = [
    ['chi', 'Test chi quadro di Pearson', 'Confronta le frequenze tra i gruppi. Richiede frequenze attese non basse, di norma almeno 5.', 'chi'],
    ['fisher', 'Test esatto di Fisher', 'Confronta le frequenze tra i gruppi con la probabilità esatta. Per campioni piccoli o eventi rari.', 'fisher'],
    ['auto', 'Selezione in base alle frequenze attese', 'Regola di Cochran: chi quadro se le frequenze attese sono adeguate, altrimenti test esatto di Fisher.', 'cochran'],
];
const casoDi = (studio) => {
    const d = disegnoDi(studio);
    if (studio.tempi.length > 1 && (d.appaiato || !studio.gruppi.length)) return inPeriodi(studio) ? 'crossover' : 'appaiato';
    return studio.gruppi.length > 2 ? 'piu' : studio.gruppi.length === 2 ? 'due' : '';
};
const breve = (t) => t.replace(/^Test (di (?=[A-Z]))?/, '');

// [[valore, nome, spiegazione, voce del glossario]]; vuoto se lo studio è solo descrittivo
export const testPossibili = (studio) => {
    const caso = casoDi(studio), t = TEST[caso], indipendenti = ['due', 'piu'].includes(caso);
    if (variabile(studio, studio.primario)?.type === 'cat') return indipendenti && conCategorie(studio) ? CATEGORIE : [];
    if (!t) return [];
    const dove = { due: 'in ogni gruppo', piu: 'in ogni gruppo', appaiato: 'sulle differenze', crossover: 'sulle differenze, in ogni sequenza' }[caso];
    return [['parametric', ...t[0]], ...(ALTRI[caso] || []), ['nonparametric', ...t[1]], ...(indipendenti && studio.tempi.length > 1 && !conCluster(studio) ? [['ancova', 'ANCOVA', 'Confronta l’ultima visita tra i bracci, aggiustata per valore basale e strati.', 'ancova']] : []), ...(conMisto(studio) ? [['mmrm', MMRM, `Usa tutte le visite, anche con dati mancanti. Confronto ${indipendenti ? 'tra i bracci all’ultima visita' : 'tra prima e ultima visita'}.`, 'mmrm']] : []), ['auto', 'Selezione in base alla normalità', `Shapiro-Wilk ${dove}: ${breve(t[0][0])} se p ≥ 0,05 o n ≥ 30, altrimenti ${breve(t[1][0])}.`, 'duestadi']];
};
export const testDichiarato = (studio) => testPossibili(studio).find(([id]) => id === studio.test)?.[1] || '';
// il test da usare: un valore non più adatto (outcome o numero di bracci cambiato) vale come non dichiarato
export const testUsato = (studio) => (testDichiarato(studio) ? studio.test : 'auto');

const vuoto = (v) => (Array.isArray(v) ? !v.length : String(v ?? '').trim() === '');
export const datiRaccolti = (studio) => studio.soggetti.some((s) => [...Object.values(s.valori || {}), ...Object.values(s.diari || {})].some((t) => Object.values(t || {}).some((v) => !vuoto(v))));

// [[valore, nome, (spiegazione), voce del glossario]]
export const POPOLAZIONI = (studio) => (disegnoDi(studio).caso ? [['tutti', 'Intention-to-treat (ITT)', '', 'itt'], ['pp', 'Per-protocol (PP)', '', 'pp']]
    : [['tutti', 'Tutti gli arruolati'], ['pp', 'Esclusi i drop-out']]);
export const nomePopolazione = (studio) => POPOLAZIONI(studio).find(([id]) => id === (studio.popolazione === 'tutti' ? 'tutti' : 'pp'))[1];
// nuovo = { test }, { popolazione }, { evento } oppure { primario, secondari, evento: '' }
export const cambiaPiano = (studio, nuovo, motivo = '') => {
    const dopo = { ...studio, ...nuovo };
    if (!datiRaccolti(studio)) return dopo;
    const voce = (nome, prima, ora) => `${nome}: ${prima ? `da «${prima}» a «${ora}»` : `«${ora}», dichiarato a raccolta iniziata`}. Motivo: ${motivo}`;
    const evento = (s) => { const v = variabile(s, s.primario); return v ? eventoDi(s, v) || (s.evento === TUTTE || v.options?.length > 2 ? 'tutte le categorie' : '') : ''; };
    const cosa = 'evento' in nuovo && !('primario' in nuovo) ? voce('Evento dell’outcome primario', evento(studio), evento(dopo)) : 'popolazione' in nuovo ? voce('Popolazione di analisi', nomePopolazione(studio), nomePopolazione(dopo)) : 'test' in nuovo ? voce('Test per l’outcome primario', testDichiarato(studio), testDichiarato(dopo)) : voce('Outcome primario', variabile(studio, studio.primario)?.label, variabile(dopo, dopo.primario)?.label || 'nessuno');
    return annota(dopo, cosa, 'piano');
};
export const modifichePiano = (studio) => (studio.registro || []).filter((x) => x.su === 'piano');
const giorno = (x) => new Date(x).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
// come è stato scelto il test, da dire accanto al risultato
export const notaPiano = (studio) => {
    const ultima = modifichePiano(studio).at(-1);
    const cat = variabile(studio, studio.primario)?.type === 'cat';
    if (!testDichiarato(studio)) return `Test non dichiarato nel protocollo: selezione in base alla ${cat ? 'regola di Cochran' : 'normalità'}.`;
    return ultima ? `Piano di analisi modificato a raccolta iniziata, ${giorno(ultima.quando)}.` : studio.test === 'auto' ? 'Regola di selezione del test prespecificata nel protocollo.' : 'Test prespecificato nel protocollo.';
};
