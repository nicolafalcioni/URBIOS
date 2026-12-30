import React from 'react';
import { InvoiceIcon } from '../../../../invoices/InvoiceIcon';
import { planName, planSummaryOf } from '../../diet/guided/guidedLogic';
import { schedaSummary } from '../../training/guided/trainingGuidedLogic';
import { tonoPeso } from '../../../../logic/peso';
import { fmtKg, fmtDelta } from './historyFormat';
import { righeStorico } from './righeStorico';

const stop = (fn) => (e) => {
    e.stopPropagation();
    fn(e);
};
const Tasto = ({ nome, icona, onClick, tipo = '', children }) => (
    <button type="button" title={nome} aria-label={nome} onClick={stop(onClick)} className={`hs-icon ${tipo}`}>{children || <i className={`ph ${icona}`}></i>}</button>
);

// una riga: la data a sinistra (solo la prima del giorno), poi che cos'è, a che punto è, i tasti
const Riga = ({ data, prima, ultima, evento, tipo, titolo, sotto, tono, onApri, apri, stato, nota, tasti }) => {
    const d = new Date(`${data}T12:00:00`);
    return (
        <div className={`hs-step ${ultima ? 'is-latest' : ''} ${prima ? '' : 'is-segue'}`}>
            {prima ? (
                <div className={`hs-tile-date ${evento ? 'is-event' : ''}`} aria-hidden="true">
                    <b>{d.getDate()}</b>
                    <span>{d.toLocaleDateString('it-IT', { month: 'short' })}</span>
                    <span>{d.getFullYear()}</span>
                </div>
            ) : <span aria-hidden="true"></span>}
            <div onClick={onApri} className={`hs-card is-riga ${evento ? 'is-event' : ''}`} style={onApri ? undefined : { cursor: 'default' }}>
                {/* tutta la scheda si apre: il tasto vero sta sotto agli altri, non li contiene */}
                {onApri && <button type="button" className="hs-apri" onClick={stop(onApri)} title={apri} aria-label={`${apri}, ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`}></button>}
                <div className="hs-first">
                    <div className="hs-l1"><span className="hs-when-type">{tipo}</span></div>
                    <div className="hs-l2">{titolo}{nota}</div>
                    <div className="hs-l3" style={tono ? { color: tono } : undefined}>{sotto}</div>
                </div>
                <div className="hs-status-cell">
                    <div className="hs-diet" style={{ '--tone': stato.tone || 'var(--ink)', '--tone-bg': stato.bg || 'var(--soft)' }}>
                        <span className="hs-diet-ico"><i className={`ph ${stato.icona}`}></i></span>
                        <span className="min-w-0">
                            <span className="hs-l2" style={{ color: 'var(--tone)' }}><span className="truncate">{stato.nome}</span></span>
                            <span className="hs-l3">
                                {stato.passo >= 0 ? (
                                    <span className="hs-diet-steps" title="Bozza, pronto, consegnato">{[1, 2, 3].map((n) => <i key={n} className={n <= stato.passo ? 'on' : ''}></i>)}</span>
                                ) : <span className="truncate">{stato.sotto}</span>}
                            </span>
                        </span>
                    </div>
                </div>
                <div className="hs-actions">
                    {tasti}
                    {onApri && <i className="ph ph-caret-right hs-chevron" aria-hidden="true"></i>}
                </div>
            </div>
        </div>
    );
};

