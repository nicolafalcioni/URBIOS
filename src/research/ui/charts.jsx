import React, { createContext, useContext, useRef } from 'react';
import { crc32 } from '../../dataExchange/zip';
import { downloadBlob } from '../../storage/fileIO';
import { CITAZIONE } from '../../brand/chiSiamo';
import { Altro } from '../../university/ui/pezzi';
import { clean, mean, quantile, sd } from '../logic/stats/descriptive';
import { tInv } from '../logic/stats/distributions';
import { fmt } from '../logic/report';
import { passoTondo, scala, sciame } from '../logic/assi';

// Figure da pubblicazione, in SVG senza librerie. Le unità del disegno sono punti tipografici: 340 = 120 mm, la larghezza di stampa.
// Un solo carattere, corpo e peso (Arial grassetto 10) per numeri e titoli, assi neri spessi con tacche esterne su valori tondi, niente griglia, solo grigi.
// Misure pensate per restare leggibili anche ridotte a una colonna di rivista (85 mm): testo 7 punti, linee 0,9 punti.
// Colori e misure sono scritti nel disegno, non nel CSS: il file scaricato è identico a ciò che si vede.
const W = 340, H = 250, CORPO = 10, LETTERA = 5.7, RIGA = 12, NERO = '#000', LINEA = 1.25;
const GRIGI = ['#fff', '#d4d4d4', '#a8a8a8', '#f0f0f0', '#bebebe', '#8f8f8f'];
const segno = { stroke: NERO, strokeWidth: LINEA, fill: 'none' };

const numero = (v, dec) => fmt(Math.abs(v) < 1e-9 ? 0 : v, dec);
const testoP = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${fmt(p, 3)}`);
// asterischi della significatività, con il loro significato per la didascalia
const LIVELLI = [['***', 0.001, 'p < 0,001'], ['**', 0.01, 'p < 0,01'], ['*', 0.05, 'p < 0,05'], ['ns', Infinity, 'non significativo (p ≥ 0,05)']];
export const segniP = (p) => LIVELLI.find(([, soglia]) => p < soglia)[0];
const notaP = (confronti, test) => {
    if (!confronti.length) return '';
    const t = String(test || '').replace(/\s*\([^)]*\)/g, '').replace(/, corretto per.*/, ''), usati = LIVELLI.filter(([s]) => confronti.some((c) => segniP(c.p) === s)).map(([s, , che]) => `${s === 'ns' ? 'ns,' : s} ${che}`).join('; ');
    const dentro = [t, confronti.length === 1 && confronti[0].p >= 0.001 && testoP(confronti[0].p)].filter(Boolean).join(', ');
    return ` ${usati}${dentro ? ` (${dentro})` : ''}.`;
};
// a capo sugli spazi, al massimo `righe` righe
const aCapo = (testo, max, righe = 3) => {
    const out = [''];
    for (const parola of String(testo).split(/[ \n]+/)) { const u = out.length - 1; if (!out[u] || `${out[u]} ${parola}`.length <= max) out[u] = `${out[u]} ${parola}`.trim(); else out.push(parola); }
    return out.length > righe ? [...out.slice(0, righe - 1), `${out.slice(righe - 1).join(' ').slice(0, max - 1)}…`] : out;
};
const Righe = ({ x, y, testo, ancora = 'middle' }) => testo.map((r, i) => <text key={i} x={x} y={y + i * RIGA} textAnchor={ancora}>{r}</text>);

// ---------------- figura: disegno, didascalia, file ----------------
// 600 dpi dichiarati nel PNG (blocco pHYs dopo l'intestazione), così Word e le riviste la aprono già della misura giusta
export const conDpi = (png, dpi = 600) => {
    const n = Math.round(dpi / 0.0254), u32 = (v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255], corpo = [112, 72, 89, 115, ...u32(n), ...u32(n), 1];
    const blocco = [...u32(9), ...corpo, ...u32(crc32(new Uint8Array(corpo)))], out = new Uint8Array(png.length + blocco.length);
    out.set(png.subarray(0, 33)); out.set(blocco, 33); out.set(png.subarray(33), 33 + blocco.length);
    return out;
};
export const testoSvg = (svg, k) => { const c = svg.cloneNode(true), { width: w, height: h } = svg.viewBox.baseVal; ['class', 'style'].forEach((a) => c.removeAttribute(a)); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', k ? Math.round(w * k) : `${w}pt`); c.setAttribute('height', k ? Math.round(h * k) : `${h}pt`); return new XMLSerializer().serializeToString(c); };
const nomeFile = (t) => `figura-${String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50)}`;
const scaricaSvg = (svg, nome) => downloadBlob(new Blob([testoSvg(svg)], { type: 'image/svg+xml' }), `${nomeFile(nome)}.svg`);
// mm = larghezza di stampa: 85 una colonna, 170 due colonne
// svg → { bytes, w, h } a 600 dpi per la larghezza data
export const pngDi = async (svg, mm) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(testoSvg(svg, ((mm / 25.4) * 600) / svg.viewBox.baseVal.width))}`;
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0);
    const b = await new Promise((r) => { c.toBlob(r, 'image/png'); });
    return { bytes: conDpi(new Uint8Array(await b.arrayBuffer())), w: c.width, h: c.height };
};
const scaricaPng = async (svg, nome, mm) => downloadBlob(new Blob([(await pngDi(svg, mm)).bytes], { type: 'image/png' }), `${nomeFile(nome)}-${mm}mm.png`);
export const Numero = createContext(1); // il numero della figura: 1 da sola, quello d'ordine in Risultati
// Il foglio della figura: disegno e didascalia sotto, «Figura 1. Titolo. Descrizione.», come in un articolo. Stime, assunzioni e testo stanno fuori, a destra.
export const Figura = ({ nome, w = W, h = H, nota, peso = 700, children }) => {
    const ref = useRef(null), quale = useContext(Numero), didascalia = [/[.?!]$/.test(nome) ? nome : `${nome}.`, nota, `Figura creata con URBIOS ${CITAZIONE.nelTesto}.`].filter(Boolean).join(' ');
    return (
        <figure className="rs-fig">
            <svg ref={ref} viewBox={`0 0 ${w} ${h}`} style={{ '--forma': w / h }} className="rs-chart" role="img" aria-label={nome} fontFamily="Arial, Helvetica, sans-serif" fontSize={CORPO} fontWeight={peso} fill={NERO}>
                <rect width={w} height={h} fill="#fff" />
                {children}
            </svg>
            <figcaption>
                <p><b>Figura {quale}.</b> {didascalia}</p>
                <Altro su nome="Scarica la figura" icona="ph-download-simple" voci={[w <= W && ['ph-image', 'PNG 600 dpi, una colonna (85 mm)', () => scaricaPng(ref.current, nome, 85)], ['ph-image', 'PNG 600 dpi, due colonne (170 mm)', () => scaricaPng(ref.current, nome, 170)], ['ph-bezier-curve', 'SVG vettoriale', () => scaricaSvg(ref.current, nome)], ['ph-copy', 'Copia la didascalia', () => navigator.clipboard.writeText(`Figura ${quale}. ${didascalia}`)]]} />
            </figcaption>
        </figure>
    );
};

