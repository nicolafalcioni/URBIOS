// Disegni della bioimpedenza in SVG (testo puro): gli stessi nella visita, nello storico, in Analisi e nei documenti stampati.
// Un solo colore, `--bv` (o quello guida del foglio), in tre forze; grigi e scritte prendono il colore del testo.
// In stampa niente sfumature verso il trasparente (Safari): solo tinte piatte con fill-opacity.
import { POPULATIONS } from './db_defaults.js';

export const it = (v, d = 1) => v.toLocaleString('it-IT', { maximumFractionDigits: d });
export const n = (v) => Number(v.toFixed(2));
export const TONI = [1, 0.5, 0.22];
export const C = 'var(--bv,var(--accent))';
export const tinta = (o) => `style="fill:${C};fill-opacity:${o}"`;
const grigio = (o) => `style="fill:currentColor;fill-opacity:${o}"`;
export const txt = (x, y, s, { px = 11, peso = 500, a = 'middle', o = 0.65 } = {}) => `<text x="${n(x)}" y="${n(y)}" text-anchor="${a}" style="font-size:${px}px;font-weight:${peso};fill:currentColor;fill-opacity:${o}">${s}</text>`;
export const svg = (nome, corpo, w = 200, h = 140) => `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${nome}" style="display:block">${corpo}</svg>`;

// di cosa è fatto il corpo: acqua, proteine e minerali, grasso (sommano al peso)
const parti = (s) => [['Acqua', s.tbw], ['Proteine e minerali', s.ffm - s.tbw], ['Grasso', s.fm]];
const ciambella = (s) => {
    const P = parti(s);
    const tot = s.ffm + s.fm;
    const [r, sp] = [51, 20];
    const giro = 2 * Math.PI * r;
    let da = 0;
    const archi = P.map(([l, v], i) => {
        const lungo = (v / tot) * giro;
        const el = `<circle cx="100" cy="70" r="${r}" transform="rotate(-90 100 70)" style="fill:none;stroke:${C};stroke-opacity:${TONI[i]};stroke-width:${sp};stroke-dasharray:${n(Math.max(0, lungo - 2))} ${n(giro)};stroke-dashoffset:${n(-da)}"><title>${l}: ${it(v)} kg</title></circle>`;
        da += lungo;
        return el;
    });
    return svg('Di cosa è fatto il corpo', archi.join('') + txt(100, 73, `${it(s.fmPct, 0)}%`, { px: 24, peso: 700, o: 1 }) + txt(100, 88, 'grasso'));
};

// cilindro di vetro: tutta l'acqua del corpo, divisa tra dentro e fuori le cellule
const vasca = (s) => {
    const [x, w, alto, fondo, ry] = [62, 76, 22, 122, 9];
    const taglio = fondo - ((fondo - alto) * s.icwPct) / 100;
    const blocco = (y0, y1, o) => `<path d="M${x},${n(y0)} A${w / 2},${ry} 0 0 0 ${x + w},${n(y0)} V${n(y1)} A${w / 2},${ry} 0 0 1 ${x},${n(y1)} Z" ${tinta(o)}/>`;
    const piano = (y, o) => `<ellipse cx="100" cy="${n(y)}" rx="${w / 2}" ry="${ry}" ${tinta(o)}/>`;
    return svg('Acqua dentro e fuori dalle cellule',
        `<g>${blocco(alto, taglio, 0.36)}${piano(alto, 0.22)}<title>Fuori dalle cellule: ${it(s.ecw)} L</title></g><g>${blocco(taglio, fondo, 1)}${piano(taglio, 0.55)}<title>Dentro le cellule: ${it(s.icw)} L</title></g>` +
        `<rect x="${x + 9}" y="${alto + 14}" width="5" height="${fondo - alto - 18}" rx="2.5" style="fill:#fff;fill-opacity:.4"/>` +
        `<path d="M${x},${alto - 9} V${fondo} A${w / 2},${ry} 0 0 0 ${x + w},${fondo} V${alto - 9}" style="fill:none;stroke:currentColor;stroke-opacity:.28;stroke-width:1.4"/><ellipse cx="100" cy="${alto - 9}" rx="${w / 2}" ry="${ry}" style="fill:none;stroke:currentColor;stroke-opacity:.28;stroke-width:1.4"/>` +
        txt(x + w + 9, (alto + taglio) / 2 + 9, `${it(s.ecwPct, 0)}%`, { px: 13, peso: 600, a: 'start', o: 1 }) + txt(x + w + 9, (taglio + fondo) / 2 + 9, `${it(s.icwPct, 0)}%`, { px: 13, peso: 600, a: 'start', o: 1 }));
};

// cento cellule: ognuna è l'1% della massa magra, piene quelle vive
const cellule = (s) => {
    const vive = Math.round(s.bcmPct);
    const palline = Array.from({ length: 100 }, (_, i) => {
        const r = 6.3 * Math.sqrt(i + 0.5);
        const a = i * 2.39996;
        return `<circle cx="${n(100 + r * Math.cos(a))}" cy="${n(70 + r * Math.sin(a))}" r="4.6" ${tinta(i < vive ? 1 : 0.22)}/>`;
    });
    return svg(`Massa cellulare: ${vive}% della massa magra`, palline.join(''));
};

