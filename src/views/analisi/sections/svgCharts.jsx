import React, { useLayoutEffect, useRef, useState } from 'react';

// Grafici in SVG puro: nitidi a qualsiasi dimensione, identici a video e in stampa, senza canvas da ridimensionare.

const fmt = (v, d = 1) => (Number.isFinite(v) ? (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: d }) : '');
export { fmt };

// Dà ai grafici la larghezza vera del riquadro: un punto del disegno = un pixel, così le scritte hanno sempre la stessa grandezza
export const AMisura = ({ children }) => {
    const ref = useRef(null);
    const [w, setW] = useState(0);
    useLayoutEffect(() => {
        const misura = () => setW(Math.floor(ref.current?.clientWidth || 0));
        misura();
        const ro = new ResizeObserver(misura);
        ro.observe(ref.current);
        return () => ro.disconnect();
    }, []);
    return <div ref={ref} className="min-w-0">{w > 0 && children(w)}</div>;
};

// Ciambella: parti [{ value, color, label }], testo al centro
export const Donut = ({ parts, center, sub, size = 150, thick = 20, subK = 0.07 }) => {
    const tot = parts.reduce((a, p) => a + p.value, 0) || 1;
    const R = size / 2 - 2;
    const r = R - thick / 2;
    const C = 2 * Math.PI * r;
    let acc = 0;
    return (
        <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size, display: 'block', margin: '0 auto' }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f1f3" strokeWidth={thick} />
            {parts.map((p, i) => {
                const len = (p.value / tot) * C;
                const el = (
                    <circle
                        key={i}
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        fill="none"
                        stroke={p.color}
                        strokeWidth={thick}
                        strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
                        strokeDashoffset={-acc}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                        strokeLinecap="butt"
                    />
                );
                acc += len;
                return el;
            })}
            <text x={size / 2} y={size / 2 + (sub ? -2 : 6)} textAnchor="middle" style={{ font: `800 ${size * 0.17}px Inter, system-ui, sans-serif`, fill: '#18181b' }}>
                {center}
            </text>
            {sub && (
                <text x={size / 2} y={size / 2 + size * 0.12} textAnchor="middle" style={{ font: `600 ${size * subK}px Inter, system-ui, sans-serif`, fill: '#63636b', letterSpacing: '.06em' }}>
                    {sub}
                </text>
            )}
        </svg>
    );
};

