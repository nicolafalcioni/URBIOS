import { useEffect, useRef, useState } from 'react';
import { useDalPaziente } from '../dalPazienteCtx';
import { Giorni } from './Giorni';
import { Aderenza } from './Aderenza';
import { QualeDieta } from './pezzi';
import './diario.css';

// Ciò che il paziente ha fatto con una dieta, a tutto schermo: giorno per giorno, o l'aderenza a figure.
// Le note da leggere mentre si scrive il piano stanno nella tendina (Tendina.jsx), che porta qui.
export const Diario = () => {
    const dp = useDalPaziente();
    const { seguite, attuale, dieta } = dp;
    const [k, setK] = useState(dp.fuoco?.dieta || (attuale || seguite[0])?.k);
    const g = seguite.find((x) => x.k === k) || attuale || seguite[0];
    const [vista, setVista] = useState(dp.diario);
    const ref = useRef(null);
    useEffect(() => {
        const prima = document.activeElement;
        ref.current?.focus({ preventScroll: true });
        const esc = (e) => e.key === 'Escape' && dp.chiudiDiario();
        window.addEventListener('keydown', esc);
        return () => { window.removeEventListener('keydown', esc); prima?.focus?.({ preventScroll: true }); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className="dd-velo no-print" onMouseDown={(e) => e.target === e.currentTarget && dp.chiudiDiario()}>
            <section className="dd" role="dialog" aria-modal="true" aria-label={`Diario di ${dp.nome}`} tabIndex={-1} ref={ref}>
                <header>
                    <div className="dd-titolo"><h2>Diario di {dp.nome}</h2>{g && <QualeDieta g={g} onCambia={setK} />}</div>
                    {g && <div className="dd-viste" role="tablist">
                        {[['giorni', 'Giorni'], ['aderenza', 'Aderenza']].map(([id, t]) => <button key={id} type="button" role="tab" aria-selected={vista === id} onClick={() => setVista(id)}>{t}</button>)}
                    </div>}
                    {g?.visita && g.visita.id !== dieta.visitaId && <button type="button" className="dd-apri" onClick={() => { dp.chiudiDiario(); dieta.onApri(g.visita.id); }}>Apri questa dieta</button>}
                    <button type="button" className="dd-x" onClick={dp.chiudiDiario} aria-label="Chiudi"><i className="ph ph-x"></i></button>
                </header>
                <div className="dd-corpo">
                    {!g ? <p className="dd-vuoto">Ancora nessun pasto né nota sulla dieta.</p>
                        : vista === 'aderenza' ? <Aderenza key={g.k} g={g} pesi={dp.dati.pesi} /> : <Giorni key={g.k} g={g} />}
                </div>
            </section>
        </div>
    );
};
