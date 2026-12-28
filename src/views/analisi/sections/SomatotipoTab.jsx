import React from 'react';
import { graficiCorpo, somatocartaSvg, storiaCorpo } from '../../../logic/corpoGrafici';
import { Legenda } from '../../../components/charts/BivaGrafici';
import { categoriaSomatotipo, somatotipoCompleto, somatotipoDi } from '../logic/somatotype';

const VALORI = [['endo', 'Endo', 'grasso'], ['meso', 'Meso', 'muscolo'], ['ecto', 'Ecto', 'linearità']];

// Un metodo: somatocarta, legenda, categoria e i tre valori calcolati (solo da leggere). Senza carta mostra cosa manca (children)
const Metodo = ({ nome, carta, prima, categoria, valori, nota, children }) => (
    <section className="sm-m">
        <h4>{nome}</h4>
        {carta ? (
            <>
                <div className="sm-d" dangerouslySetInnerHTML={{ __html: carta }} />
                <Legenda svg={carta} prima={prima} />
                <h3>{categoria}</h3>
            </>
        ) : (
            <div className="sm-manca" role="status">{children}</div>
        )}
        <div className="sm-v">
            {VALORI.map(([k, n, cosa], i) => (
                <div key={k}>
                    {n}
                    <b>{valori[i] ?? '-'}</b>
                    <small>{cosa}</small>
                </div>
            ))}
        </div>
        {nota && <p className="sm-n">{nota}</p>}
    </section>
);

// Scheda Somatotipo: i due metodi affiancati e grandi uguali, sotto il testo per il report
export const SomatotipoTab = ({ patient, visitData, report, sesso, somatoValues, interpretationText, setInterpretationText, showSaveAlert, onSave }) => {
    const storia = storiaCorpo(patient, visitData, report, visitData?.data);
    const completo = somatotipoCompleto(somatoValues);
    const prima = storia.slice(0, -1).map((v) => ({ ...somatotipoDi(v.data), nome: v.nome })).filter(somatotipoCompleto).slice(-7);
    const bia = graficiCorpo(storia, patient || {}, sesso).find((g) => g.k === 'somatobia');
    const carta = completo ? somatocartaSvg([...prima, { ...somatoValues, nome: 'Questa visita' }]) : '';
    return (
        <div className="sm-g">
            <Metodo nome="Heath-Carter, dalle pliche" carta={carta} categoria={completo && categoriaSomatotipo(somatoValues)} valori={VALORI.map(([k]) => somatoValues[k]?.toFixed(1).replace('.', ','))}>
                <b>Mancano dei dati</b>
                {VALORI.filter(([k]) => somatoValues[k] === null && somatoValues.mancano?.[k]?.length).map(([k, nome]) => (
                    <p key={k}>{nome}: {somatoValues.mancano[k].join(', ')}.</p>
                ))}
            </Metodo>
            <Metodo nome="Bertuccioli e Sisti, dalla bioimpedenza" carta={bia?.svg} categoria={bia?.voci[3][1]} valori={bia ? bia.voci.slice(0, 3).map(([, , v]) => v) : []} nota={bia && String(sesso || patient?.sesso).toUpperCase().startsWith('M') ? 'Negli uomini tende a dare un’endomorfia più alta.' : ''}>
                <b>Mancano dei dati</b>
                <p>Servono la bioimpedenza e i dati del paziente: sesso, altezza, peso ed età tra 18 e 65 anni.</p>
            </Metodo>
            <div className="sm-t">
                <textarea aria-label="Testo per il report" rows={4} value={interpretationText} onChange={(e) => setInterpretationText(e.target.value)} placeholder={completo ? 'Testo per il report' : 'Il testo si scrive da solo quando ci sono tutti i dati.'} />
                {onSave && <button type="button" className="sm-b" disabled={!completo} onClick={onSave}>Salva nella visita</button>}
                {showSaveAlert && <p className="sm-ok" role="status">Salvato nella visita.</p>}
            </div>
        </div>
    );
};
