// Testo del somatotipo: categoria e lettura dei tre valori. Niente dieta o allenamento dedotti dal somatotipo: non c'è base scientifica.
import { categoriaSomatotipo } from './somatotype.js';

// scala di Heath-Carter: fino a 2,5 basso, 3-5 moderato, 5,5-7 alto, oltre molto alto
const livello = (v) => (v < 2.75 ? 0 : v < 5.25 ? 1 : v < 7.25 ? 2 : 3);
const TESTI = {
    endo: ['poco grasso sottocutaneo', 'grasso sottocutaneo nella media', 'grasso sottocutaneo abbondante', 'grasso sottocutaneo molto abbondante'],
    meso: ['muscoli e ossa poco sviluppati per l’altezza', 'sviluppo di muscoli e ossa nella media', 'muscoli e ossa molto sviluppati', 'muscoli e ossa sviluppati in modo eccezionale'],
    ecto: ['corporatura compatta', 'linearità nella media', 'corporatura slanciata', 'corporatura molto slanciata'],
};
const NOMI = { endo: 'Endomorfia', meso: 'Mesomorfia', ecto: 'Ectomorfia' };

export const generateAdvancedInterpretation = (endo, meso, ecto) => {
    const s = { endo, meso, ecto };
    return `Somatotipo: ${categoriaSomatotipo(s).toLowerCase()} (Heath-Carter)\n` + Object.keys(NOMI).map((k) => `${NOMI[k]} ${s[k].toFixed(1).replace('.', ',')}: ${TESTI[k][livello(s[k])]}.`).join('\n');
};
// i referti salvati prima del 2027 davano consigli di dieta e allenamento: nei documenti non si riportano
export const refertoVecchio = (t) => /^REFERTO ANALISI SOMATOTIPO/.test(t || '');