// Barra a fasce con il valore del paziente. bands: [{ label, max, color }] (la prima parte da `min`); px: grandezza dei nomi
export const BandGauge = ({ value, bands, min = 0, max, unit = '', digits = 1, label, height = 64, W = 320, px = 9, sotto = false }) => {
    const top = px * 2 + 8;
    const barH = 12;
    const hi = max ?? bands[bands.length - 1].max;
    const x = (v) => 6 + ((Math.max(min, Math.min(hi, v)) - min) / (hi - min)) * (W - 12);
    const band = bands.find((b) => value <= b.max) || bands[bands.length - 1];
    const vx = x(value);
    const txt = `${digits === 2 && Number.isFinite(value) ? value.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : fmt(value, digits)}${unit}`;
    const bw = Math.max(34, txt.length * px * 0.73 + 14);
    const bx = Math.max(6, Math.min(W - 6 - bw, vx - bw / 2));
    // i nomi stanno al centro della loro fascia; se è più stretta del nome si spostano quel tanto che basta a non toccarsi
    const largo = bands.map((b) => b.label.length * px * (sotto ? 0.56 : 0.5));
    const nomi = bands.map((b, i) => (x(i ? bands[i - 1].max : min) + x(b.max)) / 2 - largo[i] / 2);
    nomi.forEach((v, i) => { nomi[i] = Math.max(v, i ? nomi[i - 1] + largo[i - 1] + 5 : 0); });
    for (let i = nomi.length - 1; i >= 0; i--) nomi[i] = Math.min(nomi[i], (i < nomi.length - 1 ? nomi[i + 1] - 5 : W) - largo[i]);
    // `sotto`: ogni nome resta sotto la sua fascia; quella del paziente ha la precedenza e chi la toccherebbe non si scrive
    const scritti = bands.map(() => true);
    if (sotto) {
        const posti = [];
        [band, ...bands.filter((b) => b !== band)].forEach((b) => {
            const i = bands.indexOf(b);
            const c = (x(i ? bands[i - 1].max : min) + x(b.max)) / 2;
            nomi[i] = Math.max(0, Math.min(W - largo[i], c - largo[i] / 2));
            scritti[i] = posti.every(([da, a]) => nomi[i] > a + 5 || nomi[i] + largo[i] < da - 5);
            if (scritti[i]) posti.push([nomi[i], nomi[i] + largo[i]]);
        });
    }
    return (
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`${label || ''} ${txt} ${band.label}`}>
            {bands.map((b, i) => {
                const x0 = x(i ? bands[i - 1].max : min);
                const x1 = x(b.max);
                const on = b === band;
                return (
                    <g key={b.label}>
                        <rect x={x0 + (i ? 1 : 0)} y={top} width={Math.max(0, x1 - x0 - (i ? 1 : 0))} height={barH} rx={i === 0 || i === bands.length - 1 ? 6 : 0} fill={b.color} opacity={on ? 1 : 0.45} />
                        {scritti[i] && <text x={nomi[i] + largo[i] / 2} y={top + barH + px + 5} textAnchor="middle" style={{ font: `${on ? 700 : 500} ${px}px Inter, system-ui, sans-serif`, fill: on ? '#18181b' : '#71717a' }}>
                            {b.label}
                        </text>}
                    </g>
                );
            })}
            <line x1={vx} x2={vx} y1={top - 4} y2={top + barH + 3} stroke="#18181b" strokeWidth="2.2" strokeLinecap="round" />
            <rect x={bx} y={1} width={bw} height={px * 2 + 1} rx={px + 0.5} fill="#18181b" />
            <path d={`M${vx - 4} ${top - 6.5} L${vx} ${top - 2} L${vx + 4} ${top - 6.5} Z`} fill="#18181b" />
            <text x={bx + bw / 2} y={px * 1.4 + 1.7} textAnchor="middle" style={{ font: `700 ${px + 2}px Inter, system-ui, sans-serif`, fill: '#fff' }}>
                {txt}
            </text>
        </svg>
    );
};

// Barre orizzontali con il valore in fondo. rows: [{ label, value, value2?, color? }] (value2 = secondo lato, es. sinistro)
export const HBars = ({ rows, unit = '', color = '#0ea5e9', color2 = '#94a3b8', legend, rowH = 22, px = 10.5, W = 320 }) => {
    const L = Math.round(px * 8.2);
    const max = Math.max(...rows.map((r) => Math.max(r.value || 0, r.value2 || 0)), 1);
    const pair = rows.some((r) => r.value2 > 0);
    const R = Math.round(px * (pair ? 7.6 : 5.2)); // con destra e sinistra i numeri sono due
    const H = rows.length * rowH + (legend && pair ? 18 : 2);
    const bw = (v) => ((v || 0) / max) * (W - L - R);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
            {rows.map((r, i) => {
                const y = i * rowH;
                const th = pair ? 7 : 11;
                const val = pair && r.value2 > 0 ? `${fmt(r.value)} · ${fmt(r.value2)}` : fmt(r.value);
                return (
                    <g key={r.label}>
                        <text x={L - 8} y={y + rowH / 2 + px / 3} textAnchor="end" style={{ font: `500 ${px}px Inter, system-ui, sans-serif`, fill: '#3f3f46' }}>
                            {r.label}
                        </text>
                        <rect x={L} y={y + rowH / 2 - (pair ? th + 0.5 : th / 2)} width={W - L - R} height={pair ? th * 2 + 1 : th} rx={th / 2} fill="#f1f1f3" />
                        <rect x={L} y={y + rowH / 2 - (pair ? th + 0.5 : th / 2)} width={bw(r.value)} height={th} rx={th / 2} fill={r.color || color} />
                        {pair && r.value2 > 0 && <rect x={L} y={y + rowH / 2 + 0.5} width={bw(r.value2)} height={th} rx={th / 2} fill={color2} />}
                        <text x={W - R + 6} y={y + rowH / 2 + px / 3} style={{ font: `700 ${px}px Inter, system-ui, sans-serif`, fill: '#18181b' }}>
                            {val}
                            <tspan style={{ fontWeight: 500, fill: '#71717a' }}> {unit}</tspan>
                        </text>
                    </g>
                );
            })}
            {legend && pair && (
                <g transform={`translate(${L}, ${H - 8})`}>
                    <rect width="8" height="8" y="-7" rx="2" fill={color} />
                    <text x="12" style={{ font: `500 ${px - 1.5}px Inter, sans-serif`, fill: '#63636b' }}>
                        {legend[0]}
                    </text>
                    <rect x="70" width="8" height="8" y="-7" rx="2" fill={color2} />
                    <text x="82" style={{ font: `500 ${px - 1.5}px Inter, sans-serif`, fill: '#63636b' }}>
                        {legend[1]}
                    </text>
                </g>
            )}
        </svg>
    );
};

