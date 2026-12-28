// Il programma vero con lo studio di esempio di vetrina-dati.json e senza archivio: niente viene salvato.
// Non va online: serve a schermate.mjs, che ne ricava le schermate ferme del sito (site/schermate/).
import './vetrina-ora.js';
import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@phosphor-icons/web/regular';
import '@phosphor-icons/web/thin';
import '@phosphor-icons/web/bold';
import '@phosphor-icons/web/fill';
import '../../src/index.css';
import '../../src/looks/vetro.css';
import '../../src/looks/vetro-liquid.css';
import '../../src/stile/stile.css';
import '../../src/looks/orizzontale.css';
import { applyLook } from '../../src/looks/looks';
import { ProfessionalSuite } from '../../src/views/ProfessionalSuite';
import { normalizeDb } from '../../src/storage/schema';
import { layoutById } from '../../src/components/reports/printCenter/logic/theme';
import { TEMPLATE_INCARICO, TEMPLATE_PRIVACY } from '../../src/views/settings/tabs/profile/templates';
import dati from './vetrina-dati.json';

// `?stile=energia`: con quale dei dieci stili si aprono le stampe (stampe.mjs)
const stile = layoutById(new URLSearchParams(location.search).get('stile'));
dati.stampa = { tema: { layout: stile.id, accent: stile.id === 'giocoso' ? '#C2410C' : stile.accent } };   // sul giallo di serie i titoli bianchi non si leggono: qui un altro dei colori offerti
Object.assign(dati.utente, { testo_incarico: TEMPLATE_INCARICO, testo_privacy: TEMPLATE_PRIVACY });

const Vetrina = () => {
    const [db, setDb] = useState(() => normalizeDb(dati));
    return <div className="h-screen overflow-hidden"><ProfessionalSuite data={db} onUpdateDb={setDb} /></div>;
};
applyLook('vetro');
ReactDOM.createRoot(document.getElementById('root')).render(<Vetrina />);
