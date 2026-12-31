import React, { useMemo } from 'react';
import { DistribuzioniTest, SequenzaAssegnazione } from '../../research/ui/charts';
import { calcolo, distribuzioni } from '../logic/campione';
import { sequenzaAssegnata, sequenzaChiusa, sequenzaEsempio } from '../logic/sequenza';

// Le due figure del metodo: potenza del test (Numerosità) e sequenza di assegnazione (Randomizzazione). Le stesse stanno nel documento Risultati.
const potenza = (studio, anche) => {
    const { modello, dati, r, provvisoria, finti } = calcolo(studio), qui = r || (anche && provvisoria); if (!qui || modello === 'prev') return null;
    const usati = r ? dati : finti, d = distribuzioni(usati, qui.base);
    return d && { ...d, n: qui.base, perBraccio: ['gruppi', 'prop'].includes(modello), pari: new Set(usati.rapporto || [1]).size === 1, provvisoria: !r };
};
// `provvisoria`: in Numerosità si disegna anche con i valori convenzionali, finché mancano quelli dello studio
export const FiguraPotenza = ({ studio, provvisoria }) => {
    const d = useMemo(() => potenza(studio, provvisoria), [studio, provvisoria]);
    return d ? <DistribuzioniTest {...d} /> : null;
};
export const conFigura = (studio) => !!potenza(studio, true);

// in Assegnazione, accanto alle tecniche: un esempio con i parametri scelti
export const SchemaTecnica = ({ studio }) => {
    const dati = useMemo(() => sequenzaEsempio(studio), [studio]);
    return dati ? <SequenzaAssegnazione {...dati} /> : <p className="un-dice">La minimizzazione non ha una sequenza predefinita: ogni assegnazione dipende dalle covariate dei partecipanti già randomizzati.</p>;
};
// nella pagina Randomizzazione, accanto alla tabella: la figura oppure perché non si può ancora vedere
export const Sequenza = ({ studio }) => {
    const chiusa = sequenzaChiusa(studio), dati = useMemo(() => sequenzaAssegnata(studio), [studio]);
    return dati ? <div className="un-metodo"><SequenzaAssegnazione {...dati} /></div> : chiusa ? <p className="un-dice">Sequenza di assegnazione. {chiusa}</p> : null;
};
