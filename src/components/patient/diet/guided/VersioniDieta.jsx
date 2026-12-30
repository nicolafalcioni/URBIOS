import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { conNota, nonSalvata, prossimoNumero, ripristina, salvaVersione, versioneAttiva, versioniDi } from '../logic/versioni';
import { patchVisit } from './guidedLogic';
import { ask } from '../../../ui/ask';

// Salva, versioni e modifiche con l'AI: la riga di tasti sopra al piano, sempre nello stesso posto.
export const BarraDieta = ({ visita, stato, onSalva, onVersioni, onModifica }) => {
    const attiva = versioneAttiva(visita), daSalvare = nonSalvata(visita, stato);
    return (
        <div className="dg-strum no-print">
            <button type="button" className={daSalvare ? 'is-on' : ''} disabled={!daSalvare} onClick={onSalva} title={daSalvare ? `Salva come versione ${prossimoNumero(visita, stato)}` : 'Tutto salvato'}>
                <i className={`ph ${daSalvare ? 'ph-floppy-disk' : 'ph-check'}`}></i>{daSalvare ? 'Salva' : 'Salvata'}
            </button>
            <button type="button" onClick={onVersioni} title="Versioni del piano" aria-label={`Versioni del piano${attiva ? `, in uso la ${attiva.n}` : ''}`}><i className="ph ph-clock-counter-clockwise"></i>{attiva ? <><span className="lungo">Versione</span> {attiva.n}</> : 'Versioni'}</button>
            {onModifica && <button type="button" onClick={onModifica} title="Chiedi all’AI di cambiare questa dieta"><i className="ph ph-pencil-simple-line"></i><span>Modifica<span className="lungo"> con l’AI</span></span></button>}
        </div>
    );
};

const quando = (iso) => new Date(iso).toLocaleString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const VersioniSheet = ({ patient, visita, stato, onUpdateDb, onStato, onClose }) => {
    const [info, setInfo] = useState(false);
    const lista = [...versioniDi(visita)].reverse(), attiva = versioneAttiva(visita), daSalvare = nonSalvata(visita, stato);
    useEffect(() => {
        const esc = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [onClose]);
    const salva = () => patchVisit(onUpdateDb, patient.id, visita.id, (v) => salvaVersione(v, stato));
    const torna = async (x) => {
        if (!(await ask(`Tornare alla versione ${x.n}?${daSalvare ? ' Quello che c’è adesso lo salvo prima, come nuova versione.' : ''}`, 'Torna a questa'))) return;
        const r = ripristina(visita, x.id, stato);
        if (!r) return;
        patchVisit(onUpdateDb, patient.id, visita.id, (v) => ripristina(v, x.id, stato)?.visit || v);
        onStato(r.stato);
        onClose();
    };
    return createPortal(
        <div className="gs-back" onClick={onClose}>
            <div className="gs-panel vs-panel" role="dialog" aria-modal="true" aria-label="Versioni del piano" onClick={(e) => e.stopPropagation()}>
                <header>
                    <h2>Versioni</h2>
                    <button type="button" className="dg-ghost" aria-label="Come funziona" aria-expanded={info} onClick={() => setInfo((x) => !x)}><i className="ph ph-info"></i></button>
                    <button type="button" className="dg-ghost" aria-label="Chiudi" onClick={onClose}><i className="ph ph-x"></i></button>
                </header>
                {info && <p className="vs-info">Ogni «Salva» tiene una copia del piano. Se cambia il menù passi da 1.0 a 1.1; se cambiano calorie, macro o pasti passi a 2.0. Puoi tornare a una versione quando vuoi. Il lavoro in corso resta comunque in archivio, anche senza premere Salva.</p>}
                {daSalvare && (
                    <div className="vs-ora">
                        <span><b>Adesso</b><small>{attiva ? `diversa dalla ${attiva.n}` : 'mai salvata come versione'}</small></span>
                        <button type="button" className="vw-next" onClick={salva}><i className="ph ph-floppy-disk"></i> Salva come {prossimoNumero(visita, stato)}</button>
                    </div>
                )}
                <ul>
                    {lista.map((x) => {
                        const on = !daSalvare && x.id === attiva?.id;
                        return (
                            <li key={x.id} className={on ? 'on' : ''}>
                                <b className="vs-n">{x.n}</b>
                                <span>
                                    <input defaultValue={x.nota} placeholder="Aggiungi una nota" aria-label={`Nota della versione ${x.n}`} maxLength={300} onBlur={(e) => e.target.value.trim() !== x.nota && patchVisit(onUpdateDb, patient.id, visita.id, (v) => conNota(v, x.id, e.target.value))} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
                                    <small>{quando(x.at)}, {x.targets?.isConfigured ? `${Math.round(x.targets.kcal)} kcal, ` : ''}{x.days.length} {x.days.length === 1 ? 'giorno' : 'giorni'}</small>
                                </span>
                                {on ? <em>In uso</em> : <button type="button" className="dg-ghost" title={`Torna alla ${x.n}`} aria-label={`Torna alla versione ${x.n}`} onClick={() => torna(x)}><i className="ph ph-arrow-counter-clockwise"></i></button>}
                            </li>
                        );
                    })}
                </ul>
                {!lista.length && !daSalvare && <p className="vs-info">Ancora nessuna versione.</p>}
            </div>
        </div>,
        document.body
    );
};
