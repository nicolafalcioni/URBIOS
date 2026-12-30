import React, { useEffect, useRef, useState } from 'react';
import { SECTIONS, countFilled } from '../data/visitSections';
import { dieteSospese, hasDraftData, schedeSospese } from '../data/sospesi';

// "oggi alle 14:32", oppure "9 dicembre alle 09:05"
const quando = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const giorno = d.toDateString() === new Date().toDateString() ? 'oggi' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
    return `${giorno} alle ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
};

const Riga = ({ icona, titolo, sotto, togli, onTogli, onRiprendi }) => {
    const [sicuro, setSicuro] = useState(false);
    return (
        <div className="st-plan w-full">
            <i className={`ph ${icona} st-plan-ico`} aria-hidden="true"></i>
            <span className="min-w-0 flex-1 text-left">
                <b>{titolo}</b>
                <small>{sotto}</small>
            </span>
            <button className="vw-chip" style={sicuro ? { color: 'var(--bad)', borderColor: 'var(--bad)' } : undefined} onClick={() => { if (sicuro) onTogli(); setSicuro(!sicuro); }} onBlur={() => setSicuro(false)}>
                {sicuro ? 'Confermi?' : togli}
            </button>
            <button className="vw-chip" style={{ background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' }} onClick={onRiprendi} aria-label={`Riprendi: ${titolo}`}>Riprendi</button>
        </div>
    );
};

// Sotto "Che visita è?": tutto ciò che è a metà. La visita non salvata, le diete e le schede da finire, ognuna con la sua riga.
// Quelle terminate stanno nello Storico.
export const VisitLog = ({ draft, onResume, onDiscard, draftAt, visits = [], onResumeDiet, onDropDiet, schede = [], onResumeTraining, onDropTraining, inVista }) => {
    const qui = useRef(null);
    // si arriva da «Vai a Da finire»: dopo che il cambio di scheda ha riportato la pagina in cima
    useEffect(() => {
        if (!inVista) return undefined;
        const t = setTimeout(() => qui.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
        return () => clearTimeout(t);
    }, [inVista]);
    const diete = dieteSospese(visits);
    const lavori = schedeSospese(schede);
    const bozza = hasDraftData(draft);
    if (!bozza && !diete.length && !lavori.length) return null;
    const fatti = SECTIONS.filter((s) => !s.countPatient && countFilled(s, draft) > 0).map((s) => s.short);
    const modificata = (iso) => (iso ? `modificata ${quando(iso)}` : '');
    const giorno = (d) => (d ? `del ${new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}` : '');

    return (
        <div ref={qui} className="st-plans rise" style={{ animationDelay: '.3s' }}>
            <div className="st-plans-head">
                <h3>Da finire</h3>
            </div>
            <div className="flex flex-col gap-2">
                {bozza && (
                    <Riga icona="ph-stethoscope" titolo="Visita" sotto={[fatti.length ? `Compilato: ${fatti.join(', ')}` : 'Non ancora salvata', modificata(draftAt)].filter(Boolean).join(', ')}
                        togli="Elimina" onTogli={onDiscard} onRiprendi={onResume} />
                )}
                {diete.map((x) => (
                    <Riga key={x.id} icona="ph-fork-knife" titolo="Piano alimentare" sotto={[x.nome || giorno(x.data), modificata(x.quando)].filter(Boolean).join(', ')}
                        togli="Togli" onTogli={() => onDropDiet(x.id)} onRiprendi={() => onResumeDiet(x.id)} />
                ))}
                {lavori.map((x) => (
                    <Riga key={x.id} icona="ph-barbell" titolo="Scheda di allenamento" sotto={[x.nome || giorno(x.data), modificata(x.quando)].filter(Boolean).join(', ')}
                        togli="Togli" onTogli={() => onDropTraining(x.id)} onRiprendi={() => onResumeTraining(x.id)} />
                ))}
            </div>
        </div>
    );
};
