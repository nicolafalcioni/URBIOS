// Regressione lineare (semplice e multipla) con minimi quadrati ordinari. Funzione pura.
import { fSf, tInv, tTwoTailed } from './distributions.js';
import { costanti, mean } from './descriptive.js';

// inversa di matrice quadrata (Gauss-Jordan con pivot parziale); null se singolare
export const invert = (M) => {
    const n = M.length;
    const A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
        let piv = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
        if (Math.abs(A[piv][c]) < 1e-12) return null;
        [A[c], A[piv]] = [A[piv], A[c]];
        const d = A[c][c];
        for (let j = 0; j < 2 * n; j++) A[c][j] /= d;
        for (let r = 0; r < n; r++) {
            if (r === c) continue;
            const f = A[r][c];
            if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j];
        }
    }
    return A.map((r) => r.slice(n));
};

// y: array numeri; X: { nome: array numeri } (stessa lunghezza). Le righe con un valore mancante sono escluse.
export const linearRegression = (y, X) => {
    const names = Object.keys(X);
    const rows = [];
    (y || []).forEach((yi, i) => {
        const xi = names.map((k) => X[k][i]);
        if (Number.isFinite(yi) && xi.every(Number.isFinite)) rows.push([yi, xi]);
    });
    const n = rows.length;
    const p = names.length + 1;
    if (n <= p) return { test: 'Regressione lineare', error: `Servono più di ${p} osservazioni complete (ora ${n})` };
    const Y = rows.map(([yi]) => yi);
    const my = mean(Y);
    // Predittori centrati e scalati: si inverte la loro matrice di correlazione. Con i valori grezzi l'inversione perdeva le cifre
    // e una collinearità perfetta passava inosservata, con coefficienti senza senso.
    const m = names.map((_, j) => mean(rows.map(([, xi]) => xi[j])));
    const s = names.map((_, j) => Math.sqrt(rows.reduce((a, [, xi]) => a + (xi[j] - m[j]) ** 2, 0)));
    const costante = s.findIndex((v, j) => v <= 1e-9 * Math.max(1, Math.abs(m[j])));
    if (costante >= 0) return { test: 'Regressione lineare', error: 'Un predittore è costante nel campione: coefficiente non stimabile.' };
    const Z = rows.map(([, xi]) => xi.map((v, j) => (v - m[j]) / s[j]));
    const inv = invert(names.map((_, a) => names.map((_, b) => Z.reduce((t, r) => t + r[a] * r[b], 0))));
    const vif = inv ? inv.map((r, j) => r[j]) : []; // diagonale dell'inversa della matrice di correlazione
    if (!inv || vif.some((v) => !(v > 0 && v < 1e8))) return { test: 'Regressione lineare', error: 'Collinearità perfetta: un predittore è combinazione lineare degli altri. Rimuoverne uno.' };
    const zy = names.map((_, a) => Z.reduce((t, r, i) => t + r[a] * (Y[i] - my), 0));
    const b = inv.map((r, j) => r.reduce((t, v, k) => t + v * zy[k], 0) / s[j]);
    const beta = [my - b.reduce((t, v, j) => t + v * m[j], 0), ...b];
    const fitted = rows.map(([, xi]) => my + xi.reduce((t, v, j) => t + (v - m[j]) * b[j], 0));
    const resid = Y.map((v, i) => v - fitted[i]);
    const ssr = resid.reduce((t, e) => t + e * e, 0);
    const sst = Y.reduce((t, v) => t + (v - my) ** 2, 0);
    // adattamento perfetto: senza residui errori standard e p non esistono, e dai decimali uscirebbe «p < 0,001»
    if (costanti(Math.sqrt(sst / n), Y)) return { test: 'Regressione lineare', error: 'La variabile dipendente ha lo stesso valore in tutto il campione: modello non stimabile.' };
    if (ssr <= 1e-16 * sst) return { test: 'Regressione lineare', error: 'Varianza residua nulla: la variabile dipendente è determinata del tutto dai predittori.' };
    const dfRes = n - p;
    const sigma2 = ssr / dfRes;
    const tq = tInv(0.975, dfRes);
    const u = m.map((v, j) => v / s[j]);
    const varianze = [1 / n + inv.reduce((t, r, a) => t + r.reduce((q, v, k) => q + v * u[a] * u[k], 0), 0), ...vif.map((v, j) => v / s[j] ** 2)]; // in unità di sigma²
    const coefs = beta.map((v, j) => {
        const se = Math.sqrt(sigma2 * varianze[j]);
        const t = v / se;
        return { name: j === 0 ? '(Intercetta)' : names[j - 1], b: v, se, t, p: tTwoTailed(t, dfRes), ci: [v - tq * se, v + tq * se] };
    });
    const r2 = 1 - ssr / sst;
    const dfModel = p - 1;
    const F = (sst - ssr) / dfModel / sigma2;
    return {
        test: names.length === 1 ? 'Regressione lineare semplice' : 'Regressione lineare multipla',
        stat: { name: 'F', value: F },
        df: [dfModel, dfRes],
        p: fSf(F, dfModel, dfRes),
        n,
        r2,
        adjR2: 1 - (1 - r2) * ((n - 1) / dfRes),
        rmse: Math.sqrt(sigma2),
        coefs,
        vif,
        effect: { name: 'R²', value: r2 },
        fitted,
        resid,
        notes: n < 10 * names.length ? ['Poche osservazioni per predittore (regola indicativa: almeno 10).'] : [],
    };
};
