import React from 'react';

// Il disegno dello studio in piccolo: il tempo va da sinistra a destra, un cerchio è una visita, il pieno è dopo l'intervento
const o = (x, y, pieno) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className={pieno ? 'is-pieno' : ''} />;
const l = (d) => <path key={d} d={d} />;
const SEGNI = {
    trasversale: [o(60, 22)],
    gruppi: [o(60, 11), o(60, 33, true)],
    coorte: [l('M17 22H55M65 22H103'), o(12, 22), o(60, 22), o(108, 22)],
    prepost: [l('M31 22H89'), o(26, 22), o(94, 22, true)],
    prepost_gruppi: [l('M10 22H22M22 22L38 11M22 22L38 33M48 11H97M48 33H97'), o(43, 11), o(43, 33), o(102, 11, true), o(102, 33)],
    crossover: [l('M10 22H22M22 22L38 11M22 22L38 33M48 13L97 31M48 31L97 13'), o(43, 11, true), o(43, 33), o(102, 11, true), o(102, 33)],
};
export const Schema = ({ disegno }) => <svg className="un-schema" viewBox="0 0 120 44" aria-hidden="true">{SEGNI[disegno]}</svg>;