// Andamento di una grandezza nel tempo: pts [{ date, v }], l'ultimo punto è evidenziato
export const MiniTrend = ({ pts, unit = '', color = '#4f46e5', height = 110, px = 8.5, W = 300 }) => {
    const P = { l: px * 4, r: 10, t: px + 9.5, b: px + 11.5 };
    const vals = pts.map((p) => p.v);
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    if (hi - lo < 1e-9) {
        lo -= 1;
        hi += 1;
    }
    const pad = (hi - lo) * 0.18;
    lo -= pad;
    hi += pad;
    const x = (i) => P.l + (pts.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (pts.length - 1));
    const y = (v) => P.t + ((hi - v) * (height - P.t - P.b)) / (hi - lo);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
    const area = `${line} L${x(pts.length - 1).toFixed(1)},${height - P.b} L${x(0).toFixed(1)},${height - P.b} Z`;
    const d = pts.length > 1 ? pts[pts.length - 1].v - pts[0].v : 0;
    const short = (dt) => new Date(dt).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
    return (
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }}>
            {[0, 0.5, 1].map((f) => {
                const v = lo + pad + (hi - lo - 2 * pad) * f;
                return (
                    <g key={f}>
                        <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e8e8eb" />
                        <text x={P.l - 5} y={y(v) + 3} textAnchor="end" style={{ font: `500 ${px}px Inter, sans-serif`, fill: '#71717a' }}>
                            {fmt(v)}
                        </text>
                    </g>
                );
            })}
            {/* tinta piatta e non sfumatura trasparente: Safari in PDF la renderebbe piena */}
            <path d={area} fill={color} fillOpacity="0.1" />
            <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            {pts.map((p, i) => (
                <circle key={i} cx={x(i)} cy={y(p.v)} r={i === pts.length - 1 ? 4.2 : 2.8} fill={i === pts.length - 1 ? color : '#fff'} stroke={color} strokeWidth="1.8" />
            ))}
            {pts.map((p, i) =>
                pts.length <= 6 || i === 0 || i === pts.length - 1 ? (
                    <text key={`t${i}`} x={i && i === pts.length - 1 ? W - 2 : x(i)} y={height - 6} textAnchor={i && i === pts.length - 1 ? 'end' : 'middle'} style={{ font: `500 ${px}px Inter, sans-serif`, fill: '#63636b' }}>
                        {short(p.date)}
                    </text>
                ) : null
            )}
            <text x={W - P.r} y={px + 1.5} textAnchor="end" style={{ font: `700 ${px + 1.5}px Inter, sans-serif`, fill: color }}>
                {fmt(pts[pts.length - 1].v)} {unit}
                {pts.length > 1 && <tspan style={{ fill: '#63636b', fontWeight: 600 }}>{`  (${d > 0 ? '+' : d < 0 ? '-' : '±'}${fmt(Math.abs(d))})`}</tspan>}
            </text>
        </svg>
    );
};
