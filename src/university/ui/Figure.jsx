import React, { memo } from 'react';
import { Andamento, Barre, BoxPlot, Histogram, Numero, PercorsiPartecipanti, PrePost, Scatter, SequenzaAssegnazione } from '../../research/ui/charts';
import { risultato } from '../logic/dati';
import { variabile } from '../logic/studio';
import { FiguraOutcome } from './FiguraOutcome';
import { FiguraMisto } from './Misto';
import { Flusso } from './Partecipanti';
import { FiguraPotenza } from './Schemi';

// Le figure del documento (logic/risultati.js): `che` = quale grafico, `dati` = ciò che gli serve. Larghezza di stampa in millimetri
const CHE = {
    flusso: ({ studio }) => <Flusso studio={studio} />, percorsi: ({ dati }) => <PercorsiPartecipanti {...dati} />, potenza: ({ dati }) => <FiguraPotenza studio={dati.studio} />, sequenza: ({ dati }) => <SequenzaAssegnazione {...dati} />,
    outcome: ({ studio, dati }) => <FiguraOutcome studio={studio} v={variabile(studio, dati.key)} r={risultato(studio, dati.key)} />,
    misto: ({ studio, dati }) => <FiguraMisto v={variabile(studio, dati.key)} r={risultato(studio, dati.key)} />,
    box: ({ dati }) => <BoxPlot {...dati} />, istogramma: ({ dati }) => <Histogram {...dati} />, barre: ({ dati }) => <Barre {...dati} />,
    andamento: ({ dati }) => <Andamento {...dati} />, prepost: ({ dati }) => <PrePost {...dati} />, punti: ({ dati }) => <Scatter {...dati} />,
};
export const larga = (b) => (['flusso', 'sequenza', 'percorsi'].includes(b.che) ? 160 : 120);
export const Disegno = memo(({ b, studio }) => { const Che = CHE[b.che]; return <Numero.Provider value={b.n}><Che studio={studio} dati={b.dati} /></Numero.Provider>; });
