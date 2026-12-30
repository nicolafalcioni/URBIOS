import React, { useId, useState } from 'react';

// I disegni degli indici: forme piatte con lo stesso contorno sottile (.ix-ink). Niente sfumature, ombre, tratteggi o finto 3D.
// Tre colori con un significato fisso: --ix-y giallo = quanto ce n'è, --ix-g verde = bene, --ix-r rosso = male.
// Nessun calcolo nutrizionale qui: i valori arrivano da indices.js. Le scritte .ix-lab spariscono dove non c'è posto.

const Y = 'var(--ix-y)';
const G = 'var(--ix-g)';
const R = 'var(--ix-r)';
const INK = 'var(--ink)';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const num = (x, d = 0) => (Number.isFinite(x) ? (Math.abs(x) < 0.5 / 10 ** d ? 0 : x).toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: d }) : 'n.d.');
const shortName = (s) => s.split(',')[0].replace(/ (di|d'|con|tipo) .*$/i, '');
export const Svg = ({ box, label, children }) => <svg viewBox={box} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">{children}</svg>;

// Glicemia: una collina per pasto, alta quanto il suo carico glicemico
export const Hills = ({ meals }) => {
    const n = meals.length;
    const top = Math.max(1, ...meals.map((m) => m.value));
    const y = (x) => meals.reduce((s, m, i) => s + m.value * Math.exp(-(((x * n - i - 0.5) / 0.25) ** 2) / 2), 0);
    const line = `M${Array.from({ length: 201 }, (_, i) => `${i * 5} ${(100 - clamp(y(i / 200) / top) * 97).toFixed(2)}`).join('L')}`;
    return (
        <div className="ix-hills" role="img" aria-label={meals.map((m) => `${m.name}: ${num(m.value)}`).join(', ')}>
            <div className="ix-hills-plot">
                <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d={`${line}L1000 100L0 100Z`} fill={Y} />
                    <path d={line} className="ix-ink" fill="none" />
                </svg>
                {meals.map((m, i) => <b key={m.name} style={{ left: `${((i + 0.5) / n) * 100}%`, bottom: `${clamp(m.value / top) * 97}%` }}>{num(m.value)}</b>)}
            </div>
            <div className="ix-hills-axis">{meals.map((m) => <small key={m.name}>{m.name}</small>)}</div>
        </div>
    );
};

// INQ: un petalo per nutriente, il cerchio sottile è il fabbisogno. Petalo verde = lo supera
// I petali più lunghi stanno in alto e scendono ai due lati, così il fiore è simmetrico
const petals = (list) => [...list].sort((a, b) => b.value - a.value).map((x, i) => ({ ...x, turn: (i % 2 ? -1 : 1) * Math.ceil(i / 2) }));
export const Flower = ({ list: raw, good }) => {
    const list = petals(raw);
    const [on, setOn] = useState(null);
    const len = (v) => 24 + (Math.min(v, 2.4) / 2.4) * 72;
    const w = Math.min(17, 170 / list.length);
    const seen = on === null ? null : list[on];
    return (
        <Svg box="6 0 188 158" label={`${good} nutrienti su ${list.length} sopra il fabbisogno`}>
            {list.map((x, i) => {
                const r = len(x.value);
                return (
                    <g key={x.name} transform={`rotate(${(x.turn / list.length) * 360} 100 100)`} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}>
                        <path className="ix-ink" d={`M100 88C${100 + w * 0.35} ${100 - r * 0.45} ${100 + w} ${100 - r * 0.62} ${100 + w * 0.72} ${100 - r * 0.88}Q100 ${100 - r * 1.08} ${100 - w * 0.72} ${100 - r * 0.88}C${100 - w} ${100 - r * 0.62} ${100 - w * 0.35} ${100 - r * 0.45} 100 88Z`} fill={x.value >= 1 ? G : '#fff'} />
                        <title>{`${x.name}: ${num(x.value, 1)}`}</title>
                    </g>
                );
            })}
            <circle cx="100" cy="100" r={len(1)} fill="none" stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />
            <circle cx="100" cy="100" r="21" fill={Y} className="ix-ink" />
            <text x="100" y="106.5" className="ix-t-c">{num(seen ? seen.value : good, seen ? 1 : 0)}</text>
        </Svg>
    );
};

const slice = (cx, cy, r, a, b) => {
    const p = (t) => `${(cx + r * Math.sin(t * 2 * Math.PI)).toFixed(2)} ${(cy - r * Math.cos(t * 2 * Math.PI)).toFixed(2)}`;
    return b - a > 0.9999 ? `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z` : `M${cx} ${cy}L${p(a)}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${p(b)}Z`;
};
// MAI: il piatto, diviso tra cibi mediterranei e altri
export const Plate = ({ med, other, nomi = ['mediterranei', 'altri'] }) => {
    const parts = [[nomi[0], 0, med, G, '#fff'], [nomi[1], med, med + other, Y, INK], ['misti', med + other, 1, '#fff', INK]].filter(([, a, b]) => b - a > 0.005);
    return (
        <Svg box="0 0 270 190" label={parts.map(([n, a, b]) => `${n} ${num((b - a) * 100)}%`).join(', ')}>
            <path className="ix-ink" fill="none" d="M17 24v34c0 9 5 13 11 13s11-4 11-13V24M28 24v142" />
            <path className="ix-ink" fill="#fff" d="M240 24c-11 12-15 38-13 66 0 4 2 6 6 6h7ZM240 24v142" />
            <circle cx="135" cy="95" r="88" fill="#fff" className="ix-ink" />
            {parts.map(([n, a, b, fill, ink]) => {
                const mid = (a + b) * Math.PI;
                const at = b - a > 0.9999 ? 0 : 41;
                return (
                    <g key={n}>
                        <path d={slice(135, 95, 68, a, b)} fill={fill} className="ix-ink" />
                        {b - a > 0.09 && <text x={135 + at * Math.sin(mid)} y={95 - at * Math.cos(mid) + 6} fill={ink} className="ix-t-in">{num((b - a) * 100)}%</text>}
                    </g>
                );
            })}
        </Svg>
    );
};

// Infiammazione: a sinistra chi la spegne, a destra chi la accende
export const Tug = ({ parts, rows = 9 }) => {
    const top = Math.max(0.01, ...parts.map((p) => Math.abs(p.value)));
    return (
        <div className="ix-tug">
            <p><span>spegne</span><span>accende</span></p>
            <ul>
                {parts.slice(0, rows).map((p) => (
                    <li key={p.name} className={p.value < 0 ? '' : 'is-hot'} title={`${p.name}: ${num(p.value, 2)}`}>
                        <span>{p.name}</span><i style={{ width: `${(Math.abs(p.value) / top) * 100}%` }}></i>
                    </li>
                ))}
            </ul>
        </div>
    );
};

// Aterogenico e trombogenico: uno strumento a tacche tra l'olio e il burro
export const Dial = ({ value, oil, butter, name }) => {
    const t = clamp((value - oil) / (butter - oil));
    const at = (k, r) => [80 - r * Math.cos(Math.PI * k), 80 - r * Math.sin(Math.PI * k)];
    return (
        <Svg box="4 8 152 104" label={`${name} ${num(value, 2)}: olio ${num(oil, 2)}, burro ${num(butter, 2)}`}>
            <path d="M14 80a66 66 0 0 1 132 0Z" fill="#fff" className="ix-ink" />
            {t > 0.01 && <path d={`M80 80L14 80A66 66 0 0 1 ${at(t, 66).map((v) => v.toFixed(2)).join(' ')}Z`} fill={Y} className="ix-ink" />}
            {Array.from({ length: 9 }, (_, i) => { const [a, b] = [at((i + 1) / 10, 66), at((i + 1) / 10, i === 4 ? 54 : 59)]; return <path key={i} d={`M${a.join(' ')}L${b.join(' ')}`} stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" />; })}
            <path d={`M80 80L${at(t, 61).map((v) => v.toFixed(2)).join(' ')}`} stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle cx="80" cy="80" r="7" fill={INK} />
            <text x="14" y="97" className="ix-t ix-lab" style={{ textAnchor: 'start' }}>olio</text><text x="146" y="97" className="ix-t ix-lab" style={{ textAnchor: 'end' }}>burro</text>
            <text x="80" y="106" className="ix-t-c">{num(value, 2)}</text>
        </Svg>
    );
};

// CSI: il cuore si riempie, il filo è il limite
export const Heart = ({ value, limit }) => {
    const id = useId().replace(/:/g, '');
    const y = (v) => 116 - clamp((v / limit) * 0.66) * 108;
    const d = 'M100 116C52 84 34 64 34 41 34 21 49 8 67 8c14 0 26 8 33 21C107 16 119 8 133 8c18 0 33 13 33 33 0 23-18 43-66 75Z';
    return (
        <Svg box="26 2 206 120" label={`${num(value)} su un limite di ${num(limit)}`}>
            <defs><clipPath id={id}><path d={d} /></clipPath></defs>
            <path d={d} fill="#fff" />
            <rect x="26" y={y(value)} width="150" height="130" fill={value > limit ? R : Y} clipPath={`url(#${id})`} />
            <path d={`M26 ${y(value)}H176`} className="ix-ink" clipPath={`url(#${id})`} />
            <path d={d} fill="none" className="ix-ink" />
            <path d={`M36 ${y(limit)}H180`} stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <text x="184" y={y(limit) + 4} className="ix-t ix-lab" style={{ textAnchor: 'start' }}>limite {num(limit)}</text>
        </Svg>
    );
};

// Omega: due gocce d'olio, area in proporzione ai grammi
export const Drops = ({ n6, n3 }) => {
    const k = 38 / Math.sqrt(Math.max(n6, n3, 0.001));
    const drop = (cx, g, fill, ink, label) => {
        const r = Math.max(5, Math.sqrt(g) * k);
        const cy = 92 - r;
        return (
            <g>
                <path className="ix-ink" d={`M${cx} ${cy - r * 1.75}C${cx + r * 0.25} ${cy - r * 1.1} ${cx + r} ${cy - r * 0.65} ${cx + r} ${cy}A${r} ${r} 0 0 1 ${cx - r} ${cy}C${cx - r} ${cy - r * 0.65} ${cx - r * 0.25} ${cy - r * 1.1} ${cx} ${cy - r * 1.75}Z`} fill={fill} />
                {r > 19 && <text x={cx} y={cy + 5} fill={ink} className="ix-t-in">{num(g, 1)} g</text>}
                <text x={cx} y="110" className="ix-t ix-lab">{label}{r > 19 ? '' : ` ${num(g, 1)} g`}</text>
            </g>
        );
    };
    return <Svg box="0 -16 200 130" label={`Omega-6 ${num(n6, 1)} g, omega-3 ${num(n3, 1)} g`}>{drop(54, n6, Y, INK, 'omega-6')}{drop(146, n3, G, '#fff', 'omega-3')}</Svg>;
};

// Tre icone che mancano nel set
const OWN = {
    pod: 'M4 5c0 9 5 15 16 15 1-4-1-7-5-8-1-5-5-8-11-7ZM8.5 9h.01M11.5 12.5h.01M15.5 16h.01',
    onion: 'M12 3c0 4-8 5-8 11 0 4 3.5 6 8 6s8-2 8-6c0-6-8-7-8-11ZM12 8c-3 4-3 8 0 12M12 8c3 4 3 8 0 12',
    tomato: 'M12 8c-5-2-9 1-9 6 0 4 3.5 6.5 9 6.5s9-2.5 9-6.5c0-5-4-8-9-6ZM12 8V3.5M12 8 8 5.5M12 8l4-2.5',
};
export const FoodIcon = ({ name }) => (OWN[name]
    ? <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={OWN[name]} /></svg>
    : <i className={`ph ph-${name}`} aria-hidden="true"></i>);
// Famiglie nutraceutiche: in evidenza quelle presenti
export const Families = ({ all }) => (
    <div className="ix-famgrid">
        {all.map((f) => (
            <span key={f.label} className={f.foods.length ? 'on' : ''} title={`${f.label}: ${f.foods.length ? f.foods.join('; ') : 'manca'}`}><em><FoodIcon name={f.icon} /></em><small>{f.short}</small></span>
        ))}
    </div>
);

// PRAL: la bilancia, con gli alimenti nei piatti in proporzione
export const Balance = ({ value, acid, base, foods }) => {
    const rad = (clamp(value / 60, -1, 1) * 13 * Math.PI) / 180;
    const big = Math.max(...foods.map((f) => Math.abs(f.value)), 1);
    const end = (side) => [130 + side * 82 * Math.cos(rad), 30 + side * 82 * Math.sin(rad)];
    const pan = (side) => {
        const [x, y] = end(side);
        const mine = foods.filter((f) => f.value * side > 0).slice(0, 4).map((f) => ({ ...f, r: 5 + 12 * Math.sqrt(Math.abs(f.value) / big) }));
        const wide = mine.reduce((s, f) => s + f.r * 2, 0);
        const k = Math.min(1, 78 / (wide || 1));
        let at = x - (wide * k) / 2;
        return (
            <g>
                <path d={`M${x - 44} ${y + 58}L${x} ${y}L${x + 44} ${y + 58}`} fill="none" stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" />
                {mine.map((f) => { const r = f.r * k; at += r * 2; return <circle key={f.name} cx={at - r} cy={y + 57 - r} r={r - 0.6} fill={side > 0 ? Y : G} className="ix-ink"><title>{`${f.name}: ${num(f.value, 1)}`}</title></circle>; })}
                <path d={`M${x - 48} ${y + 58}h96c-5 14-23 21-48 21s-43-7-48-21Z`} fill="#fff" className="ix-ink" />
                <text x={x} y={y + 72} className="ix-t ix-lab" style={{ fill: INK }}>{side > 0 ? `acidi ${num(acid)}` : `basi ${num(base)}`}</text>
            </g>
        );
    };
    return (
        <Svg box="-4 14 268 126" label={`Basi ${num(base)}, acidi ${num(acid)}`}>
            <path d="M130 30v102M104 134h52" className="ix-ink" fill={INK} />
            <path d={`M${end(-1).join(' ')}L${end(1).join(' ')}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="130" cy="30" r="6" fill={Y} className="ix-ink" />
            {pan(-1)}{pan(1)}
        </Svg>
    );
};

// ORAC: un disco per alimento, area in proporzione. Si accostano partendo dal più grande
export const Discs = ({ parts }) => {
    const k = 46 / Math.sqrt(parts[0]?.value || 1);
    const set = [];
    parts.forEach((p) => {
        const r = Math.max(6, Math.sqrt(p.value) * k);
        for (let s = 0; s < 4000; s += 1) {
            const a = s * 0.2;
            const [x, y] = [Math.cos(a) * s * 0.09, Math.sin(a) * s * 0.035];
            if (set.every((c) => Math.hypot(c.x - x, c.y - y) >= c.r + r + 1.5)) { set.push({ ...p, x, y, r }); break; }
        }
    });
    // Il nome sta dentro al disco; se non ci entra va sopra o sotto, solo dove non copre altri dischi
    set.forEach((c) => {
        const word = shortName(c.name).split(' ')[0];
        c.in = [shortName(c.name), word].find((t) => t.length * 5.4 < c.r * 2 - 4);
        const y = c.y < 0 ? c.y - c.r - 5 : c.y + c.r + 12;
        const half = word.length * 2.9;
        if (!c.in && set.every((o) => o === c || Math.hypot(Math.max(0, Math.abs(o.x - c.x) - half), o.y - (y - 4)) > o.r + 5)) c.out = [word, y];
    });
    const [x0, x1, y0, y1] = [Math.min(...set.map((c) => c.x - c.r)), Math.max(...set.map((c) => c.x + c.r)), Math.min(...set.map((c) => Math.min(c.y - c.r, c.out ? c.out[1] - 9 : 0))), Math.max(...set.map((c) => Math.max(c.y + c.r, c.out ? c.out[1] + 3 : 0)))];
    return (
        <Svg box={`${x0 - 3} ${y0 - 3} ${x1 - x0 + 6} ${y1 - y0 + 6}`} label={parts.map((p) => `${p.name}: ${num(p.value)}`).join(', ')}>
            {set.map((c) => {
                const [name, y] = c.in ? [c.in, c.y + 3.6] : c.out || [];
                return <g key={c.name}><circle cx={c.x} cy={c.y} r={c.r} fill={Y} className="ix-ink" />{name && <text x={c.x} y={y} className="ix-t" style={{ fill: INK, fontSize: 10.5 }}>{name}</text>}<title>{`${c.name}: ${num(c.value)}`}</title></g>;
            })}
        </Svg>
    );
};
