// Apre la finestra di stampa del browser (da lì anche il PDF) con un foglio A4 a sé: `css` è tutto il suo stile, `prepara` lo ritocca prima della stampa
export const stampa = (html, titolo, css, prepara) => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:794px;height:1123px;left:-9999px;border:0';
    document.body.appendChild(f);
    const d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title></title><style>@page{size:A4;margin:0}html,body{margin:0}${css}</style></head><body>${html}</body></html>`);
    d.close();
    d.title = titolo;
    prepara?.(d);
    const via = () => setTimeout(() => f.remove(), 1000);
    f.contentWindow.onafterprint = via;
    // carattere del computer: la stampa non chiede niente alla rete
    Promise.race([new Promise((r) => { if (d.readyState === 'complete') r(); else f.onload = r; }), new Promise((r) => setTimeout(r, 2500))]).then(() => { f.contentWindow.focus(); f.contentWindow.print(); });
};
