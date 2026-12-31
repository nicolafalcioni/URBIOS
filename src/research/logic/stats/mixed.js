// Modello lineare misto per misure ripetute (MMRM), stimato con REML. Funzioni pure.
// y = Xβ + ε, con ε correlati entro soggetto: matrice di covarianza tra visite non strutturata (UN) oppure a simmetria composta (CS, come un'intercetta casuale).
// Errori standard e gradi di libertà di Kenward e Roger (1997). Entrambe le strutture sono lineari nei parametri, V = Σ θₖ Gₖ, quindi il termine
// con le derivate seconde è nullo. Con dati completi e bilanciati i test coincidono con quelli esatti (ANOVA per misure ripetute, T² di Hotelling).
import { fSf, tInv, tTwoTailed } from './distributions.js';
import { invert } from './regression.js';

const zeri = (n, m = n) => Array.from({ length: n }, () => new Array(m).fill(0));
const per = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const traccia = (A, B) => A.reduce((s, r, i) => s + r.reduce((q, v, j) => q + v * B[j][i], 0), 0); // tr(AB)
// Cholesky: A = LL'; null se A non è definita positiva
const cholesky = (A) => {
    const L = zeri(A.length);
    for (let i = 0; i < A.length; i++) for (let j = 0; j <= i; j++) {
        let s = A[i][j];
        for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
        if (i === j) { if (!(s > 1e-10 * Math.abs(A[i][i]))) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
    }
    return L;
};
const logDet = (L) => 2 * L.reduce((s, r, i) => s + Math.log(r[i]), 0);

// soggetti = [{ y: [valori], X: [[riga del disegno per ogni valore]], t: [indice di visita per ogni valore] }], T = numero di visite, struttura = 'UN' | 'CS'
export const stimaMisto = (soggetti, T, struttura = 'UN') => {
    const usati = soggetti.filter((s) => s.y.length), tutte = usati.flatMap((s) => s.y), N = tutte.length, p = usati[0]?.X[0].length || 0;
    if (N <= p + 1) return { error: 'Osservazioni insufficienti per il numero di parametri del modello.' };
    // y in unità di deviazione standard: le tolleranze non dipendono dall'unità di misura
    const media = tutte.reduce((a, b) => a + b, 0) / N, scala = Math.sqrt(tutte.reduce((a, b) => a + (b - media) ** 2, 0) / (N - 1));
    if (!(scala > 0)) return { error: 'Varianza nulla: modello non stimabile.' };
    const G = [];
    if (struttura === 'UN') for (let a = 0; a < T; a++) for (let b = 0; b <= a; b++) { const M = zeri(T); M[a][b] = 1; M[b][a] = 1; G.push(M); }
    else G.push(zeri(T).map((r) => r.map(() => 1)), zeri(T).map((r, i) => r.map((_, j) => (i === j ? 1 : 0))));
    const K = G.length;
    // chi ha le stesse visite condivide V: bastano le somme Σ xₐx_b' per gruppo, e i conti non crescono con il numero di soggetti
    const gruppi = new Map();
    usati.forEach((s) => { const k = s.t.join(); if (!gruppi.has(k)) gruppi.set(k, { t: s.t, chi: [] }); gruppi.get(k).chi.push({ y: s.y.map((v) => v / scala), X: s.X }); });
    const G0 = [...gruppi.values()];
    G0.forEach((g) => {
        const m = g.t.length;
        g.S = Array.from({ length: m }, (_, a) => Array.from({ length: m }, (__, b) => { const M = zeri(p); g.chi.forEach(({ X }) => { for (let i = 0; i < p; i++) { const v = X[a][i]; if (v) for (let j = 0; j < p; j++) M[i][j] += v * X[b][j]; } }); return M; }));
        g.Sy = Array.from({ length: m }, (_, a) => Array.from({ length: m }, (__, b) => Array.from({ length: p }, (___, i) => g.chi.reduce((s, c) => s + c.X[a][i] * c.y[b], 0))));
        g.G = G.map((M) => g.t.map((a) => g.t.map((b) => M[a][b])));
    });
    // stato del modello per θ: β, C = (X'V⁻¹X)⁻¹, verosimiglianza ristretta; null se V non è definita positiva
    const valuta = (th) => {
        const A = zeri(p), b = new Array(p).fill(0);
        let ld = 0;
        const Vi = [];
        for (const g of G0) {
            const V = g.t.map((_, i) => g.t.map((__, j) => th.reduce((s, v, k) => s + v * g.G[k][i][j], 0))), L = cholesky(V);
            if (!L) return null;
            const I = invert(V);
            if (!I) return null;
            Vi.push(I); ld += g.chi.length * logDet(L);
            I.forEach((r, x) => r.forEach((v, y) => { const S = g.S[x][y], Sy = g.Sy[x][y]; for (let i = 0; i < p; i++) { b[i] += v * Sy[i]; for (let j = 0; j < p; j++) A[i][j] += v * S[i][j]; } }));
        }
        const LA = cholesky(A), C = LA && invert(A);
        if (!C) return null;
        const beta = C.map((r) => r.reduce((s, v, j) => s + v * b[j], 0)), R = G0.map((g) => {
            const M = zeri(g.t.length);
            g.res = g.chi.map(({ y, X }) => y.map((v, a) => v - X[a].reduce((s, x, i) => s + x * beta[i], 0)));
            g.res.forEach((e) => e.forEach((u, a) => e.forEach((w, c) => { M[a][c] += u * w; })));
            return M;
        });
        const quad = Vi.reduce((s, I, h) => s + traccia(I, R[h]), 0);
        return { Vi, C, beta, R, ll: -0.5 * (ld + logDet(LA) + quad) };
    };
    // derivate di V⁻¹: per ogni gruppo V⁻¹GₖV⁻¹ e V⁻¹GₖV⁻¹GₗV⁻¹
    const derivate = (st) => {
        const D = G0.map((g, h) => g.G.map((M) => per(per(st.Vi[h], M), st.Vi[h]))), P = G.map((_, k) => { const M = zeri(p); G0.forEach((g, h) => D[h][k].forEach((r, a) => r.forEach((v, b) => { if (v) { const S = g.S[a][b]; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) M[i][j] += v * S[i][j]; } }))); return M; });
        const CP = P.map((M) => per(st.C, M)), c = G0.map((g) => g.S.map((r) => r.map((S) => traccia(st.C, S))));
        const score = G.map((_, k) => 0.5 * (G0.reduce((s, g, h) => s + traccia(D[h][k], st.R[h]) - g.chi.length * traccia(st.Vi[h], g.G[k]), 0) + CP[k].reduce((s, r, i) => s + r[i], 0)));
        const info = zeri(K);
        for (let k = 0; k < K; k++) for (let l = 0; l <= k; l++) {
            const v = 0.5 * (G0.reduce((s, g, h) => { const M = per(per(D[h][k], g.G[l]), st.Vi[h]); return s + g.chi.length * traccia(D[h][k], g.G[l]) - 2 * M.reduce((q, r, a) => q + r.reduce((z, x, b) => z + x * c[h][a][b], 0), 0); }, 0) + traccia(CP[k], CP[l]));
            info[k][l] = v; info[l][k] = v;
        }
        return { D, P, CP, score, info };
    };
    // Fisher scoring con dimezzamento del passo. Si parte da visite indipendenti con varianza comune
    let th = G.map(() => 0), st;
    if (struttura === 'UN') { let k = 0; for (let a = 0; a < T; a++) for (let b = 0; b <= a; b++) th[k++] = a === b ? 1 : 0.3; } else th = [0.3, 0.7];
    st = valuta(th);
    if (!st) return { error: 'Predittori collineari: modello non stimabile.' };
    let fatto = false, d;
    for (let giro = 0; giro < 200 && !fatto; giro++) {
        d = derivate(st);
        const W = invert(d.info);
        if (!W) return { error: 'Matrice di informazione singolare.' };
        const passo = W.map((r) => r.reduce((s, v, j) => s + v * d.score[j], 0)), guadagno = passo.reduce((s, v, k) => s + v * d.score[k], 0);
        if (Math.abs(guadagno) < 1e-14) { fatto = true; break; }
        let ok = false;
        for (let f = 1; f > 1e-9; f /= 2) { const nuovo = th.map((v, k) => v + f * passo[k]), s2 = valuta(nuovo); if (s2 && s2.ll >= st.ll - 1e-12) { ok = s2.ll > st.ll || guadagno < 1e-10; th = nuovo; st = s2; break; } }
        if (!ok) fatto = guadagno < 1e-8;
        if (!ok && !fatto) break;
    }
    const V = zeri(T).map((r, i) => r.map((_, j) => th.reduce((s, v, k) => s + v * G[k][i][j], 0))), corr = V.map((r, i) => r.map((v, j) => v / Math.sqrt(V[i][i] * V[j][j])));
    const LC = cholesky(corr);
    if (!fatto || !LC || Math.exp(logDet(LC)) < 1e-8) return { error: 'La stima REML non converge.' };
    d = derivate(st);
    const W = invert(d.info), { C } = st;
    if (!W || W.some((r, i) => !(r[i] > 0))) return { error: 'La stima REML non converge.' };
    // Kenward-Roger: covarianza di β corretta per l'incertezza di θ. Σ Wₖₗ Qₖₗ si somma prima sulle visite, poi sul disegno
    const correzione = zeri(p);
    G0.forEach((g, h) => {
        const m = g.t.length, M = zeri(m);
        for (let k = 0; k < K; k++) { const comb = zeri(m); for (let l = 0; l < K; l++) g.G[l].forEach((r, a) => r.forEach((v, b) => { comb[a][b] += W[k][l] * v; })); per(per(d.D[h][k], comb), st.Vi[h]).forEach((r, a) => r.forEach((v, b) => { M[a][b] += v; })); }
        M.forEach((r, a) => r.forEach((v, b) => g.S[a][b].forEach((q, i) => q.forEach((x, j) => { correzione[i][j] += v * x; }))));
    });
    for (let k = 0; k < K; k++) { const comb = zeri(p); for (let l = 0; l < K; l++) d.P[l].forEach((r, i) => r.forEach((v, j) => { comb[i][j] += W[k][l] * v; })); per(per(d.P[k], C), comb).forEach((r, i) => r.forEach((v, j) => { correzione[i][j] -= v; })); }
    const CA = per(per(C, correzione), C).map((r, i) => r.map((v, j) => C[i][j] + 2 * v)), CPC = d.CP.map((M) => per(M, C));
    const t = (M) => M[0].map((_, j) => M.map((r) => r[j]));
    // F di Kenward-Roger per H₀: Lβ = 0. L = righe di contrasti indipendenti
    const prova = (L) => {
        const l = L.length, Lt = t(L), Th = per(per(Lt, invert(per(per(L, C), Lt))), L), TM = CPC.map((M) => per(Th, M)), tr = TM.map((M) => M.reduce((s, r, i) => s + r[i], 0));
        let A1 = 0, A2 = 0;
        for (let k = 0; k < K; k++) for (let j = 0; j < K; j++) { A1 += W[k][j] * tr[k] * tr[j]; A2 += W[k][j] * traccia(TM[k], TM[j]); }
        const B = (A1 + 6 * A2) / (2 * l), g = ((l + 1) * A1 - (l + 4) * A2) / ((l + 2) * A2), q = 3 * l + 2 * (1 - g), c1 = g / q, c2 = (l - g) / q, c3 = (l + 2 - g) / q;
        const E = 1 / (1 - A2 / l), Var = (2 / l) * ((1 + c1 * B) / ((1 - c2 * B) ** 2 * (1 - c3 * B))), rho = Var / (2 * E * E), df = 4 + (l + 2) / (l * rho - 1), lambda = df / (E * (df - 2));
        const lb = L.map((r) => r.reduce((s, v, i) => s + v * st.beta[i], 0)), inv = invert(per(per(L, CA), Lt)), F = (lambda * lb.reduce((s, v, i) => s + v * inv[i].reduce((z, x, j) => z + x * lb[j], 0), 0)) / l;
        return { F, df: [l, df], p: fSf(F, l, df) };
    };
    // un contrasto: stima, IC 95% e t
    const contrasto = (c) => { const { df: [, df] } = prova([c]), est = c.reduce((s, v, i) => s + v * st.beta[i], 0), es = Math.sqrt(per(per([c], CA), t([c]))[0][0]), q = tInv(0.975, df) * es, tt = est / es; return { diff: est * scala, es: es * scala, t: tt, df, p: tTwoTailed(tt, df), ci: [(est - q) * scala, (est + q) * scala] }; };
    // residui resi indipendenti (L⁻¹r): sotto il modello sono normali standard
    const residui = G0.flatMap((g) => { const L = cholesky(g.t.map((a) => g.t.map((b) => V[a][b]))); return g.res.map((e) => { const z = []; e.forEach((v, i) => { z.push((v - z.reduce((s, x, k) => s + L[i][k] * x, 0)) / L[i][i]); }); return z; }).flat(); });
    return { struttura, beta: st.beta.map((v) => v * scala), V: V.map((r) => r.map((v) => v * scala * scala)), ll: st.ll, N, soggetti: usati.length, contrasto, prova, residui };
};
