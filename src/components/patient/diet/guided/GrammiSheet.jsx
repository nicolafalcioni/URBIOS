import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { sistemaGrammi } from '../logic/grammi';

// "Sistema i grammi": dice cosa non torna nel giorno, propone altri grammi per gli stessi alimenti e spiega con quale regola.
// Ogni alimento si può lasciare com'è: la proposta si ricalcola sugli altri. Le regole scritte in fondo sono quelle di logic/grammi.js.
const VOCI = [['kcal', 'Calorie', 'kcal', 'e'], ['c', 'Carboidrati', 'g', 'i'], ['p', 'Proteine', 'g', 'e'], ['f', 'Grassi', 'g', 'i']];
const MARGINE = 0.08; // lo stesso di dayStatus e di grammi.js
const g = (v) => String(v ?? 0).replace('.', ',');
const n = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;
const elenco = (x) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} e ${x[x.length - 1]}` : x[0] || '');
const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fuoriDa = (t, goal) => VOCI.filter(([k]) => goal[k] > 0 && Math.abs(t[k] - goal[k]) / goal[k] > MARGINE);
const problema = (t, goal) => ([k, nome, unit, fine]) => `${t[k] > goal[k] ? 'tropp' : 'poch'}${fine} ${nome.toLowerCase()} (${Math.round(t[k])}${unit === 'g' ? ' g' : ''} su ${Math.round(goal[k])})`;

// Il cerchio vuoto è il giorno com'è, quello pieno la proposta; la fascia verde al centro è l'obiettivo (la riga va da metà a una volta e mezzo)
const Passo = ({ voce: [k, nome, unit], r }) => {
    const at = (v) => Math.min(98, Math.max(2, (v / r.goal[k] - 0.5) * 100));
    const [da, a] = [at(r.prima[k]), at(r.dopo[k])];
    return (
        <li>
            <span>{nome}</span>
            <div className="gr-line" aria-hidden="true">
                <i style={{ left: `${50 - MARGINE * 100}%`, width: `${MARGINE * 200}%` }}></i>
                <s style={{ left: `${Math.min(da, a)}%`, width: `${Math.abs(da - a)}%` }}></s>
                <u style={{ left: `${da}%` }}></u><b style={{ left: `${a}%` }}></b>
            </div>
            <span><small>da {Math.round(r.prima[k])} a</small> {Math.round(r.dopo[k])}<small> su {Math.round(r.goal[k])}{unit === 'g' ? ' g' : ''}</small></span>
        </li>
    );
};

export const GrammiSheet = ({ day, target, budget, onApply, onClose }) => {
    const [fermi, setFermi] = useState([]);
    const r = useMemo(() => sistemaGrammi({ day, target, budget, fermi }), [day, target, fermi]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        const esc = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [onClose]);

    const voci = day.meals.flatMap((m) => m.items.map((it) => ({ it, pasto: m.title, da: n(it.weight), a: n(r?.grammi[it.id] ?? it.weight) })));
    const mossi = voci.filter((v) => v.a !== v.da && !fermi.includes(v.it.id));
    const gruppi = [['Lasciati com’erano', voci.filter((v) => fermi.includes(v.it.id))], ['Aumenta', mossi.filter((v) => v.a > v.da)], ['Diminuisce', mossi.filter((v) => v.a < v.da)]].filter(([, l]) => l.length);
    const uguali = voci.length - mossi.length - fermi.length;
    const fermo = (id) => setFermi((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    const prima = r ? fuoriDa(r.prima, r.goal).map(problema(r.prima, r.goal)) : [];
    const dopo = r ? fuoriDa(r.dopo, r.goal).map(problema(r.dopo, r.goal)) : [];

    return createPortal(
        <div className="gs-back" onClick={onClose}>
            <style>{css}</style>
            <div className="gs-panel gr-panel" role="dialog" aria-modal="true" aria-label="Sistema i grammi" onClick={(e) => e.stopPropagation()}>
                <header>
                    <h2>Sistema i grammi</h2>
                    <p>
                        {prima.length ? `Il giorno ha ${elenco(prima)}. ` : ''}
                        {mossi.length ? 'Tengo gli stessi alimenti e cambio solo i grammi.' : fermi.length ? 'Con questi alimenti fermi non cambia niente.' : 'Con questi alimenti non si può fare di meglio.'}
                    </p>
                </header>
                <div className="gr-body">
                    <div className="gr-left">
                        {r && <>
                            <h3>Come cambia il giorno</h3>
                            <ul className="gr-steps" aria-live="polite">{VOCI.filter(([k]) => r.goal[k] > 0).map((v) => <Passo key={v[0]} voce={v} r={r} />)}</ul>
                            <p className="gr-key"><span><u></u>adesso</span><span><b></b>dopo</span><span><i></i>obiettivo</span></p>
                        </>}
                        {dopo.length > 0 && <p className="gr-left-out" role="status">Restano {elenco(dopo)}. Per arrivarci serve cambiare o aggiungere un alimento.</p>}
                        <div className="gr-rules">
                            <h3>Come sceglie</h3>
                            <ol>
                                <li>Guarda prima calorie, carboidrati, proteine e grassi, poi la divisione tra i pasti.</li>
                                <li>Sposta i tuoi grammi il meno possibile, di 5 in 5.</li>
                                <li>Nessun alimento scende sotto il 40% o supera 2,5 volte i grammi che hai scritto.</li>
                            </ol>
                        </div>
                    </div>
                    <div className="gr-right">
                        {gruppi.map(([titolo, lista]) => (
                            <section key={titolo}>
                                <h3>{titolo}</h3>
                                <ul>
                                    {lista.map(({ it, pasto, da, a }) => {
                                        const on = fermi.includes(it.id);
                                        return (
                                            <li key={it.id}>
                                                <span>{it.name}<small>{pasto}</small></span>
                                                <span className="gr-g">{on ? `${g(da)} g` : <><small>da {g(da)} a</small> {g(a)} g</>}</span>
                                                <button type="button" aria-label={on ? `Lascia cambiare ${it.name}` : `Lascia ${it.name} a ${g(da)} grammi`} onClick={() => fermo(it.id)}>{on ? 'Cambia' : 'Non toccare'}</button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))}
                        {uguali > 0 && <p className="gr-same">{gruppi.length ? (uguali === 1 ? 'L’altro alimento resta uguale.' : `Gli altri ${uguali} alimenti restano uguali.`) : 'Tutti gli alimenti restano uguali.'}</p>}
                    </div>
                </div>
                <footer>
                    <button type="button" className="dg-chip row" onClick={onClose}>Annulla</button>
                    <button type="button" className="vw-next" disabled={!mossi.length} onClick={() => { onApply(r.grammi); onClose(); }}>Usa questi grammi</button>
                </footer>
            </div>
        </div>,
        document.body
    );
};

const css = `
.gs-panel.gr-panel { width: min(860px, 100%); max-height: min(90dvh, 720px); padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.gr-panel header { flex: none; padding: 22px 26px 16px; } .gr-panel h2 { font-size: 19px; font-weight: 500; line-height: 1.25; } .gr-panel header p { margin-top: 5px; font-size: 14.5px; line-height: 1.45; }
.gr-panel h3 { font-size: 13px; font-weight: 500; color: var(--muted); }
.gr-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.gr-left, .gr-right { min-height: 0; overflow-y: auto; padding: 16px 26px; } .gr-right { border-left: 1px solid var(--line); } .gr-panel ul, .gr-panel ol { list-style: none; margin: 0; padding: 0; }
.gr-steps li { padding: 9px 0; font-size: 14px; line-height: 1.2; display: grid; grid-template-columns: 1fr auto; gap: 10px 12px; } .gr-steps li > span + div { grid-row: 2; } .gr-steps small, .gr-g small { font-size: 12.5px; color: var(--muted); }
.gr-steps .gr-line { grid-row: 2; grid-column: 1 / -1; } .gr-line { position: relative; height: 12px; margin: 0 7px; } .gr-line::before { content: ''; position: absolute; left: -7px; right: -7px; top: 5px; height: 1.5px; background: var(--line); }
.gr-line i { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: #1F8A5B; opacity: .28; } .gr-line s { position: absolute; top: 5px; height: 2px; background: var(--ink); }
.gr-line u, .gr-line b, .gr-key u, .gr-key b { width: 12px; height: 12px; border: 1.5px solid var(--ink); border-radius: 50%; background: #fff; } .gr-line b, .gr-key b { background: var(--ink); } .gr-line u, .gr-line b { position: absolute; top: 0; margin-left: -6px; }
.gr-key { display: flex; gap: 16px; margin-top: 6px; font-size: 12.5px; color: var(--muted); } .gr-key span { display: flex; align-items: center; gap: 6px; } .gr-key i { width: 12px; height: 12px; border-radius: 3px; background: #1F8A5B; opacity: .28; }
.gr-left-out { margin-top: 12px; font-size: 13.5px; line-height: 1.45; color: var(--bad); }
.gr-rules { margin-top: 18px; } .gr-rules ol { counter-reset: r; margin-top: 5px; } .gr-rules li { counter-increment: r; display: flex; gap: 9px; padding: 3px 0; font-size: 13px; line-height: 1.4; } .gr-rules li::before { content: counter(r); flex: none; color: var(--muted); }
.gr-right section + section { margin-top: 14px; } .gr-right li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line); font-size: 14px; line-height: 1.25; } .gr-right li > span:first-child small { display: block; font-size: 12px; color: var(--muted); } .gr-g { white-space: nowrap; font-size: 15px; font-variant-numeric: tabular-nums; }
.gr-right li button { min-height: 32px; padding: 0 2px; background: none; border: 0; font-size: 13px; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.gr-same { margin-top: 12px; font-size: 13px; color: var(--muted); }
.gr-panel footer { flex: none; display: flex; justify-content: flex-end; gap: 8px; padding: 14px 26px 18px; }
@media (max-width: 767px) {
    .gs-back:has(> .gr-panel) { padding: 8px; place-items: end center; } .gs-panel.gr-panel { max-height: calc(100dvh - 16px); } .gr-panel header { padding: 16px 18px 11px; } .gr-panel header p { font-size: 13.5px; line-height: 1.4; }
    .gr-body { display: flex; flex-direction: column; overflow: hidden auto; padding: 11px 18px; } .gr-left { display: contents; } .gr-right { flex: none; order: 1; margin-top: 11px; padding: 11px 0 0; overflow: visible; border-left: 0; border-top: 1px solid var(--line); } .gr-body .gr-rules { order: 2; margin-top: 14px; } .gr-line i { top: -2px; bottom: -2px; }
    .gr-steps li { padding: 4px 0; grid-template-columns: 76px minmax(0, 1fr) 92px; align-items: center; font-size: 13px; } .gr-steps .gr-line { grid-row: 1; grid-column: 2; } .gr-steps li > span:last-child { grid-column: 3; text-align: right; white-space: nowrap; } .gr-steps li > span:last-child small:first-child { display: none; }
    .gr-key { margin-top: 3px; } .gr-rules li { padding: 1px 0; font-size: 12.5px; line-height: 1.35; } .gr-right section + section { margin-top: 9px; } .gr-right li { padding: 3px 0; font-size: 13.5px; } .gr-right li button { min-height: 40px; font-size: 12.5px; } .gr-right li { gap: 10px; } .gr-same { margin-top: 8px; }
    .gr-panel footer { padding: 11px 14px 14px; } .gr-panel footer .vw-next { flex: 1; }
}
`;
