// Scale e disposizione dei punti per le figure (ui/charts.jsx)
export const passoTondo = (ampiezza, n) => { const g = ampiezza / n, p = 10 ** Math.floor(Math.log10(g)), f = g / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
// → { lo, hi, tacche, dec }: gli estremi cadono sempre su una tacca
export const scala = (xs, n = 5) => {
    let lo = Math.min(...xs), hi = Math.max(...xs);
    if (lo === hi) { const m = Math.abs(lo) * 0.05 || 1; lo -= m; hi += m; }
    const passo = passoTondo(hi - lo, n), a = Math.floor(lo / passo + 1e-9), b = Math.ceil(hi / passo - 1e-9);
    return { lo: a * passo, hi: b * passo, passo, dec: Math.max(0, -Math.floor(Math.log10(passo) + 1e-9)), tacche: Array.from({ length: b - a + 1 }, (_, i) => (a + i) * passo) };
};

// punti affiancati senza sovrapporsi (beeswarm), né tra loro né con il rombo della media, che sta al centro all'altezza `yMedia`: → [{ v, dx }]
export const sciame = (valori, y, r, largo, yMedia) => {
    const messi = [];
    return [...valori].sort((a, b) => a - b).map((v) => {
        let dx = 0;
        for (let k = 0; k * r * 2.1 <= largo; k++) { const prove = k ? [k * r * 2.1, -k * r * 2.1] : [0], libero = prove.find((d) => !(yMedia !== undefined && Math.abs(d) + Math.abs(y(v) - yMedia) < 4.5 + r * 1.42) && !messi.some((m) => Math.hypot(m.dx - d, y(m.v) - y(v)) < r * 2)); if (libero !== undefined) { dx = libero; break; } }
        messi.push({ v, dx });
        return { v, dx };
    });
};
