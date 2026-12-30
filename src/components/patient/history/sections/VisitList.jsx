import React, { useContext, useState } from 'react';
import { NavSlot } from '../../../../stile/PatientNav';
import ReactDOM from 'react-dom';
import { ListaStorico } from './ListaStorico';
import { fmtKg, fmtDelta } from './historyFormat';
import { tonoPeso, versoPeso } from '../../../../logic/peso';

// che cosa è stato fatto in una visita: documenti firmati quel giorno, misure, esami, piano alimentare, scheda di allenamento
const MEASURE_KEYS = /^(peso|altezza|cm_|circ_|pl_|dm_|biva_)/;
const LAB_KEYS = /^(bg_|bl_|br_|bt_)/;
const doneIn = (visit, patient, hasDiet) => {
    const d = visit.dettagli || {};
    const day = String(visit.data || '').slice(0, 10);
    const filled = (re) => visit.peso || Object.keys(d).some((k) => re.test(k) && String(d[k] ?? '').trim() !== '');
    const docs = Object.values(patient?.documenti || {}).some((x) => x && [x.dataFirma, x.dataConsegna].some((t) => String(t || '').slice(0, 10) === day));
    const plan = (patient?.allenamento?.schede || []).some((sc) => String(sc.data || '').slice(0, 10) === day);
    return [docs && 'documenti', filled(MEASURE_KEYS) && 'misure', Object.keys(d).some((k) => LAB_KEYS.test(k) && String(d[k] ?? '').trim() !== '') && 'esami', hasDiet && 'dieta', plan && 'scheda'].filter(Boolean);
};

