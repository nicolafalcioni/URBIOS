// Scrive un PDF A4 senza librerie, con testo vero (si seleziona e si copia), filetti e immagini in scala di grigi.
// pagine: [{ testi: [{ x, y (linea di base), corpo, nero, testo, tra (spazio tra le lettere), spazio (dopo il testo) }], linee: [{ x, y, w, h }], figure: [{ i, x, y, w, h }] }], in pixel a 96 dpi dall'alto a sinistra
// immagini: [{ w, h, dati }] = grigi a 8 bit compressi (deflate). `largo(testo, corpo, nero)` misura un testo: serve solo dove una parola mescola lettere e simboli
const PT = 0.75, ALTO = 841.89, n = (x) => String(Math.round(x * 100) / 100);
const WIN = '€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ'; // codici 0x80-0x9f di WinAnsi
const SIMBOLI = { α: 0x61, β: 0x62, χ: 0x63, δ: 0x64, ε: 0x65, φ: 0x66, γ: 0x67, η: 0x68, κ: 0x6b, λ: 0x6c, μ: 0x6d, π: 0x70, ρ: 0x72, σ: 0x73, τ: 0x74, ω: 0x77, Δ: 0x44, Σ: 0x53, Ω: 0x57, '≥': 0xb3, '≤': 0xa3, '≈': 0xbb, '≠': 0xb9, '→': 0xae, '−': 0x2d, '∞': 0xa5, '√': 0xd6 };
const win = (c) => { const k = c.codePointAt(0); if ((k >= 32 && k < 127) || (k >= 160 && k < 256)) return k; const i = c === '\u0000' ? -1 : WIN.indexOf(c); return i < 0 ? null : 0x80 + i; };
// → [{ simbolo, codici, testo }]: i pezzi da scrivere con Helvetica e quelli con Symbol. Ciò che manca a entrambi perde solo il segno (č → c, ₂ → 2)
export const spezza = (testo) => {
    const out = [], metti = (simbolo, k, c) => { const u = out.at(-1); if (u && u.simbolo === simbolo) { u.codici.push(k); u.testo += c; } else out.push({ simbolo, codici: [k], testo: c }); };
    [...testo].forEach((c) => { const k = win(c); if (k !== null) metti(false, k, c); else if (SIMBOLI[c]) metti(true, SIMBOLI[c], c); else { const s = [...c.normalize('NFKD')].map(win).filter((x) => x !== null); (s.length ? s : [63]).forEach((x) => metti(false, x, String.fromCharCode(x))); } });
    return out;
};
const esa = (l) => l.map((k) => k.toString(16).padStart(2, '0')).join('');

export const buildPdf = ({ titolo = '', pagine, immagini = [], largo = () => 0 }) => {
    const enc = new TextEncoder(), pezzi = [], inizio = []; let lungo = 0;
    const metti = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; pezzi.push(b); lungo += b.length; };
    const ogg = (k, ...corpo) => { inizio[k] = lungo; metti(`${k} 0 obj\n`); corpo.forEach(metti); metti('\nendobj\n'); }, FONT = ['Helvetica', 'Helvetica-Bold', 'Symbol'], IM = 4 + FONT.length, PG = IM + immagini.length;
    metti('%PDF-1.4\n%\u00e2\u00e3\n');
    ogg(1, '<</Type/Catalog/Pages 2 0 R/Lang(it-IT)>>'); ogg(2, `<</Type/Pages/Count ${pagine.length}/Kids[${pagine.map((_, i) => `${PG + i * 2} 0 R`).join(' ')}]>>`);
    ogg(3, `<</Title<feff${[...Array(titolo.length)].map((_, i) => titolo.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>/Producer(URBIOS)>>`);
    FONT.forEach((f, i) => ogg(4 + i, `<</Type/Font/Subtype/Type1/BaseFont/${f}${f === 'Symbol' ? '' : '/Encoding/WinAnsiEncoding'}>>`));
    immagini.forEach((g, i) => ogg(IM + i, `<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode/Length ${g.dati.length}>>stream\n`, g.dati, '\nendstream'));
    pagine.forEach((p, i) => {
        const y = (v) => n(ALTO - v * PT), c = [
            ...p.linee.map((l) => `${n(l.x * PT)} ${y(l.y + l.h)} ${n(l.w * PT)} ${n(l.h * PT)} re f`),
            ...p.figure.map((f) => `q ${n(f.w * PT)} 0 0 ${n(f.h * PT)} ${n(f.x * PT)} ${y(f.y + f.h)} cm /I${f.i} Do Q`),
            'BT', ...p.testi.flatMap((t) => { let x = t.x; return spezza(t.testo).map((s, j, l) => { const riga = `/F${s.simbolo ? 2 : t.nero ? 1 : 0} ${n(t.corpo * PT)} Tf ${n((t.tra || 0) * PT)} Tc 1 0 0 1 ${n(x * PT)} ${y(t.y)} Tm <${esa(j === l.length - 1 && !s.simbolo && t.spazio ? [...s.codici, 32] : s.codici)}> Tj`; if (l.length > 1) x += largo(s.testo, t.corpo, t.nero); return riga; }); }), 'ET',
        ].join('\n');
        ogg(PG + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</Font<<${FONT.map((_, k) => `/F${k} ${4 + k} 0 R`).join('')}>>/XObject<<${[...new Set(p.figure.map((f) => f.i))].map((k) => `/I${k} ${IM + k} 0 R`).join('')}>>>>/Contents ${PG + i * 2 + 1} 0 R>>`);
        ogg(PG + i * 2 + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`);
    });
    const xref = lungo, tot = PG + pagine.length * 2;
    metti(`xref\n0 ${tot}\n0000000000 65535 f \n${inizio.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${tot}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xref}\n%%EOF`);
    const out = new Uint8Array(lungo); let k = 0; pezzi.forEach((b) => { out.set(b, k); k += b.length; });
    return out;
};
