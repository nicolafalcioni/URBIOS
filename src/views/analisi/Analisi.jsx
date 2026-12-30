import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { generateAdvancedInterpretation } from './logic/somatotypeInterpretation';
import { ConfirmSaveModal } from './modals/ConfirmSaveModal';
import { AnalisiHeader } from './sections/AnalisiHeader';
import { usePrintCenter } from '../../components/reports/printCenter/PrintCenterProvider';
import { somatotipoCompleto, somatotipoDi } from './logic/somatotype';
import { buildBodyModel } from './logic/bodyModel';
import { Body3D } from './sections/Body3D';
import { TabellaMisure } from './sections/TabellaMisure';
import { figuraAffidabile } from './logic/fiduciaCorpo';
import { SomatotipoTab } from './sections/SomatotipoTab';
import { BodyCompositionCharts } from './sections/BodyCompositionCharts';
import { SexMissing } from '../../components/ui/SexMissing';
import { useCompact } from '../../hooks/useCompact';

// Una scheda per argomento, ognuna in una schermata: [id, nome, icona, riquadri]. «Corpo» è una scheda solo dove il modello non sta di fianco
const SCHEDE = [
    ['corpo', 'Corpo', 'ph-person', null],
    ['comp', 'Composizione', 'ph-chart-pie-slice', ['stats', 'composizione', 'magra', 'grasso', 'rischio']],
    ['misure', 'Misure', 'ph-ruler', ['pliche', 'circ', 'forma']],
    ['bia', 'Bioimpedenza', 'ph-lightning', ['bia']],
    ['trend', 'Andamento', 'ph-chart-line-up', ['trend']],
    ['somato', 'Somatotipo', 'ph-triangle', null],
];

export const Analisi = ({ onClose, patient, visitData, updateDraft, report, sesso, eta, visitId = null }) => {
    // --- STATI ---
    const [somatoValues, setSomatoValues] = useState({ endo: null, meso: null, ecto: null, mancano: {} });
    const [tab, setTab] = useState('comp');
    const stretto = useCompact(1023);
    const telefono = useCompact(639);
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
    const figura = figuraAffidabile(model).ok;
    // senza circonferenze il modello parte dalle pliche, così non resta senza misure
    const [layerScelto, setLayer3d] = useState(null);
    const layer3d = layerScelto || (!['collo', 'torace', 'vita', 'fianchi', 'braccio', 'coscia', 'polpaccio'].some((k) => model[k] > 0) && Object.values(model.pl || {}).some((v) => v > 0) ? 'pliche' : 'circ');
    const schede = SCHEDE.filter(([id]) => id !== 'corpo' || stretto);
    const attiva = schede.find(([id]) => id === tab) || schede[0];
    const linguette = (
        <nav className="ac-schede" aria-label="Schede dell'analisi">
            {schede.map(([id, nome, icona]) => (
                <button key={id} type="button" onClick={() => setTab(id)} className={attiva[0] === id ? 'on' : ''} aria-current={attiva[0] === id ? 'page' : undefined} aria-label={nome}>
                    <i className={`ph ${icona}`} aria-hidden="true"></i>
                    <span>{nome}</span>
                </button>
            ))}
        </nav>
    );

    return ReactDOM.createPortal(
        <div className="an-veil fixed top-0 left-0 w-screen h-screen z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4 fade-enter">
            <div style={{ background: '#fff' }} className="w-full max-w-[1680px] h-full sm:h-[95vh] rounded-none sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden relative border border-gray-200">
                {/* --- HEADER --- */}
                <AnalisiHeader onClose={onClose} patient={patient} telefono={telefono} titolo={telefono ? attiva[1] : 'Analisi clinica'} linguette={linguette} onPrint={printCenter && (() => printCenter.open([{ type: 'grafici', visitId: visitId || 'draft' }]))} />

                {/* --- CORPO PRINCIPALE --- */}
                <div className="flex-1 min-h-0 p-3 sm:p-4 flex flex-col gap-3">
                    {!telefono && attiva[0] === 'corpo' && linguette}
                    <div className="flex-1 min-h-0 flex gap-4">
                        {/* Colonna sinistra: modello 3D che segue le misure */}
                        {(!stretto || attiva[0] === 'corpo') && <aside className="ac-corpo ac-card w-full lg:w-[330px] xl:w-[430px] flex-none bg-white rounded-2xl border border-zinc-200 flex flex-col overflow-hidden h-full">
                            <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="text-[14px] font-semibold text-zinc-900">Corpo</div>
                                    <div className="text-[12px] text-zinc-500 truncate">
                                        {model.altezza ? `${model.altezza} cm` : '-- cm'} · {model.peso ? `${String(model.peso).replace('.', ',')} kg` : '-- kg'}
                                    </div>
                                </div>
                                {figura && <div className="flex p-0.5 rounded-full bg-zinc-100 flex-none">
                                    {[['circ', 'Circonferenze'], ['pliche', 'Pliche']].map(([id, l]) => (
                                        <button key={id} onClick={() => setLayer3d(id)} className={`px-3 h-7 rounded-full text-[12px] font-semibold transition-colors ${layer3d === id ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}>
                                            {l}
                                        </button>
                                    ))}
                                </div>}
                            </div>
                            <div className="flex-1 min-h-0">
                                {figura ? <Body3D model={model} showRings={layer3d === 'circ'} showPliche={layer3d === 'pliche'} /> : <TabellaMisure model={model} patient={patient} date={visitData?.data} sesso={sesso} style={{ height: '100%', overflowY: 'auto', padding: '12px 16px' }} />}
                            </div>
                            {figura && <div className="px-4 py-2.5 border-t border-zinc-100 text-[12px] text-zinc-500 leading-snug flex gap-2">
                                <i className="ph ph-hand-grabbing text-[14px] mt-px flex-none"></i>
                                <span>
                                    {layer3d === 'circ'
                                        ? 'Il corpo segue le misure, attenuate sulle taglie grandi. La vita è verde, gialla o rossa in base al rapporto vita/altezza.'
                                        : 'Ogni sfera è un punto di plica: più è grande, più la plica è spessa.'}{' '}
                                    Trascina per ruotare.
                                </span>
                            </div>}
                        </aside>}

                        {/* Colonna destra: schede */}
                        {attiva[0] !== 'corpo' && (
                            <div className="flex-1 min-w-0 flex flex-col gap-3 h-full">
                                {!telefono && linguette}
                                <div key={attiva[0]} className="ac-scorri flex-1 min-h-0 overflow-y-auto">
                                    <SexMissing patient={patient} />
                                    {attiva[3] && <BodyCompositionCharts only={attiva[3]} visitData={visitData} report={report} sesso={sesso} eta={eta} patient={patient} date={visitData?.data} />}
                                    {attiva[0] === 'somato' && <SomatotipoTab {...{ patient, visitData, report, sesso, somatoValues, interpretationText, setInterpretationText, showSaveAlert }} onSave={updateDraft ? () => setShowConfirmModal(true) : null} />}
                                </div>
                            </div>
                        )}
                        {/* --- MODALE CONFERMA SALVATAGGIO --- */}
                        {<ConfirmSaveModal executeSave={executeSave} setShowConfirmModal={setShowConfirmModal} showConfirmModal={showConfirmModal} />}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
