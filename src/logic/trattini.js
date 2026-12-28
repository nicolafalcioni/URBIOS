// Nei documenti niente trattini lunghi (— – −): sanno di testo scritto da un'AI. Diventano il trattino corto della tastiera.
export const corti = (s) =>
    typeof s === 'string'
        ? s.replace(/(\p{L})[—―](?=\p{L})/gu, '$1 - ').replace(/[—―–‒−]/g, '-')
        : s;

// i decimali scritti col punto (misure, esami, carichi) si stampano con la virgola: 9.4 → 9,4
export const virgole = (v) => String(v ?? '').replace(/(\d)\.(?=\d)/g, '$1,');

// `corti` su un documento HTML: solo le scritte, mai attributi e disegni
export const cortiHtml = (html) => {
    if (!/[—―–‒−]|&(m|n)dash;|&minus;/.test(html || '')) return html;
    const d = document.createElement('div');
    d.innerHTML = html;
    const w = document.createTreeWalker(d, 4); // 4 = nodi di testo
    while (w.nextNode()) if (w.currentNode.parentNode.nodeName !== 'STYLE') w.currentNode.data = corti(w.currentNode.data);
    return d.innerHTML;
};
