import React, { useEffect, useRef, useState } from 'react';
import { GROUPS, STATUS, richFoods } from './drvEngine';
import { foodValues } from '../../../../ai/foodMatcher';
import { aggiungiAlPiano, grammiPerColmare } from '../logic/colmaNutriente';

// Vista «Nutrienti»: tutto in una schermata. Energia e macro (il segno deve stare nel verde), vitamine e minerali
// (una colonnina ciascuno, la linea è il 100% del riferimento) e cosa migliorare. Toccando una colonnina si legge il dettaglio.
// Un dato mancante nel database non diventa una carenza: colonnina bianca (dato incompleto) o vuota (nessun dato).

const fmt = (x, d = 0) => (Number.isFinite(x) ? x.toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: d }) : 'n.d.');
const val = (x) => fmt(x, x < 10 ? 1 : 0);
const foodName = (s) => s.split(',')[0];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1); // «vitamina C», non «vitamina c»
const TOP = 200; // le colonnine si fermano al doppio del riferimento, il numero sopra dice il valore vero
const COLOR = { ok: 'var(--nu-g)', mid: 'var(--nu-y)', low: 'var(--nu-r)', high: 'var(--nu-r)', partial: '#fff' };
const SYMBOL = { calcium: 'Ca', phosphorus: 'P', magnesium: 'Mg', potassium: 'K', sodium: 'Na', iron: 'Fe', zinc: 'Zn', copper: 'Cu', manganese: 'Mn', selenium: 'Se', iodine: 'I' };
const shortOf = (def) => def.label.match(/\((B\d+)\)/)?.[1] || def.label.replace('Vitamina ', '');

// Una riga per macro: fascia verde = dove deve stare, segno nero = dove sta il piano
const Track = ({ label, value, note, at, zone, ok }) => (
    <li>
        <span>{label}</span>
        <div className="nu-track" role="img" aria-label={`${label}: ${value}${note ? `, ${note}` : ''}`}>
            {zone && <i style={{ left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }}></i>}
            <b style={{ left: `${Math.min(1, Math.max(0, at)) * 100}%` }}></b>
        </div>
        <span className={ok ? '' : 'is-off'}>{value}<small>{note}</small></span>
    </li>
);

const Macros = ({ m, fiber }) => {
    const inside = (r, e) => !r || (e >= r[0] - 1 && e <= r[1] + 1);
    const share = (label, x) => <Track label={label} value={`${fmt(x.g)} g`} note={x.range ? `${fmt(x.e)}%, indicato ${x.range[0]}-${x.range[1]}%` : `${fmt(x.e)}%`} at={x.e / 80} zone={x.range && x.range.map((v) => v / 80)} ok={inside(x.range, x.e)} />;
    return (
        <section className="nu-card is-macro">
            <h3>Energia e macro</h3>
            <ul className="nu-tracks">
                <Track label="Energia" value={`${fmt(m.kcal)} kcal`} note={m.kcalTarget ? `obiettivo ${fmt(m.kcalTarget)}` : ''} at={m.kcalTarget ? m.kcal / m.kcalTarget / 2 : 0} zone={m.kcalTarget && [0.46, 0.54]} ok={!m.kcalTarget || Math.abs(m.kcal / m.kcalTarget - 1) <= 0.08} />
                {share('Carboidrati', m.c)}
                {m.p.perKg && m.p.ref
                    ? <Track label="Proteine" value={`${fmt(m.p.g)} g`} note={`${fmt(m.p.perKg, 2)} g/kg, minimo ${fmt(m.p.ref, 2)}`} at={m.p.perKg / 3} zone={[m.p.ref / 3, 1]} ok={m.p.perKg >= m.p.ref} />
                    : share('Proteine', { ...m.p, range: null })}
                {share('Grassi', m.f)}
                {fiber?.target && <Track label="Fibre" value={`${fmt(fiber.value)} g`} note={fiber.status === 'partial' ? 'dato incompleto' : `almeno ${fmt(fiber.target)} g`} at={fiber.pct / TOP} zone={[100 / TOP, 1]} ok={!['low', 'mid'].includes(fiber.status)} />}
            </ul>
        </section>
    );
};

