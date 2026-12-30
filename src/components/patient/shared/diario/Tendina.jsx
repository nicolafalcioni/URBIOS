import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../../hooks/useCompact';
import { useDalPaziente } from '../dalPazienteCtx';
import { breve, chiave, note } from '../datiPaziente';
import { aderenza, giorniDi } from '../aderenza';
import { idNota, quanteNote } from '../noteDelPiano';
import { Spunta } from '../Spunta';
import { giaNelPiano, portaCambio } from '../../diet/logic/dalDiario';
import { Cambio, QualeDieta, giorno, titoloDieta } from './pezzi';
import './diario.css';

// una nota con le parole del paziente; mentre si sceglie è tutta un tasto con la sua spunta
const Voce = ({ nome, n, vai, spunta }) => spunta
    ? <Spunta nome={nome} testo={n.testo} si={spunta[0]} onCambia={spunta[1]} />
    : <div><dt>{vai ? <button type="button" title="Mostra nel piano" onClick={vai}>{nome}</button> : nome}</dt><dd>{n.testo}</dd></div>;

// Le note a tendina, sotto «Dal paziente»: resta aperta mentre si lavora al piano (non copre con un velo, non si chiude toccando fuori).
// Nel piano che il paziente ha seguito ci sono le sue note; in uno nuovo il professionista spunta quelle che gli servono, poi restano solo quelle.
// Al computer si sposta trascinandola dal titolo; sul telefono si apre in fila, sopra il piano.
export const Tendina = ({ sotto }) => {
    const dp = useDalPaziente();
    const telefono = useCompact(767);
    const [k, setK] = useState((dp.attuale || dp.seguite[0])?.k);
    const g = dp.seguite.find((x) => x.k === k) || dp.attuale || dp.seguite[0];
    const nuovo = dp.modo === 'scegli';
    const [scelta, setScelta] = useState(nuovo && !dp.scelte.size); // si stanno spuntando le note
    const mostra = useMemo(() => (scelta ? (g ? [g] : []) : dp.gruppi).map((x) => ({ g: x, giorni: giorniDi(x).filter((d) => d.note) })), [scelta, g, dp.gruppi]);
    const diQui = g ? [...g.note, ...g.generali] : [], tutte = diQui.length > 0 && diQui.every((n) => dp.scelte.has(idNota(n)));
    // i cambi si propongono solo scrivendo un piano nuovo, e solo se lì si possono fare: in quello che seguiva sono già storia (stanno nel diario)
    const { days, foodDB } = dp.dieta;
    const cambi = useMemo(() => (nuovo && scelta && g ? aderenza(g)?.cambi || [] : []).filter((x) => portaCambio(days, x, foodDB).quanti > 0 || giaNelPiano(days, x)), [g, nuovo, scelta, days, foodDB]);
    const ref = useRef(null), presa = useRef(null);
    const [posto, setPosto] = useState(null);
    const dentro = ({ x, y }) => {
        const r = ref.current.getBoundingClientRect();
        return { x: Math.max(8, Math.min(x, window.innerWidth - r.width - 8)), y: Math.max(8, Math.min(y, window.innerHeight - 120)) };
    };
    useLayoutEffect(() => {
        if (telefono || !sotto.current || !ref.current) return;
        const b = sotto.current.getBoundingClientRect();
        setPosto(dentro({ x: b.right - ref.current.offsetWidth, y: b.bottom + 8 }));
    }, [telefono]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (telefono) return undefined;
        const f = () => setPosto((p) => p && ref.current && dentro(p));
        window.addEventListener('resize', f);
        return () => window.removeEventListener('resize', f);
    }, [telefono]); // eslint-disable-line react-hooks/exhaustive-deps

    const trascina = telefono ? {} : {
        onPointerDown: (e) => { if (e.button || e.target.closest('button, select, input, label')) return; const r = ref.current.getBoundingClientRect(); presa.current = { x: e.clientX - r.left, y: e.clientY - r.top }; e.currentTarget.setPointerCapture(e.pointerId); },
        onPointerMove: (e) => presa.current && setPosto(dentro({ x: e.clientX - presa.current.x, y: e.clientY - presa.current.y })),
        onPointerUp: () => { presa.current = null; },
        onPointerCancel: () => { presa.current = null; },
    };
    const diNote = dp.seguite.reduce((t, x) => t + quanteNote(x), 0);
    const Elenco = scelta ? 'div' : 'dl';
    const nelPiano = (nome) => dp.nomi.some((n) => chiave(n) === chiave(nome));

    const tendina = (
        <section className={`dt no-print ${scelta ? 'is-scelta' : ''}`} aria-label="Note del paziente" ref={ref} style={telefono ? undefined : { left: posto?.x ?? 0, top: posto?.y ?? 0, visibility: posto ? undefined : 'hidden', '--giu': `${posto?.y ?? 0}px` }}>
            <header {...trascina}>
                <div className="dd-titolo"><h3>Note di {dp.nome}</h3>{g && (!nuovo || scelta) && <QualeDieta g={g} onCambia={setK} />}</div>
                <button type="button" className="dd-x" onClick={dp.chiudi} aria-label="Chiudi le note"><i className="ph ph-x"></i></button>
            </header>
            <div className="dt-corpo">
                {scelta && <div className="dt-scegli"><p>Quali note vuoi avere in questo piano?</p>{diQui.length > 1 && <button type="button" onClick={() => dp.scegli(diQui, !tutte)}>{tutte ? 'Nessuna' : 'Tutte'}</button>}</div>}
                {!mostra.some((x) => x.giorni.length) && <p className="dd-vuoto">Nessuna nota sulla dieta.</p>}
                {mostra.flatMap(({ g: di, giorni }) => giorni.map((x, primo) => (
                    <article key={`${di.k}|${x.data}`}>
                        {nuovo && !scelta && !primo && <h5>{titoloDieta(di)}</h5>}
                        <h4>{giorno(x.data)} {breve(x.data)}</h4>
                        <Elenco>
                            {[...x.righe.flatMap((r) => r.note.map((n) => [r.nome, n])), ...x.generali.map((n) => [n.tipo === 'messaggio' ? 'Messaggio' : 'Giornata', n, true])].map(([nome, n, tutto]) => (
                                <Voce key={idNota(n)} nome={nome} n={n} vai={!scelta && !tutto && nelPiano(nome) ? () => dp.vai(nome) : null} spunta={scelta ? [dp.scelte.has(idNota(n)), (si) => dp.scegli([n], si)] : null} />
                            ))}
                        </Elenco>
                    </article>
                )))}
                {cambi.length > 0 && <article><h4>Cambi da portare in questa dieta</h4><ul>{cambi.map((x) => <Cambio key={`${x.pasto}|${x.da}|${x.a}`} x={x} />)}</ul></article>}
            </div>
            {g && <footer>
                {nuovo && diNote > 0 && <button type="button" className={scelta ? 'dt-fatto' : ''} disabled={scelta && !dp.scelte.size} onClick={() => setScelta(!scelta)}>{!scelta ? 'Cambia le note scelte' : dp.scelte.size ? `Tieni ${note(dp.scelte.size)}` : 'Spunta le note che ti servono'}</button>}
                <button type="button" onClick={() => dp.apriDiario('giorni', { dieta: g.k })}>Giorno per giorno</button>
                <button type="button" onClick={() => dp.apriDiario('aderenza', { dieta: g.k })}>Aderenza</button>
            </footer>}
        </section>
    );
    return telefono ? tendina : createPortal(tendina, document.body);
};
