// Percentili per età, metodo LMS (Cole): z = ((v / M)^L - 1) / (L * S); con L = 0 diventa ln(v / M) / S
import { OMS } from './oms.js';

// BMI degli adulti: studio austriaco LEAD, 10.894 persone tra 18 e 81 anni (Ofenheimer 2020, CC BY, doi 10.1038/s41430-020-0596-5).
// L'articolo dà media e deviazione standard per fascia d'età; le curve sono log-normali con quella media e quella deviazione, quindi indicative ai bordi.
// Le tabelle LMS vere stanno negli allegati (S1-22): se si recuperano, vanno messe qui.
const FASCE = [24, 35, 45, 55, 65, 75];
const LEAD = {
    M: [[24.2, 3.8], [25.9, 4.0], [27.0, 4.2], [27.8, 4.1], [28.2, 4.0], [28.1, 3.7]],
    F: [[22.6, 4.1], [23.6, 4.6], [25.0, 4.9], [26.0, 5.1], [27.3, 5.1], [27.7, 4.9]],
};
export const FINE_OMS = 228; // 19 anni
export const FINE_ADULTI = 82 * 12; // escluso: lo studio si ferma a 81 anni compiuti
const adulti = (sesso, mesi) => {
    const r = LEAD[sesso].map(([m, sd], i) => { const q = 1 + (sd / m) ** 2; return [FASCE[i] * 12, 0, m / Math.sqrt(q), Math.sqrt(Math.log(q))]; });
    const i = r.findIndex((x) => x[0] >= mesi);
    if (i < 1) return r[i ? r.length - 1 : 0].slice(1);
    const t = (mesi - r[i - 1][0]) / (r[i][0] - r[i - 1][0]);
    return [1, 2, 3].map((j) => r[i - 1][j] + (r[i][j] - r[i - 1][j]) * t);
};

const lms = (k, sesso, mesi) => {
    if (k === 'bmi' && mesi > FINE_OMS && mesi < FINE_ADULTI) return adulti(sesso, mesi);
    const righe = OMS[k][sesso];
    if (!(mesi >= 0) || mesi > righe[righe.length - 1][0]) return null;
    const i = Math.max(1, righe.findIndex((r) => r[0] >= mesi));
    const [a, b] = [righe[i - 1], righe[i]];
    const t = (mesi - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * t);
};
export const mesiTra = (nascita, data) => (new Date(data) - new Date(nascita)) / (30.4375 * 24 * 3600 * 1000);

// area della curva normale (Abramowitz e Stegun 26.2.17)
const area = (z) => {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const coda = (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - coda : coda;
};
export const percentile = (k, sesso, mesi, v) => {
    const q = v > 0 ? lms(k, sesso, mesi) : null;
    if (!q) return null;
    const [L, M, S] = q;
    return area(L ? ((v / M) ** L - 1) / (L * S) : Math.log(v / M) / S) * 100;
};
// valore della curva a un certo z
export const valoreA = (k, sesso, mesi, z) => {
    const q = lms(k, sesso, mesi);
    if (!q) return null;
    return q[0] ? q[1] * (1 + q[0] * q[2] * z) ** (1 / q[0]) : q[1] * Math.exp(q[2] * z);
};
export const CURVE = [[3, -1.88079], [15, -1.03643], [50, 0], [85, 1.03643], [97, 1.88079]];
// angolo di fase degli sportivi: 2224 atleti misurati a 50 kHz con BIA 101 (Campa 2022, CC BY, doi 10.3390/biology11020264). 5°, 50° e 95° percentile;
// tra uno sport e l'altro cambia al massimo di un decimo e i valori pubblicati stanno su una curva normale
export const PHA_ATLETI = { M: [6.3, 7.6, 9.0], F: [5.4, 6.8, 8.2] };
export const percentilePhaAtleti = (sesso, v) => { const [a, m, b] = PHA_ATLETI[sesso]; return area((v - m) / ((b - a) / 3.28971)) * 100; };
export const direPercentile = (p) => (p < 1 ? 'sotto il 1°' : p > 99 ? 'oltre il 99°' : `${Math.round(p)}°`);
