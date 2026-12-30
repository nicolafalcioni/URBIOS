import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMedia } from '../../../hooks/useCompact';
import { breve, chiave, conNote, indice, note } from './datiPaziente';
import { useDalPaziente } from './dalPazienteCtx';
import { annullabili, annullaCarico, scriviCarico } from '../training/guided/caricoDalPaziente';
import { dieteSeguite } from './aderenza';
import { idNota, noteDellaScheda, noteDelPiano, quanteNote } from './noteDelPiano';
import { schedeSeguite } from './schedeSeguite';
import { getSchede } from '../training/logic/trainingModel';
import { DalPazientePanel } from './DalPazientePanel';
import { Diario } from './diario/Diario';
import { Tendina } from './diario/Tendina';
import './dalPaziente.css';

export { DalPazienteCtx } from './dalPazienteCtx';

// «Dal paziente»: il richiamo, lo stato condiviso con i segni accanto a esercizi e pasti e ciò che si apre.
// Allenamento: il pannello affiancato (colonna su schermi larghi, cassetto o foglio su quelli stretti). Dieta: le note a tendina, che restano aperte mentre si scrive il piano, e la schermata `diario/`.
// `dieta` = { visitaId, days, setDays, foodDB, onApri, onScelte }: la dieta aperta. `scheda` = { id, data, stato, noteScelte, onScelte }: la scheda aperta. Quali note vi compaiono lo decide noteDelPiano.js; i carichi usati invece ci sono sempre tutti.
// → null finché il paziente non ha mandato niente: tutto il resto allora non compare
export const useStatoDalPaziente = ({ patient, tipo, nomi, weeks, setWeeks, dieta, scheda }) => {
    const dati = useMemo(() => indice(patient?.dallApp), [patient?.dallApp]);
    const visite = patient?.visite, schede = getSchede(patient), pianoId = dieta?.visitaId ?? scheda?.id;
    const qualiSchede = schede.map((s) => [s.id, s.data, s.stato, s.titolo].join('|')).join(); // scrivendo nella scheda aperta non si rifà il conto
    const tutte = useMemo(() => (tipo === 'dieta' ? dieteSeguite(patient) : schedeSeguite(patient)), [tipo, patient?.dallApp, tipo === 'dieta' ? visite : qualiSchede]); // eslint-disable-line react-hooks/exhaustive-deps
    const piano = useMemo(
        () => (tipo === 'dieta' ? noteDelPiano((visite || []).find((v) => v.id === pianoId), visite, tutte) : noteDellaScheda(scheda, schede, tutte)),
        [pianoId, tutte, visite, scheda?.data, scheda?.stato, scheda?.noteScelte] // eslint-disable-line react-hooks/exhaustive-deps
    );
    // accanto a un esercizio: i carichi di sempre, ma solo le note di questa scheda
    const suoi = useMemo(() => dati && (tipo === 'dieta' ? dati : { ...dati, esercizi: conNote(dati.esercizi, new Set(piano.gruppi.flatMap((g) => g.note).map(idNota)), idNota) }), [tipo, dati, piano]);
    const [aperto, setAperto] = useState(false);
    const [fuoco, setFuoco] = useState(null); // { k, t }: la voce da mostrare; nel diario { data, dieta }
    const [diario, setDiario] = useState(''); // '' chiuso · 'giorni' · 'aderenza'
    const [messi, setMessi] = useState({}); // carichi appena scritti, per poterli annullare
    // l'aspetto «Nuovo» ha già il menu a sinistra e le sue colonne: lì la terza ci sta solo su schermi molto larghi
    const largo = useMedia(`(min-width: ${document.documentElement.dataset.look === 'nuovo' ? 1500 : 1200}px) and (min-height: 501px)`);
    useEffect(() => { setAperto(false); setDiario(''); }, [patient?.id, pianoId]);
    if (!dati) return null;

    return {
        dati: suoi,
        tipo,
        pianoId,
        nomi,
        weeks,
        dieta,
        ...piano,
        // accanto a un pasto: le note del piano aperto, o quelle scelte per il piano nuovo
        notePasti: piano.gruppi.flatMap((g) => g.note).sort((a, b) => b.il - a.il),
        scegli: (note, si) => {
            const ids = new Set(piano.scelte);
            for (const n of note) ids[si ? 'add' : 'delete'](idNota(n));
            (dieta || scheda).onScelte([...ids]);
        },
        nome: patient.nome,
        aperto,
        largo,
        fuoco,
        apri: (nome) => {
            setFuoco(nome ? { k: chiave(nome), t: Date.now() } : null);
            setAperto(true);
        },
        chiudi: () => setAperto(false),
        diario,
        apriDiario: (vista, dove = null) => { setFuoco(dove); setDiario(vista); },
        chiudiDiario: () => setDiario(''),
        // da una nota al pasto nel piano: lo porta in vista e lo segna un momento; sul telefono apre la sua linguetta
        vai: (nome) => {
            const el = [...document.querySelectorAll('[data-pasto]')].find((x) => x.dataset.pasto === chiave(nome));
            if (!el) return;
            if (el.tagName === 'BUTTON') el.click();
            el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            el.classList.remove('dn-qua');
            void el.offsetWidth; // fa ripartire il segno se si tocca due volte
            el.classList.add('dn-qua');
        },
        carico: setWeeks && {
            serve: (bersaglio, kg) => scriviCarico(weeks, bersaglio, kg).cambi.length > 0,
            metti: (id, bersaglio, kg) => {
                const r = scriviCarico(weeks, bersaglio, kg);
                setWeeks(r.weeks);
                setMessi((m) => ({ ...m, [id]: { kg, cambi: r.cambi } }));
            },
            messo: (id) => (messi[id] && annullabili(weeks, messi[id].cambi) ? messi[id] : null),
            annulla: (id) => {
                setWeeks((w) => annullaCarico(w, messi[id].cambi));
                setMessi(({ [id]: _, ...m }) => m);
            },
        },
    };
};