// figura: braccia e gambe piene, il resto del muscolo chiaro
const figura = () => {
    const linea = (d, o, w) => `<path d="${d}" style="fill:none;stroke:${C};stroke-opacity:${o};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;
    return svg('Muscolo di braccia e gambe',
        `<circle cx="100" cy="16" r="10" ${grigio(0.14)}/><path d="M87,33 H113 Q119,33 118,40 L113,74 H87 L82,40 Q81,33 87,33 Z" ${tinta(0.3)}/>` +
        linea('M76,40 L69,60 L64,80', 1, 9.5) + linea('M124,40 L131,60 L136,80', 1, 9.5) + linea('M93,83 L90,106 L89,130', 1, 12) + linea('M107,83 L110,106 L111,130', 1, 12));
};

// quadrante dell'angolo di fase, con la tacca della mediana
const quadrante = (b) => {
    const [min, max, r, cx, cy] = [2, 11, 68, 100, 96];
    const rad = (v) => Math.PI * (1 - (Math.min(max, Math.max(min, v)) - min) / (max - min));
    const pt = (v, R) => `${n(cx + R * Math.cos(rad(v)))},${n(cy - R * Math.sin(rad(v)))}`;
    const arco = (v, st) => `<path d="M${pt(min, r)} A${r},${r} 0 0 1 ${pt(v, r)}" style="fill:none;stroke-width:15;${st}"/>`;
    const lato = Math.cos(rad(b.atteso || 0));
    const [tx, ty] = b.atteso ? pt(b.atteso, r + 15).split(',').map(Number) : [];
    return svg(`Angolo di fase ${it(b.pha)} gradi`,
        arco(max, 'stroke:currentColor;stroke-opacity:.1') + arco(Math.max(min + 0.05, b.pha), `stroke:${C}`) +
        (b.atteso ? `<path d="M${pt(b.atteso, r - 11)} L${pt(b.atteso, r + 11)}" style="stroke:currentColor;stroke-width:2.4;stroke-linecap:round"/>${txt(tx, ty, it(b.atteso), { px: 12, peso: 600, a: lato > 0.25 ? 'start' : lato < -0.25 ? 'end' : 'middle', o: 1 })}` : '') +
        txt(cx, cy - 4, `${it(b.pha)}°`, { px: 28, peso: 700, o: 1 }) + txt(cx - r, cy + 22, `${min}°`) + txt(cx + r, cy + 22, `${max}°`));
};

// Vettore nelle ellissi del 50, 75 e 95%. punti: [{ rzH, xcH, nome? }] dal più vecchio al più recente (l'ultimo è pieno)
export const vettoreSvg = (punti, popId, { w = 200, h = 140 } = {}) => {
    const p = POPULATIONS.find((x) => x.id === popId) || POPULATIONS[0];
    const [kl, kc] = [Math.sqrt(2 * (1 + p.corr)) / 2, Math.sqrt(2 * (1 - p.corr)) / 2];
    // stessi assi di leggiVettore: lungo = liquidi, lato = cellule
    const daAssi = (lungo, lato) => [p.mx + p.sx * (lungo * kl - lato * kc), p.my + p.sy * (lungo * kl + lato * kc)];
    const giro = (q) => Array.from({ length: 73 }, (_, i) => daAssi(Math.sqrt(q) * Math.cos((i * Math.PI) / 36), Math.sqrt(q) * Math.sin((i * Math.PI) / 36)));
    const fuori = giro(5.991);
    const tuttiX = [...fuori.map((q) => q[0]), ...punti.map((q) => q.rzH)];
    const tuttiY = [...fuori.map((q) => q[1]), ...punti.map((q) => q.xcH)];
    const [x0, x1, y0, y1] = [Math.min(...tuttiX), Math.max(...tuttiX), Math.min(...tuttiY), Math.max(...tuttiY)];
    const m = { l: 12, r: 8, t: 8, b: 16 };
    const X = (v) => n(m.l + ((v - x0) / (x1 - x0)) * (w - m.l - m.r));
    const Y = (v) => n(h - m.b - ((v - y0) / (y1 - y0)) * (h - m.t - m.b));
    const linea = (pts) => pts.map(([a, c], i) => `${i ? 'L' : 'M'}${X(a)},${Y(c)}`).join(' ');
    const ellissi = [[5.991, 0.1], [2.773, 0.14], [1.386, 0.2]].map(([q, o]) => `<path d="${linea(giro(q))} Z" style="fill:${C};fill-opacity:${o};stroke:${C};stroke-opacity:.45;stroke-width:.8"/>`).join('');
    const assi = `<path d="M${m.l - 4},${m.t} V${h - m.b + 4} H${w - m.r}" style="fill:none;stroke:currentColor;stroke-opacity:.25"/>` + txt(w - m.r, h - 3, 'Rz/H', { px: 9, a: 'end' }) + `<text transform="translate(${m.l - 7} ${m.t + 2}) rotate(-90)" text-anchor="end" style="font-size:9px;font-weight:500;fill:currentColor;fill-opacity:.65">Xc/H</text>`;
    const via = punti.length > 1 ? `<path d="${linea(punti.map((q) => [q.rzH, q.xcH]))}" style="fill:none;stroke:currentColor;stroke-width:1.4;stroke-linejoin:round"/>` : '';
    const segni = punti.map((q, i) => { const ora = i === punti.length - 1; return `<circle cx="${X(q.rzH)}" cy="${Y(q.xcH)}" r="${ora ? 5 : 3}" style="fill:${ora ? 'currentColor' : '#fff'};stroke:${ora ? '#fff' : 'currentColor'};stroke-width:${ora ? 2 : 1.4}"><title>${q.nome ? `${q.nome}: ` : ''}Rz/H ${it(q.rzH, 0)}, Xc/H ${it(q.xcH)}</title></circle>`; }).join('');
    return svg('Vettore della bioimpedenza nelle ellissi di riferimento', ellissi + assi + via + segni, w, h);
};

// I riquadri di una visita: { k, titolo, valore, u, svg, voci: [[forza del colore o null, nome, valore]], frase }
export const graficiBiva = (b, { vettore = true } = {}) => {
    if (!b) return [];
    const s = b.stime;
    const g = [];
    if (s) {
        const tot = s.ffm + s.fm;
        g.push({ k: 'corpo', titolo: 'Corpo', valore: it(tot), u: 'kg', svg: ciambella(s), voci: parti(s).map(([l, v], i) => [TONI[i], l, `${it((v / tot) * 100, 0)}%`]), frase: 'Tutto il peso diviso in acqua, grasso e il resto: proteine e minerali.' });
        if (s.icw) g.push({ k: 'acqua', titolo: 'Acqua', valore: it(s.tbw), u: 'L', svg: vasca(s), voci: [[1, 'Nelle cellule', `${it(s.icw)} L`], [0.36, 'Fuori', `${it(s.ecw)} L`]], frase: 'Il cilindro è tutta l’acqua del corpo. Se cresce la parte fuori dalle cellule, può esserci ritenzione.' });
        if (s.bcm) g.push({ k: 'cellule', titolo: 'Cellule', valore: it(s.bcm), u: 'kg', svg: cellule(s), voci: [[1, 'Attive', `${it(s.bcmPct, 0)}%`], [0.22, 'Resto', `${it(100 - Math.round(s.bcmPct), 0)}%`]], frase: 'Ogni pallina è l’1% della massa magra: quelle piene sono la massa cellulare, la parte che lavora.' });
        if (s.smm) g.push({ k: 'muscolo', titolo: 'Muscolo', valore: it(s.smm), u: 'kg', svg: figura(), voci: [[1, 'Braccia e gambe', `${it(s.asmm)} kg`], [null, 'Indice', `${it(s.asmi)} kg/m²`]], frase: 'Il numero grande è tutto il muscolo scheletrico; braccia e gambe hanno una stima a parte.' });
    }
    g.push({ k: 'pha', titolo: 'Angolo di fase', valore: '', u: '', svg: quadrante(b), voci: b.atteso ? [[null, b.sport ? 'Mediana degli sportivi' : 'Mediana per età', `${it(b.atteso)}°`]] : [], frase: 'Più è alto, più le cellule sono integre. La tacca è il valore di metà delle persone simili.' });
    if (vettore && b.vettore) g.push({ k: 'vettore', titolo: 'Vettore', valore: '', u: '', svg: vettoreSvg([b], b.pop), voci: [[null, 'Liquidi', b.vettore.liquidi], [null, 'Cellule', b.vettore.cellule]], frase: `Il punto è ${b.vettore.posizione}. Verso il basso più liquidi, verso sinistra più cellule.` });
    return g;
};

// Colonne del peso visita per visita, divise come la ciambella. pts: [{ nome, s }] in ordine di data
export const colonneSvg = (pts, { w = 300, h = 140 } = {}) => {
    const [alto, base] = [16, h - 18];
    const max = Math.max(...pts.map(({ s }) => s.ffm + s.fm));
    const passo = w / pts.length;
    const lar = Math.min(34, passo * 0.6);
    return svg('Composizione del corpo visita per visita', pts.map(({ nome, s }, i) => {
        const cx = passo * (i + 0.5);
        let y = base;
        const pezzi = parti(s).map(([l, v], j) => {
            const alt = (v / max) * (base - alto);
            y -= alt;
            return `<rect x="${n(cx - lar / 2)}" y="${n(y)}" width="${n(lar)}" height="${n(Math.max(0, alt - 1.5))}" rx="2" ${tinta(TONI[j])}><title>${nome} · ${l}: ${it(v)} kg</title></rect>`;
        });
        return pezzi.join('') + txt(cx, y - 5, it(s.ffm + s.fm), { px: 9.5, peso: 600, o: 1 }) + txt(cx, h - 5, nome, { px: 8.5 });
    }).join(''), w, h);
};
export const vociCorpo = ['Acqua', 'Proteine e minerali', 'Grasso'].map((l, i) => [TONI[i], l]);