// ---------------- assi ----------------
// il margine sinistro segue la larghezza dei numeri; sotto c'è posto per il titolo o per due righe di categoria
const quadro = (sy, { alto = 10, basso = 42 } = {}) => {
    const cifre = Math.max(...sy.tacche.map((t) => numero(t, sy.dec).length)), l = 22 + cifre * 5.6 + 9, q = { l, r: W - 10, t: alto, b: H - basso };
    return { ...q, y: (v) => q.b - ((v - sy.lo) / (sy.hi - sy.lo)) * (q.b - q.t) };
};
const AsseY = ({ q, s, titolo }) => (
    <g>
        <path d={`M${q.l} ${q.t}V${q.b}`} {...segno} />
        {s.tacche.map((t) => <g key={t}><path d={`M${q.l - 5} ${q.y(t)}H${q.l}`} {...segno} /><text x={q.l - 8} y={q.y(t) + 3.6} textAnchor="end">{numero(t, s.dec)}</text></g>)}
        <text transform={`translate(12 ${(q.t + q.b) / 2}) rotate(-90)`} textAnchor="middle">{titolo}</text>
    </g>
);
const AsseX = ({ q, s, x, titolo }) => (
    <g>
        <path d={`M${q.l} ${q.b}H${q.r}`} {...segno} />
        {s.tacche.map((t) => <g key={t}><path d={`M${x(t)} ${q.b}v5`} {...segno} /><text x={x(t)} y={q.b + 16} textAnchor="middle">{numero(t, s.dec)}</text></g>)}
        <text x={(q.l + q.r) / 2} y={q.b + 34} textAnchor="middle">{titolo}</text>
    </g>
);
// voci: [{ x, nome, n }], una tacca per categoria
const AsseCategorie = ({ q, voci, largo }) => (
    <g>
        <path d={`M${q.l} ${q.b}H${q.r}`} {...segno} />
        {voci.map((c, i) => <g key={i}><path d={`M${c.x} ${q.b}v5`} {...segno} /><Righe x={c.x} y={q.b + 16} testo={[...aCapo(c.nome, Math.floor(largo / LETTERA), 2), ...(c.n === undefined ? [] : [`n = ${c.n}`])]} /></g>)}
    </g>
);
const spazioSotto = (nomi, largo, conN) => 10 + RIGA * (Math.max(...nomi.map((n) => aCapo(n, Math.floor(largo / LETTERA), 2).length)) + (conN ? 1 : 0));
const Parentesi = ({ a, b, y, p }) => { const s = segniP(p), ns = s === 'ns'; return <g><path d={`M${a} ${y + 5}V${y}H${b}V${y + 5}`} {...segno} /><text x={(a + b) / 2} y={y - (ns ? 4 : 0)} textAnchor="middle" fontSize={ns ? CORPO : 16}>{s}</text></g>; };
const Zero = ({ q }) => <path d={`M${q.l} ${q.y(0)}H${q.r}`} {...segno} strokeWidth="1" strokeDasharray="4 3" />;
const attraversaZero = (s) => s.lo < 0 && s.hi > 0;

// ---------------- grafici ----------------
export const Histogram = ({ values, titolo = 'Valore', nome }) => {
    const xs = clean(values);
    if (xs.length < 2) return null;
    const s = scala(xs, Math.max(4, Math.min(20, Math.ceil(Math.log2(xs.length) + 1)))); // classi: regola di Sturges, arrotondate a un passo tondo
    const n = s.tacche.length - 1, classi = Array.from({ length: n }, () => 0);
    xs.forEach((v) => { classi[Math.min(n - 1, Math.max(0, Math.floor((v - s.lo) / s.passo + 1e-9)))] += 1; });
    const top = Math.max(...classi), py = Math.max(1, passoTondo(top, 5)), hi = Math.ceil(top / py) * py, sy = { lo: 0, hi, dec: 0, tacche: Array.from({ length: Math.round(hi / py) + 1 }, (_, i) => i * py) };
    const q = quadro(sy), x = (v) => q.l + ((v - s.lo) / (s.hi - s.lo)) * (q.r - q.l), salto = Math.ceil(s.tacche.length / 11);
    return (
        <Figura nome={nome || `Distribuzione di ${titolo}`} nota={`Istogramma di frequenza, n = ${xs.length}; ampiezza della classe ${numero(s.passo, s.dec)}, estremo inferiore incluso.`}>
            {classi.map((c, i) => c > 0 && <rect key={i} x={x(s.tacche[i])} y={q.y(c)} width={x(s.tacche[i + 1]) - x(s.tacche[i])} height={q.b - q.y(c)} fill={GRIGI[1]} stroke={NERO} strokeWidth={LINEA} />)}
            <AsseY q={q} s={sy} titolo="Frequenza (n)" />
            <AsseX q={q} s={{ ...s, tacche: s.tacche.filter((_, i) => i % salto === 0) }} x={x} titolo={titolo} />
        </Figura>
    );
};

