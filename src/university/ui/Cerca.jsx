import React, { useEffect, useRef, useState } from 'react';
import { Tondo } from './pezzi';

// Cercare nel documento dei risultati e andare a una pagina. Sta in una riga, nel margine alto del foglio, così non copre il testo.
// Il documento è già tutto nella pagina, in colonne: si cerca nei nodi di testo e la colonna dice il numero di pagina

// Una lettera resta una lettera: maiuscole, accenti, apostrofi e spazi fissi non contano, le posizioni restano quelle del testo
const VARIANTI = { '\u00a0': ' ', '\u202f': ' ', '\n': ' ', '’': '\'', '‘': '\'', '“': '"', '”': '"', '−': '-', '–': '-' };
export const piatto = (t) => Array.from({ length: t.length }, (_, i) => { const c = t[i]; return VARIANTI[c] || (c.normalize('NFD')[0].toLowerCase()[0] ?? c); }).join('');
const BLOCCHI = 'td, th, p, li, h2, h3, small, div';
// indice = { testo, nodi: [[nodo, inizio]] }; tra due celle o due paragrafi c'è un a capo, così una parola non si attacca alla successiva
const indicizza = (radice) => {
    const giro = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest('svg, button, [aria-hidden="true"]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)), nodi = [];
    let testo = '', prima = null;
    while (giro.nextNode()) { const n = giro.currentNode, b = n.parentElement.closest(BLOCCHI); if (prima && b !== prima) testo += '\n'; prima = b; nodi.push([n, testo.length]); testo += piatto(n.data); }
    return { testo, nodi };
};
const trovati = ({ testo }, q) => { const l = []; for (let i = testo.indexOf(q); i >= 0; i = testo.indexOf(q, i + q.length)) l.push([i, i + q.length]); return l; };
const tratto = ({ nodi }, [da, a]) => {
    const punto = (x, fine) => { let i = 0, j = nodi.length - 1; while (i < j) { const m = (i + j + 1) >> 1; if (nodi[m][1] < x + (fine ? 0 : 1)) i = m; else j = m - 1; } return [nodi[i][0], Math.min(x - nodi[i][1], nodi[i][0].data.length)]; };
    const r = document.createRange(); r.setStart(...punto(da)); r.setEnd(...punto(a, true)); return r;
};
const colora = (nome, tratti, sopra = 0) => { if (!window.CSS?.highlights) return; if (!tratti.length) { CSS.highlights.delete(nome); return; } const h = new Highlight(...tratti); h.priority = sopra; CSS.highlights.set(nome, h); };
const MINIMO = 2; // lettere prima di cercare

// leggi() → { testo, piano } del foglio · passo = distanza tra due colonne · pagina = la prima delle due in vista, da 0 · onPagina(n) la mostra
export const Cerca = ({ leggi, blocchi, passo, pagina, pagine, inizio, onPagina, onVai, onChiudi, tasto }) => {
    const [n, setN] = useState(String(pagina + 1)), [q, setQ] = useState(''), [voci, setVoci] = useState([]), [qui, setQui] = useState(0), indice = useRef(null), tutto = useRef(null), numero = useRef(null), parole = useRef(null), partenza = useRef(pagina); // partenza: dove si era prima di scrivere, ogni lettera in più riparte da lì
    useEffect(() => { (inizio === 'cerca' ? parole : numero).current?.select(); }, [inizio]);
    useEffect(() => { setN(String(pagina + 1)); }, [pagina]);
    const paginaDi = (r) => { const { testo, piano } = leggi(), scala = piano.getBoundingClientRect().width / (2 * passo); return Math.max(0, Math.min(pagine - 1, Math.floor((r.getBoundingClientRect().left - testo.getBoundingClientRect().left) / scala / passo + 0.001))); };
    const mostra = (l, i) => { setQui(i); colora('un-qui', l[i] ? [l[i]] : [], 1); if (l[i]) onPagina(paginaDi(l[i])); };
    const cerca = (x) => {
        if (!q) partenza.current = pagina;
        const ago = piatto(x.trim()); setQ(x);
        if (ago.length < MINIMO) { setVoci([]); colora('un-trovati', []); mostra([], 0); onPagina(partenza.current); return; }
        indice.current ||= indicizza(leggi().testo);
        const l = trovati(indice.current, ago).map((t) => tratto(indice.current, t));
        setVoci(l); colora('un-trovati', l);
        // la prima dalla pagina che si sta guardando in poi: le voci sono in ordine di pagina
        let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (paginaDi(l[m]) < partenza.current) a = m + 1; else b = m; }
        mostra(l, a < l.length ? a : 0); if (!l.length) onPagina(partenza.current);
    };
    // il documento è cambiato: i nodi di prima non ci sono più
    const primo = useRef(true); useEffect(() => { if (primo.current) { primo.current = false; return; } indice.current = null; if (q) cerca(q); }, [blocchi]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => { colora('un-trovati', []); colora('un-qui', []); }, []);
    useEffect(() => {
        const fuori = (e) => { if (!q && !tutto.current?.contains(e.target) && !tasto.current?.contains(e.target)) onChiudi(); };
        const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onChiudi(); } };
        document.addEventListener('mousedown', fuori); document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('mousedown', fuori); document.removeEventListener('keydown', esc); };
    });
    const gira = (di) => { if (!voci.length) return; const i = (qui + di + voci.length) % voci.length; mostra(voci, i); partenza.current = paginaDi(voci[i]); };
    const vai = (e) => { e.preventDefault(); const p = Number(n); if (!n) return; partenza.current = Math.max(1, Math.min(pagine, p)) - 1; onVai(partenza.current); if (!q) onChiudi(); else setN(String(partenza.current + 1)); };
    const corta = piatto(q.trim()).length < MINIMO;
    return (
        <div className="un-trova" ref={tutto} role="search">
            <form onSubmit={vai}><label>Pagina<input ref={numero} value={n} inputMode="numeric" maxLength={4} aria-label={`Vai alla pagina, da 1 a ${pagine}`} onFocus={(e) => e.target.select()} onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} /></label><span>di {pagine}</span></form>
            <label className="un-cerca"><i className="ph ph-magnifying-glass" aria-hidden="true" /><input ref={parole} value={q} placeholder="Cerca nel testo" aria-label="Cerca nel testo" onChange={(e) => cerca(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); gira(e.shiftKey ? -1 : 1); } }} />{!corta && <em aria-live="polite">{voci.length ? `${qui + 1} di ${voci.length}` : 'Nessun risultato'}</em>}</label>
            <Tondo icon="ph-caret-up" nome="Precedente" disabled={!voci.length} onClick={() => gira(-1)} /><Tondo icon="ph-caret-down" nome="Successivo" disabled={!voci.length} onClick={() => gira(1)} /><Tondo icon="ph-x" nome="Chiudi" onClick={onChiudi} />
        </div>
    );
};
