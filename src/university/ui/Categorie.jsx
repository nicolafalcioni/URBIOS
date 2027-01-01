import React from 'react';
import { effectWord, fmt } from '../../research/logic/report';
import { Barre, Proporzioni } from '../../research/ui/charts';
import { coppiaP } from '../logic/categorie';
import { testoP } from '../logic/dati';
import { Assunzioni, PostHoc, Voci } from './Quadro';

// Figura e schede di un outcome a categorie (logic/categorie.js)
const NOME = (r) => (/Fisher/.test(r.test) ? 'Test esatto di Fisher' : r.test), voce = (r) => (/Fisher/.test(r.test) ? 'fisher' : 'chi');
export const FiguraCategorie = ({ r }) => {
    if (r.modo === 'prevalenza') return <Barre nome={`${r.nome}, distribuzione di frequenza`} titolo={r.nome} righe={r.voci.map((x) => ({ nome: x.nome, parti: [x.eventi] }))} />;
    const { main } = r.res, holm = `${NOME(main)}, correzione di Holm-Bonferroni`;
    if (!r.evento) return <Barre nome={`${r.nome} per braccio`} righe={r.gruppi} serie={r.livelli} extra={`${NOME(main)}, p ${/^</.test(testoP(main.p)) ? '' : '= '}${testoP(main.p)}.`} />;
    return <Proporzioni gruppi={r.gruppi} titolo={`${r.nome} per braccio (evento: ${r.evento})`} confronti={r.gruppi.length === 2 ? [{ a: 0, b: 1, p: main.p }] : r.coppie} test={r.gruppi.length === 2 ? NOME(main) : holm} />;
};

const Prova = ({ r }) => <Voci righe={[['p-value', testoP(r.p), 'p', true], ['Test', NOME(r), voce(r)], r.stat && ['Statistica test', `χ²(${r.df}, N = ${r.n}) = ${fmt(r.stat.value)}`], r.effect && ['V di Cramér', `${fmt(r.effect.value)} (${effectWord(r.effect)})`, 'chi']]} />;
const rapporto = (nome, x, info) => [[nome, x ? fmt(x.value) : 'Non stimabile, nessun evento in un braccio', info, true], x && ['IC 95%', `${fmt(x.ci[0])}; ${fmt(x.ci[1])}`, 'ic', true]];
const StimeCategorie = ({ r }) => {
    const m = r.misura, { main } = r.res, rd = m && m.rd;
    return (
        <>
            <Voci righe={!m ? [] : r.caso ? rapporto('Odds ratio (OR)', m.or, 'or') : [...rapporto('Rischio relativo (RR)', m.rr, 'rr'), ['Differenza tra rischi (RD)', `${rd.value > 0 ? '+' : ''}${fmt(rd.value * 100, 1)} p.p.`, 'rd', true], ['IC 95% della RD', `${coppiaP(rd.ci)} p.p.`, 'ic', true]]} />
            <Prova r={main} />
            {main.notes.map((n) => <p key={n} className="un-muto">{n}</p>)}
            {r.evento
                ? <table className="un-t1 is-piccola"><thead><tr><th>Braccio</th><th className="n">Eventi / n</th><th className="n">% [IC 95%]</th></tr></thead><tbody>{r.gruppi.map((g) => <tr key={g.nome}><td>{g.nome}</td><td className="n">{g.eventi} / {g.n}</td><td className="n">{fmt((g.eventi / g.n) * 100, 1)} [{coppiaP(g.ic)}]</td></tr>)}</tbody></table>
                : <table className="un-t1 is-piccola"><thead><tr><th>Categoria</th>{r.gruppi.map((g) => <th key={g.nome} className="n">{g.nome}</th>)}</tr></thead><tbody>{r.livelli.map((l, i) => <tr key={l}><td>{l}</td>{r.gruppi.map((g) => <td key={g.nome} className="n">{g.parti[i]} ({fmt((g.parti[i] / g.n) * 100, 0)}%)</td>)}</tr>)}</tbody></table>}
        </>
    );
};
const Prevalenza = ({ r }) => <table className="un-t1 is-piccola"><thead><tr><th>Categoria</th><th className="n">n</th><th className="n">% [IC 95%]</th></tr></thead><tbody>{r.voci.map((x) => <tr key={x.nome}><td>{x.nome}</td><td className="n">{x.eventi}</td><td className="n">{fmt((x.eventi / x.n) * 100, 1)} [{coppiaP(x.ic)}]</td></tr>)}</tbody></table>;

// le schede proprie delle categorie, prima di Outcome e Testo che sono comuni
export const vociCategorie = (r, piano) => (r.modo === 'prevalenza' ? [['stime', 'Stime', <Prevalenza r={r} />]] : [
    ['stime', 'Stime', <><StimeCategorie r={r} />{piano}</>],
    r.coppie.length > 0 && ['post', 'Post hoc', <PostHoc coppie={r.coppie} metodo={`${NOME(r.res.main)}, correzione di Holm-Bonferroni`} differenza={r.evento && !r.caso ? 'RD (p.p.)' : 'Differenza'} />],
    ['assunti', 'Assunzioni', <Assunzioni checks={r.res.checks} />],
    r.res.alt && ['sens', 'Sensibilità', <Prova r={r.res.alt} />],
]);
