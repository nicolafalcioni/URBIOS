// Che cosa va su un foglio di carta e, uguale, nell'inserimento rapido: stesse domande, stesso ordine, stessi numeri di risposta.
import { campiModulo, moduliDi, moduliTutti } from './studio.js';

const QUESTIONARI = ['medas', 'ipaq'];
export const eQuestionario = (m) => QUESTIONARI.includes(m.id) || !!m.questionario;
// → [[id, nome, icona, tipo]] · tipo: 'questionario' | 'visita' | 'diario'
export const moduliCarta = (studio) => [
    ...moduliTutti(studio).filter((m) => eQuestionario(m) && studio.moduli.includes(m.id)).map((m) => [m.id, m.label, m.icon, 'questionario']),
    ...(moduliDi(studio).some((m) => !eQuestionario(m) && m.id !== 'diario') ? [['visita', 'Scheda della visita', 'ph-clipboard-text', 'visita']] : []),
    ...(studio.moduli.includes('diario') ? [['diario', 'Diario alimentare', 'ph-bowl-food', 'diario']] : []),
];
// → [{ titolo, campi }]
export const parti = (studio, id, tempo, sesso) => {
    if (id === 'diario') return [];
    if (id !== 'visita') { const m = moduliTutti(studio).find((x) => x.id === id); return m ? [{ titolo: '', campi: campiModulo(studio, m, sesso) }] : []; }
    return moduliDi(studio, sesso, tempo).filter((m) => !eQuestionario(m) && m.id !== 'diario').map((m) => ({ titolo: m.label, campi: campiModulo(studio, m, sesso) })).filter((p) => p.campi.length);
};
export const introDi = (studio, id) => moduliTutti(studio).find((x) => x.id === id)?.questionario?.intro || (id === 'ipaq' ? 'Consideri gli ultimi 7 giorni e solo le attività durate almeno 10 minuti consecutivi.' : id === 'medas' ? 'Risponda pensando alla Sua alimentazione abituale.' : id === 'diario' ? 'Annoti tutto ciò che mangia e beve nella giornata, con la quantità in grammi o in misure casalinghe.' : '');
// il titolo per chi compila: la sigla da sola non gli dice niente, e il nome neutro non suggerisce la risposta attesa
const TITOLI = { medas: 'Questionario sulle abitudini alimentari (MEDAS)', ipaq: 'Questionario sull’attività fisica (IPAQ)' };
export const titoloFoglio = (id, nome) => TITOLI[id] || nome;
// se tutte le risposte cominciano già con il loro numero («1 Follicolare precoce») non lo ripetono accanto al tondo; «Meno di 2, 2 o più» resta com’è
export const senzaNumero = (opzioni) => (opzioni.every((x, i) => x.startsWith(`${i + 1} `)) ? opzioni.map((x) => x.replace(/^\d+ /, '')) : opzioni);
// i pezzi stanno interi in una pagina; `resto` = altezza che rimane su ogni foglio
export const impagina = (altezze, resto) => altezze.reduce((l, h, i) => { const u = l[l.length - 1]; if (u && u.h + h <= resto) { u.pezzi.push(i); u.h += h; } else l.push({ pezzi: [i], h }); return l; }, []).map((p) => p.pezzi);
