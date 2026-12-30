import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { sistemaGrammi } from '../logic/grammi';
import { TOLLERANZA, fuoriObiettivo } from '../logic/macroPasto';

// I grammi calcolati da soli, per tutto il giorno («Sistema i grammi»). I pasti con un obiettivo scritto a mano si centrano uno per uno.
// In alto i numeri, sotto gli alimenti con da → a; il lucchetto tiene fermo un alimento. Le regole stanno dietro la «i».
const VOCI = [['kcal', 'Calorie', 'kcal'], ['p', 'Proteine', 'g'], ['c', 'Carboidrati', 'g'], ['f', 'Grassi', 'g']];
const NOMI = { kcal: 'calorie', p: 'proteine', c: 'carboidrati', f: 'grassi' };
const n = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;
const g = (v) => String(v || 0).replace('.', ',');

export const GrammiSheet = ({ day, target, budget, suoi, onApply, onClose }) => {
    const [fermi, setFermi] = useState([]);
    const [regole, setRegole] = useState(false);
    const r = useMemo(() => sistemaGrammi({ day, target, budget, suoi, fermi }), [day, target, fermi]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        const esc = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [onClose]);

    const voci = day.meals.flatMap((m) => m.items.map((it) => ({ it, pasto: m.title, da: n(it.weight), a: n(r?.grammi[it.id] ?? it.weight), libero: !!r && it.id in r.grammi })));
    const cambia = voci.some((v) => v.a !== v.da);
    const fermo = (id) => setFermi((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    const resta = r ? fuoriObiettivo(r.dopo, r.goal) : [];
    const usa = () => {
        if (r && cambia) onApply(r.grammi);
        onClose();
    };

    return createPortal(
        <div className="gs-back" onClick={onClose}>
            <style>{css}</style>
            <div className="gs-panel gr-panel" role="dialog" aria-modal="true" aria-label="Sistema i grammi" onClick={(e) => e.stopPropagation()}>
                <header>
                    <h2>Sistema i grammi</h2>
                    <button type="button" className="dg-ghost" aria-label="Come funziona" aria-expanded={regole} onClick={() => setRegole((x) => !x)}><i className="ph ph-info"></i></button>
                    <button type="button" className="dg-ghost" aria-label="Chiudi" onClick={onClose}><i className="ph ph-x"></i></button>
                </header>
                <div className="gr-body">
                    {regole && (
                        <p className="gr-note">Tengo i tuoi alimenti e cambio solo i grammi, il meno possibile e di 5 in 5, fra il 40% e 2,5 volte quello che hai scritto. Il lucchetto tiene fermo un alimento.</p>
                    )}
                    <ul className="gr-tiles" aria-live="polite">
                        {VOCI.filter(([k]) => r?.goal[k] > 0).map(([k, nome, unit]) => {
                            const goal = r.goal[k], dopo = r.dopo[k];
                            const ok = Math.abs(dopo - goal) / goal <= TOLLERANZA;
                            return (
                                <li key={k} className={ok ? 'ok' : 'no'}>
                                    <span>{nome}</span>
                                    <b>{Math.round(dopo).toLocaleString('it-IT')}<small> / {Math.round(goal).toLocaleString('it-IT')}{unit === 'g' ? ' g' : ''}</small></b>
                                    <em>{Math.round(r.prima[k]) === Math.round(dopo) ? `adesso ${Math.round(dopo)}` : `da ${Math.round(r.prima[k])} a ${Math.round(dopo)}`}{unit === 'g' ? ' g' : ''}</em>
                                </li>
                            );
                        })}
                    </ul>
                    {resta.length > 0 && voci.length > 0 && (
                        <p className="gr-note is-bad" role="status">{resta.map(({ k, manca }) => `${manca > 0 ? 'Mancano' : 'Avanzano'} ${Math.round(Math.abs(manca))}${k === 'kcal' ? '' : ' g di'} ${NOMI[k]}`).join('. ')}. {resta.some((x) => x.manca > 0) ? 'Serve un alimento in più.' : 'Togli o cambia un alimento.'}</p>
                    )}
                    {voci.length === 0 ? <p className="gr-note">Il giorno è vuoto.</p> : (
                        <ul className="gr-lista">
                            {voci.map(({ it, pasto, da, a, libero }) => {
                                const on = fermi.includes(it.id);
                                return (
                                    <li key={it.id} className={a !== da ? 'cambia' : ''}>
                                        <span>{it.name}<small>{pasto}</small></span>
                                        <b>{a !== da && <small>{g(da)} <i className="ph ph-arrow-right" aria-label="diventa"></i> </small>}{g(a)} g</b>
                                        <button type="button" className="dg-ghost" aria-pressed={on} disabled={!on && !libero} title={on ? 'Lascialo cambiare' : 'Tienilo fermo'} aria-label={`${on ? 'Lascia cambiare' : 'Tieni fermo'} ${it.name}`} onClick={() => fermo(it.id)}><i className={`ph ${on ? 'ph-lock-simple' : 'ph-lock-simple-open'}`}></i></button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
                <footer>
                    <button type="button" className="vw-next" disabled={!cambia} onClick={usa}>{cambia ? 'Usa questi grammi' : 'Niente da cambiare'}</button>
                </footer>
            </div>
        </div>,
        document.body
    );
};

const css = `
.gs-panel.gr-panel { width: min(560px, 100%); max-height: min(90dvh, 720px); padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.gr-panel header { flex: none; display: flex; align-items: center; gap: 4px; padding: 16px 14px 10px 22px; } .gr-panel h2 { flex: 1; min-width: 0; font-size: 19px; font-weight: 600; line-height: 1.25; }
.gr-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 22px 14px; } .gr-panel ul { list-style: none; margin: 0; padding: 0; }
.gr-note { margin: 0 0 12px; font-size: 13.5px; line-height: 1.45; color: var(--muted); } .gr-note.is-bad { color: var(--bad); }
.gr-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 12px !important; }
.gr-tiles li { min-width: 0; padding: 10px 12px; border: 1px solid var(--line); border-radius: 14px; font-variant-numeric: tabular-nums; } .gr-tiles li.ok { border-color: var(--ok); } .gr-tiles li.no { border-color: var(--bad); }
.gr-tiles span, .gr-tiles em { display: block; font-size: 12px; font-style: normal; color: var(--muted); } .gr-tiles b { display: block; margin: 3px 0; font-size: 19px; font-weight: 600; line-height: 1.2; } .gr-tiles small { font-size: 12px; font-weight: 400; color: var(--muted); }
.gr-lista li { display: grid; grid-template-columns: minmax(0, 1fr) auto 40px; align-items: center; gap: 10px; min-height: 48px; border-bottom: 1px solid var(--line); font-size: 14.5px; line-height: 1.25; color: var(--muted); } .gr-lista li.cambia { color: var(--ink); }
.gr-lista li > span small { display: block; font-size: 12px; color: var(--muted); } .gr-lista b { font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; } .gr-lista b small { font-size: 13px; font-weight: 400; color: var(--muted); } .gr-lista button { width: 40px; height: 40px; } .gr-lista button[aria-pressed='true'] { color: var(--ink); } .gr-lista button:disabled { opacity: .3; }
.gr-panel footer { flex: none; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 14px; padding: 12px 22px 18px; border-top: 1px solid var(--line); } .gr-panel footer label { display: flex; align-items: center; gap: 8px; margin-right: auto; font-size: 13.5px; }
@media (max-width: 767px) {
    .gs-back:has(> .gr-panel) { padding: 8px; place-items: end center; } .gs-panel.gr-panel { max-height: calc(100dvh - 16px); } .gr-panel header { padding: 12px 8px 8px 16px; } .gr-body { padding: 0 16px 10px; } .gr-panel footer { padding: 10px 14px 14px; } .gr-panel footer .vw-next { flex: 1 1 100%; }
    .gr-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } .gr-tiles li { padding: 8px 10px; }
}
`;
