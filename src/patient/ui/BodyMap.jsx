import React, { useId } from 'react';
import { zonaDi } from './corpo.js';

// Omino (davanti e dietro) con i muscoli colorati in base alle serie fatte. Si tocca un muscolo per leggerne il nome (`sel`, `onPick`: lo scrive chi lo usa).
// Colore: grigio = non lavorato → lime chiaro → lime pieno (10+ serie pesate in una settimana, 40 in un mese).
const lerp = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
export const heat = (v, full) => { if (!v) return '#BFC4D0'; const t = Math.min(1, v / full), c = lerp([236, 250, 176], [150, 200, 0], t); return `rgb(${c[0]},${c[1]},${c[2]})`; };

import DATA from './bodyData.js';

const BASE = '#E3E6EC', HAIR = '#C3C8D2', LINE = '#CDD1DA';
// `colore` e `scuro`: la stessa figura piccola su fondo nero (riquadri di Home e Scheda), senza tocco
// `sets`: le serie per sottomuscolo. I pezzi che ne contengono più d'uno (petto, spalle, trapezio) sfumano dall'uno all'altro.
// Testa, mani, piedi e ginocchia restano grigi: niente li allena.
export const Figure = ({ fig, sets, full, sel, onPick, label, colore, scuro }) => {
    const id = useId(), tinta = (n) => (colore ? colore(sets[n]) : heat(sets[n], full)), sfumi = [];
    const pezzi = fig.parts.flatMap((p, i) => p.d.map((d, j) => {
        const z = zonaDi(fig, p, j), key = i + '-' + j;
        if (!z) return { d, key, fill: scuro ? (p.slug === 'hair' ? '#44464E' : '#2A2C31') : p.slug === 'hair' ? HAIR : BASE };
        const t = z.voci.map(tinta), uno = t.every((x) => x === t[0]);
        if (!uno) sfumi.push({ id: id + key, x: z.asse === 'x', t });
        return { d, key, k: z.k, fill: uno ? t[0] : `url(#${id + key})` };
    }));
    return (
        <svg viewBox={fig.vb} className="pt-body-s" role="img" aria-label={label}>
            {sfumi.length > 0 && <defs>{sfumi.map((s) => <linearGradient key={s.id} id={s.id} x1="0" y1="0" x2={s.x ? 1 : 0} y2={s.x ? 0 : 1}>{s.t.map((c, i) => <stop key={i} offset={(i + .5) / s.t.length} stopColor={c} />)}</linearGradient>)}</defs>}
            <path d={fig.outline} fill={scuro ? '#2A2C31' : BASE} />
            {/* sotto ogni muscolo un bordo invisibile: si prendono col dito anche quelli stretti */}
            {onPick && pezzi.filter((p) => p.k).map((p) => <path key={'t' + p.key} d={p.d} fill="none" stroke="transparent" strokeWidth="44" pointerEvents="stroke" onClick={(e) => { e.stopPropagation(); onPick(p.k); }} />)}
            {pezzi.map((p) => (!p.k ? <path key={p.key} d={p.d} fill={p.fill} />
                : <path key={p.key} d={p.d} fill={p.fill} stroke={scuro ? '#17181B' : '#fff'} strokeWidth="2" strokeLinejoin="round" className={'pt-mu' + (sel === p.k ? ' is-sel' : '')} onClick={onPick ? (e) => { e.stopPropagation(); onPick(p.k); } : undefined} />))}
            <path d={fig.outline} fill="none" stroke={scuro ? '#3A3C43' : LINE} strokeWidth="2" />
        </svg>
    );
};

// le due figure a filo del corpo (mani e piedi, più il bordo): stessa misura, e lo spazio attorno lo decide solo il foglio di stile
const A_FILO = { mf: '47 94 634 1259', mb: '767 95 634 1259', ff: '-2 -2 645 1437', fb: '820 -2 645 1437' }, corpo = (k) => ({ ...DATA[k], vb: A_FILO[k] });
export const BodyMap = ({ sets, full, sel, onPick, donna }) => (
    <div className="ana-corpo" onClick={() => onPick(null)}>
        <Figure fig={corpo(donna ? 'ff' : 'mf')} sets={sets} full={full} sel={sel} onPick={onPick} label="Davanti" />
        <Figure fig={corpo(donna ? 'fb' : 'mb')} sets={sets} full={full} sel={sel} onPick={onPick} label="Dietro" />
    </div>
);
