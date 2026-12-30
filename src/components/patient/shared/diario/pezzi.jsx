import { useMemo, useState } from 'react';
import { FoodIcon } from '../../diet/ui/FoodIcon';
import { portaCambio } from '../../diet/logic/dalDiario';
import { planDateInfo, planName } from '../../diet/guided/guidedLogic';
import { useDalPaziente } from '../dalPazienteCtx';
import { breve, volte } from '../datiPaziente';

// Pezzi comuni al diario (Giorni, Aderenza) e alla tendina delle note.
export const migliaia = (n) => Math.round(n).toLocaleString('it-IT', { useGrouping: 'always' });
export const corto = (n) => String(n || 'Alimento').split(/[,·(]/)[0].trim();
export const giorno = (d, weekday = 'short') => new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { weekday });

export const titoloDieta = (g) => {
    if (!g.visita) return 'Dieta che non c’è più';
    const d = planDateInfo(g.visita), nome = planName(g.visita);
    return `Dieta ${nome ? `«${nome}»` : d.none ? 'senza data' : `del ${breve(d.iso)}`}`;
};
// di quale dieta si parla: un nome, o la scelta (solo da un piano nuovo) se ne ha seguite più di una
export const QualeDieta = ({ g, onCambia }) => {
    const { seguite } = useDalPaziente();
    return seguite.length > 1
        ? <select value={g.k} onChange={(e) => onCambia(e.target.value)} aria-label="Quale dieta">{seguite.map((x) => <option key={x.k} value={x.k}>{titoloDieta(x)}</option>)}</select>
        : <p>{titoloDieta(g)}</p>;
};

// un cambio del paziente, e il tasto che lo porta nella dieta aperta
export const Cambio = ({ x }) => {
    const { days, setDays, foodDB } = useDalPaziente().dieta;
    const [fatto, setFatto] = useState(null); // { prima, dopo }
    const prova = useMemo(() => portaCambio(days, x, foodDB), [days, x, foodDB]);
    const messo = fatto && fatto.dopo === days;
    return (
        <li className="dd-cambio">
            <span><FoodIcon name={x.a || x.da} /><b>{corto(x.a || x.da)}</b></span>
            <small>{x.tipo === 'cambiato' ? `al posto di ${corto(x.da)}` : x.tipo === 'tolto' ? 'non mangiato' : 'in più'}, {x.pasto}, {volte(x.n)} su {x.su}</small>
            {messo ? <p role="status"><i className="ph ph-check" aria-hidden="true"></i>Nel piano<button type="button" onClick={() => { setDays(fatto.prima); setFatto(null); }}>Annulla</button></p>
                : prova.quanti > 0 ? <button type="button" className="dd-metti" onClick={() => { setFatto({ prima: days, dopo: prova.days }); setDays(prova.days); }}>Metti nel piano</button>
                    : <p><i className="ph ph-check" aria-hidden="true"></i>È già nel piano</p>}
        </li>
    );
};
