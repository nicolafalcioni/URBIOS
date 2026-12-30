import React, { useMemo, useState } from 'react';
import { guidedCss } from '../guided/guidedStyles';
import { analyzePlan, cosaManca } from './drvEngine';
import { planIndices } from './indices';
import { IndicesPanel } from './IndicesPanel';
import { NutrientsPanel } from './NutrientsPanel';
import { situazione, inMenopausa } from '../../../../logic/womenStatus';

// Analisi del piano: due viste, nutrienti (NutrientsPanel) e indici nutrizionali (IndicesPanel). Ognuna sta in una schermata, senza scorrere.
// Mostra solo ciò che si può dire con onestà: un dato mancante nel database alimenti non diventa una "carenza".

export const AnalysisModal = ({ isOpen, onClose, patient, calcData, targets, dietDays, setDietDays, foodDB, drvDB, onOpenDrv }) => {
    const [scope, setScope] = useState('avg');
    const [mode, setMode] = useState(() => ({ gravidanza: 'pregnant', allattamento: 'lactating' })[situazione(patient)] || 'standard');
    const [view, setView] = useState('nutrienti');

    const days = scope === 'avg' ? dietDays : dietDays.filter((d) => d.id === scope);
    const profile = { sex: calcData?.sex, age: calcData?.age, weight: calcData?.weight, menopause: inMenopausa(patient) };
    const a = useMemo(() => (isOpen ? analyzePlan({ days: days.length ? days : dietDays, foodDB, drvDB, profile, mode, targets }) : null), [isOpen, scope, mode, dietDays, foodDB, drvDB, calcData, targets]); // eslint-disable-line react-hooks/exhaustive-deps
    const indices = useMemo(() => (a?.ready && view === 'indici' ? planIndices({ days: days.length ? days : dietDays, foodDB, analysis: a }) : null), [a, view]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!isOpen || !a) return null;

    const board = a.ready;
    const isWoman = calcData?.sex === 'F' && Number(calcData?.age) >= 18;

    return (
        <div className="dg-overlay" style={{ zIndex: 13000 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <style>{guidedCss + anCss}</style>
            <div className={`dg-modal ${board ? 'an-board' : ''}`} style={{ maxWidth: board ? '84rem' : '52rem' }}>
                <div className="flex items-center gap-3 px-5 sm:px-7 pt-5 pb-4 border-b border-[color:var(--line)] flex-none">
                    <div className="w-9 h-9 rounded-full grid place-items-center" style={{ background: 'var(--soft)' }}>
                        <i className="ph ph-stethoscope text-lg"></i>
                    </div>
                    <div className="flex-1 min-w-0">
                        <h2 className="text-[18px] font-semibold leading-tight">Analisi dei nutrienti</h2>
                        <p className="text-[12.5px] text-[color:var(--muted)] truncate">
                            {patient?.nome} {patient?.cognome} · {a.reference}
                        </p>
                    </div>
                    <button className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </div>

                <div className={board ? 'an-boardbody' : 'flex-1 overflow-y-auto p-5 sm:p-7'}>
                    <div className={board ? 'an-boardbar' : 'contents'}>
                    <div className="seg mb-4" role="tablist" aria-label="Vista">
                        {[['nutrienti', 'Nutrienti'], ['indici', 'Indici']].map(([k, l]) => (
                            <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>
                        ))}
                    </div>
                    {/* Cosa si sta analizzando */}
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {dietDays.length > 1 && (
                            <button className={`dg-chip row ${scope === 'avg' ? 'on' : ''}`} onClick={() => setScope('avg')}>
                                Media dei giorni
                            </button>
                        )}
                        {dietDays.map((d) => (
                            <button key={d.id} className={`dg-chip row ${scope === d.id || (dietDays.length === 1 && scope === 'avg') ? 'on' : ''}`} onClick={() => setScope(d.id)}>
                                {d.title}
                            </button>
                        ))}
                    </div>
                    {isWoman && (
                        <div className="flex gap-1.5 mt-3 flex-wrap items-center">
                            <span className="text-[12.5px] text-[color:var(--muted)] mr-1">Riferimento:</span>
                            {[
                                ['standard', 'Standard'],
                                ['pregnant', 'Gravidanza'],
                                ['lactating', 'Allattamento'],
                            ].map(([k, l]) => (
                                <button key={k} className={`dg-mini ${mode === k ? 'on' : ''}`} onClick={() => setMode(k)}>
                                    {l}
                                </button>
                            ))}
                        </div>
                    )}
                    </div>
                    {a.missingProfile.length > 0 && <p className="dg-warn">{cosaManca(a.missingProfile)} Completa i dati negli Obiettivi per un confronto preciso.</p>}

                    {!a.ready ? (
                        <div className="text-center py-14">
                            <div className="mx-auto w-14 h-14 rounded-full grid place-items-center text-2xl" style={{ background: 'var(--soft)' }}>
                                <i className="ph ph-fork-knife"></i>
                            </div>
                            <p className="dg-h !text-[22px] mt-4">Non c’è ancora niente da analizzare</p>
                            <p className="dg-sub">Aggiungi degli alimenti al menù e l’analisi comparirà qui.</p>
                        </div>
                    ) : (
                        <>
                            {view === 'indici' ? <IndicesPanel data={indices} /> : <NutrientsPanel a={a} foodDB={foodDB} giorni={days.length ? days : dietDays} dietDays={dietDays} setDietDays={setDietDays} />}
                            <p className="an-boardfoot">
                                {view === 'indici' ? 'Medie al giorno. Sono stime sulla qualità del piano: non sostituiscono la valutazione clinica.' : 'Medie al giorno, riferimenti EFSA. Sono stime: non sostituiscono la valutazione clinica.'}
                                {view !== 'indici' && a.unmatched.length > 0 && ` Fuori dal conto di vitamine e minerali, perché non sono nel database: ${a.unmatched.slice(0, 3).join(', ')}${a.unmatched.length > 3 ? ` e altri ${a.unmatched.length - 3}` : ''}.`}
                                {view !== 'indici' && onOpenDrv && <> <button className="an-ref" onClick={onOpenDrv}>Vedi i riferimenti</button></>}
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

const anCss = `
.an-board.an-board { height: calc(100dvh - 32px); max-height: none; }
.an-boardbody { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 12px; padding: 14px 24px 12px; }
.an-boardbar { flex: none; display: flex; align-items: center; gap: 14px; min-width: 0; overflow-x: auto; scrollbar-width: none; } .an-boardbar::-webkit-scrollbar { display: none; } .an-boardbar > * { flex: none !important; margin: 0 !important; padding: 0 !important; flex-wrap: nowrap !important; } .an-boardbar > .seg { padding: 3px !important; }
.an-boardfoot { flex: none; text-align: center; font-size: 12px; line-height: 1.35; color: var(--muted); } .an-ref.an-ref { display: inline; min-height: 0; padding: 0; background: none; border: 0; font: inherit; color: inherit; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
@media (max-width: 767px) { .an-board.an-board { height: 100dvh; } .an-boardbody { gap: 8px; padding: 8px 10px calc(6px + env(safe-area-inset-bottom)); } .an-boardfoot { font-size: 10.5px; } }
`;
