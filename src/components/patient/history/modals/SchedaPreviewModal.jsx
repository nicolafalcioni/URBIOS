import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { statusById } from '../../shared/planCommon';
import { summarizeSets } from '../../training/logic/trainingModel';
import { schedaSummary } from '../../training/guided/trainingGuidedLogic';

// Anteprima (sola lettura) di una scheda di allenamento dallo Storico, come quella della dieta. «Modifica» la apre in Allenamento.
export const SchedaPreviewModal = ({ scheda, onClose, onEdit, onPrint }) => {
    const [settimana, setSettimana] = useState(0);
    const [seduta, setSeduta] = useState(0);
    useEffect(() => { setSettimana(0); setSeduta(0); }, [scheda?.id]);
    useEffect(() => {
        if (!scheda) return undefined;
        const esc = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', esc);
        return () => document.removeEventListener('keydown', esc);
    }, [scheda, onClose]);
    if (!scheda) return null;

    const settimane = scheda.weeks || [];
    const sett = settimane[Math.min(settimana, settimane.length - 1)];
    const giorni = sett?.days || [];
    const giorno = giorni[Math.min(seduta, giorni.length - 1)];
    const scelte = (nome, lista, at, set) => lista.length > 1 && (
        <div className="dp-days no-scrollbar" role="tablist" aria-label={nome}>
            {lista.map((x, i) => <button key={x.id || i} type="button" role="tab" aria-selected={i === at} className={i === at ? 'is-on' : ''} onClick={() => set(i)}>{x.title || `${nome} ${i + 1}`}</button>)}
        </div>
    );

    return ReactDOM.createPortal(
        <div className="vd-back" onClick={onClose}>
            <div className="vd-sheet" role="dialog" aria-modal="true" aria-label="Scheda di allenamento" onClick={(e) => e.stopPropagation()}>
                <header className="vd-head">
                    <button onClick={onClose} className="nav-back hs-icon vd-back-btn" aria-label="Indietro"><i className="ph ph-caret-left"></i></button>
                    <div className="min-w-0 flex-1">
                        <h3 className="vd-title truncate">{scheda.titolo || 'Scheda di allenamento'}</h3>
                        <p className="vd-sub">{statusById(scheda.stato || 'draft').label}, {schedaSummary(scheda)}</p>
                    </div>
                    <button onClick={onClose} className="hs-icon" aria-label="Chiudi"><i className="ph ph-x"></i></button>
                </header>
                <div className="vd-actions">
                    <button onClick={() => onEdit(scheda)} className="vd-btn is-primary"><i className="ph-bold ph-pencil-simple"></i>Modifica la scheda</button>
                    {onPrint && <button onClick={() => onPrint(scheda)} className="vd-btn"><i className="ph ph-printer"></i>Stampa</button>}
                </div>
                <div className="vd-scroll">
                    <div className="vd-body">
                        {scheda.obiettivo && <p className="text-[14.5px] text-[color:var(--muted)]">{scheda.obiettivo}</p>}
                        {scelte('Settimana', settimane, settimana, (i) => { setSettimana(i); setSeduta(0); })}
                        {scelte('Seduta', giorni, seduta, setSeduta)}
                        <ul className="sp-lista">
                            {(giorno?.exercises || []).filter((e) => e.name).map((e) => {
                                const s = summarizeSets(e.sets || []);
                                return (
                                    <li key={e.id}>
                                        <span className="min-w-0"><b>{e.name}</b>{e.note && <small>{e.note}</small>}</span>
                                        <span className="sp-serie"><b>{s.serie}</b><small>{[s.load && `${s.load} kg`, s.pct && `${s.pct}%`, s.rpe && `RPE ${s.rpe}`, s.rec && `rec. ${s.rec}`].filter(Boolean).join(', ')}</small></span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
