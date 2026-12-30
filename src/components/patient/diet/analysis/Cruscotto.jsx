import React, { useEffect, useState } from 'react';
import { num as fmt } from './IndicesArt';

// Il cruscotto a riquadri degli indici, usato anche per l'aderenza: tutto in una schermata, un disegno per dato.
// Il tocco ingrandisce il disegno e spiega. tiles: [{ id, name, code, value, unit, verdict, tone, second, art, legend, wide, tall, about, items, itemsTitle, itemsUnit, digits, more, data, source }]

const Bars = ({ items, unit = '', digits = 0 }) => {
    const top = Math.max(...items.map((x) => Math.abs(x.value)));
    const mixed = items.some((x) => x.value < 0) && items.some((x) => x.value > 0);
    return (
        <ul className={`ix-bars ${mixed ? 'is-mixed' : ''}`}>
            {items.map((x) => (
                <li key={x.name}>
                    <span>{x.name}</span>
                    <b>{mixed && x.value > 0 ? '+' : ''}{fmt(x.value, digits)}{unit}</b>
                    <i style={{ width: `${(Math.abs(x.value) / top) * 100}%` }}></i>
                </li>
            ))}
        </ul>
    );
};

const Value = ({ x }) => (
    <span className="ix-val">
        {x.value && <b>{x.value}</b>}
        {(x.unit || x.verdict) && <small className={x.tone ? `is-${x.tone}` : ''}>{[x.unit, x.verdict].filter(Boolean).join(' ')}</small>}
    </span>
);
const Cell = ({ x }) => (
    <>
        <div className="ix-head">
            <span className="ix-name">{x.name}{x.code && <small>{x.code}</small>}</span>
            <Value x={x} />
            {x.second && <Value x={x.second} />}
        </div>
        <div className="ix-art">{x.art}</div>
        {x.legend && <div className="ix-legend">{x.legend.map(([c, l]) => <small key={c}><i className={`is-${c}`}></i>{l}</small>)}</div>}
    </>
);

export const Cruscotto = ({ tiles }) => {
    const [open, setOpen] = useState(null);
    useEffect(() => {
        if (!open) return undefined;
        const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(null); } };
        window.addEventListener('keydown', esc, true);
        return () => window.removeEventListener('keydown', esc, true);
    }, [open]);
    const x = tiles.find((t) => t.id === open);
    return (
        <div className="ix-wrap">
            <style>{css}</style>
            <div className={`ix-board ${x ? 'is-under' : ''}`} inert={x ? '' : undefined}>
                {tiles.map((t) => (
                    <div key={t.id} role="button" tabIndex={0} aria-label={`${t.name}: ${t.value} ${t.verdict || ''}. Apri la spiegazione`} className={`ix-cell is-${t.id} ${t.wide ? 'is-wide' : ''} ${t.tall ? 'is-tall' : ''}`} onClick={() => setOpen(t.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(t.id); } }}>
                        <Cell x={t} />
                    </div>
                ))}
            </div>
            {x && (
                <div className="ix-zoom" role="dialog" aria-label={x.name}>
                    <div className={`ix-cell is-${x.id}`}><Cell x={x} /></div>
                    <div className="ix-text">
                        <p className="ix-about">{x.about}</p>
                        {x.items?.length > 0 && <><p className="ix-from">{x.itemsTitle}</p><Bars items={x.items} unit={x.itemsUnit} digits={x.digits} /></>}
                        {x.more}
                        {x.data && <p>{x.data}</p>}
                        <p className="ix-src">{x.source}</p>
                    </div>
                    <button className="dg-ghost ix-close" autoFocus onClick={() => setOpen(null)} aria-label="Torna a tutti i disegni"><i className="ph ph-x"></i></button>
                </div>
            )}
        </div>
    );
};