export const Richiamo = () => {
    const dp = useDalPaziente();
    const tasto = useRef(null);
    const dieta = dp?.tipo === 'dieta';
    // un piano vecchio su cui non ha mandato niente: niente da mostrare, tanto meno le note di un'altra dieta
    if (!dp || (dieta && !dp.seguite.length)) return null;
    const n = dp.gruppi.reduce((t, g) => t + quanteNote(g), 0);
    const altra = dp.modo === 'scegli' && dp.seguite.some(quanteNote) ? (n ? 'scelte da te' : 'scegli le note') : '';
    return (
        <>
        <p className="dp-richiamo no-print">
            <button type="button" ref={tasto} aria-label={`Dal paziente${n > 0 ? `, ${note(n)}` : ""}`} className={dp.aperto ? "on" : ""} aria-expanded={dp.aperto} onClick={() => (dp.aperto ? dp.chiudi() : dp.apri())}>
                <i className="ph ph-device-mobile" aria-hidden="true"></i>
                <span>Dal paziente</span>
                {n > 0 ? <b data-n={n}><i className="ph ph-chat-circle-text" aria-hidden="true"></i><span>{note(n)}</span></b> : !altra && <small>{breve(dp.dati.ultimo)}</small>}
                {altra && <small className={n ? '' : 'dp-scegli'}>{altra}</small>}
                <i className={`ph ph-caret-${!dieta ? 'right' : dp.aperto ? 'up' : 'down'}`} aria-hidden="true"></i>
            </button>
        </p>
        {dieta && dp.aperto && <Tendina sotto={tasto} />}
        </>
    );
};

export const Lato = () => {
    const dp = useDalPaziente();
    const aperto = !!dp?.aperto;
    const diario = dp?.tipo === 'dieta';
    useEffect(() => {
        if (!aperto || dp.largo || diario) return undefined;
        const esc = (e) => e.key === 'Escape' && dp.chiudi();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [aperto, dp?.largo]); // eslint-disable-line react-hooks/exhaustive-deps
    if (diario) return dp.diario ? createPortal(<Diario />, document.body) : null;
    if (!aperto) return null;
    if (dp.largo)
        return (
            <aside className="dp-lato no-print" aria-label="Dal paziente">
                <DalPazientePanel />
            </aside>
        );
    return createPortal(
        <div className="sheet-back dp-back no-print" onClick={dp.chiudi}>
            <div className="sheet dp-foglio" role="dialog" aria-label="Dal paziente" onClick={(e) => e.stopPropagation()}>
                <DalPazientePanel />
                <button type="button" className="vw-next dp-fatto" onClick={dp.chiudi}>Fatto</button>
            </div>
        </div>,
        document.body
    );
};