const Columns = ({ title, list, on, onPick }) => (
    <section className="nu-card is-cols">
        <h3>{title}<small>la linea è il fabbisogno del giorno</small></h3>
        <div className="nu-cols">
            {list.map((n) => {
                const none = n.status === 'nodata';
                const limit = n.def.limitOnly;
                return (
                    <button key={n.def.drv} type="button" aria-pressed={on === n.def.drv} onClick={() => onPick(n.def.drv)} title={n.def.label} aria-label={`${n.def.label}: ${none ? 'nessun dato' : `${fmt(n.pct)}%${limit ? ' del massimo' : ''}, ${STATUS[n.status].label}`}`}>
                        <em className={['low', 'high'].includes(n.status) ? 'is-off' : n.status === 'partial' ? 'is-none' : ''}>{none || !n.pct ? '' : <>{fmt(n.pct)}<u>%</u></>}</em>
                        <span className="nu-col">{!none && n.pct > 0 && <i style={{ height: `${(Math.min(n.pct, TOP) / TOP) * 100}%`, background: COLOR[n.status] }}></i>}</span>
                        <small className={none ? 'is-none' : ''}><span className="nu-long">{shortOf(n.def)}{limit ? ' max' : ''}</span><span className="nu-short">{SYMBOL[n.def.key] || shortOf(n.def)}</span></small>
                    </button>
                );
            })}
        </div>
    </section>
);

const amounts = (n) => (n.def.limitOnly ? `${val(n.value)} ${n.def.unit}, massimo ${val(n.limit)}` : `${n.status === 'partial' ? 'almeno ' : ''}${val(n.value)}${n.target ? ` di ${val(n.target)}` : ''} ${n.def.unit}`);
const needsMore = (n) => ['low', 'mid'].includes(n.status);

