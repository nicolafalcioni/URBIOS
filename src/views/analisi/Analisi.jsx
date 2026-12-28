import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { generateAdvancedInterpretation } from './logic/somatotypeInterpretation';
import { ConfirmSaveModal } from './modals/ConfirmSaveModal';
import { AnalisiHeader } from './sections/AnalisiHeader';
import { usePrintCenter } from '../../components/reports/printCenter/PrintCenterProvider';
import { somatotipoCompleto, somatotipoDi } from './logic/somatotype';
import { buildBodyModel } from './logic/bodyModel';
import { getComposition } from './logic/composition';
import { Body3D } from './sections/Body3D';
import { SomatotipoTab } from './sections/SomatotipoTab';
import { BodyCompositionCharts } from './sections/BodyCompositionCharts';
import { SexMissing } from '../../components/ui/SexMissing';

export const Analisi = ({ onClose, patient, visitData, updateDraft, report, sesso, eta, visitId = null }) => {
    // --- STATI ---
    const [somatoValues, setSomatoValues] = useState({ endo: null, meso: null, ecto: null, mancano: {} });
    const [tab, setTab] = useState('comp');
    const [layer3d, setLayer3d] = useState('circ');
    const printCenter = usePrintCenter();
    const [interpretationText, setInterpretationText] = useState('');

    // Stati per UI di Salvataggio
    const [showSaveAlert, setShowSaveAlert] = useState(false); // Banner verde successo
    const [showConfirmModal, setShowConfirmModal] = useState(false); // Modale di conferma

    // --- CARICAMENTO DATI ---
    useEffect(() => {
        if (!visitData) return;
        const savedInterpretation = visitData.somatotipo_interpretazione || '';
        const calculatedValues = somatotipoDi(visitData);

        setSomatoValues(calculatedValues);

        if (!savedInterpretation) {
            setInterpretationText(somatotipoCompleto(calculatedValues) ? generateAdvancedInterpretation(calculatedValues.endo, calculatedValues.meso, calculatedValues.ecto) : '');
        } else {
            setInterpretationText(savedInterpretation);
        }
    }, [visitData]);

    // --- GESTORI ---
    // Questo viene chiamato quando clicchi "Conferma" nel modale
    const executeSave = () => {
        if (updateDraft) {
            updateDraft('somatotipo_interpretazione', interpretationText);

            setShowConfirmModal(false); // Chiudi modale conferma
            setShowSaveAlert(true); // Mostra successo
            setTimeout(() => setShowSaveAlert(false), 3000);
        } else {
            alert('Errore tecnico: Funzione di salvataggio mancante.');
        }
    };

    const model = buildBodyModel(visitData, report, sesso);
    const comp = getComposition(visitData || {}, report || {}, sesso, eta);

    return ReactDOM.createPortal(
        <div className="an-veil fixed top-0 left-0 w-screen h-screen z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4 fade-enter">
            <div style={{ background: '#fff' }} className="w-full max-w-[1680px] h-full sm:h-[95vh] rounded-none sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden relative border border-gray-200">
                {/* --- HEADER --- */}
                <AnalisiHeader onClose={onClose} patient={patient} />

                {/* --- CORPO PRINCIPALE --- */}
                <div className="flex-1 p-3 sm:p-5 overflow-y-auto lg:overflow-hidden">
                    <div className="flex flex-col lg:flex-row gap-4 lg:h-full">
                        {/* Colonna sinistra: modello 3D che segue le misure */}
                        <aside className="lg:w-[400px] xl:w-[460px] flex-none bg-white rounded-2xl border border-zinc-200 flex flex-col overflow-hidden h-[520px] lg:h-full">
                            <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="text-[13px] font-bold text-zinc-900">Modello corporeo</div>
                                    <div className="text-[11px] text-zinc-500 truncate">
                                        {model.altezza ? `${model.altezza} cm` : '-- cm'} · {model.peso ? `${String(model.peso).replace('.', ',')} kg` : '-- kg'}
                                        {comp.fm > 0 ? ` · ${comp.fm.toFixed(1).replace('.', ',')}% grasso` : ''}
                                    </div>
                                </div>
                                <div className="flex p-0.5 rounded-full bg-zinc-100 flex-none">
                                    {[['circ', 'Circonferenze'], ['pliche', 'Pliche']].map(([id, l]) => (
                                        <button key={id} onClick={() => setLayer3d(id)} className={`px-3 h-7 rounded-full text-[11px] font-bold transition-colors ${layer3d === id ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}>
                                            {l}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex-1 min-h-0">
                                <Body3D model={model} showRings={layer3d === 'circ'} showPliche={layer3d === 'pliche'} />
                            </div>
                            <div className="px-4 py-2.5 border-t border-zinc-100 text-[11px] text-zinc-500 leading-snug flex gap-2">
                                <i className="ph ph-hand-grabbing text-[14px] mt-px flex-none"></i>
                                <span>
                                    {layer3d === 'circ'
                                        ? 'Il corpo prende la forma delle misure. La vita è verde, gialla o rossa in base al rapporto vita/altezza.'
                                        : 'Ogni sfera è un punto di plica: più è grande, più la plica è spessa.'}{' '}
                                    Trascina per ruotare.
                                </span>
                            </div>
                        </aside>

                        {/* Colonna destra: schede */}
                        <div className="flex-1 min-w-0 flex flex-col gap-3 lg:h-full">
                            <div className="flex flex-wrap items-center gap-2 flex-none">
                            <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 self-start flex-none">
                                {[['comp', 'Composizione corporea', 'ph-chart-pie-slice'], ['somato', 'Somatotipo', 'ph-triangle']].map(([id, label, ic]) => (
                                    <button key={id} onClick={() => setTab(id)} className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${tab === id ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
                                        <i className={`ph-bold ${ic}`}></i>{label}
                                    </button>
                                ))}
                            </div>
                            {printCenter && <button onClick={() => printCenter.open([{ type: 'grafici', visitId: visitId || 'draft' }])} className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-100 flex items-center gap-1.5">
                                <i className="ph-bold ph-printer"></i> Stampa grafici A4
                            </button>}
                            </div>
                            <div className="flex-1 min-h-0 lg:overflow-y-auto pr-1 pb-6">
                        <SexMissing patient={patient} />
                        {tab === 'comp' && <BodyCompositionCharts visitData={visitData} report={report} sesso={sesso} eta={eta} patient={patient} date={visitData?.data} />}
                        {tab === 'somato' && <SomatotipoTab {...{ patient, visitData, report, sesso, somatoValues, interpretationText, setInterpretationText, showSaveAlert }} onSave={updateDraft ? () => setShowConfirmModal(true) : null} />}
                            </div>
                        </div>
                        {/* --- MODALE CONFERMA SALVATAGGIO --- */}
                        {<ConfirmSaveModal executeSave={executeSave} setShowConfirmModal={setShowConfirmModal} showConfirmModal={showConfirmModal} />}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