export const VisitList = ({ patient, filteredVisits, events = [], recipes = {}, onPrintMenu, onOpenChef, onInvoice, onPrintInvoice, getDietBadge, getWeightDelta, handleDelete, onOpenDiet, setSearchTerm, setSelectedVisit, sortedVisits, onOpenTraining, onPreviewScheda, onDeleteScheda, trainingLabel, searchTerm }) => {
    const [menuView, setMenuView] = useState(null); // menù-evento di cui si legge la carta
    const [noteVisit, setNoteVisit] = useState(null); // visita di cui si legge la nota
    const nuovo = !!useContext(NavSlot);
    const stop = (fn) => (e) => {
        e.stopPropagation();
        fn(e);
    };
    // i menù associati al paziente stanno nello storico come eventi speciali, ordinati per data insieme alle visite
    const created = (m) => (/\d{10,}/.test(m.id) ? new Date(Number(String(m.id).match(/\d{10,}/)[0])).toISOString().slice(0, 10) : '1970-01-01');
    const rows = [...filteredVisits, ...events.map((m) => ({ ev: m, id: m.id, data: m.event?.date || created(m) }))].sort((a, b) => new Date(b.data) - new Date(a.data));
    const dialogs = (
        <>
            {menuView &&
                ReactDOM.createPortal(
                    <div className="sheet-back" onClick={() => setMenuView(null)}>
                        <div className="sheet" style={{ background: "color-mix(in srgb, var(--paper) 94%, #fff)" }} onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-start gap-4">
                                <div>
                                    <h3 className="text-[19px] font-semibold tracking-[-0.01em] text-[color:var(--ink)]">{menuView.title}</h3>
                                    <p className="text-[13px] text-[color:var(--muted)] mt-0.5">{[menuView.event?.kind, menuView.event?.name, menuView.event?.location].filter(Boolean).join(' · ') || 'Evento speciale'}</p>
                                </div>
                                <button onClick={() => setMenuView(null)} className="hs-icon" aria-label="Chiudi"><i className="ph ph-x"></i></button>
                            </div>
                            <div className="mt-4 max-h-[60vh] overflow-y-auto grid gap-4">
                                {(menuView.sections || []).map((sec) => (
                                    <div key={sec.id}>
                                        <p className="text-[11px] font-semibold tracking-[.16em] uppercase text-[color:var(--muted)]">{sec.name}</p>
                                        {(sec.dishes || []).map((d, i) => <p key={i} className="text-[15px] text-[color:var(--ink)] mt-1">{recipes[d.rid ?? d] || '—'}</p>)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            {noteVisit &&
                ReactDOM.createPortal(
                    <div className="sheet-back" onClick={() => setNoteVisit(null)}>
                        <div className="sheet" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-start gap-4">
                                <div>
                                    <h3 className="text-[19px] font-semibold tracking-[-0.01em] text-[color:var(--ink)]">Nota della visita</h3>
                                    <p className="text-[13px] text-[color:var(--muted)] mt-0.5">{new Date(noteVisit.data).toLocaleDateString('it-IT', { dateStyle: 'long' })}</p>
                                </div>
                                <button onClick={() => setNoteVisit(null)} className="hs-icon" aria-label="Chiudi">
                                    <i className="ph ph-x"></i>
                                </button>
                            </div>
                            <p className="mt-4 text-[15px] text-[color:var(--ink)] whitespace-pre-wrap leading-relaxed max-h-[60vh] overflow-y-auto">{noteVisit.note}</p>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
    const day = (d) => new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
    const icon = (label, text, onClick) => <button title={label} aria-label={label} onClick={stop(onClick)} className="nv-link">{text}</button>;
    const invoiceButtons = (inv, onNew) => onInvoice && (
        <>
            {inv && onPrintInvoice && icon('Apri il PDF della fattura', `PDF ${inv.prefisso || ''}${inv.numero}/${inv.anno}`, () => onPrintInvoice(inv))}
            {inv ? icon('Modifica la fattura o lo stato del pagamento', 'Modifica', () => onNew(inv)) : icon('Crea la fattura', 'Crea fattura', () => onNew(inv))}
        </>
    );
    const firstVisit = [...sortedVisits].reverse().find((v) => !v.note?.includes('Solo Dieta'));
    const verso = versoPeso(patient); // verde = va dalla parte giusta per questo paziente

    if (nuovo) {
        // ogni scheda sta sulla riga della visita di quel giorno; quelle di altri giorni hanno una riga loro
        const schede = patient?.allenamento?.schede || [];
        const dayOf = (d) => String(d || '').slice(0, 10);
        const used = new Set();
        const lines = rows.map((r) => {
            const mine = r.ev ? [] : schede.filter((sc) => !used.has(sc.id) && dayOf(sc.data) === dayOf(r.data));
            mine.forEach((sc) => used.add(sc.id));
            return { ...r, mine };
        });
        if (!searchTerm) schede.filter((sc) => !used.has(sc.id)).forEach((sc) => lines.push({ only: true, id: sc.id, data: sc.data, mine: [sc] }));
        lines.sort((x, y) => new Date(y.data) - new Date(x.data));
        const training = (list) => list.map((sc) => (
            <button key={sc.id} className="nv-link nv-block" onClick={stop(() => onOpenTraining && onOpenTraining(sc.id))} title="Apri la scheda">
                {sc.titolo || 'Scheda'}: {trainingLabel(sc).toLowerCase()}
            </button>
        ));
        return (
            <div className="nv-page">
                <table className="nv-grid nv-history">
                    <thead>
                        <tr><th>Data</th><th>Tipo</th><th>Peso kg</th><th>Variazione</th><th>Dieta</th><th>Allenamento</th><th>Fattura</th><th aria-label="Elimina"></th></tr>
                    </thead>
                    <tbody>
                        {lines.map((visit) => {
                            if (visit.only) {
                                return (
                                    <tr key={visit.id}>
                                        <td><b>{day(visit.data)}</b></td>
                                        <td>Solo allenamento</td>
                                        <td></td><td></td><td></td>
                                        <td>{training(visit.mine)}</td>
                                        <td></td><td></td>
                                    </tr>
                                );
                            }
                            if (visit.ev) {
                                const m = visit.ev;
                                return (
                                    <tr key={m.id}>
                                        <td>{day(visit.data)}</td>
                                        <td>
                                            Menù<small>{m.title}</small>
                                            {icon('Vedi il menù', 'Vedi', () => setMenuView(m))}
                                            {onPrintMenu && icon('Stampa il menù', 'Stampa', () => onPrintMenu(m))}
                                            {onOpenChef && icon('Apri in Chef', 'Chef', () => onOpenChef(m.id))}
                                        </td>
                                        <td></td><td></td><td></td><td></td>
                                        <td>{invoiceButtons((patient.fatture || []).find((f) => f.menuId === m.id), (inv) => onInvoice(null, inv, m))}</td>
                                        <td></td>
                                    </tr>
                                );
                            }
                            const onlyPlan = visit.note?.includes('Solo Dieta');
                            const hasDiet = (visit.dettagli?.diet_plan_data || []).some?.((d) => (d.meals || []).some((m) => (m.items || []).length > 0));
                            const badge = hasDiet || visit.dietStatus === 'todo' ? getDietBadge(visit.dietStatus) : { label: 'Nessun piano' };
                            const delta = getWeightDelta(visit, 0, sortedVisits);
                            const first = !onlyPlan && firstVisit && firstVisit.id === visit.id;
                            const open = () => (onlyPlan ? onOpenDiet && onOpenDiet(visit) : setSelectedVisit(visit));
                            return (
                                <tr key={visit.id} className="nv-row" tabIndex={0} onClick={open} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && open()}>
                                    <td><b>{day(visit.data)}</b></td>
                                    <td>
                                        {onlyPlan ? 'Solo piano' : first ? 'Prima visita' : 'Controllo'}
                                        <small>{onlyPlan ? String(visit.dettagli?.diet_meta?.name || '').trim() : doneIn(visit, patient, false).filter((x) => x !== 'scheda').join(', ')}</small>
                                        {visit.note && !onlyPlan && icon('Leggi la nota', 'Nota', () => setNoteVisit(visit))}
                                    </td>
                                    <td>{onlyPlan ? '' : fmtKg(visit.peso)}</td>
                                    <td style={{ color: tonoPeso(delta, verso) }}>{delta === null ? '' : fmtDelta(delta)}</td>
                                    <td>
                                        <button className="nv-link" title="Apri la dieta" onClick={stop(() => onOpenDiet && onOpenDiet(visit))}>{badge.label}</button>
                                    </td>
                                    <td>{visit.mine.length ? training(visit.mine) : <span className="nv-none">Nessuna scheda</span>}</td>
                                    <td>{invoiceButtons((patient.fatture || []).find((f) => String(f.visitaId) === String(visit.id)), (inv) => onInvoice(visit, inv, null, onlyPlan ? 'dieta' : first ? 'prima' : 'controllo'))}</td>
                                    <td>
                                        <button title="Elimina visita" onClick={stop((e) => handleDelete(e, visit))} className="nv-link is-del">Elimina</button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredVisits.length === 0 && <p className="nv-empty">Nessuna visita in questa data. <button className="nv-link" onClick={() => setSearchTerm('')}>Mostra tutte</button></p>}
                {dialogs}
            </div>
        );
    }

    return (
        <>
            <ListaStorico
                patient={patient} filteredVisits={filteredVisits} sortedVisits={sortedVisits} events={events} searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                primaVisita={firstVisit} verso={verso} statoPiano={getDietBadge} getWeightDelta={getWeightDelta}
                fatto={(v) => doneIn(v, patient, false).filter((x) => x !== 'scheda')}
                handleDelete={handleDelete} onDeleteScheda={onDeleteScheda} onOpenDiet={onOpenDiet} onPreviewScheda={onPreviewScheda} setSelectedVisit={setSelectedVisit}
                onNota={setNoteVisit} onMenu={setMenuView} onPrintMenu={onPrintMenu} onOpenChef={onOpenChef} onInvoice={onInvoice} onPrintInvoice={onPrintInvoice}
            />
            {dialogs}
        </>
    );
};
