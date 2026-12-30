import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../../hooks/useCompact';
import { useDalPaziente } from '../dalPazienteCtx';
import { breve, chiave } from '../datiPaziente';
import { giorniDi } from '../aderenza';
import { idNota } from '../noteDelPiano';
import { giorno, titoloDieta } from './pezzi';
import './diario.css';

// Le note a tendina, sotto «Dal paziente»: solo da leggere, resta aperta mentre si lavora al piano (non copre con un velo, non si chiude toccando fuori).
// Nel piano che il paziente ha seguito ci sono le sue note; in uno nuovo tutte, sotto la dieta a cui si riferiscono. Senza dieta, per data.
// Al computer si sposta trascinandola dal titolo; sul telefono si apre in fila, sopra il piano.
export const Tendina = ({ sotto }) => {
    const dp = useDalPaziente();
    const telefono = useCompact(767);
    const g = dp.attuale || dp.seguite[0];
    const mostra = useMemo(() => dp.gruppi.map((x) => ({ g: x, giorni: giorniDi(x).filter((d) => d.note) })).filter((x) => x.giorni.length), [dp.gruppi]);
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
    const nelPiano = (nome) => dp.modo === 'sue' && dp.nomi.some((n) => chiave(n) === chiave(nome));

    const tendina = (
        <section className="dt no-print" aria-label="Note del paziente" ref={ref} style={telefono ? undefined : { left: posto?.x ?? 0, top: posto?.y ?? 0, visibility: posto ? undefined : 'hidden', '--giu': `${posto?.y ?? 0}px` }}>
            <header {...trascina}>
                <div className="dd-titolo"><h3>Note di {dp.nome}</h3>{dp.attuale && <p>{titoloDieta(dp.attuale)}</p>}</div>
                <button type="button" className="dd-x" onClick={dp.chiudi} aria-label="Chiudi le note"><i className="ph ph-x"></i></button>
            </header>
            <div className="dt-corpo">
                {!mostra.length && <p className="dd-vuoto">Nessuna nota sulla dieta.</p>}
                {mostra.map(({ g: di, giorni }) => (
                    <section key={di.k}>
                        {!dp.attuale && (di.visita ? <h5>{titoloDieta(di)}</h5> : mostra.length > 1 && <h5>Senza dieta</h5>)}
                        {giorni.map((x) => (
                            <article key={x.data}>
                                <h4>{giorno(x.data)} {breve(x.data)}</h4>
                                <dl>
                                    {[...x.righe.flatMap((r) => r.note.map((n) => [r.nome, n])), ...x.generali.map((n) => [n.tipo === 'messaggio' ? 'Messaggio' : 'Giornata', n, true])].map(([nome, n, tutto]) => (
                                        <div key={idNota(n)}><dt>{!tutto && nelPiano(nome) ? <button type="button" title="Mostra nel piano" onClick={() => dp.vai(nome)}>{nome}</button> : nome}</dt><dd>{n.testo}</dd></div>
                                    ))}
                                </dl>
                            </article>
                        ))}
                    </section>
                ))}
            </div>
            {g && <footer>
                <button type="button" onClick={() => dp.apriDiario('giorni', { dieta: g.k })}>Giorno per giorno</button>
                <button type="button" onClick={() => dp.apriDiario('aderenza', { dieta: g.k })}>Aderenza</button>
            </footer>}
        </section>
    );
    return telefono ? tendina : createPortal(tendina, document.body);
};
