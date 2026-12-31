// SPENTA (31/12/2026): non è collegata a University.jsx. Per riaccenderla vanno riportati ai pezzi nuovi di ui/pezzi.jsx Testata, Box, Scelta e Copia.
import React, { useState } from 'react';
import { CASI_CLINICI_DEMO } from '../../components/Pazienti_demo/casiDemo.js';
import { FormuleSheet } from '../../components/patient/diet/guided/FormuleSheet';
import { PatientDetail } from '../../views/patientDetail/PatientDetail';
import { LEZIONI } from '../data/lezioni';
import { Box, Scelta, Testata } from './pezzi';

const GRUPPI = [...new Set(LEZIONI.map((l) => l.gruppo))];

// i numeri con cui il formulario mostra le applicazioni: una persona e una giornata inventate
const ESEMPIO = {
    calcData: { sex: 'F', weight: 65, height: 168, age: 28, formula: 'mifflin', weightTarget: 'actual', laf: 1.55, kcalAdjustPct: 0, distribution: [['Colazione', 20], ['Pranzo', 45], ['Cena', 35]].map(([name, value]) => ({ name, value })) },
    kcal: 2168, macro: { c: 50, p: 20, f: 30 }, laf: 0,
    day: { title: 'giornata di esempio', meals: [
        { id: 'm0', title: 'Colazione', items: [] },
        { id: 'm1', title: 'Pranzo', items: [
            { id: 'i0', name: 'Pasta di semola', kcal: 341, c: 73, p: 13.5, f: 1.2, weight: 90, subs: [{ id: 's0', name: 'Riso brillato', kcal: 334, c: 80.4, p: 6.7, f: 0.4, mode: 'kcal' }] },
            { id: 'i1', name: 'Olio di oliva extravergine', kcal: 899, c: 0, p: 0, f: 99.9, weight: 20, subs: [] },
            { id: 'i2', name: 'Petto di pollo', kcal: 100, c: 0, p: 23.3, f: 0.8, weight: 150, subs: [] },
        ] },
        { id: 'm2', title: 'Cena', items: [] },
    ] },
};

const Domanda = ({ d }) => {
    const [scelta, setScelta] = useState(null);
    return (
        <Box titolo={d.q} corpo={false}>
            <div role="radiogroup" aria-label={d.q}>{d.opzioni.map((o, i) => <Scelta key={o} unica on={scelta === i} esito={scelta === null ? '' : i === d.giusta ? 'is-giusta' : i === scelta ? 'is-sbagliata' : ''} label={o} onClick={() => setScelta(i)} />)}</div>
            {scelta !== null && <p className="un-corpo" role="status" style={{ borderTop: '1px solid var(--ink)' }}>{scelta === d.giusta ? 'Giusto.' : 'Non è questa.'} {d.perche}</p>}
        </Box>
    );
};

const Lezione = ({ l, dopo, onBack, onDopo }) => (
    <div className="un">
        <Testata onBack={onBack} titolo={l.gruppo} />
        <article className="un-pag is-stretta un-lez">
            <h2>{l.titolo}</h2><p className="un-muto">{l.minuti} minuti</p>
            {l.parti.map((x) => <section key={x.t}><h3>{x.t}</h3>{x.p.map((p) => <p key={p}>{p}</p>)}{x.elenco && <ul>{x.elenco.map((e) => <li key={e}>{e}</li>)}</ul>}</section>)}
            <h3>Prova a rispondere</h3>
            {l.domande.map((d) => <Domanda key={d.q} d={d} />)}
            {dopo && <button type="button" className="un-tasto is-pieno mt-6" onClick={onDopo}>{dopo.titolo}<i className="ph ph-arrow-right" /></button>}
        </article>
    </div>
);

export const Studia = ({ db, testata, dentro, setDentro }) => {
    const [formule, setFormule] = useState(false);
    const i = LEZIONI.findIndex((l) => l.id === dentro), caso = CASI_CLINICI_DEMO.find((p) => p.id === dentro);
    if (i >= 0) return <Lezione key={dentro} l={LEZIONI[i]} dopo={LEZIONI[i + 1]} onBack={() => setDentro(null)} onDopo={() => setDentro(LEZIONI[i + 1].id)} />;
    if (caso) return <div className="h-full"><PatientDetail patient={caso} onBack={() => setDentro(null)} onUpdateDb={() => {}} db={{ ...db, pazienti: CASI_CLINICI_DEMO }} readOnly /></div>;
    const riga = (id, titolo, nota, onClick) => <button key={id} type="button" className="un-scelta items-center" onClick={onClick}><span className="flex-1 min-w-0"><b>{titolo}</b></span><span className="un-muto">{nota}</span><i className="ph ph-caret-right" /></button>;
    const colonna = (nomi) => nomi.map((g) => <Box key={g} titolo={g} corpo={false}>{LEZIONI.filter((l) => l.gruppo === g).map((l) => riga(l.id, l.titolo, `${l.minuti} min`, () => setDentro(l.id)))}</Box>);
    return (
        <div className="un">
            {testata}
            <div className="un-pag">
                <div className="un-due">
                    <div>{colonna(GRUPPI.slice(0, 2))}</div>
                    <div>
                        {colonna(GRUPPI.slice(2))}
                        <Box titolo="Per fare pratica" corpo={false}>
                            {riga('formule', 'Formulario della dieta', 'formule e fonti', () => setFormule(true))}
                            {CASI_CLINICI_DEMO.map((p) => riga(p.id, `${p.nome} ${p.cognome}`, 'caso clinico', () => setDentro(p.id)))}
                        </Box>
                    </div>
                </div>
            </div>
            {formule && <FormuleSheet {...ESEMPIO} onClose={() => setFormule(false)} />}
        </div>
    );
};