// Un alimento che ne ha tanto: i grammi li calcola URBIOS, resta da dire in quale pasto. Tutto dentro lo stesso riquadro.
const Aggiungi = ({ n, scelta, giorni, onMetti, onBack }) => {
    const pasti = [...new Set(giorni.flatMap((d) => d.meals.map((m) => m.title)))];
    const calc = grammiPerColmare({ n, per100: scelta.value, kcal100: foodValues(scelta.food).kcal });
    const [g, setG] = useState(calc?.g || 50);
    const grammi = Math.min(1000, parseFloat(String(g).replace(',', '.')) || 0);
    const dopo = n.target ? Math.round(((n.value + (grammi * scelta.value) / 100) / n.target) * 100) : 0;
    const troppo = n.ul > 0 && n.value + (grammi * scelta.value) / 100 > n.ul;
    return (
        <section className="nu-card is-detail" aria-live="polite">
            <h3>{scelta.name}<button type="button" onClick={onBack}>Indietro</button></h3>
            <div className="nu-scroll">
                <div className="nu-dose">
                    <label><input inputMode="decimal" value={g} aria-label="Grammi da aggiungere" onChange={(e) => setG(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} /> g</label>
                    <span>{lower(n.def.label)} dal {fmt(n.pct)} al <b>{fmt(dopo)}%</b><small>+{fmt((grammi * foodValues(scelta.food).kcal) / 100)} kcal</small></span>
                </div>
                {troppo ? <p className="is-off">Così superi il limite massimo di {val(n.ul)} {n.def.unit}.</p>
                    : calc && !calc.basta && <p className="nu-sub">{calc.motivo === 'porzione' ? 'Mi fermo a una porzione normale: per il resto aggiungi un altro alimento.' : 'Mi fermo prima del limite massimo.'}</p>}
                <p className="nu-sub">In quale pasto{giorni.length > 1 ? ` dei ${giorni.length} giorni` : ` di ${giorni[0]?.title || 'questo giorno'}`}?</p>
                <div className="nu-pasti">{pasti.map((p) => <button key={p} type="button" disabled={!(grammi > 0) || troppo} onClick={() => onMetti(p, grammi)}><i className="ph ph-plus"></i>{p}</button>)}</div>
            </div>
        </section>
    );
};

const Detail = ({ n, foodDB, onBack, onAggiungi }) => {
    const rich = needsMore(n) ? richFoods(n.def, foodDB) : [];
    return (
        <section className="nu-card is-detail" aria-live="polite">
            <h3>{n.def.label}<button type="button" onClick={onBack}>Torna all’elenco</button></h3>
            <div className="nu-scroll">
                {n.status === 'nodata'
                    ? <p>Il database alimenti non ha abbastanza dati su questo nutriente. Nessun giudizio, per non segnalare una carenza che non esiste.</p>
                    : <p className="nu-main"><i style={{ background: COLOR[n.status] }}></i>{amounts(n)}<small>{STATUS[n.status].label}</small></p>}
                {n.status === 'partial' && <p>Solo il {Math.round(n.knownShare * 100)}% del piano ha questo dato: il valore vero è più alto.</p>}
                {n.status === 'high' && n.def.limitOnly && <p>Meglio ridurre il sale e i prodotti conservati o trasformati.</p>}
                {rich.length > 0 && <><p className="nu-sub">Alimenti che ne hanno di più, per 100 g</p><ul className="nu-foods">{rich.map((r) => <li key={r.name}><span>{r.name}</span><b>{val(r.value)} {n.def.unit}</b>{onAggiungi && <button type="button" aria-label={`Aggiungi ${r.name} al piano`} onClick={() => onAggiungi(r)}><i className="ph ph-plus"></i>Aggiungi</button>}</li>)}</ul></>}
                {(n.target || n.ul) && <p className="nu-sub">{[n.basis && `Riferimento ${n.basis}: ${val(n.target)} ${n.def.unit}`, n.ar && `fabbisogno medio ${val(n.ar)}`, n.ul && `limite massimo ${val(n.ul)}`].filter(Boolean).join(', ')}.</p>}
            </div>
        </section>
    );
};

const ToFix = ({ list, foodDB, onPick }) => (
    <section className="nu-card is-detail">
        <h3>{list.length ? 'Da sistemare' : 'Tutto a posto'}<small>{list.length ? 'tocca per aggiungere un alimento' : ''}</small></h3>
        <div className="nu-scroll">
            {!list.length && <p>Nessuna carenza né eccesso tra i nutrienti che si possono valutare.</p>}
            <ul className="nu-fix">
                {list.map((n) => (
                    <li key={n.def.drv}>
                        <button type="button" onClick={() => onPick(n.def.drv)}>
                            <i style={{ background: COLOR[n.status] }}></i><b>{n.def.label}</b><span>{amounts(n)}</span>
                            <small>{needsMore(n) ? [...new Set(richFoods(n.def, foodDB, 6).map((r) => foodName(r.name)))].slice(0, 4).join(', ') : n.def.limitOnly ? 'Meno sale e prodotti trasformati' : `Sopra il limite massimo di ${val(n.ul)} ${n.def.unit}`}</small>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    </section>
);

export const NutrientsPanel = ({ a, foodDB, giorni = [], dietDays, setDietDays }) => {
    const [pick, setPick] = useState(null);
    const [scelta, setScelta] = useState(null); // alimento da mettere nel piano
    const [fatto, setFatto] = useState(null); // { testo, prima } per tornare indietro
    const seen = a.nutrients.find((n) => n.def.drv === pick);
    const tavola = useRef(null);
    // schermi bassi: la pagina scorre, il riquadro toccato si porta in vista da solo
    useEffect(() => { if (pick) tavola.current?.querySelector('.is-detail')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [pick, scelta]);
    const toggle = (k) => { setScelta(null); setPick(k === pick ? null : k); };
    const metti = (pasto, g) => {
        setFatto({ testo: `${fmt(g)} g di ${lower(foodName(scelta.name))} a ${pasto}`, prima: dietDays });
        setDietDays(aggiungiAlPiano(dietDays, { dayIds: giorni.map((d) => d.id), pasto, food: scelta.food, g }));
        setScelta(null);
    };
    const shown = new Set(a.nutrients.filter((n) => n.def.group !== 'Macro').map((n) => n.status));
    return (
        <div className="nu-wrap">
            <style>{css}</style>
            <div className="nu-board" ref={tavola}>
                <Macros m={a.macros} fiber={a.nutrients.find((n) => n.def.key === 'total_fiber')} />
                {GROUPS.map((g) => <Columns key={g} title={g} list={a.nutrients.filter((n) => n.def.group === g)} on={pick} onPick={toggle} />)}
                {seen && scelta ? <Aggiungi key={scelta.name} n={seen} scelta={scelta} giorni={giorni} onMetti={metti} onBack={() => setScelta(null)} />
                    : seen ? <Detail n={seen} foodDB={foodDB} onBack={() => setPick(null)} onAggiungi={setDietDays ? setScelta : undefined} /> : <ToFix list={a.problems} foodDB={foodDB} onPick={setPick} />}
            </div>
            {fatto && <p className="nu-fatto" role="status"><i className="ph ph-check"></i>Aggiunti {fatto.testo}.<button type="button" onClick={() => { setDietDays(fatto.prima); setFatto(null); }}>Annulla</button></p>}
            <p className="nu-legend">
                {[['ok', 'basta'], ['mid', 'quasi'], ['low', 'troppo poco o troppo'], ['partial', 'dato incompleto'], ['nodata', 'senza colonna: nessun dato']].filter(([s]) => shown.has(s) || (s === 'low' && shown.has('high'))).map(([s, l]) => <span key={s} className={`is-${s}`}>{s !== 'nodata' && <i style={{ background: COLOR[s] }}></i>}{l}</span>)}
            </p>
        </div>
    );
};

const css = `
.nu-wrap { --nu-y: #FFE14A; --nu-g: #1F8A5B; --nu-r: #C2413A; flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; color: var(--ink); }
.nu-board { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.75fr); grid-template-rows: repeat(2, minmax(0, 1fr)); grid-template-areas: 'macro vit' 'fix min'; gap: 10px; }
.nu-card { min-width: 0; min-height: 0; overflow: hidden; display: flex; flex-direction: column; padding: 13px 16px 12px; background: #fff; border: 1px solid var(--line); border-radius: 16px; }
.nu-card.is-macro { grid-area: macro; } .nu-card.is-detail { grid-area: fix; } .nu-card.is-cols { grid-area: vit; } .nu-card.is-cols + .is-cols { grid-area: min; }
.nu-card h3 { flex: none; display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 14px; font-weight: 500; line-height: 1.25; } .nu-card h3 small { font-size: 12px; font-weight: 400; color: var(--muted); }
.nu-card h3 button { flex: none; padding: 4px 0; margin: -4px 0; background: none; border: 0; font-size: 12.5px; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.nu-card .is-off { color: var(--nu-r); }

.nu-tracks { flex: 1; min-height: 0; list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; justify-content: space-evenly; }
.nu-tracks li { display: grid; grid-template-columns: 78px minmax(0, 1fr) 148px; align-items: center; gap: 12px; font-size: 13px; line-height: 1.2; } .nu-tracks small { display: block; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
.nu-track { position: relative; height: 10px; border: 1.5px solid var(--ink); border-radius: 5px; background: #fff; } .nu-track i { position: absolute; top: 0; bottom: 0; background: var(--nu-g); } .nu-track b { position: absolute; top: -6px; bottom: -6px; width: 4px; margin-left: -2px; border-radius: 2px; background: var(--ink); box-sizing: content-box; border: 1.5px solid #fff; }

.nu-cols { flex: 1; min-height: 0; display: flex; margin-top: 8px; }
.nu-cols button { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; padding: 3px 0; border: 0; border-radius: 9px; background: none; color: var(--ink); cursor: pointer; } .nu-cols button:hover, .nu-cols button[aria-pressed='true'] { background: var(--soft); } .nu-cols button:focus-visible, .nu-fix button:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
.nu-cols em { flex: none; height: 17px; font-style: normal; font-size: 12.5px; line-height: 17px; font-variant-numeric: tabular-nums; } .nu-cols u { text-decoration: none; font-size: 10px; margin-left: 1px; }
.nu-col { position: relative; flex: 1; min-height: 0; width: 100%; margin: 3px 0 0; border-bottom: 1.5px solid var(--ink); } .nu-col i { position: absolute; left: 50%; bottom: 0; width: min(26px, 62%); transform: translateX(-50%); border: 1.5px solid var(--ink); border-bottom: 0; border-radius: 5px 5px 0 0; } .nu-col::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 1.5px; margin-top: -.75px; background: var(--ink); }
.nu-cols button > small { flex: none; max-width: 100%; padding-top: 5px; font-size: 12px; line-height: 1.2; white-space: nowrap; } 
.nu-cols .is-none { color: var(--muted); } .nu-short { display: none; }

.nu-scroll { flex: 1; min-height: 0; overflow-y: auto; margin-top: 6px; font-size: 13px; line-height: 1.45; } .nu-scroll > p + p { margin-top: 6px; } .nu-sub { font-size: 12px; color: var(--muted); }
.nu-fix, .nu-foods { list-style: none; margin: 0; padding: 0; }
.nu-fix button { width: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 0 8px; align-items: center; padding: 7px 0; background: none; border: 0; border-bottom: 1px solid var(--line); text-align: left; color: var(--ink); cursor: pointer; } .nu-fix li:last-child button { border-bottom: 0; } .nu-fix b { font-size: 13.5px; font-weight: 500; } .nu-fix span { font-size: 13px; } .nu-fix small { grid-column: 2 / -1; font-size: 12px; line-height: 1.3; color: var(--muted); }
.nu-fix i, .nu-main i, .nu-legend i { flex: none; width: 10px; height: 10px; border: 1px solid var(--ink); border-radius: 50%; }
.nu-main { display: flex; align-items: center; gap: 8px; font-size: 16px; } .nu-main small { margin-left: auto; font-size: 12.5px; color: var(--muted); }
.nu-foods li { display: flex; justify-content: space-between; gap: 12px; padding: 2px 0; } .nu-foods li { align-items: center; } .nu-foods li span { flex: 1; min-width: 0; } .nu-foods b { flex: none; font-weight: 500; }
.nu-foods button, .nu-pasti button { flex: none; display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: #fff; font-size: 12.5px; color: var(--ink); cursor: pointer; } .nu-foods button:hover, .nu-pasti button:hover { border-color: var(--ink); } .nu-pasti { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; } .nu-pasti button { min-height: 36px; font-size: 13.5px; } .nu-pasti button:disabled { opacity: .4; }
.nu-dose { display: flex; align-items: center; gap: 16px; margin-bottom: 6px; } .nu-dose input { width: 74px; height: 40px; padding: 0 10px; border: 1px solid var(--line); border-radius: 12px; font-size: 18px; font-weight: 600; text-align: right; color: var(--ink); } .nu-dose span { font-size: 14px; } .nu-dose small { display: block; font-size: 12px; color: var(--muted); }
.nu-fatto { flex: none; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 13.5px; } .nu-fatto i { color: var(--nu-g); } .nu-fatto button { min-height: 32px; padding: 0 6px; border: 0; background: none; font: inherit; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.nu-legend { flex: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 3px 16px; font-size: 12px; color: var(--muted); } .nu-legend span { display: flex; align-items: center; gap: 6px; }

@media (max-width: 1023px) { .nu-board { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); grid-template-areas: 'macro fix' 'vit vit' 'min min'; } .nu-tracks li { grid-template-columns: 72px minmax(0, 1fr) 138px; gap: 10px; } }
@media (max-width: 767px) {
    .nu-wrap { gap: 5px; } .nu-board { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1.08fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.08fr); grid-template-areas: 'macro' 'vit' 'min' 'fix'; gap: 6px; }
    .nu-card { padding: 8px 12px 7px; border-radius: 13px; } .nu-card h3 { font-size: 13px; } .nu-card h3 small { font-size: 11px; }
    .nu-tracks { margin-top: 2px; } .nu-tracks li { grid-template-columns: 70px minmax(0, 1fr) 62px; gap: 8px; font-size: 12.5px; } .nu-tracks li > span:last-child { text-align: right; white-space: nowrap; } .nu-tracks small { display: none; } .nu-track { height: 8px; } .nu-track b { top: -5px; bottom: -5px; }
    .nu-cols { margin: 3px -6px 0; } .nu-cols em { font-size: 11px; height: 14px; line-height: 14px; } .nu-cols u { display: none; } .nu-cols button { padding: 1px 0; } .nu-cols button > small { padding-top: 3px; font-size: 11.5px; } .nu-long { display: none; } .nu-short { display: inline; }
    .nu-scroll { margin-top: 2px; font-size: 12.5px; } .nu-fix button { padding: 4px 0; } .nu-fix b, .nu-fix span { font-size: 12.5px; } .nu-fix small { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .nu-legend { font-size: 10.5px; gap: 2px 10px; } .nu-legend .is-nodata { display: none; }
}
@media (max-height: 599px) { .nu-wrap { overflow-y: auto; } .nu-board { flex: none; grid-template-rows: none; grid-auto-rows: 200px; } .nu-card.is-detail { min-height: 200px; height: max-content; } }
`;
