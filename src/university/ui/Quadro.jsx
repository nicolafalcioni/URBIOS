import React, { useState } from 'react';
import { apaLine, effectWord, fmt } from '../../research/logic/report';
import { testoP } from '../logic/dati';
import { Copia, Info, Segmenti } from './pezzi';

// La forma comune delle pagine di analisi, sempre in una schermata: a sinistra il foglio della figura o della tabella (ciò che va nell'articolo),
// a destra, fuori dal foglio, le statistiche a schede. viste: [[id, nome, contenuto, figura propria?]], le voci false si saltano.
export const Quadro = ({ foglio, viste }) => {
    const [scelta, setScelta] = useState(''), vere = viste.filter(Boolean), v = vere.find(([id]) => id === scelta) || vere[0];
    return (
        <div className="un-quadro">
            <div className="un-quadro-f">{v[3] || foglio}</div>
            <section className="un-stat" aria-label="Statistiche">
                {vere.length > 1 && <Segmenti fisso nome="Statistiche" value={v[0]} opzioni={vere.map(([id, nome]) => [id, nome])} onChange={setScelta} />}
                <div>{v[2]}</div>
            </section>
        </div>
    );
};
export const Tavola = ({ nome, nota, comandi, children }) => <figure className="rs-fig is-tavola"><header><h2><span>Tabella</span>{nome}</h2>{comandi}</header><div>{children}</div>{nota && <figcaption><i>Nota.</i> {nota}</figcaption>}</figure>;

// [[voce, valore, glossario?, in evidenza?]]
export const Voci = ({ righe }) => <dl className="un-stime">{righe.filter(Boolean).map(([k, v, info, forte]) => <div key={k} className={forte ? 'is-forte' : ''}><dt>{k}{info && <Info id={info} />}</dt><dd>{v}</dd></div>)}</dl>;

const VOCE = [[/MMRM/, 'mmrm'], [/ANOVA di Welch/, 'anovawelch'], [/crossover.*Student|Student.*crossover/, 'crossover'], [/crossover/, 'koch'], [/Welch/, 'welch'], [/appaiati/, 'appaiato'], [/Mann/, 'mannwhitney'], [/Wilcoxon/, 'wilcoxon'], [/ANCOVA/, 'ancova'], [/t di Student \(/, 'student'], [/ANOVA/, 'anova'], [/Kruskal/, 'kruskal'], [/Pearson/, 'pearson'], [/Spearman/, 'spearman'], [/egressione/, 'regressione'], [/Chi quadro/, 'chi'], [/Fisher/, 'fisher']];
export const voceDi = (test) => VOCE.find(([re]) => re.test(test))?.[1];

// le stime di un test, con qualunque forma abbia (research/logic/stats/tests.js)
export const Stime = ({ r, unit = '', dec = 1, titolo, confronto }) => {
    if (!r || r.error) return <p className="un-muto">{r?.error || 'Stima non disponibile.'}</p>;
    const d = Math.max(1, dec), u = unit ? ` ${unit}` : '', e = r.effect, corr = /orrelazione/.test(r.test), parola = effectWord(e);
    return (
        <>
            <Voci righe={[
                Number.isFinite(r.diff) && [r.stima || titolo || 'Differenza tra medie', `${r.diff > 0 ? '+' : ''}${fmt(r.diff, d)}${u}`, r.stima ? voceDi(r.test) : 'differenza', true],
                corr && [`Coefficiente ${r.stat.name}`, fmt(r.stat.value), voceDi(r.test), true],
                r.ci && ['IC 95%', corr ? `${fmt(r.ci[0])}; ${fmt(r.ci[1])}` : `${fmt(r.ci[0], d)}; ${fmt(r.ci[1], d)}${u}`, 'ic', true],
                ['p-value', testoP(r.p), 'p', true],
                confronto && ['Confronto', confronto],
                ['Test', r.test.replace(/, corretto per l’effetto periodo/, ''), voceDi(r.test)],
                r.stat && !corr && ['Statistica test', apaLine(r).split(', p ')[0]],
                corr && ['Gradi di libertà', r.df],
                e && Number.isFinite(e.value) && [e.name.replace(/^odds/, 'Odds'), `${fmt(e.value)}${parola ? ` (${parola})` : ''}`, /^odds/i.test(e.name) ? 'or' : /^V di/.test(e.name) ? 'chi' : /^(d|dz|r)( |$)/.test(e.name) ? 'effetto' : undefined],
                e?.extra && [e.extra.name, fmt(e.extra.value)],
            ]} />
            {r.groups?.length > 0 && <table className="un-t1 is-piccola"><thead><tr><th>Gruppo</th><th className="n">n</th><th className="n">Media</th><th className="n">DS</th><th className="n">Mediana</th></tr></thead><tbody>{r.groups.map((g) => <tr key={g.name}><td>{g.name}</td><td className="n">{g.n}</td><td className="n">{fmt(g.mean, d)}</td><td className="n">{fmt(g.sd, d)}</td><td className="n">{fmt(g.median, d)}</td></tr>)}</tbody></table>}
            {r.notes?.map((n) => <p key={n} className="un-muto">{n}</p>)}
        </>
    );
};
// controlli: frasi «Nome: esito»; force/setForce solo dove il test si può scegliere
export const Assunzioni = ({ checks, parametric, force, setForce }) => (
    <>
        <ul className="un-assunti">{checks.map((c) => { const i = c.indexOf(': '); return <li key={c}><b>{c.slice(0, i)}</b><span>{c.slice(i + 2)}</span></li>; })}</ul>
        {parametric !== undefined && <p className="un-muto">Test selezionato: {parametric ? 'parametrico' : 'non parametrico'}.<Info id="shapiro" /></p>}
        {setForce && <Segmenti fisso nome="Selezione del test" value={force} opzioni={[['auto', 'Automatica'], ['parametric', 'Parametrico'], ['nonparametric', 'Per ranghi']]} onChange={setForce} />}
    </>
);
export const PostHoc = ({ coppie, parametric, dec = 1, metodo, differenza = 'Differenza' }) => <><table className="un-t1 is-piccola"><thead><tr><th>Confronto</th><th className="n">{differenza}</th><th className="n">p corretto</th></tr></thead><tbody>{coppie.map((c) => <tr key={c.nome}><td>{c.nome}</td><td className="n">{Number.isFinite(c.r.diff) ? fmt(c.r.diff, Math.max(1, dec)) : '-'}</td><td className="n">{testoP(c.p)}</td></tr>)}</tbody></table><p className="un-muto">{metodo || testPostHoc(parametric)}.<Info id="holm" /></p></>;
export const testPostHoc = (parametric) => `${parametric ? 't di Welch' : 'Mann-Whitney U'}, correzione di Holm-Bonferroni`;
export const Testo = ({ testo, nota }) => <><p className="un-prosa">{testo}</p><Copia nome="Copia il testo" parola="Copia" testo={testo} />{nota && <p className="un-muto">{nota}</p>}</>;