// groups: [{ name, values }]; confronti: [{ a, b, p }] con a e b posizioni in groups, dal test tra due gruppi o dai post hoc: con più di due gruppi si segnano solo i significativi
export const BoxPlot = ({ groups, titolo = 'Valore', fattore = 'gruppo', confronti = [], test, unita = 'partecipanti' }) => {
    const gs = groups.map((g) => ({ name: g.name, x: clean(g.values) })).filter((g) => g.x.length);
    if (!gs.length) return null;
    const segnati = [], piani = [];
    [...confronti].filter((c) => Number.isFinite(c.p) && (gs.length === 2 || c.p < 0.05)).sort((x, y) => (x.b - x.a) - (y.b - y.a)).forEach((c) => { let k = piani.findIndex((l) => l.every((o) => c.a > o.b || c.b < o.a)); if (k < 0) k = piani.push([]) - 1; piani[k].push(c); segnati.push({ ...c, k }); });
    const sy = scala(gs.flatMap((g) => g.x)), stima = (W - 60) / gs.length, q = quadro(sy, { alto: piani.length ? 14 + piani.length * 18 : 10, basso: spazioSotto(gs.map((g) => g.name), stima, true) });
    const largo = (q.r - q.l) / gs.length, bw = Math.min(62, largo * 0.55), cx = (i) => q.l + largo * (i + 0.5);
    return (
        <Figura nome={`${titolo} per ${fattore}`} nota={`Il riquadro indica la mediana e l’intervallo interquartile (IQR), i baffi i valori estremi entro 1,5 × IQR, il rombo la media, i punti i singoli ${unita}.${notaP(segnati, test)}`}>
            {attraversaZero(sy) && <Zero q={q} />}
            {gs.map((g, i) => {
                const [q1, md, q3] = [0.25, 0.5, 0.75].map((k) => quantile(g.x, k)), iqr = q3 - q1, dentro = g.x.filter((v) => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr), basso = Math.min(...dentro), alto = Math.max(...dentro), c = cx(i), r = g.x.length > 60 ? 1.4 : 2.3, m = q.y(mean(g.x));
                return (
                    <g key={g.name}>
                        <path d={`M${c} ${q.y(q3)}V${q.y(alto)}M${c} ${q.y(q1)}V${q.y(basso)}M${c - bw / 5} ${q.y(alto)}h${bw / 2.5}M${c - bw / 5} ${q.y(basso)}h${bw / 2.5}`} {...segno} />
                        <rect x={c - bw / 2} y={q.y(q3)} width={bw} height={Math.max(0.5, q.y(q1) - q.y(q3))} fill={GRIGI[i % GRIGI.length]} stroke={NERO} strokeWidth={LINEA} />
                        <path d={`M${c - bw / 2} ${q.y(md)}h${bw}`} {...segno} strokeWidth="2.75" />
                        {sciame(g.x, q.y, r, bw / 2 - r, m).map((o, j) => <circle key={j} cx={c + o.dx} cy={q.y(o.v)} r={r} fill={NERO} />)}
                        <path d={`M${c} ${m - 5}l5 5l-5 5l-5 -5z`} fill="#fff" stroke={NERO} strokeWidth={LINEA} />
                    </g>
                );
            })}
            {segnati.map((c) => <Parentesi key={`${c.a}-${c.b}`} a={cx(c.a) + 3} b={cx(c.b) - 3} y={q.t - 11 - c.k * 18} p={c.p} />)}
            <AsseY q={q} s={sy} titolo={titolo} />
            <AsseCategorie q={q} largo={largo} voci={gs.map((g, i) => ({ x: cx(i), nome: g.name, n: g.x.length }))} />
        </Figura>
    );
};

