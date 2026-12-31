import React from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo';

// Sul telefono il programma non c'è ancora: solo il marchio, l'annuncio e la strada per tornare
export const Presto = ({ onBack }) => (
    <main className="un un-presto">
        <div><UrbiosLogo size={104} /><h1><b>URBIOS</b><i>×</i>University</h1><p>Presto disponibile</p></div>
        <button type="button" onClick={onBack}><i className="ph ph-arrow-left" aria-hidden="true" />Torna a URBIOS</button>
    </main>
);
