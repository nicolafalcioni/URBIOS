// Testo di un PDF, riga per riga come si legge sulla pagina. Tutto sul computer: il file non esce mai.
// Usa la versione di PDF.js dentro `unpdf` (niente worker né file a parte). I PDF scansionati non hanno testo: ritorna [].
const MASSIMO = 20 * 1024 * 1024, PAGINE = 30;

export const righePdf = async (file) => {
    if (file.size > MASSIMO) throw new Error('grande');
    const { getDocument } = await import('unpdf/pdfjs');
    const carica = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true, isEvalSupported: false, useWasm: false, verbosity: 0 });
    try {
        const pdf = await carica.promise;
        const righe = [];
        for (let n = 1; n <= Math.min(pdf.numPages, PAGINE); n++) {
            const { items } = await (await pdf.getPage(n)).getTextContent();
            const pezzi = items.filter((x) => x.str?.trim()).map((x) => ({ t: x.str, x: x.transform[4], y: x.transform[5], l: x.width, h: Math.abs(x.transform[3]) || 10 }));
            pezzi.sort((a, b) => b.y - a.y || a.x - b.x);
            const file_ = [];
            pezzi.forEach((p) => { // stessa altezza = stessa riga, anche se le colonne sono scritte in ordine sparso
                const r = file_.at(-1);
                if (r && Math.abs(r.y - p.y) < Math.max(2, p.h * 0.4)) r.p.push(p); else file_.push({ y: p.y, p: [p] });
            });
            file_.forEach((r) => {
                r.p.sort((a, b) => a.x - b.x);
                righe.push(r.p.reduce((s, p, i) => { const q = r.p[i - 1]; return s + (q && p.x - (q.x + q.l) > p.h * 0.15 ? ' ' : '') + p.t; }, '').replace(/\s+/g, ' ').trim());
            });
        }
        return righe;
    } finally { await carica.destroy(); }
};
