// LOWESS di Cleveland (1979): regressione lineare locale con pesi tricubici e 3 iterazioni robuste (bisquare). Stessi risultati di lowess() di R con delta = 0.
import { clean, quantile } from './descriptive.js';

export const SPAN = 2 / 3, MINIMO = 10;
// valore della curva in x0; null se i pesi non bastano
const locale = (pts, x0, ns, rob, ampiezza) => {
    const h = pts.map(([x]) => Math.abs(x - x0)).sort((a, b) => a - b)[ns - 1], w = pts.map(([x], i) => { const d = Math.abs(x - x0); return d > 0.999 * h ? (d === 0 ? rob[i] : 0) : (d > 0.001 * h ? (1 - (d / h) ** 3) ** 3 : 1) * rob[i]; });
    const tot = w.reduce((a, b) => a + b, 0);
    if (!(tot > 0)) return null;
    const media = (k) => pts.reduce((a, p, i) => a + w[i] * p[k], 0) / tot, mx = media(0), my = media(1), sxx = pts.reduce((a, [x], i) => a + w[i] * (x - mx) ** 2, 0) / tot;
    if (Math.sqrt(sxx) <= 0.001 * ampiezza) return my; // tutti i punti vicini hanno la stessa x: media locale
    return my + ((x0 - mx) * pts.reduce((a, [x, y], i) => a + w[i] * (x - mx) * (y - my), 0)) / tot / sxx;
};
// → funzione x → y della curva, o null con meno di 10 punti o meno di 5 valori distinti di x
export const loess = (xs, ys, { span = SPAN, iterazioni = 3 } = {}) => {
    const pts = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), n = pts.length;
    if (n < MINIMO || new Set(pts.map((p) => p[0])).size < 5) return null;
    const X = pts.map((p) => p[0]), ampiezza = Math.max(...X) - Math.min(...X), ns = Math.max(2, Math.min(n, Math.floor(span * n + 1e-7)));
    let rob = pts.map(() => 1);
    for (let k = 0; k < iterazioni; k++) {
        const res = pts.map(([x, y], i) => Math.abs(y - (locale(pts, x, ns, rob, ampiezza) ?? pts[i][1]))), soglia = 6 * quantile(clean(res), 0.5);
        if (soglia < 1e-7 * (res.reduce((a, b) => a + b, 0) / n)) break;
        rob = res.map((r) => (r <= 0.001 * soglia ? 1 : r > 0.999 * soglia ? 0 : (1 - (r / soglia) ** 2) ** 2));
    }
    return (x) => locale(pts, x, ns, rob, ampiezza);
};
