import React from 'react';
import { createPortal } from 'react-dom';

const Stampa = ({ onPrint }) =>
    onPrint ? (
        <button type="button" className="vd-btn is-sm" onClick={onPrint} title="Stampa grafici A4">
            <i className="ph ph-printer" aria-hidden="true"></i> Stampa
        </button>
    ) : null;

export const AnalisiHeader = ({ onClose, patient, telefono, titolo, linguette, onPrint }) => (
    <div className="px-4 sm:px-6 py-3 border-b border-gray-200 flex justify-between items-center gap-3 flex-none z-10">
        <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 tracking-tight leading-tight">{titolo}</h2>
            <p className="text-[13px] text-zinc-500 truncate">
                {patient.nome} {patient.cognome}
            </p>
        </div>
        <div className="flex items-center gap-2 flex-none">
            <Stampa onPrint={onPrint} />
            {telefono ? (
                // sul telefono schede e «Chiudi» stanno in basso, dove arriva il pollice
                createPortal(
                    <>
                        <div className="ph-sfuma" aria-hidden="true"></div>
                        {linguette}
                        <button type="button" className="ph-chiudi" onClick={onClose} aria-label="Chiudi l'analisi">
                            <i className="ph-bold ph-x"></i>
                        </button>
                    </>,
                    document.body
                )
            ) : (
                <button type="button" onClick={onClose} aria-label="Chiudi l'analisi" className="w-10 h-10 flex-none rounded-full bg-gray-100 hover:bg-gray-200 border border-gray-300 flex items-center justify-center transition-all active:scale-90">
                    <i className="ph-bold ph-x text-lg text-gray-700"></i>
                </button>
            )}
        </div>
    </div>
);
