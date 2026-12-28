import React from 'react';
import { CollapsibleSection, Card } from '../../../components/ui/Card';
import { InputGroup, TextAreaGroup } from '../../../components/ui/InputGroup';
import { BivaChart } from '../../../components/charts/BivaChart';
import { BivaGrafici } from '../../../components/charts/BivaGrafici';
import { stimaBiva, gruppiBiva, notaBiva, popolazioneDi } from '../../../logic/biva';

export const BioimpedanceSection = ({ activeSection, monoPhA, rawRz, rawXc, rzH, sectionRefs, setActiveSection, updateDraft, visitDraft, xcH, sesso, eta, gravidanza }) => {
    const sport = visitDraft.biva_sport === '1';
    const biva = stimaBiva(visitDraft, { sesso, eta });
    const gruppi = gruppiBiva(biva);
    // i numeri che si cercano per primi, subito sotto i dati; il resto nella tabella completa
    const principali = gruppi.flatMap((g) => g.righe).filter((r) => ['tbw', 'bcm', 'smm', 'fm'].includes(r.k));
    return (
        <div ref={(el) => (sectionRefs.current['bioimpedenza'] = el)} className="scroll-mt-40">
            <CollapsibleSection
                title="Bioimpedenziometria"
                isOpen={activeSection === 'bioimpedenza'}
                onToggle={() => setActiveSection(activeSection === 'bioimpedenza' ? null : 'bioimpedenza')}
            >
                <div className="nv-biva grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 mb-8">
                    <div className="space-y-6">
                        <Card gruppo="Dati" title="Dati bioelettrici" icon="ph-lightning-slash">
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <InputGroup label="Rz (Resistenza)" placeholder="Ohm" name="biva_rz" value={rawRz || ''} onChange={updateDraft} />
                                <InputGroup label="Xc (Reattanza)" placeholder="Ohm" name="biva_xc" value={rawXc || ''} onChange={updateDraft} />
                            </div>
                            <label className="flex justify-between items-center gap-3 mb-4 min-h-[44px] text-sm font-medium cursor-pointer">
                                Sportivo, si allena molto
                                <input type="checkbox" className="w-5 h-5" checked={sport} onChange={(e) => updateDraft('biva_sport', e.target.checked ? '1' : '')} />
                            </label>
                            <div className="flex justify-between items-center rounded-xl p-4 bg-[color:var(--soft)]">
                                <span className="text-sm font-medium text-[color:var(--muted)]">Angolo di fase</span>
                                <span className="text-3xl font-bold tracking-tight">{monoPhA ? monoPhA.toFixed(1) + '°' : '--'}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4 mt-4">
                                <div className="rounded-xl p-3 bg-[color:var(--soft)]">
                                    <span className="text-xs text-[color:var(--muted)] font-medium block">Rz/H</span>
                                    <span className="text-lg font-bold">{rzH}</span>
                                </div>
                                <div className="rounded-xl p-3 bg-[color:var(--soft)]">
                                    <span className="text-xs text-[color:var(--muted)] font-medium block">Xc/H</span>
                                    <span className="text-lg font-bold">{xcH}</span>
                                </div>
                                {principali.map((r) => (
                                    <div key={r.k} className="rounded-xl p-3 bg-[color:var(--soft)]">
                                        <span className="text-xs text-[color:var(--muted)] font-medium block">{r.l}</span>
                                        <span className="text-lg font-bold">{r.v} <small className="text-xs font-medium text-[color:var(--muted)]">{r.u}</small></span>
                                    </div>
                                ))}
                            </div>
                            {biva?.manca && <p className="nv-biva-nota">{biva.manca}</p>}
                        </Card>
                        <Card gruppo="Note" title="Note BIVA" icon="ph-note-pencil">
                            <TextAreaGroup
                                label="Note:"
                                placeholder="Osservazioni..."
                                name="note_biva"
                                value={visitDraft.note_biva || ''}
                                onChange={updateDraft}
                                rows={4}
                            />
                        </Card>
                    </div>
                    <div data-gruppo="Grafico" className="nv-biva-chart h-full min-h-[500px]">
                        <BivaChart rz={visitDraft.biva_rz} xc={visitDraft.biva_xc} h={visitDraft.altezza} pop={popolazioneDi(String(sesso || '').toUpperCase() === 'F' ? 'F' : 'M', eta, sport)} />
                    </div>
                    <div data-gruppo="Stime" className="nv-biva-out">
                        <h4>Stime dalla bioimpedenza</h4>
                        {!biva && <p className="nv-biva-nota">Inserisci resistenza e reattanza: acqua, massa cellulare e muscolo compaiono qui.</p>}
                        {biva?.manca && <p className="nv-biva-nota">{biva.manca}</p>}
                        {biva?.stime && gravidanza && <p className="nv-biva-nota" style={{ color: 'var(--warn)' }}>In gravidanza queste stime non sono affidabili.</p>}
                        {biva?.stime && <BivaGrafici biva={biva} vettore={false} />}
                        {biva && (
                            <div className="nv-biva-gruppi">
                                {gruppi.map((g) => (
                                    <dl key={g.titolo}>
                                        <h5>{g.titolo}</h5>
                                        {g.righe.map((r) => (
                                            <div key={r.k}>
                                                <dt>{r.l}{r.nota && <small>{r.nota}</small>}</dt>
                                                <dd>{r.v}{r.u && <small> {r.u}</small>}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                ))}
                            </div>
                        )}
                        {biva?.stime && <p className="nv-biva-nota">{notaBiva(biva)}</p>}
                    </div>
                </div>
            </CollapsibleSection>
        </div>
    );
};
