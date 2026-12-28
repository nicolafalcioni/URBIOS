// Somatotipo dalla bioimpedenza: Bertuccioli, Sisti e altri 2022, 2827 italiani tra 18 e 65 anni, uomini e donne a parte. doi 10.3390/jfmk7040086
// Coefficienti ricontrollati sul testo depositato in PubMed Central. Due scelte, dette anche a chi legge il grafico:
//  - ectomorfia con Heath-Carter: dipende solo da peso e altezza, quindi non va stimata (le loro equazioni usano due numeri che dà solo il programma Akern);
//  - endomorfia degli uomini: coi valori medi della loro tabella 1 l'equazione stampata dà circa 5, mentre la media misurata è 3,5. Resta com'è pubblicata: tende a dare di più.
// Lo studio escludeva chi fa sport a livello professionistico o agonistico: per gli sportivi il numero resta, ma si dice.
import { computeSomatotype } from '../views/analisi/logic/somatotype.js';

const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
};

// `b` = risultato di stimaBiva. null se mancano le stime o fuori dall'età studiata
export const somatotipoBia = (d, b, { sesso, eta } = {}) => {
    if (!b?.stime || !(eta >= 18 && eta <= 65)) return null;
    const H = num(d.altezza);
    const bmi = num(d.peso) / (H / 100) ** 2;
    const F = String(sesso || '').toUpperCase().startsWith('F');
    const tbw = b.stime.tbwPct;
    const endo = F ? 4.313 - 0.0572 * tbw + 0.145 * bmi : 10.44 - 0.0297 * H - 0.0683 * tbw + 0.15 * bmi;
    const meso = F ? 8.91 - 0.0589 * H - 0.00395 * b.rz + 0.317 * bmi : 11.81 - 0.0524 * H - 0.00725 * b.rz + 0.23 * bmi;
    const avviso = [!F && 'Negli uomini tende a dare un’endomorfia più alta.', b.sport && 'Lo studio non comprendeva atleti agonisti.'].filter(Boolean).join(' ');
    return { endo: Math.max(0.1, endo), meso: Math.max(0.1, meso), ecto: computeSomatotype(d).ecto, avviso };
};
