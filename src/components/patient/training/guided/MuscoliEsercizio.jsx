import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { TUTTI } from '../data/catalogo';
import { ATTREZZI, attrezzoDi } from '../data/attrezzi';
import { ALTRI, SOTTO } from '../data/sottomuscoli';
import { exerciseSotto } from '../logic/analysis';
import { findCatalogEntry, findDbEntry } from '../logic/exerciseMedia';
import './esercizi.css';

// Quali muscoli allena un esercizio, sottomuscolo per sottomuscolo. Vale per gli esercizi del professionista e, se vuole, anche per quelli del catalogo.
// Un tocco: lavora · due: aiuta · tre: niente. Si salva nel database esercizi, quindi vale in tutte le schede.
const DOPO = { 0: 1, 1: .5, .75: .5, .5: 0, .25: 1 };
const DICE = { 1: 'lavora', .75: 'lavora', .5: 'aiuta', .25: 'appena' };
const TIPI = [...new Set(TUTTI.map((e) => e.type))];

export const MuscoliEsercizio = ({ exercise, exerciseDB, onSave, onClose }) => {
    const { name } = exercise, voce = findDbEntry(name, exerciseDB), catalogo = findCatalogEntry(name);
    const [pesi, setPesi] = useState(() => exerciseSotto(exercise, exerciseDB));
    const [tipo, setTipo] = useState(voce?.type || catalogo?.type || ''), [attrezzo, setAttrezzo] = useState(() => voce?.attrezzo || attrezzoDi(name, catalogo?.name));
    const tocca = (s) => setPesi((p) => { const { [s]: ora = 0, ...altri } = p, v = DOPO[ora]; return v ? { ...altri, [s]: v } : altri; });
    const lavora = Object.values(pesi).some((v) => v >= .75);
    const salva = (sotto) => { onSave(exercise, { sotto, type: tipo || 'Personalizzato', attrezzo }); onClose(); };

    return createPortal(
        <div className="sheet-back ex-sopra" onClick={onClose}>
            <div className="sheet t-cellsheet ex-muscoli" role="dialog" aria-modal="true" aria-label={`Muscoli di ${name}`} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
                <div className="t-cell-head">
                    <div className="min-w-0">
                        <p>{name}</p>
                        <span>Tocca una volta se il muscolo lavora, due se aiuta</span>
                    </div>
                    <button type="button" className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </div>
                <div className="ex-gruppi">
                    {[...Object.entries(SOTTO), ['Altri', ALTRI]].map(([g, l]) => (
                        <div key={g} role="group" aria-label={g}>
                            <span>{g}</span>
                            <p>{l.map((s) => (
                                <button key={s} type="button" className={pesi[s] >= .75 ? 'is-lavora' : pesi[s] ? 'is-aiuta' : ''} aria-label={`${s}: ${DICE[pesi[s]] || 'no'}`} onClick={() => tocca(s)}>{s}{pesi[s] ? <em>{DICE[pesi[s]]}</em> : null}</button>
                            ))}</p>
                        </div>
                    ))}
                </div>
                <div className="ex-piede">
                    <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo">
                        <option value="">Tipo</option>
                        {[...new Set([...TIPI, ...(tipo ? [tipo] : [])])].map((t) => <option key={t}>{t}</option>)}
                    </select>
                    <select value={attrezzo} onChange={(e) => setAttrezzo(e.target.value)} aria-label="Attrezzo">
                        {[...ATTREZZI, 'Altro'].map((t) => <option key={t}>{t}</option>)}
                    </select>
                    {catalogo && voce?.sotto && <button type="button" onClick={() => salva(null)}>Come nel catalogo</button>}
                    <button type="button" className="ex-piu" disabled={!lavora} onClick={() => salva(pesi)}>Salva</button>
                </div>
            </div>
        </div>,
        document.body
    );
};
