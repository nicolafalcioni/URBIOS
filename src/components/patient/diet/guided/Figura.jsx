import React, { useId, useState } from 'react';

// Le figure del libro delle formule, come in una pubblicazione: bianco e nero, un solo spessore per linee, bordi, tacche e barre di errore,
// una sola misura per tutti i numeri e le scritte, riquadro chiuso, riempimenti diversi invece dei colori.
// g.tipo: 'barre' (gruppi affiancati), 'righe' (barre orizzontali), 'linee', 'istogramma'. I valori con errore sono coppie [media, scarto].
const S = 2.5;
const num = (x) => (Math.round(x * 100) / 100).toLocaleString('it-IT', { useGrouping: false }).replace('-', '−');
const passo = (ampiezza, n) => { const g = ampiezza / n, p = 10 ** Math.floor(Math.log10(g)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= g - 1e-9); };
const tacche = (a, b, n) => { const p = passo(b - a, n), l = []; for (let x = Math.ceil(a / p - 1e-9) * p; x <= b + 1e-9; x += p) l.push(Math.round(x * 1e6) / 1e6 || 0); return l; };
// i bordi dell'asse cadono su una tacca
const scala = (min, max, n) => { const p = passo(max - min || 1, n); return [Math.floor(min / p + 1e-9) * p, Math.ceil(max / p - 1e-9) * p]; };
const TRAME = {
    vuoto: null,
    righe: <path d="M-2,2 L2,-2 M0,9 L9,0 M7,11 L11,7" />,
    punti: <><circle cx="2.4" cy="2.4" r="1.5" fill="#000" stroke="none" /><circle cx="6.9" cy="6.9" r="1.5" fill="#000" stroke="none" /></>,
    rete: <path d="M0,4.5 H9 M4.5,0 V9" />,
};
const Trame = ({ id }) => <defs>{Object.entries(TRAME).map(([k, x]) => <pattern key={k} id={`${id}-${k}`} width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#fff" stroke="none" /><g strokeWidth="1.6">{x}</g></pattern>)}</defs>;
// una barra con la sua barra di errore: l'alone bianco stacca la linea dalla trama, il bordo passa sopra all'alone
const Barra = ({ x, y, w, h, trama, id, errore }) => {
    const lati = { x, y, width: w, height: h };
    return <>{w > 0 && h > 0 && <rect {...lati} fill={`url(#${id}-${trama})`} />}{errore && <path d={errore} stroke="#fff" strokeWidth={S + 4} />}{errore && w > 0 && h > 0 && <rect {...lati} />}{errore && <path d={errore} />}</>;
};
const inPiedi = (x, a, b) => `M${x},${a} V${b} M${x - 6},${a} H${x + 6} M${x - 6},${b} H${x + 6}`, distesa = (y, a, b) => `M${a},${y} H${b} M${a},${y - 6} V${y + 6} M${b},${y - 6} V${y + 6}`;
const Segno = ({ tipo, x, y }) => (tipo === 'quadro' ? <rect x={x - 5} y={y - 5} width="10" height="10" fill="#fff" /> : <circle cx={x} cy={y} r="5" fill={tipo === 'pieno' ? '#000' : '#fff'} />);
// la larghezza vera di una scritta, nel carattere del libro
let tela; const lungo = (testo, T) => { tela ||= document.createElement('canvas').getContext('2d'); tela.font = `${T}px 'Latin Modern Roman', 'STIX Two Text', 'Times New Roman', Times, serif`; return tela.measureText(testo).width; };
const piuLungo = (l, T) => Math.max(...l.map((x) => lungo(x, T)));
// va a capo sugli spazi e dopo «-» e «/»
const righeDi = (testo, max, T) => (testo.match(/[^ /-]*[ /-]?/g) || []).filter(Boolean).reduce((l, p) => { if (l.length && lungo((l.at(-1) + p).trim(), T) <= max) l[l.length - 1] += p; else l.push(p); return l; }, []).map((x) => x.trim());
const Scritta = ({ x, y, righe, T, anchor = 'middle' }) => <text x={x} y={y} textAnchor={anchor}>{righe.map((r, i) => <tspan key={r + i} x={x} dy={i ? T * 1.15 : 0}>{r}</tspan>)}</text>;

const Legenda = ({ voci, id, x0, W, T }) => {
    let x = x0, y = T;
    return voci.map((v) => {
        const largo = 34 + lungo(v.nome, T) + 22; if (x > x0 && x + largo - 22 > W) { x = x0; y += T * 1.6; }
        const qui = x, r = y; x += largo;
        return (
            <g key={v.nome}>
                {v.trama ? <rect x={qui + S / 2} y={r - T * 0.8} width="26" height={T * 0.85} fill={`url(#${id}-${v.trama})`} /> : <><path d={`M${qui},${r - T * 0.35} h28`} strokeDasharray={v.tratto} />{v.segno && <Segno tipo={v.segno} x={qui + 14} y={r - T * 0.35} />}</>}
                <text x={qui + 34} y={r}>{v.nome}</text>
            </g>
        );
    });
};
const altezzaLegenda = (voci, x0, W, T) => { let x = x0, n = 1; voci.forEach((v) => { const l = 34 + lungo(v.nome, T) + 22; if (x > x0 && x + l - 22 > W) { x = x0; n += 1; } x += l; }); return n * T * 1.6 + 6; };

// il riquadro con gli assi; `corpo(X, Y)` disegna i dati con le due scale
const Assi = ({ W, H, T, id, g, voci, sotto, sinistra, x, y, corpo }) => {
    const su = voci.length ? altezzaLegenda(voci, sinistra, W, T) : S, giu = H - sotto, dx = W - S / 2 - (x.bordo || 0);
    const X = (k) => sinistra + ((k - x.min) / (x.max - x.min)) * (dx - sinistra), Y = (k) => giu - ((k - y.min) / (y.max - y.min)) * (giu - su);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={g.descrizione} fontSize={T} fill="none" stroke="#000" strokeWidth={S}>
            <Trame id={id} />
            <Legenda voci={voci} id={id} x0={sinistra} W={W} T={T} />
            {corpo(X, Y, su, giu, dx)}
            <rect x={sinistra} y={su} width={dx - sinistra} height={giu - su} />
            {(y.tacche || []).map((k) => <g key={k}><path d={`M${sinistra},${Y(k)} h-7`} /><text x={sinistra - 11} y={Y(k) + T * 0.34} textAnchor="end">{num(k)}</text></g>)}
            {(x.tacche || []).map((k) => <g key={k}><path d={`M${X(k)},${giu} v7`} /><text x={X(k)} y={giu + 9 + T} textAnchor="middle">{num(k)}</text></g>)}
            {g.asseY && <text transform={`translate(${T * 0.9},${(su + giu) / 2}) rotate(-90)`} textAnchor="middle">{g.asseY}</text>}
            {g.asseX && <text x={(sinistra + dx) / 2} y={H - 5} textAnchor="middle">{g.asseX}</text>}
        </svg>
    );
};

const Barre = ({ g, W, T, id }) => {
    const n = g.gruppi.length, stretto = W < 500, max = Math.max(...g.gruppi.flatMap(([, v]) => v.map(([m, e = 0]) => m + e))), [, top] = scala(0, max * 1.04, 5), sinistra = T * 1.5 + lungo(num(top), T) + 16;
    const passoX = (W - sinistra) / n, nomi = g.gruppi.map(([k]) => righeDi(k, passoX - 6, T)), righe = Math.max(...nomi.map((l) => l.length)), k = g.serie.length,
        dritte = piuLungo(nomi.flat(), T) <= passoX - 2, // se non ci stanno affiancati, i nomi si scrivono in verticale
        larga = Math.min(46, (passoX * 0.74) / k);
    const sotto = dritte ? righe * T * 1.15 + 16 : piuLungo(g.gruppi.map(([x]) => x), T) + 18;
    return <Assi {...{ W, T, id, g, sinistra, sotto }} H={(stretto ? 280 : 340) + sotto} voci={g.serie.map(([nome, trama]) => ({ nome, trama }))} x={{ min: 0, max: n }} y={{ min: 0, max: top, tacche: tacche(0, top, 5) }} corpo={(X, Y, su, giu) => g.gruppi.map(([nome, valori], i) => (
        <g key={nome + i}>
            {valori.map(([m, e], j) => { const x = X(i + 0.5) + (j - k / 2) * larga; return <g key={g.serie[j][0]}><Barra x={x} y={Y(m)} w={larga} h={giu - Y(m)} id={id} trama={g.serie[j][1]} errore={e > 0 && inPiedi(x + larga / 2, Y(m + e), Y(Math.max(0, m - e)))} /></g>; })}
            <path d={`M${X(i + 0.5)},${giu} v7`} />{dritte ? <Scritta x={X(i + 0.5)} y={giu + 9 + T} righe={nomi[i]} T={T} /> : <text transform={`translate(${X(i + 0.5) + T * 0.34},${giu + 13}) rotate(-90)`} textAnchor="end">{nome}</text>}
        </g>
    ))} />;
};
const Righe = ({ g, W, T, id }) => {
    const stretto = W < 500, uno = piuLungo(g.righe.map(([k]) => k), T), limite = uno <= W * 0.4 ? uno + 1 : W * 0.3, nomi = g.righe.map(([k]) => righeDi(k, limite, T)), sinistra = piuLungo(nomi.flat(), T) + 14, n = g.righe.length, alta = T * (1.15 * Math.max(...nomi.map((l) => l.length)) + (n > 15 ? 0.35 : 0.65)), h = Math.min(18, T * 1.05);
    const [a, b] = g.scala || scala(Math.min(0, ...g.righe.map(([, m, e = 0]) => m - e)), Math.max(0, ...g.righe.map(([, m, e = 0]) => m + e)), 5), su = g.voci.length ? altezzaLegenda(g.voci, sinistra, W, T) : S;
    return <Assi {...{ W, T, id, g, sinistra }} H={su + n * alta + T * 2.9 + 12} sotto={T * 2.9 + 12} voci={g.voci} x={{ min: a, max: b, bordo: T, tacche: tacche(a, b, stretto ? 4 : 6) }} y={{ min: n, max: 0 }} corpo={(X, Y, alto, giu) => (
        <>
            {g.righe.map(([nome, m, e, trama], i) => <g key={nome}><Barra x={Math.min(X(0), X(m))} y={Y(i + 0.5) - h / 2} w={Math.abs(X(m) - X(0))} h={h} id={id} trama={trama} errore={e > 0 && distesa(Y(i + 0.5), X(m - e), X(m + e))} /><path d={`M${sinistra},${Y(i + 0.5)} h-7`} /><Scritta x={sinistra - 11} y={Y(i + 0.5) + T * 0.34 - ((nomi[i].length - 1) * T * 1.15) / 2} righe={nomi[i]} T={T} anchor="end" /></g>)}
            {a < 0 && <path d={`M${X(0)},${alto} V${giu}`} />}
            {g.soglia > 0 && <path d={`M${X(g.soglia)},${alto} V${giu}`} strokeDasharray="9 6" />}
        </>
    )} />;
};
const Linee = ({ g, W, T, id }) => {
    const stretto = W < 500, punti = g.serie.flatMap((s) => s.punti), [a, b] = g.scalaY || scala(Math.min(...punti.map((p) => p[1] - (p[2] || 0))), Math.max(...punti.map((p) => p[1] + (p[2] || 0))), 5), ty = tacche(a, b, 5), sinistra = T * 1.5 + piuLungo(ty.map(num), T) + 16;
    const [x0, x1] = g.scalaX;
    return <Assi {...{ W, T, id, g, sinistra }} H={stretto ? 330 : 390} sotto={T * 2.9 + 12} voci={g.serie} x={{ min: x0, max: x1, bordo: T, tacche: g.taccheX }} y={{ min: a, max: b, tacche: ty }} corpo={(X, Y) => g.serie.map((s) => (
        <g key={s.nome}>
            {!s.sciolti && <path d={`M${s.punti.map((p) => `${X(p[0])},${Y(p[1])}`).join('L')}`} strokeDasharray={s.tratto} strokeLinejoin="round" />}
            {s.punti.map((p) => p[2] > 0 && <path key={p[0]} d={inPiedi(X(p[0]), Y(p[1] + p[2]), Y(p[1] - p[2]))} />)}
            {s.segno && s.punti.filter((p) => p[3] !== 0).map((p) => <Segno key={p[0]} tipo={s.segno} x={X(p[0])} y={Y(p[1])} />)}
        </g>
    ))} />;
};
const Istogramma = ({ g, W, T, id }) => {
    const top = scala(0, Math.max(...g.classi.map((c) => c[2]), ...g.curva.map((p) => p[1])) * 1.05, 5)[1], sinistra = T * 1.5 + lungo(num(top), T) + 16, [x0, x1] = [g.classi[0][0], g.classi.at(-1)[1]];
    return <Assi {...{ W, T, id, g, sinistra }} H={W < 500 ? 330 : 390} sotto={T * 2.9 + 12} voci={g.voci} x={{ min: x0, max: x1, bordo: T, tacche: g.taccheX }} y={{ min: 0, max: top, tacche: tacche(0, top, 5) }} corpo={(X, Y, su, giu) => (
        <>
            {g.classi.map(([a, b, q, trama]) => q > 0 && <rect key={a} x={X(a)} y={Y(q)} width={X(b) - X(a)} height={giu - Y(q)} fill={`url(#${id}-${trama})`} />)}
            <path d={`M${g.curva.map((p) => `${X(p[0])},${Y(p[1])}`).join('L')}`} strokeLinejoin="round" />
            {g.limiti.map((k) => <path key={k} d={`M${X(k)},${su} V${giu}`} strokeDasharray="9 6" />)}
        </>
    )} />;
};
const TIPI = { barre: Barre, righe: Righe, linee: Linee, istogramma: Istogramma };
// disegnata alla larghezza vera della colonna: sul telefono i numeri restano leggibili
export const Figura = ({ g }) => {
    const id = useId().replace(/\W/g, ''), [stretto] = useState(() => window.innerWidth <= 760), Tipo = TIPI[g.tipo];
    return <Tipo g={g} id={id} W={stretto ? 343 : 700} T={stretto ? 13 : 16} />;
};
