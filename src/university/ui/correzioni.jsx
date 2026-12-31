import React, { useEffect, useRef, useState } from 'react';
import { annotaCorrezioni, correzioni, inParole } from '../logic/correzioni';
import { modificaSoggetto } from '../logic/studio';
import { Motivo } from './Caso';

const PROPOSTE = ['Errore di trascrizione', 'Verifica sul documento originale', 'Misurazione ripetuta', 'Unità di misura errata'];
let ultimo = ''; // più correzioni di fila hanno spesso lo stesso motivo: si propone per primo
const applica = (fns, s) => fns.reduce((x, f) => f(x), s);

// Cambiare un dato già salvato chiede il motivo. Finché non c'è, la modifica resta una bozza: nell'archivio c'è ancora il valore di prima.
// `chiave` cambia quando si riapre la scheda: da lì ciò che è scritto vale come salvato. → { sogg da mostrare, cambia(fn, subito), dialogo }
export const useCorrezioni = ({ studio, sogg, onStudio, chiave, onFine }) => {
    const r = useRef({ chiave, salvato: sogg, bozza: [] }).current, [chiede, setChiede] = useState(false), [, ridisegna] = useState(0);
    if (r.chiave !== chiave) { r.chiave = chiave; r.salvato = sogg; r.bozza = []; }
    const lista = r.bozza.length ? correzioni(studio, r.salvato, sogg, applica(r.bozza, sogg)) : [];
    const cambia = (fn, subito) => {
        const fns = [...r.bozza, fn];
        if (!correzioni(studio, r.salvato, sogg, applica(fns, sogg)).length) { r.bozza = []; onStudio((s) => modificaSoggetto(s, sogg.id, (x) => applica(fns, x))); ridisegna((n) => n + 1); return; }
        r.bozza = fns;
        // mentre si scrive si aspetta di uscire dalla casella; una scelta è già finita
        if (!subito && document.activeElement?.matches('input, textarea')) ridisegna((n) => n + 1); else setChiede(true);
    };
    const registra = (motivo) => {
        const fns = r.bozza;
        if (!fns.length) return;
        r.bozza = []; r.salvato = applica(fns, r.salvato);
        onStudio((s) => annotaCorrezioni(modificaSoggetto(s, sogg.id, (x) => applica(fns, x)), sogg.codice, lista, motivo));
    };
    r.registra = registra;
    useEffect(() => {
        const esce = () => r.bozza.length && setChiede(true);
        document.addEventListener('focusout', esce);
        return () => { document.removeEventListener('focusout', esce); r.registra('non indicato'); }; // si è usciti dalla schermata senza rispondere
    }, [r]);
    const chiudi = () => { const fatto = !r.bozza.length; r.bozza = []; setChiede(false); onFine?.(fatto); };
    return {
        sogg: r.bozza.length ? applica(r.bozza, sogg) : sogg, cambia,
        dialogo: chiede && lista.length > 0 && <Motivo titolo={`Correzione di ${sogg.codice}`} testo={<>{lista.slice(0, 4).map((x) => <React.Fragment key={inParole(x)}><b style={{ fontWeight: 500 }}>{inParole(x)}</b><br /></React.Fragment>)}{lista.length > 4 && <>e altre {lista.length - 4}<br /></>}Il valore precedente resta nell’audit trail.</>} conferma="Registra la correzione" proposte={[...new Set([ultimo, ...PROPOSTE].filter(Boolean))].slice(0, 5)} onFatto={(m) => { ultimo = m; registra(m); }} onClose={chiudi} />,
    };
};