const icMedia = (xs) => { const m = mean(xs), e = xs.length > 1 ? (tInv(0.975, xs.length - 1) * sd(xs)) / Math.sqrt(xs.length) : 0; return [m - e, m, m + e]; };
// una linea per partecipante tra le due rilevazioni, con media e IC 95% ai lati
export const PrePost = ({ pre, post, names = ['Prima', 'Dopo'], titolo = 'Valore', nome, p, test, unita = 'partecipanti' }) => {
    const coppie = pre.map((a, i) => [a, post[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
    if (!coppie.length) return null;
    const lati = [0, 1].map((k) => icMedia(coppie.map((c) => c[k]))), conP = Number.isFinite(p), sy = scala([...coppie.flat(), ...lati.flat()]), q = quadro(sy, { alto: conP ? 32 : 10, basso: spazioSotto(names, 120, true) });
    const x = [0.27, 0.73].map((k) => q.l + (q.r - q.l) * k), fuori = [x[0] - 22, x[1] + 22];
    return (
        <Figura nome={nome || `${titolo}, misure entro soggetto`} nota={`Linee e cerchi indicano i singoli ${unita}, i quadrati la media, le barre di errore l’intervallo di confidenza al 95% della media.${conP ? notaP([{ p }], test) : ''}`}>
            {attraversaZero(sy) && <Zero q={q} />}
            {coppie.map(([a, b], i) => <path key={i} d={`M${x[0]} ${q.y(a)}L${x[1]} ${q.y(b)}`} stroke="#7a7a7a" strokeWidth="1" fill="none" />)}
            {coppie.map((c, i) => <g key={i}>{c.map((v, k) => <circle key={k} cx={x[k]} cy={q.y(v)} r="2.6" fill="#fff" stroke={NERO} strokeWidth={LINEA} />)}</g>)}
            {lati.map(([a, m, b], k) => <g key={k}><path d={`M${fuori[k]} ${q.y(a)}V${q.y(b)}M${fuori[k] - 5} ${q.y(a)}h10M${fuori[k] - 5} ${q.y(b)}h10`} {...segno} strokeWidth="2" /><rect x={fuori[k] - 3.6} y={q.y(m) - 3.6} width="7.2" height="7.2" fill={NERO} /></g>)}
            {conP && <Parentesi a={x[0]} b={x[1]} y={q.t - 11} p={p} />}
            <AsseY q={q} s={sy} titolo={titolo} />
            <AsseCategorie q={q} largo={120} voci={names.map((nome, k) => ({ x: x[k], nome, n: coppie.length }))} />
        </Figura>
    );
};

// curva = funzione x → y (LOESS, loess.js); extra = statistica da dire in didascalia
// line = { a, b }: retta di regressione y = a + b·x con la banda di confidenza al 95%; `zero` = riferimento a y = 0 (residui)
export const Scatter = ({ xs: rx, ys: ry, line, titoloX = 'X', titoloY = 'Y', nome, zero, curva, extra }) => {
    const id = React.useId().replace(/\W/g, '');
    const pts = (rx || []).map((x, i) => [x, ry[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)), n = pts.length;
    if (n < 2) return null;
    const X = pts.map((o) => o[0]), Y = pts.map((o) => o[1]), sx = scala(X), sy = scala(zero ? [...Y, 0] : Y), q = quadro(sy), x = (v) => q.l + ((v - sx.lo) / (sx.hi - sx.lo)) * (q.r - q.l);
    const conLinea = line && n > 2, mx = mean(X), sxx = X.reduce((a, v) => a + (v - mx) ** 2, 0), s = conLinea ? Math.sqrt(pts.reduce((a, [u, v]) => a + (v - line.a - line.b * u) ** 2, 0) / (n - 2)) : 0, da = Math.min(...X), a = Math.max(...X);
    const banda = conLinea ? Array.from({ length: 41 }, (_, i) => { const u = da + ((a - da) * i) / 40, m = line.a + line.b * u, e = tInv(0.975, n - 2) * s * Math.sqrt(1 / n + (u - mx) ** 2 / sxx); return [x(u), q.y(m + e), q.y(m - e)]; }) : [];
    return (
        <Figura nome={nome || `${titoloY} in funzione di ${titoloX}`} nota={`I cerchi indicano i singoli partecipanti (n = ${n})${conLinea ? ', la linea la retta di regressione, l’area grigia il suo intervallo di confidenza al 95%' : ''}${curva ? ', la linea la curva LOESS (regressione locale lineare robusta, span 2/3)' : ''}${zero ? ', la linea tratteggiata un residuo pari a 0' : ''}.${extra ? ` ${extra}.` : ''}`}>
            <clipPath id={id}><rect x={q.l} y={q.t} width={q.r - q.l} height={q.b - q.t} /></clipPath>
            {conLinea && <g clipPath={`url(#${id})`}><path d={`M${banda.map((o) => `${o[0]} ${o[1]}`).join('L')}L${[...banda].reverse().map((o) => `${o[0]} ${o[2]}`).join('L')}Z`} fill="#d4d4d4" /><path d={`M${x(da)} ${q.y(line.a + line.b * da)}L${x(a)} ${q.y(line.a + line.b * a)}`} {...segno} strokeWidth="2.25" /></g>}
            {curva && <path clipPath={`url(#${id})`} d={`M${Array.from({ length: 81 }, (_, i) => da + ((a - da) * i) / 80).map((u) => [u, curva(u)]).filter((o) => o[1] !== null).map(([u, v]) => `${x(u)} ${q.y(v)}`).join('L')}`} {...segno} strokeWidth="2.25" strokeLinejoin="round" />}
            {zero && <Zero q={q} />}
            {pts.map(([u, v], i) => <circle key={i} cx={x(u)} cy={q.y(v)} r="2.8" fill="#fff" stroke={NERO} strokeWidth={LINEA} />)}
            <AsseY q={q} s={sy} titolo={titoloY} />
            <AsseX q={q} s={sx} x={x} titolo={titoloX} />
        </Figura>
    );
};

// barre di frequenza: righe = [{ nome, parti: [conteggi] }], serie = nomi dei livelli. Con più serie: impilate, in percentuale di riga
export const Barre = ({ righe, serie = [], titolo, nome, extra }) => {
    const cento = serie.length > 1, tot = righe.map((r) => r.parti.reduce((a, b) => a + b, 0)), top = Math.max(...tot, 1), py = Math.max(1, passoTondo(top, 5)), sy = cento ? { lo: 0, hi: 100, dec: 0, tacche: [0, 20, 40, 60, 80, 100] } : { lo: 0, hi: Math.ceil(top / py) * py, dec: 0, tacche: Array.from({ length: Math.ceil(top / py) + 1 }, (_, i) => i * py) };
    // legenda: le voci vanno a capo quando la riga è piena
    let lx = 0, lr = 0;
    const legenda = cento ? serie.map((t) => { const largo = 16 + String(t).length * LETTERA + 14; if (lx && lx + largo > W - 60) { lx = 0; lr += 1; } const v = { t, x: lx, r: lr }; lx += largo; return v; }) : [];
    const stima = (W - 60) / righe.length, q = quadro(sy, { alto: cento ? 14 + (lr + 1) * 15 : 10, basso: spazioSotto(righe.map((r) => r.nome), stima, true) }), largo = (q.r - q.l) / righe.length, bw = Math.min(64, largo * 0.62);
    return (
        <Figura nome={nome || titolo} nota={`${cento ? 'Le barre indicano la distribuzione percentuale entro categoria (percentuali di riga).' : 'Le barre indicano la frequenza assoluta per categoria.'}${extra ? ` ${extra}` : ''}`}>
            {legenda.map((l, i) => <g key={i}><rect x={q.l + l.x} y={6 + l.r * 15} width="10" height="10" fill={GRIGI[i % GRIGI.length]} stroke={NERO} strokeWidth="1" /><text x={q.l + l.x + 15} y={14.7 + l.r * 15}>{l.t}</text></g>)}
            {righe.map((r, i) => { let sotto = 0; const cx = q.l + largo * (i + 0.5); return <g key={i}>{r.parti.map((c, j) => { const v = cento ? (tot[i] ? (c / tot[i]) * 100 : 0) : c, y = q.y(sotto + v), h = q.y(sotto) - y; sotto += v; return h > 0 && <rect key={j} x={cx - bw / 2} y={y} width={bw} height={h} fill={GRIGI[cento ? j % GRIGI.length : 1]} stroke={NERO} strokeWidth={LINEA} />; })}</g>; })}
            <AsseY q={q} s={sy} titolo={cento ? 'Frequenza relativa (%)' : 'Frequenza (n)'} />
            <AsseCategorie q={q} largo={largo} voci={righe.map((r, i) => ({ x: q.l + largo * (i + 0.5), nome: r.nome, n: tot[i] }))} />
        </Figura>
    );
};

// medie stimate da un modello per visita, con IC 95%: una linea per gruppo. serie = [{ nome, punti: [{ x, media, ci }] }], tacche = [{ x, nome }]
// confronti = [{ x, p }]: asterischi sopra la visita, solo se significativi
const TRATTI = ['', '6 4', '2 3', '9 3 2 3', '1 3'];
const Segno = ({ i, x, y }) => { const f = { fill: i % 2 ? '#fff' : NERO, stroke: NERO, strokeWidth: LINEA }; return i % 3 === 0 ? <circle cx={x} cy={y} r="4" {...f} /> : i % 3 === 1 ? <rect x={x - 3.8} y={y - 3.8} width="7.6" height="7.6" {...f} /> : <path d={`M${x} ${y - 5}l4.8 8.4h-9.6z`} {...f} />; };
export const Andamento = ({ serie, tacche, titolo, asse, nome, confronti = [], test, extra, cosa = 'medie stimate dal modello' }) => {
    const piu = serie.length > 1, sy = scala(serie.flatMap((s) => s.punti.flatMap((p) => [p.media, ...(p.ci || [])])));
    let lx = 0, lr = 0;
    const legenda = piu ? serie.map((s) => { const largo = 32 + s.nome.length * LETTERA + 12; if (lx && lx + largo > W - 50) { lx = 0; lr += 1; } const v = { x: lx, r: lr }; lx += largo; return v; }) : [];
    const segnati = confronti.filter((c) => c.p < 0.05), testa = piu ? 12 + (lr + 1) * 15 : 6, q = quadro(sy, { alto: testa + (segnati.length ? 16 : 4) }), xs = tacche.map((t) => t.x), a = Math.min(...xs), b = Math.max(...xs), bordo = 26, x = (v) => q.l + bordo + ((v - a) / (b - a)) * (q.r - q.l - 2 * bordo), sposta = (i) => (i - (serie.length - 1) / 2) * 7;
    const spazio = (q.r - q.l) / tacche.length;
    return (
        <Figura nome={nome} nota={`I punti indicano le ${cosa}, le linee verticali l’intervallo di confidenza al 95%.${extra ? ` ${extra}` : ''}${notaP(segnati, test)}`}>
            {legenda.map((l, i) => { const y = 11 + l.r * 15, x0 = q.l + l.x; return <g key={i}><path d={`M${x0} ${y}h24`} {...segno} strokeDasharray={TRATTI[i % TRATTI.length]} /><Segno i={i} x={x0 + 12} y={y} /><text x={x0 + 30} y={y + 3.6}>{serie[i].nome}</text></g>; })}
            {attraversaZero(sy) && <Zero q={q} />}
            {serie.map((s, i) => <g key={s.nome}>
                <path d={s.punti.map((p, k) => `${k ? 'L' : 'M'}${x(p.x) + (p.ci ? sposta(i) : 0)} ${q.y(p.media)}`).join('')} {...segno} strokeDasharray={TRATTI[i % TRATTI.length]} />
                {s.punti.map((p, k) => { const c = x(p.x) + (p.ci ? sposta(i) : 0); return <g key={k}>{p.ci && <path d={`M${c} ${q.y(p.ci[0])}V${q.y(p.ci[1])}M${c - 3} ${q.y(p.ci[0])}h6M${c - 3} ${q.y(p.ci[1])}h6`} {...segno} />}<Segno i={p.ci ? i : 0} x={c} y={q.y(p.media)} /></g>; })}
            </g>)}
            {segnati.map((c) => <text key={c.x} x={x(c.x)} y={q.t - 1} textAnchor="middle" fontSize="16">{segniP(c.p)}</text>)}
            <AsseY q={q} s={sy} titolo={titolo} />
            <path d={`M${q.l} ${q.b}H${q.r}`} {...segno} />
            {tacche.map((t) => <g key={t.x}><path d={`M${x(t.x)} ${q.b}v5`} {...segno} /><text x={x(t.x)} y={q.b + 16} textAnchor="middle">{aCapo(t.nome, Math.max(4, Math.floor(spazio / LETTERA)), 1)[0]}</text></g>)}
            <text x={(q.l + q.r) / 2} y={q.b + 34} textAnchor="middle">{asse}</text>
        </Figura>
    );
};

// proporzione dell'evento per gruppo, con IC 95%. gruppi = [{ nome, eventi, n, ic: [da, a] }] (proporzioni tra 0 e 1)
export const Proporzioni = ({ gruppi, titolo, confronti = [], test }) => {
    const segnati = [], piani = [];
    confronti.filter((c) => Number.isFinite(c.p) && (gruppi.length === 2 || c.p < 0.05)).sort((x, y) => (x.b - x.a) - (y.b - y.a)).forEach((c) => { let k = piani.findIndex((l) => l.every((o) => c.a > o.b || c.b < o.a)); if (k < 0) k = piani.push([]) - 1; piani[k].push(c); segnati.push({ ...c, k }); });
    const top = Math.max(...gruppi.map((g) => g.ic[1] * 100)), passo = passoTondo(top, 5), hi = Math.min(100, Math.ceil(top / passo - 1e-9) * passo), sy = { lo: 0, hi, dec: passo < 1 ? 1 : 0, tacche: Array.from({ length: Math.floor(hi / passo + 1e-9) + 1 }, (_, i) => i * passo) };
    const stima = (W - 60) / gruppi.length, q = quadro(sy, { alto: piani.length ? 14 + piani.length * 18 : 10, basso: spazioSotto(gruppi.map((g) => g.nome), stima, true) }), largo = (q.r - q.l) / gruppi.length, bw = Math.min(62, largo * 0.55), cx = (i) => q.l + largo * (i + 0.5);
    return (
        <Figura nome={titolo} nota={`Le barre indicano la proporzione di partecipanti con l’evento, le linee verticali l’intervallo di confidenza al 95% (Wilson).${notaP(segnati, test)}`}>
            {gruppi.map((g, i) => { const c = cx(i), y = q.y((g.eventi / g.n) * 100), [a, b] = g.ic.map((x) => q.y(x * 100)); return <g key={g.nome}>{g.eventi > 0 && <rect x={c - bw / 2} y={y} width={bw} height={q.b - y} fill={GRIGI[(i % (GRIGI.length - 1)) + 1]} stroke={NERO} strokeWidth={LINEA} />}<path d={`M${c} ${a}V${b}M${c - 6} ${a}h12M${c - 6} ${b}h12`} {...segno} /></g>; })}
            {segnati.map((c) => <Parentesi key={`${c.a}-${c.b}`} a={cx(c.a) + 3} b={cx(c.b) - 3} y={q.t - 11 - c.k * 18} p={c.p} />)}
            <AsseY q={q} s={sy} titolo="Proporzione (%)" />
            <AsseCategorie q={q} largo={largo} voci={gruppi.map((g, i) => ({ x: cx(i), nome: g.nome, n: g.n }))} />
        </Figura>
    );
};

// ---------------- diagramma di flusso (CONSORT, STROBE) ----------------
// su: [prima casella, seconda casella], lato: la casella degli esclusi, colonne: [[caselle di un braccio]]. Casella = [testo, n, motivi: [[testo, n]]]
export const DiagrammaFlusso = ({ nome, su, lato, colonne }) => {
    const LW = 482, vuoto = 18, k = colonne.length, cw = Math.min(190, (LW - 10 - (k - 1) * 14) / k), sw = 200;
    const righe = ([t, n, motivi = []], largo) => { const max = Math.floor((largo - 12) / 5.2); return [...aCapo(`${t} (n\u00a0=\u00a0${n})`, max), ...motivi.flatMap(([m, c]) => aCapo(`${m} (n\u00a0=\u00a0${c})`, max, 2))]; };
    const alta = (r) => r.length * RIGA + 11, cx = (i) => LW / 2 + (i - (k - 1) / 2) * (cw + 14);
    const Casella = ({ c, y, r, largo, h = alta(r) }) => <g><rect x={c - largo / 2} y={y} width={largo} height={h} fill="#fff" stroke={NERO} strokeWidth={LINEA} /><Righe x={c} y={y + (h - r.length * RIGA) / 2 + 9.3} testo={r} /></g>;
    const Freccia = ({ d, x, y, gira = 0 }) => <g><path d={d} {...segno} /><path d="M0 0l-3.4 -6.5h6.8z" transform={`translate(${x} ${y}) rotate(${gira})`} fill={NERO} /></g>;
    const centro = k === 1 ? LW / 2 - 60 : LW / 2, dx = k === 1 ? -60 : 0, a = righe(su[0], sw), e = righe(lato, 140), b = righe(su[1], sw), y1 = 4, fine1 = y1 + alta(a), ye = fine1 + 8, y2 = ye + alta(e) + 8, fine2 = y2 + alta(b), snodo = fine2 + vuoto / 2 + 2, y3 = snodo + vuoto;
    const col = colonne.map((c) => c.map((x) => righe(x, cw))), livelli = col[0].map((_, j) => Math.max(...col.map((c) => alta(c[j])))), su3 = livelli.map((_, j) => y3 + livelli.slice(0, j).reduce((s, h) => s + h + vuoto, 0)), h = su3[su3.length - 1] + livelli[livelli.length - 1] + 4, xe = LW - 144;
    return (
        <Figura nome={nome} w={LW} h={h} peso={400}>
            <Freccia d={`M${centro} ${fine1}V${y2 - 4}`} x={centro} y={y2} />
            <Freccia d={`M${centro} ${ye + alta(e) / 2}H${xe - 4}`} x={xe} y={ye + alta(e) / 2} gira={-90} />
            <Casella c={centro} y={y1} r={a} largo={sw} /><Casella c={xe + 70} y={ye} r={e} largo={140} /><Casella c={centro} y={y2} r={b} largo={sw} />
            <path d={`M${centro} ${fine2}V${snodo}${k > 1 ? `M${cx(0)} ${snodo}H${cx(k - 1)}` : ''}`} {...segno} />
            {col.map((c, i) => <g key={i}>{c.map((r, j) => <g key={j}><Freccia d={`M${cx(i) + dx} ${j ? su3[j - 1] + livelli[j - 1] : snodo}V${su3[j] - 4}`} x={cx(i) + dx} y={su3[j]} /><Casella c={cx(i) + dx} y={su3[j]} r={r} largo={cw} h={livelli[j]} /></g>)}</g>)}
        </Figura>
    );
};

// Le distribuzioni della statistica test sotto H₀ e H₁ (logic/campione.js, `distribuzioni`): α, β e potenza come aree
const perc = (v) => `${fmt(v * 100, Math.abs(v * 100 - Math.round(v * 100)) < 0.05 ? 0 : 1)}%`;
export const DistribuzioniTest = ({ stat, critico, code, alfa, potenza, punti, centri, n, perBraccio, pari = true, provvisoria }) => {
    const q = { l: 12, r: W - 12, t: 44, b: H - 42 }, lo = punti[0][0], hi = punti[punti.length - 1][0], alto = Math.max(...punti.flatMap((p) => [p[1], p[2]])), s = scala([lo, hi], 7), tacche = s.tacche.filter((v) => v >= lo && v <= hi);
    const x = (v) => q.l + ((v - lo) / (hi - lo)) * (q.r - q.l), y = (v) => q.b - (v / alto) * (q.b - q.t), c = (v) => v.toFixed(2);
    const valore = (v, j) => { const i = punti.findIndex((p) => p[0] >= v), b = punti[i], a = punti[i - 1] || b; return a === b ? b[j] : a[j] + ((v - a[0]) / (b[0] - a[0])) * (b[j] - a[j]); };
    const curva = (j) => `M${punti.map((p) => `${c(x(p[0]))} ${c(y(p[j]))}`).join('L')}`;
    const area = (j, da, a) => `M${c(x(da))} ${q.b}L${[[da, valore(da, j)], ...punti.filter((p) => p[0] > da && p[0] < a).map((p) => [p[0], p[j]]), [a, valore(a, j)]].map(([u, v]) => `${c(x(u))} ${c(y(v))}`).join('L')}L${c(x(a))} ${q.b}Z`;
    const H0 = ({ k }) => <text x={x(centri[k])} y={y(valore(centri[k], k + 1)) - 7} textAnchor="middle">H<tspan dy="2.5" fontSize="7">{k}</tspan></text>, beta = 1 - potenza, a = code === 2 ? 'α/2' : 'α', soglia = fmt(critico, 2);
    return (
        <Figura nome="Distribuzione della statistica test e potenza" nota={`Distribuzione della statistica ${stat} sotto l’ipotesi nulla (H₀, linea tratteggiata) e sotto l’ipotesi alternativa (H₁, linea continua), con ${n} partecipanti valutabili${perBraccio ? (pari ? ' per braccio' : ' per unità del rapporto di allocazione') : ''}. La linea verticale indica il valore critico (${stat} = ${soglia}). Aree: in nero l’errore di I tipo (α = ${perc(alfa)}${code === 2 ? ', a due code' : ''}), in grigio chiaro l’errore di II tipo (β = ${perc(beta)}), in grigio scuro la potenza (1 - β = ${perc(potenza)}).${provvisoria ? ' Stima provvisoria con valori convenzionali.' : ''}`}>
            <path d={area(2, lo, critico)} fill="#ececec" /><path d={area(2, critico, hi)} fill="#bebebe" /><path d={area(1, critico, hi)} fill={NERO} />{code === 2 && <path d={area(1, lo, -critico)} fill={NERO} />}
            <path d={curva(1)} {...segno} strokeDasharray="4 3" /><path d={curva(2)} {...segno} />
            <path d={`M${c(x(critico))} 20V${q.b}`} {...segno} strokeWidth="1" strokeDasharray="1.5 2.5" /><text x={x(critico)} y="14" textAnchor="middle">{stat} = {soglia}</text>
            <H0 k={0} /><H0 k={1} />
            <text x={Math.max(x(centri[1]), x(critico) + 22)} y={y(valore(centri[1], 2) * 0.42)} textAnchor="middle">1 - β</text>
            {beta >= 0.04 && <text x={x(critico) - 9} y={q.b - 7} textAnchor="middle">β</text>}
            {code === 2 && <text x={x(-critico) - 6} y={y(valore(-critico, 1)) - 5} textAnchor="end">{a}</text>}
            <text x={x(critico) + 4} y={y(valore(critico, 1)) - 4}>{a}</text>
            <path d={`M${q.l} ${q.b}H${q.r}`} {...segno} />{tacche.map((v) => <g key={v}><path d={`M${x(v)} ${q.b}v5`} {...segno} /><text x={x(v)} y={q.b + 16} textAnchor="middle">{numero(v, s.dec)}</text></g>)}
            <text x={(q.l + q.r) / 2} y={q.b + 34} textAnchor="middle">Statistica {stat}</text>
        </Figura>
    );
};

// La sequenza di assegnazione (logic/sequenza.js): in alto i blocchi nell'ordine di arruolamento, in basso i bracci che si riempiono.
// Sequenze lunghe vanno a capo su più righe di blocchi; oltre quattro righe restano solo i blocchi, senza le linee.
const TINTE = [NERO, '#fff', '#a8a8a8', '#dedede', '#6b6b6b', '#c4c4c4'], FILI = [NERO, '#a8a8a8', '#6b6b6b', '#c4c4c4', '#4a4a4a', '#8f8f8f'];
const aRighe = (blocchi, max) => blocchi.flatMap((b) => (b.length > max ? Array.from({ length: Math.ceil(b.length / max) }, (_, i) => b.slice(i * max, (i + 1) * max)) : [b])).reduce((l, b) => { const u = l[l.length - 1]; if (u && u.reduce((a, x) => a + x.length + 1, 0) + b.length <= max + 2) u.push(b); else l.push([b]); return l; }, []);
export const SequenzaAssegnazione = ({ bracci, strati, aBlocchi, cluster, esempio }) => {
    const LW = 482, cosa = cluster ? 'cluster' : 'partecipante', unita = cluster ? 'cluster' : 'partecipanti', tutte = strati.map((s) => aRighe(s.blocchi, 40)), quante = tutte.reduce((a, r) => a + r.length, 0), conFili = quante <= 4, righe = conFili ? tutte : strati.map((s) => aRighe(s.blocchi, 56));
    const passo = Math.min(conFili ? 15 : 8, ...righe.flat().map((r) => (LW - 12) / r.reduce((a, b) => a + b.length + 1, 0))), r = Math.min(4.2, passo * 0.34), totali = bracci.map((_, k) => strati.reduce((a, s) => a + s.blocchi.flat().filter((x) => x === k).length, 0)), vuoti = strati.some((s) => s.blocchi.flat().includes(-1));
    const Posto = ({ x, y, k }) => (k < 0 ? <path d={`M${x - r * 0.6} ${y}h${r * 1.2}`} stroke="#8f8f8f" strokeWidth="1" /> : <circle cx={x} cy={y} r={r} fill={TINTE[k % TINTE.length]} stroke={NERO} strokeWidth="1" />);
    const pezzi = []; let y = 2;
    strati.forEach((s, i) => {
        const conta = bracci.map((_, k) => s.blocchi.flat().filter((x) => x === k).length);
        if (s.nome) { y += 11; pezzi.push(<text key={`n${i}`} x="4" y={y} fontWeight="700">{s.nome}{!conFili && ` (${conta.join(' : ')})`}</text>); y += 5; }
        righe[i].forEach((riga, j) => {
            const larga = riga.reduce((a, b) => a + b.length + 1, 0) * passo, posti = [], su = y + r + 5; let x = conFili ? (LW - larga) / 2 + passo : 4 + passo;
            const capsule = riga.map((b, n) => { const x0 = x; b.forEach((k) => { posti.push({ x, k }); x += passo; }); const fine = x - passo; x += passo; return aBlocchi && <rect key={n} x={x0 - r - 3} y={su - r - 3.2} width={fine - x0 + 2 * r + 6} height={2 * r + 6.4} rx={r + 3.2} fill="#fff" stroke={NERO} strokeWidth="1" />; });
            if (!conFili) { pezzi.push(<g key={`${i}-${j}`}>{capsule}{posti.map((p, n) => <Posto key={n} x={p.x} y={su} k={p.k} />)}</g>); y = su + r + 7; return; }
            // i bracci sotto: ognuno largo quanto i suoi posti o il suo nome
            const n = bracci.map((_, k) => posti.filter((p) => p.k === k).length), nomi = bracci.map((b, k) => `${b.length > 26 ? `${b.slice(0, 25)}…` : b} (n\u00a0=\u00a0${n[k]})`), largo = n.map((v, k) => Math.max(v * passo, nomi[k].length * 5.3)), aria = Math.max(10, (Math.max(larga, largo.reduce((a, b) => a + b, 0) + 10 * (bracci.length - 1)) - largo.reduce((a, b) => a + b, 0)) / Math.max(1, bracci.length - 1));
            const tutto = largo.reduce((a, b) => a + b, 0) + aria * (bracci.length - 1), giu = su + (quante > 2 ? 72 : 118), inizio = largo.map((_, k) => (LW - tutto) / 2 + largo.slice(0, k).reduce((a, b) => a + b + aria, 0)), fatti = bracci.map(() => 0);
            const arrivi = posti.filter((p) => p.k >= 0).map((p) => { const xx = inizio[p.k] + (largo[p.k] - n[p.k] * passo) / 2 + passo / 2 + fatti[p.k]++ * passo; return { ...p, xx }; }), m = (su + giu) / 2;
            pezzi.push(<g key={`${i}-${j}`}>
                {[...arrivi].sort((a, b) => b.k - a.k).map((p, h) => <path key={h} d={`M${p.x.toFixed(1)} ${su}C${p.x.toFixed(1)} ${m} ${p.xx.toFixed(1)} ${m} ${p.xx.toFixed(1)} ${giu}`} fill="none" stroke={FILI[p.k % FILI.length]} strokeWidth="1" />)}
                {capsule}{posti.map((p, h) => <Posto key={h} x={p.x} y={su} k={p.k} />)}{arrivi.map((p, h) => <Posto key={h} x={p.xx} y={giu} k={p.k} />)}
                {nomi.map((t, k) => <text key={k} x={inizio[k] + largo[k] / 2} y={giu + r + 13} textAnchor="middle">{t}</text>)}
            </g>);
            y = giu + r + 24;
        });
    });
    if (!conFili) { let x = 8; y += 12; pezzi.push(<g key="legenda">{bracci.map((b, k) => { const t = `${b.length > 26 ? `${b.slice(0, 25)}…` : b} (n\u00a0=\u00a0${totali[k]})`, x0 = x; x += t.length * 5.3 + 26; return <g key={k}><circle cx={x0} cy={y - 3.5} r="3.6" fill={TINTE[k % TINTE.length]} stroke={NERO} strokeWidth="1" /><text x={x0 + 8} y={y}>{t}</text></g>; })}</g>); y += 6; }
    const nota = [`Ogni cerchio è un ${cosa}, nell’ordine di arruolamento${strati.length > 1 ? ' entro strato' : ''}${aBlocchi ? '; ogni riquadro è un blocco permutato' : ''}.`, conFili ? 'Le linee conducono al braccio di assegnazione.' : strati.some((s) => s.nome) && `Tra parentesi, accanto allo strato, i ${unita} per braccio.`, vuoti && 'Il trattino indica un posto della sequenza non utilizzato.', esempio && 'Esempio illustrativo con i parametri del protocollo: non è la sequenza dello studio.'].filter(Boolean).join(' ');
    return <Figura nome={esempio ? 'Schema della tecnica di assegnazione' : 'Sequenza di assegnazione'} w={LW} h={Math.ceil(y)} peso={400} nota={nota}>{pezzi}</Figura>;
};

// I percorsi dei partecipanti (logic/percorsi.js di University): una linea a testa, dall'arruolamento al braccio e poi di visita in visita
export const PercorsiPartecipanti = ({ visite, bracci, linee, ordine, cieco }) => {
    const LW = 482, X0 = 6, X1 = 92, XB = 208, XF = LW - 26, passo = Math.min(11, Math.max(2.6, 330 / linee.length)), r = Math.min(3.4, passo * 0.38), tratto = Math.min(LINEA, passo * 0.3), testa = 24, x = (i) => XB + (i * (XF - XB)) / (visite.length - 1);
    const quanti = bracci.map((_, k) => linee.filter((l) => l.k === k).length), su = quanti.map((_, k) => 6 + testa + quanti.slice(0, k).reduce((a, n) => a + n * passo + testa + 6, 0)), fondo = su[su.length - 1] + quanti[quanti.length - 1] * passo + 6;
    const stretto = passo * 0.62, inizio = (6 + testa + fondo - 6) / 2 - (linee.length * stretto) / 2, fatti = bracci.map(() => 0), c = (v) => v.toFixed(1), m = (X1 + XB) / 2, finiti = bracci.flatMap((b, k) => (linee.some((l) => l.k === k && l.esito === 'finito') ? [k] : []));
    const fili = linee.map((l, i) => { const a = inizio + (i + 0.5) * stretto, b = su[l.k] + (fatti[l.k]++ + 0.5) * passo, fine = l.ultima < 0 ? XB : l.esito === 'uscito' && l.ultima < visite.length - 1 ? (x(l.ultima) + x(l.ultima + 1)) / 2 : x(l.ultima); return { ...l, b, fine, d: `M${X0} ${c(a)}H${X1}C${m} ${c(a)} ${m} ${c(b)} ${XB} ${c(b)}H${c(fine)}` }; });
    const TONI = ['nero', 'bianco', 'grigio medio', 'grigio chiaro', 'grigio scuro', 'grigio'], esce = linee.some((l) => l.esito === 'uscito'), corso = linee.some((l) => l.esito === 'corso');
    const nota = ['Ogni linea è un partecipante, dall’arruolamento alle visite.', finiti.length && `Il cerchio all’ultima visita indica chi ha completato lo studio${finiti.length > 1 ? ` (${finiti.map((k) => `${TONI[k % TONI.length]}: ${bracci[k]}`).join('; ')})` : ''}.`, esce && 'Il cerchio grigio che interrompe la linea indica il drop-out, dopo l’ultima visita rilevata.', corso && 'Le linee senza cerchio sono partecipanti ancora in studio, fino all’ultima visita rilevata.', !ordine && (cieco ? 'Lo studio è in cieco: i bracci non sono distinti.' : 'Le linee sono raccolte per braccio: l’ordine di arruolamento rivelerebbe la sequenza di assegnazione.')].filter(Boolean).join(' ');
    return (
        <Figura nome="Percorso dei partecipanti" w={LW} h={Math.ceil(fondo + 34)} peso={400} nota={nota}>
            {visite.map((_, i) => <path key={i} d={`M${c(x(i))} ${su[0] - 4}V${c(fondo)}`} stroke="#d4d4d4" strokeWidth="1" />)}
            {[...fili].sort((a, b) => b.k - a.k).map((l, i) => <path key={i} d={l.d} fill="none" stroke={FILI[l.k % FILI.length]} strokeWidth={tratto} />)}
            {fili.map((l, i) => (l.esito === 'finito' ? <circle key={i} cx={x(visite.length - 1)} cy={l.b} r={r} fill={TINTE[l.k % TINTE.length]} stroke={NERO} strokeWidth={Math.min(1, r * 0.4)} /> : l.esito === 'uscito' ? <circle key={i} cx={l.fine} cy={l.b} r={Math.max(1.9, r * 0.85)} fill="#fff" stroke="#8f8f8f" strokeWidth="1" /> : null))}
            {bracci.map((b, k) => b && <text key={k} x={LW - 6} y={su[k] - 9} textAnchor="end" fontWeight="700">{b.length > 40 ? `${b.slice(0, 39)}…` : b} (n&nbsp;=&nbsp;{quanti[k]})</text>)}
            <text x={X0} y={fondo + 14}>Arruolamento</text>
            {visite.map((v, i) => <Righe key={i} x={i === visite.length - 1 ? LW - 6 : x(i)} y={fondo + 14} testo={aCapo(v, Math.max(6, Math.floor((XF - XB) / (visite.length - 1) / 5.4)), 2)} ancora={i === visite.length - 1 ? 'end' : 'middle'} />)}
        </Figura>
    );
};