// Lo Storico (tutti gli aspetti tranne Nuovo): visita, piano e scheda su tre righe, anche dello stesso giorno
export const ListaStorico = ({ patient, filteredVisits, sortedVisits, events, searchTerm, setSearchTerm, primaVisita, verso, fatto, statoPiano, getWeightDelta, handleDelete, onDeleteScheda, onOpenDiet, onPreviewScheda, setSelectedVisit, onNota, onMenu, onPrintMenu, onOpenChef, onInvoice, onPrintInvoice }) => {
    const righe = righeStorico({ visite: filteredVisits, schede: patient?.allenamento?.schede, eventi: events, filtro: searchTerm });
    const fattura = (inv, nuova) => onInvoice && (
        <>
            {inv && onPrintInvoice && <Tasto nome="Ristampa la fattura" icona="ph-printer" onClick={() => onPrintInvoice(inv)} />}
            <Tasto nome={inv ? `Fattura ${inv.prefisso || ''}${inv.numero}/${inv.anno}` : 'Crea la fattura'} onClick={() => nuova(inv)}><InvoiceIcon /></Tasto>
        </>
    );
    const testo = (t) => <span className="truncate">{t}</span>;
    const piano = (stato) => { const b = statoPiano(stato); return { nome: b.label, passo: b.step, tone: b.tone, bg: b.bg, icona: b.icon }; };

    const disegna = (r) => {
        const base = { data: r.data, prima: r.primaDelGiorno, ultima: r.data === righe[0].data };
        if (r.tipo === 'visita') {
            const v = r.visita, delta = getWeightDelta(v, 0, sortedVisits), prima = primaVisita?.id === v.id, cose = fatto(v);
            return (
                <Riga key={r.id} {...base} tipo={prima ? 'Prima visita' : 'Visita di controllo'} apri="Apri il dettaglio della visita" onApri={() => setSelectedVisit(v)}
                    titolo={<span className="hs-kg">{fmtKg(v.peso)}<small>kg</small></span>}
                    nota={v.note && v.note !== 'Nessuna nota principale' && <Tasto nome="Leggi la nota" icona="ph-note" tipo="is-sm is-note" onClick={() => onNota(v)} />}
                    tono={tonoPeso(delta, verso)}
                    sotto={delta === null ? null : <><i className={`ph-bold ${delta < 0 ? 'ph-arrow-down-right' : delta > 0 ? 'ph-arrow-up-right' : 'ph-minus'}`}></i><b>{fmtDelta(delta)} kg</b><span className="text-[color:var(--muted)]">dalla precedente</span></>}
                    stato={{ icona: 'ph-stethoscope', nome: 'Visita', sotto: cose.join(', ') || 'misure' }}
                    tasti={<>{fattura((patient.fatture || []).find((f) => String(f.visitaId) === String(v.id)), (inv) => onInvoice(v, inv))}<Tasto nome="Elimina la visita" icona="ph-trash" tipo="is-danger" onClick={(e) => handleDelete(e, v)} /></>} />
            );
        }
        if (r.tipo === 'piano') {
            const v = r.visita;
            return (
                <Riga key={r.id} {...base} tipo="Piano alimentare" apri="Apri il piano alimentare" onApri={() => onOpenDiet(v)} titolo={testo(planName(v) || 'Dieta')} sotto={testo(planSummaryOf(v))} stato={{ ...piano(v.dietStatus), icona: 'ph-fork-knife' }}
                    tasti={r.solo && <>{fattura((patient.fatture || []).find((f) => String(f.visitaId) === String(v.id)), (inv) => onInvoice(v, inv, null, 'dieta'))}<Tasto nome="Elimina il piano" icona="ph-trash" tipo="is-danger" onClick={(e) => handleDelete(e, v)} /></>} />
            );
        }
        if (r.tipo === 'scheda') {
            const s = r.scheda;
            return (
                <Riga key={r.id} {...base} tipo="Allenamento" apri="Apri la scheda di allenamento" onApri={() => onPreviewScheda(s)} titolo={testo(s.titolo || 'Scheda')} sotto={testo(schedaSummary(s))} stato={{ ...piano(s.stato || 'draft'), icona: 'ph-barbell' }}
                    tasti={<Tasto nome="Elimina la scheda" icona="ph-trash" tipo="is-danger" onClick={() => onDeleteScheda(s)} />} />
            );
        }
        const m = r.evento, piatti = (m.sections || []).reduce((n, x) => n + (x.dishes || []).filter((d) => (d.rid ?? d)).length, 0);
        return (
            <Riga key={r.id} {...base} evento tipo="Evento speciale" titolo={testo(m.title)} sotto={testo(m.event?.name || m.subtitle || '')} stato={{ icona: 'ph-chef-hat', nome: 'Menù', sotto: `${(m.sections || []).length} portate, ${piatti} piatti` }}
                tasti={
                    <>
                        <Tasto nome="Vedi il menù" icona="ph-eye" onClick={() => onMenu(m)} />
                        {fattura((patient.fatture || []).find((f) => f.menuId === m.id), (inv) => onInvoice(null, inv, m))}
                        {onPrintMenu && <Tasto nome="Stampa il menù" icona="ph-printer" onClick={() => onPrintMenu(m)} />}
                        {onOpenChef && <Tasto nome="Apri in Chef" icona="ph-chef-hat" onClick={() => onOpenChef(m.id)} />}
                    </>
                } />
        );
    };

    return (
        <div className="hs-list stagger">
            {righe.map(disegna)}
            {righe.length === 0 && (
                <div className="text-center py-14">
                    <p className="text-[15px] font-semibold text-[color:var(--ink)]">Niente in questa data</p>
                    <button onClick={() => setSearchTerm('')} className="mt-2 text-[13px] font-medium text-[color:var(--accent)] underline underline-offset-4">Mostra tutto</button>
                </div>
            )}
        </div>
    );
};
