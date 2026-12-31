import React from 'react';
import { fmt } from '../../research/logic/report';
import { Andamento } from '../../research/ui/charts';
import { conUnita } from '../logic/catalogo';
import { testoP } from '../logic/dati';
import { Info } from './pezzi';

// Figura e tabella per visita del modello misto (logic/misto.js)
const conP = (p) => (/^</.test(testoP(p)) ? `p ${testoP(p)}` : `p = ${testoP(p)}`);
export const FiguraMisto = ({ r, v }) => {
    const { misto: m } = r, ultima = m.tacche.at(-1).x, piu = m.medie.length > 1;
    return <Andamento serie={m.medie} tacche={m.tacche} titolo={conUnita(v)} asse={m.asse} nome={`${conUnita(v)} nel tempo${piu ? ', per braccio' : ''}`} confronti={[{ x: ultima, p: m.main.p }]} test={`MMRM, ${piu ? 'confronto tra i bracci all’ultima visita' : 'ultima visita rispetto alla prima'}`} extra={m.basaleComune ? 'Alla prima visita è riportata la media basale dell’intero campione, usata come covariata.' : ''} />;
};
export const Visite = ({ m, dec }) => {
    const F = m.perVisita[0].r.F !== undefined, solo = !m.basaleComune;
    return (
        <>
            <table className="un-t1 is-piccola"><thead><tr><th>Visita</th><th className="n">{F ? 'F (gl)' : 'Differenza [IC 95%]'}</th><th className="n">{solo ? 'p corretto' : 'p'}</th></tr></thead><tbody>{m.perVisita.map((x) => <tr key={x.visita}><td>{x.visita}</td><td className="n">{F ? `${fmt(x.r.F)} (${x.r.df.map((d) => fmt(d, Number.isInteger(d) ? 0 : 1)).join('; ')})` : `${fmt(x.r.diff, dec)} [${fmt(x.r.ci[0], dec)}; ${fmt(x.r.ci[1], dec)}]`}</td><td className="n">{testoP(x.p)}</td></tr>)}</tbody></table>
            <p className="un-muto">{m.globale.nome}: F({m.globale.df.map((d) => fmt(d, Number.isInteger(d) ? 0 : 1)).join('; ')}) = {fmt(m.globale.F)}, {conP(m.globale.p)}. {solo ? 'Differenze rispetto alla prima visita, correzione di Holm-Bonferroni.' : 'Visite intermedie: p-value non corretti, valore esplorativo.'}<Info id="mmrm" /></p>
        </>
    );
};
