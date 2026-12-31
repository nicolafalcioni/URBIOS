import React from 'react';
import { BoxPlot, Histogram, PrePost } from '../../research/ui/charts';
import { conUnita } from '../logic/catalogo';
import { conCluster } from '../logic/studio';
import { FiguraCategorie } from './Categorie';
import { FiguraMisto } from './Misto';
import { testPostHoc } from './Quadro';

export const CONTRASTI = 'Contrasti tra medie aggiustate, correzione di Holm-Bonferroni';
// La figura di un outcome, la stessa in Analisi e in Risultati. r = risultato(studio, v.key), senza `manca`
export const FiguraOutcome = ({ studio, v, r }) => {
    const nome = studio.tempi.length > 1 && r.modo === 'gruppi' ? `Variazione di ${conUnita(v).replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}` : conUnita(v), unita = conCluster(studio) ? 'cluster' : 'partecipanti', due = r.gruppi?.length === 2;
    if (['categorie', 'prevalenza'].includes(r.modo)) return <FiguraCategorie r={r} />;
    if (r.dichiarato && r.misto) return <FiguraMisto r={r} v={v} />;
    if (r.modo === 'gruppi') return <BoxPlot groups={r.gruppi} titolo={nome} fattore="braccio" confronti={due ? [{ a: 0, b: 1, p: r.res.main.p }] : r.coppie} test={due ? r.res.main.test : r.contrasti ? CONTRASTI : testPostHoc(r.res.parametric)} unita={unita} />;
    return r.modo === 'appaiato' ? <PrePost pre={r.coppie.pre} post={r.coppie.post} names={r.nomi} titolo={nome} p={r.res.main.p} test={r.res.main.test} unita={unita} /> : <Histogram values={r.valori} titolo={nome} />;
};
