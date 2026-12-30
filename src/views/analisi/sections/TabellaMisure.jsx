import React from 'react';
import { PLI_SITES } from './measureSites';
import { modelloPrecedente, righeMisure } from '../logic/fiduciaCorpo';

// Al posto della figura, quando con quelle misure non sarebbe precisa. Vale a schermo e in stampa.
export const TabellaMisure = ({ model, patient, date, sesso, style }) => {
    const righe = righeMisure(model, modelloPrecedente(patient, date, sesso), PLI_SITES);
    const conVar = righe.some((r) => r.variazione);
    const cella = { padding: '1.2mm 0', borderBottom: '1px solid var(--line)', textAlign: 'right', whiteSpace: 'nowrap' };
    return (
        <div style={{ color: 'var(--ink)', fontSize: '9.5pt', textAlign: 'left', ...style }}>
            <p style={{ margin: '0 0 2mm', color: 'var(--muted)' }}>Con queste misure la figura non sarebbe precisa: ecco i valori.</p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
                <thead>
                    <tr style={{ color: 'var(--muted)' }}>
                        <th style={{ ...cella, textAlign: 'left', fontWeight: 500 }}>Misura</th>
                        <th style={{ ...cella, fontWeight: 500 }}>Valore</th>
                        {conVar && <th style={{ ...cella, fontWeight: 500 }}>Dalla visita prima</th>}
                    </tr>
                </thead>
                <tbody>
                    {righe.map((r) => (
                        <tr key={r.nome}>
                            <td style={{ ...cella, textAlign: 'left' }}>{r.nome}</td>
                            <td style={{ ...cella, fontWeight: 600 }}>{r.valore} {r.unita}</td>
                            {conVar && <td style={cella}>{r.variazione ? `${r.variazione} ${r.unita}` : ''}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
