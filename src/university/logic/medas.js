// MEDAS, 14 voci (PREDIMED): domande, risposte del modulo e punteggio 0-14.
// Voci e soglie controllate sulla tabella 2 di Nutrients 2019;11:2830 (doi 10.3390/nu11112830), che riporta lo strumento di
// Schröder 2011 e Martínez-González 2012. Attenzione alla voce 11 (dolci): alcune versioni usano «meno di 2», qui «meno di 3».
// tipo: 'si' = un punto a chi risponde sì; 'min' = un punto da `soglia` in su; 'max' = un punto sotto `soglia`.
import { toNum } from '../../dataExchange/util.js';

export const MEDAS = [
    ['Olio d’oliva come grasso principale', 'Utilizza l’olio d’oliva come condimento principale in cucina?', 'si'],
    ['Olio d’oliva al giorno', 'Quanti cucchiai d’olio d’oliva consuma in un giorno, contando fritture, insalate e pasti fuori casa?', 'min', 4],
    ['Verdura al giorno', 'Quante porzioni di verdura mangia al giorno, di cui almeno una cruda o in insalata? (1 porzione = 200 g, un contorno vale mezza)', 'min', 2],
    ['Frutta al giorno', 'Quanti frutti mangia al giorno, compresi i succhi naturali?', 'min', 3],
    ['Carne rossa e salumi al giorno', 'Quante porzioni di carne rossa, hamburger o salumi mangia al giorno? (1 porzione = 100-150 g)', 'max', 1],
    ['Burro, margarina, panna al giorno', 'Quante porzioni di burro, margarina o panna consuma al giorno? (1 porzione = 12 g)', 'max', 1],
    ['Bibite zuccherate al giorno', 'Quante bevande zuccherate o gassate beve al giorno?', 'max', 1],
    ['Vino a settimana', 'Quanti bicchieri di vino beve a settimana?', 'min', 7],
    ['Legumi a settimana', 'Quante porzioni di legumi mangia a settimana? (1 porzione = 150 g)', 'min', 3],
    ['Pesce a settimana', 'Quante porzioni di pesce o frutti di mare mangia a settimana? (1 porzione = 100-150 g di pesce o 200 g di frutti di mare)', 'min', 3],
    ['Dolci industriali a settimana', 'Quante volte a settimana mangia dolci non fatti in casa, come biscotti, torte o merendine?', 'max', 3],
    ['Frutta secca a settimana', 'Quante porzioni di frutta secca a guscio, arachidi comprese, mangia a settimana? (1 porzione = 30 g)', 'min', 3],
    ['Carni bianche al posto delle rosse', 'Preferisce pollo, tacchino o coniglio a manzo, maiale, hamburger o salsicce?', 'si'],
    ['Soffritto a settimana', 'Quante volte a settimana mangia pasta, riso, verdure o altri piatti conditi con un soffritto di pomodoro, cipolla, porro o aglio in olio d’oliva?', 'min', 2],
].map(([breve, domanda, tipo, soglia], i) => ({
    key: `medas_${i + 1}`,
    breve,
    domanda,
    tipo,
    soglia,
    opzioni: tipo === 'si' ? ['Sì', 'No'] : [`Meno di ${soglia}`, `${soglia} o più`],
}));

// 1, 0, oppure null se la risposta manca o non si capisce. Accetta le opzioni del modulo, sì/no e un numero scritto a mano.
export const puntoMedas = (voce, risposta) => {
    const r = String(risposta ?? '').trim().toLowerCase();
    if (!r) return null;
    if (voce.tipo === 'si') return /^(s[iì]|yes)$/.test(r) ? 1 : r === 'no' ? 0 : null;
    const sotto = r === `meno di ${voce.soglia}`, sopra = r === `${voce.soglia} o più` || r === `${voce.soglia} o piu`;
    const n = toNum(r);
    if (!sotto && !sopra && !(n >= 0)) return null;
    const arriva = sopra || (!sotto && n >= voce.soglia);
    return arriva === (voce.tipo === 'min') ? 1 : 0;
};

// il punteggio esiste solo con tutte e 14 le risposte: con una in meno sarebbe più basso senza motivo
export const punteggioMedas = (valori = {}) => {
    const punti = MEDAS.map((v) => puntoMedas(v, valori[v.key]));
    return punti.includes(null) ? NaN : punti.reduce((a, b) => a + b, 0);
};
