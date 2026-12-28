// Nella vetrina è sempre la mattina del 26 dicembre 2026: agenda e conti di esempio sono di quei giorni. Va importato per primo.
const Vera = Date, scarto = new Vera(2026, 11, 26, 10, 45).getTime() - Vera.now();
window.Date = class extends Vera { constructor(...a) { if (a.length) super(...a); else super(Vera.now() + scarto); } static now() { return Vera.now() + scarto; } };
// Le preferenze restano in memoria: ogni schermata parte da zero.
for (const nome of ['localStorage', 'sessionStorage']) {
    const m = new Map();
    Object.defineProperty(window, nome, { configurable: true, value: { getItem: (k) => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } } });
}
// I disegni in 3D restano leggibili anche dopo essere stati mostrati: schermate.mjs li copia come immagini.
const apre = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (tipo, o) { return apre.call(this, tipo, /webgl/.test(tipo) ? { ...o, preserveDrawingBuffer: true } : o); };
