import { planDateInfo, planName } from '../../diet/guided/guidedLogic';
import { useDalPaziente } from '../dalPazienteCtx';
import { breve } from '../datiPaziente';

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