const css = `
.ix-wrap { --ix-y: #FFE14A; --ix-g: #1F8A5B; --ix-r: #C2413A; position: relative; flex: 1; min-height: 0; display: flex; color: var(--ink); }
.ix-board { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); grid-auto-flow: dense; gap: 10px; }
.ix-board.is-under { visibility: hidden; }
.ix-cell { overflow: hidden; min-width: 0; min-height: 0; display: flex; flex-direction: column; padding: 13px 16px 12px; background: #fff; border: 1px solid var(--line); border-radius: 16px; cursor: pointer; text-align: left; transition: border-color .2s; }
.ix-cell.is-wide { grid-column: span 2; } .ix-cell.is-tall { grid-row: span 2; }
.ix-board .ix-cell:hover { border-color: var(--ink); } .ix-cell:focus-visible { outline: 2px solid var(--ink); outline-offset: 1px; }
.ix-head { flex: none; display: flex; align-items: flex-start; gap: 20px; position: relative; z-index: 1; pointer-events: none; }
.ix-name { flex: 1; min-width: 0; font-size: 14px; font-weight: 500; line-height: 1.25; } .ix-name small { display: block; font-size: 12px; font-weight: 400; color: var(--muted); }
.ix-val { flex: none; text-align: right; } .ix-val b { display: block; font-size: 21px; font-weight: 500; letter-spacing: -.03em; line-height: 1.05; white-space: nowrap; }
.ix-val small { display: block; margin-top: 2px; font-size: 12px; line-height: 1.25; color: var(--muted); white-space: nowrap; } .ix-val small.is-ok { color: var(--ix-g); } .ix-val small.is-off { color: var(--ix-r); }
.is-gi .ix-val b { font-size: 27px; }
.ix-art { flex: 1; min-width: 0; min-height: 0; display: flex; margin-top: 4px; } .ix-art > svg { display: block; width: 100%; height: 100%; }
.ix-ink { stroke: var(--ink); stroke-width: 1.5px; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.ix-art text { font-family: inherit; text-anchor: middle; } .ix-t { font-size: 11.5px; fill: var(--muted); } .ix-t-in { font-size: 14px; font-weight: 500; } .ix-t-c { font-size: 18px; font-weight: 500; letter-spacing: -.02em; fill: var(--ink); }
/* fiore e piatto salgono tra il nome e il valore: lì in mezzo è vuoto */
.ix-board .is-inq .ix-art { margin: -36px 0 -3px; } .ix-board .is-mai .ix-art { margin: -22px 0 2px; } .ix-board .is-orac .ix-art { margin-top: -4px; } .ix-board .is-fam .ix-art { margin-top: 2px; }
.ix-legend { flex: none; display: flex; justify-content: center; gap: 14px; } .ix-legend small { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted); } .ix-legend i { width: 9px; height: 9px; border-radius: 50%; border: 1px solid var(--ink); background: var(--ix-y); } .ix-legend i.is-g { background: var(--ix-g); }

.ix-hills { flex: 1; min-width: 0; display: flex; flex-direction: column; } .ix-hills-plot { position: relative; flex: 1; min-height: 0; margin: 16px -16px 0; } .ix-hills-plot svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.ix-hills-plot b { position: absolute; transform: translate(-50%, -5px); font-size: 15px; font-weight: 500; line-height: 1; } .ix-hills-axis { flex: none; display: flex; margin: 0 -16px; padding-top: 6px; border-top: 1.5px solid var(--ink); } .ix-hills-axis small { flex: 1 1 0; min-width: 0; padding: 0 4px; text-align: center; font-size: 12px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.ix-dials { flex: 1; min-width: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } .ix-dials figure { margin: 0; min-width: 0; min-height: 0; display: flex; flex-direction: column; } .ix-dials svg { flex: 1; min-height: 0; width: 100%; } .ix-dials figcaption { flex: none; text-align: center; font-size: 12px; }

.ix-famgrid { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); gap: 2px; } .ix-famgrid span { min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; color: #A9A8A3; }
.ix-famgrid em { flex: none; display: grid; place-items: center; width: 23px; height: 23px; border-radius: 50%; border: 1.5px solid transparent; font-size: 16px; font-style: normal; } .ix-famgrid small { font-size: 11px; line-height: 1.1; white-space: nowrap; color: var(--muted); } .ix-famgrid .on, .ix-famgrid .on small { color: var(--ink); } .ix-famgrid .on em { background: var(--ix-y); border-color: var(--ink); font-size: 14px; }

.ix-tug { flex: 1; min-width: 0; display: flex; flex-direction: column; } .ix-tug p { flex: none; display: grid; grid-template-columns: 1fr 1fr; font-size: 12px; color: var(--muted); } .ix-tug p span { padding: 0 9px; text-align: right; } .ix-tug p span + span { text-align: left; }
.ix-tug ul { position: relative; flex: 1; min-height: 0; list-style: none; margin: 6px 0 0; padding: 4px 0; display: flex; flex-direction: column; justify-content: space-evenly; } .ix-tug ul::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 1.5px; margin-left: -.75px; background: var(--ink); z-index: 1; }
.ix-tug li { display: grid; grid-template-columns: 1fr 1fr; align-items: center; } .ix-tug li span { grid-row: 1; grid-column: 2; padding: 0 9px; font-size: 12.5px; line-height: 1.15; } .ix-tug li i { grid-row: 1; grid-column: 1; justify-self: end; height: 17px; background: var(--ix-g); border: 1.5px solid var(--ink); border-right: 0; border-radius: 5px 0 0 5px; }
.ix-tug li.is-hot span { grid-column: 1; text-align: right; } .ix-tug li.is-hot i { grid-column: 2; justify-self: start; background: var(--ix-r); border: 1.5px solid var(--ink); border-left: 0; border-radius: 0 5px 5px 0; }

.ix-zoom { position: absolute; inset: 0; z-index: 2; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 28px; background: #fff; }
.ix-zoom .ix-cell { cursor: default; padding: 20px 24px; } .ix-zoom .ix-name { font-size: 20px; } .ix-zoom .ix-name small { font-size: 14px; } .ix-zoom .ix-val b { font-size: 34px; } .ix-zoom .ix-val small { font-size: 14px; } .ix-zoom .ix-ink { stroke-width: 2px; }
.ix-zoom .ix-art { margin-top: 12px; } .ix-zoom .ix-hills-plot, .ix-zoom .ix-hills-axis { margin-left: -24px; margin-right: -24px; } .ix-zoom .ix-hills-plot { margin-top: 26px; } .ix-zoom .ix-hills-plot b { font-size: 21px; } .ix-zoom :is(.ix-hills-axis small, .ix-tug li span, .ix-tug p, .ix-dials figcaption, .ix-legend small) { font-size: 14px; } .ix-zoom .ix-tug li i { height: 60%; min-height: 20px; }
.ix-zoom .ix-famgrid em { width: 54px; height: 54px; font-size: 32px; } .ix-zoom .ix-famgrid .on em { font-size: 28px; } .ix-zoom .ix-famgrid small { margin-top: 4px; font-size: 13.5px; }
.ix-text { min-height: 0; overflow-y: auto; padding: 6px 52px 12px 0; font-size: 14px; line-height: 1.5; } .ix-text > p + p { margin-top: 10px; } .ix-about { font-size: 16.5px; line-height: 1.45; }
.ix-close.ix-close { position: absolute; top: 0; right: 0; background: #fff; color: var(--ink); }
.ix-from { font-weight: 500; margin-top: 18px !important; }
.ix-bars { list-style: none; margin: 6px 0 14px; padding: 0; } .ix-bars li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 3px 12px; padding: 5px 0; font-size: 13.5px; } .ix-bars b { font-weight: 500; font-variant-numeric: tabular-nums; } .ix-bars i { grid-column: 1 / -1; height: 3px; border-radius: 2px; background: var(--ink); }
.ix-list { list-style: none; margin: 14px 0; padding: 0; } .ix-list li { display: flex; align-items: center; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: 14px; color: var(--muted); } .ix-list li.on { color: var(--ink); } .ix-list li > i, .ix-list li > svg { flex: none; font-size: 21px; } .ix-list span { flex: 1; min-width: 0; } .ix-list small { display: block; font-size: 12.5px; color: var(--muted); } .ix-list b { font-weight: 400; font-size: 13px; }
.ix-src { color: var(--muted); font-size: 12.5px; }
@media (min-width: 768px) and (max-width: 1023px) { .ix-board { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); } .ix-board .is-inq .ix-art, .ix-board .is-mai .ix-art { margin-top: -6px; } .ix-board .ix-dials { gap: 8px; } .ix-board .ix-famgrid { margin: 0 -10px; } .ix-board .ix-famgrid small { font-size: 10px; letter-spacing: -.02em; } }
@media (min-width: 768px) and (max-height: 599px) { .ix-board { overflow-y: auto; grid-template-rows: none; grid-auto-rows: 150px; } }
@media (max-width: 767px) {
    .ix-board { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 6px; }
    .ix-board .ix-cell { padding: 8px 10px 7px; border-radius: 13px; } .ix-board .ix-cell.is-tall { grid-row: auto; } .ix-board .is-orac { grid-column: span 2; }
    .ix-board .ix-cell .ix-art { margin: 2px 0 0; } .ix-board .ix-head { gap: 8px; } .ix-board .is-gi .ix-head { gap: 14px; } .ix-board .ix-name { font-size: 12.5px; } .ix-board .ix-val b, .ix-board .is-gi .ix-val b { font-size: 15px; } .ix-board .ix-val small { margin-top: 0; font-size: 11px; }
    .ix-board .ix-name small, .ix-board .ix-lab, .ix-board .ix-legend, .ix-board .ix-famgrid small, .ix-board .ix-dials figcaption, .ix-board .ix-tug li span, .ix-board .ix-tug p, .ix-board .ix-cell:not(.is-gi) .ix-val small { display: none; }
    .ix-board .ix-hills-plot { margin: 10px -10px 0; } .ix-board .ix-hills-axis { margin: 0 -10px; padding-top: 3px; } .ix-board .ix-hills-plot b { font-size: 12px; transform: translate(-50%, -3px); } .ix-board .ix-hills-axis small { font-size: 10px; }
    .ix-board .ix-famgrid { grid-template-columns: repeat(6, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); } .ix-board .ix-tug ul { margin: 0; padding: 0; justify-content: center; } .ix-board .ix-tug li i { height: 7px; border-width: 1px !important; border-radius: 0; margin-top: -1px; }
    .ix-zoom { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; } .ix-zoom .ix-cell { padding: 14px 16px; } .ix-zoom .ix-head { padding-right: 44px; gap: 14px; } .ix-zoom .ix-name { font-size: 17px; } .ix-zoom .ix-val b { font-size: 25px; } .ix-zoom .ix-val small { font-size: 12.5px; } .ix-zoom .ix-hills-plot, .ix-zoom .ix-hills-axis { margin-left: -16px; margin-right: -16px; } .ix-zoom .ix-hills-axis small { font-size: 11.5px; } .ix-zoom .ix-tug li i { min-height: 12px; } .ix-zoom .ix-tug li span { font-size: 12.5px; }
    .ix-zoom .ix-famgrid em { width: 38px; height: 38px; font-size: 25px; } .ix-zoom .ix-famgrid .on em { font-size: 21px; } .ix-zoom .ix-famgrid small { margin-top: 1px; font-size: 11.5px; } .ix-text { padding: 0 4px 10px; } .ix-close.ix-close { top: 8px; right: 8px; }
}
@media (max-width: 767px) and (max-height: 599px) { .ix-board.ix-board { overflow-y: auto; grid-template-rows: none; grid-auto-rows: 100px; } }
`;
