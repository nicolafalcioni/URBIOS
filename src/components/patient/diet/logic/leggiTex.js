// Le formule sono scritte in LaTeX (la parte che serve qui) e diventano MathML, che il browser sa già comporre: nessuna libreria da caricare.
// Capisce: \frac{}{}, \sqrt{}, _{} ^{}, \sum \max \min con i limiti sotto, \text{}, \left \right, \lvert \rvert, \cases{a & b \\ c & d}, \quad, lettere greche, numeri con la virgola.
const SEGNI = { cdot: '⋅', le: '≤', ge: '≥', in: '∈', notin: '∉', leftarrow: '←', lvert: '|', rvert: '|', dots: '…', neq: '≠', lfloor: '⌊', rfloor: '⌋', approx: '≈', partial: '∂', infty: '∞' };
const GRECHE = { varepsilon: 'ε', lambda: 'λ', delta: 'δ', Delta: 'Δ', pi: 'π', alpha: 'α', rho: 'ρ', beta: 'β', sigma: 'σ', phi: 'φ', Phi: 'Φ', mu: 'μ' };
const GRANDI = { sum: '∑', max: 'max', min: 'min' };
const PEZZI = /\\text\{[^}]*\}|\\[A-Za-z]+|\\\\|\d+(?:,\d+)?|\S/g;

export const leggiTex = (testo) => {
    const p = testo.match(PEZZI) || [];
    let i = 0;
    const gruppo = () => { if (p[i] !== '{') return [uno()]; i += 1; const l = fila(['}']); i += 1; return l; };
    const uno = () => {
        const t = p[i++];
        if (t === undefined) return ['mo', ''];
        if (t.startsWith('\\text{')) return ['mtext', t.slice(6, -1)];
        if (t === '{') { i -= 1; return ['mrow', gruppo()]; }
        if (t[0] === '\\') {
            const c = t.slice(1);
            if (c === 'frac') return ['mfrac', gruppo(), gruppo()];
            if (c === 'sqrt') return ['msqrt', gruppo()];
            if (c === 'cases') { i += 1; const righe = [[[]]]; while (i < p.length && p[i] !== '}') { righe.at(-1)[righe.at(-1).length - 1] = fila(['}', '&', '\\\\']); if (p[i] === '&') { righe.at(-1).push([]); i += 1; } else if (p[i] === '\\\\') { righe.push([[]]); i += 1; } } i += 1; return ['cases', righe]; }
            if (c === 'left') { const apre = p[i++], l = fila(['\\right']); i += 1; if (i >= p.length) throw new Error(`\\left senza \\right: ${testo}`); return ['recinto', apre, l, p[i++]]; }
            if (c === 'quad') return ['quad'];
            if (GRANDI[c]) return ['grande', GRANDI[c]];
            if (GRECHE[c]) return ['mi', GRECHE[c]];
            if (SEGNI[c]) return [/vert$|floor$/.test(c) ? 'barra' : 'mo', SEGNI[c]];
            throw new Error(`Comando LaTeX non previsto: ${t}`);
        }
        return [/^\d/.test(t) ? 'mn' : /^[A-Za-zà-ü]$/.test(t) ? 'mi' : 'mo', t === '-' ? '−' : t];
    };
    const fila = (fine) => {
        const out = [];
        while (i < p.length && !fine.includes(p[i])) {
            const base = uno(), lim = {};
            while (p[i] === '_' || p[i] === '^') { const dove = p[i++]; lim[dove] = gruppo(); }
            out.push(lim._ || lim['^'] ? ['limiti', base, lim._, lim['^']] : base);
        }
        return out;
    };
    const l = fila([]);
    if (i < p.length) throw new Error(`LaTeX non chiuso: ${testo}`);
    return l;
};

// La stessa formula su una riga, per chi copia il testo: senza, il browser incolla frazioni e radici come cifre in fila e il senso cambia.
const solo = (l) => l.length === 1 && l[0][0] !== 'mfrac' && l[0][0] !== 'cases';
const stretto = (l) => (solo(l) ? riga(l).trim() : `(${riga(l).trim()})`);
const riga = (l) => l.map(([tipo, a, b, c]) => {
    if (tipo === 'mfrac') return `${stretto(a)}/${stretto(b)}`;
    if (tipo === 'msqrt') return `√(${riga(a)})`;
    if (tipo === 'mrow') return riga(a);
    if (tipo === 'quad') return '\t';
    if (tipo === 'recinto') return `${a}${riga(b)}${c}`;
    if (tipo === 'cases') return `{ ${a.map((r) => r.map((x) => riga(x).trim()).join(' se ')).join('; ')} }`;
    if (tipo === 'limiti') return `${riga([a]).trim()}${b ? `_${stretto(b)}` : ''}${c ? `^${stretto(c)}` : ''}${a[0] === 'grande' ? ' ' : ''}`;
    if (tipo === 'grande') return `${a} `;
    if (tipo === 'mtext') return ` ${a} `;
    return tipo === 'mo' && /^[⋅≤≥∈∉←≠≈=+−<>;]$/.test(a) ? ` ${a} ` : a;
}).join('');
export const inLinea = (testo) => riga(leggiTex(testo)).replace(/ {2,}/g, ' ').replace(/ ?\t ?/g, '    ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();
