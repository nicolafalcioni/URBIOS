import React, { createContext, useContext, useMemo, useState } from 'react';
import { column, groupingVars, nomeVar, splitBy } from '../../research/logic/dataset';
import { compareGroups, comparePaired, fmt, sentence } from '../../research/logic/report';
import { clean, describe } from '../../research/logic/stats/descriptive';
import { loess, MINIMO } from '../../research/logic/stats/loess';
import { linearRegression } from '../../research/logic/stats/regression';
import { chiSquare, crosstab, pearson, shapiroWilk, spearman } from '../../research/logic/stats/tests';
import { Barre, BoxPlot, Histogram, PrePost, Scatter } from '../../research/ui/charts';
import { postHoc, testoP } from '../logic/dati';
import { Copia, Foglio, Info, Pillola, Scegli, Segmenti, Spunta } from './pezzi';
import { Assunzioni, PostHoc, Quadro, testPostHoc, Stime, Tavola, Testo, Voci } from './Quadro';

// Gli altri test statistici: comandi in alto, poi il quadro (figura a sinistra, statistiche a destra). I calcoli sono in src/research/logic.
const numeriche = (ds) => ds.vars.filter((v) => v.type === 'num');
const unitaDi = (ds, k) => nomeVar(ds, k).match(/\(([^()]*)\)$/)?.[1] || '', decDi = (ds, k) => ds.vars.find((v) => v.key === k)?.dec ?? 1;
const minuscola = (t) => t.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
const Menu = ({ testo, vars, value, onChange, escludi, vuota = null }) => <label className="un-coma"><span>{testo}</span><Scegli nome={testo} vuota={vuota} value={value} opzioni={vars.filter((v) => v.key !== escludi).map((v) => [v.key, v.label])} onChange={onChange} /></label>;
export const Visita = createContext(null); // la scelta della visita, uguale per tutti i test: sta in fondo alla riga dei comandi
const Vista = ({ comandi, manca, children }) => <><div className="un-comandi">{comandi}{useContext(Visita)}</div>{manca && <p className="un-attesa is-pagina">{manca}</p>}{children}</>;
const prima = (ds, primario, vars = numeriche(ds)) => (vars.find((v) => v.key === primario) || vars[0])?.key || '';
const CAUSA = 'Associazione osservata: in assenza di randomizzazione non consente inferenza causale.';

// i bracci restano nell'ordine del protocollo, così la differenza ha lo stesso segno della pagina Analisi
export const Gruppi = ({ ds, primario, bracci = [] }) => {
    const nums = numeriche(ds), fattori = groupingVars(ds), [y, setY] = useState(() => prima(ds, primario)), [g, setG] = useState(() => prima(ds, 'gruppo', fattori)), [force, setForce] = useState('auto'), [senza, setSenza] = useState([]);
    const tutti = useMemo(() => (y && g ? splitBy(ds, y, g).filter((x) => clean(x.values).length).sort((a, b) => (g === 'gruppo' ? bracci.indexOf(a.name) - bracci.indexOf(b.name) : 0)) : []), [ds, y, g]), gruppi = tutti.filter((x) => !senza.includes(x.name)), res = useMemo(() => compareGroups(gruppi, { force }), [tutti, senza, force]); // eslint-disable-line react-hooks/exhaustive-deps
    const errore = !fattori.length ? 'Nessuna variabile categorica con almeno due livelli.' : res.error || res.main.error, unit = unitaDi(ds, y), dec = decDi(ds, y);
    const verso = gruppi.length === 2 && `${gruppi[0].name} - ${gruppi[1].name}`;
    const coppie = errore ? [] : postHoc(gruppi, res.parametric), due = gruppi.length === 2;
    return (
        <Vista manca={errore} comandi={<><Menu testo="Variabile dipendente" vars={nums} value={y} onChange={setY} escludi={g} /><Menu testo="Fattore" vars={fattori} value={g} onChange={(k) => { setG(k); setSenza([]); }} escludi={y} />{tutti.length > 2 && <span className="un-pillole">{tutti.map((x) => <Pillola key={x.name} on={!senza.includes(x.name)} onClick={() => setSenza((s) => (s.includes(x.name) ? s.filter((n) => n !== x.name) : [...s, x.name]))}>{x.name}</Pillola>)}</span>}</>}>
            {!errore && <Quadro foglio={<BoxPlot groups={gruppi} titolo={nomeVar(ds, y)} fattore={minuscola(nomeVar(ds, g))} confronti={due ? [{ a: 0, b: 1, p: res.main.p }] : coppie} test={due ? res.main.test : testPostHoc(res.parametric)} />} viste={[
                ['stime', 'Stime', <Stime r={res.main} unit={unit} dec={dec} confronto={verso} />],
                coppie.length > 0 && ['post', 'Post hoc', <PostHoc coppie={coppie} parametric={res.parametric} dec={dec} />],
                ['assunti', 'Assunzioni', <Assunzioni checks={res.checks} parametric={res.parametric} force={force} setForce={setForce} />],
                ['sens', 'Sensibilità', <Stime r={res.alt} unit={unit} dec={dec} confronto={verso} />],
                ['testo', 'Testo', <Testo testo={sentence(res.main, { outcome: nomeVar(ds, y) })} nota={CAUSA} />],
            ]} />}
        </Vista>
    );
};

export const Ripetute = ({ ds, primario }) => {
    const nums = numeriche(ds).filter((v) => v.key !== 'eta'), [y, setY] = useState(() => prima(ds, primario, nums)), [force, setForce] = useState('auto');
    const c = useMemo(() => ds.pairs(y), [ds, y]), res = useMemo(() => comparePaired(c.pre, c.post, { force, names: ds.tempi }), [c, force]), unit = unitaDi(ds, y), dec = decDi(ds, y), manca = (res.error || res.main?.error) && 'Dati insufficienti: servono almeno due coppie complete con differenze non nulle.';
    return (
        <Vista manca={manca} comandi={<Menu testo="Variabile" vars={nums} value={y} onChange={setY} />}>
            {!manca && <Quadro foglio={<PrePost pre={c.pre} post={c.post} names={ds.tempi} titolo={nomeVar(ds, y)} p={res.main.p} test={res.main.test} />} viste={[
                ['stime', 'Stime', <Stime r={res.main} unit={unit} dec={dec} titolo="Differenza media" confronto={`${ds.tempi[1]} - ${ds.tempi[0]}`} />],
                ['assunti', 'Assunzioni', <Assunzioni checks={res.checks} parametric={res.parametric} force={force} setForce={setForce} />],
                ['sens', 'Sensibilità', <Stime r={res.alt} unit={unit} dec={dec} titolo="Differenza media" confronto={`${ds.tempi[1]} - ${ds.tempi[0]}`} />],
                ['testo', 'Testo', <Testo testo={sentence(res.main, { outcome: nomeVar(ds, y) })} />],
            ]} />}
        </Vista>
    );
};

const MAX_MATRICE = 9;
export const Correlazione = ({ ds, primario }) => {
    const nums = numeriche(ds), [y, setY] = useState(() => prima(ds, primario)), [x, setX] = useState(() => nums.find((v) => v.key !== y)?.key || ''), [metodo, setMetodo] = useState('pearson'), [vede, setVede] = useState('punti'), [apri, setApri] = useState(false), [conCurva, setConCurva] = useState(true), [scelte, setScelte] = useState(() => nums.slice(0, 7).map((v) => v.key));
    const fn = metodo === 'pearson' ? pearson : spearman, xs = column(ds, x), ys = column(ds, y), r = x && y ? fn(xs, ys) : { error: 'Servono due variabili numeriche.' }, retta = useMemo(() => { const m = x && y ? linearRegression(ys, { [x]: xs }) : null; return m && !m.error ? { a: m.coefs[0].b, b: m.coefs[1].b } : null; }, [x, y, ds]); // eslint-disable-line react-hooks/exhaustive-deps
    const ranghi = metodo === 'spearman', curva = useMemo(() => (ranghi && conCurva && x && y ? loess(xs, ys) : null), [ranghi, conCurva, x, y, ds]); // eslint-disable-line react-hooks/exhaustive-deps
    const celle = vede === 'matrice' ? scelte.map((a, i) => scelte.map((b, j) => (j < i ? fn(column(ds, a), column(ds, b)) : null))) : [], stelle = (p) => (p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : ''), cella = (o) => (!o ? '' : o.error ? '-' : `${fmt(o.stat.value)}${stelle(o.p)}`);
    const tsv = [['', ...scelte.map((_, j) => j + 1)], ...scelte.map((k, i) => [`${i + 1}. ${nomeVar(ds, k)}`, ...scelte.map((_, j) => (i === j ? '-' : cella(celle[i]?.[j])))])].map((l) => l.join('\t')).join('\n');
    return (
        <Vista manca={vede === 'punti' && r.error} comandi={<><Segmenti fisso nome="Vista" value={vede} opzioni={[['punti', 'Dispersione'], ['matrice', 'Matrice']]} onChange={setVede} />{vede === 'punti' ? <><Menu testo="X" vars={nums} value={x} onChange={setX} escludi={y} /><Menu testo="Y" vars={nums} value={y} onChange={setY} escludi={x} /></> : <Pillola icon="ph-list-checks" conto={scelte.length} onClick={() => setApri(true)}>Variabili</Pillola>}<Segmenti fisso nome="Coefficiente" value={metodo} opzioni={[['pearson', 'Pearson'], ['spearman', 'Spearman']]} onChange={setMetodo} />{ranghi && vede === 'punti' && <span><Pillola on={conCurva} onClick={() => setConCurva(!conCurva)}>Curva LOESS</Pillola><Info id="loess" /></span>}</>}>
            {vede === 'matrice' ? (
                <div className="un-quadro is-intero"><Tavola nome={`Matrice di correlazione, ${metodo === 'pearson' ? 'r di Pearson' : 'ρ di Spearman'}`} comandi={<Copia nome="Copia la tabella" testo={tsv} />} nota="* p < 0,05; ** p < 0,01; *** p < 0,001, non corretti per confronti multipli. Dati mancanti: esclusione pairwise.">
                    <table className="un-t1 is-matrice"><thead><tr><th>Variabile</th>{scelte.map((k, j) => <th key={k} className="n">{j + 1}</th>)}</tr></thead><tbody>{scelte.map((a, i) => <tr key={a}><td>{i + 1}. {nomeVar(ds, a)}</td>{scelte.map((b, j) => <td key={b} className="n">{i === j ? '-' : cella(celle[i][j])}</td>)}</tr>)}</tbody></table>
                </Tavola></div>
            ) : !r.error && <Quadro foglio={<Scatter xs={xs} ys={ys} titoloX={nomeVar(ds, x)} titoloY={nomeVar(ds, y)} line={ranghi ? null : retta} curva={curva} extra={`${ranghi ? 'ρ di Spearman' : 'r di Pearson'} = ${fmt(r.stat.value)}${r.ci ? ` (IC 95% ${fmt(r.ci[0])}; ${fmt(r.ci[1])})` : ''}, p ${r.p < 0.001 ? '< 0,001' : `= ${testoP(r.p)}`}`} />} viste={[['stime', 'Stime', <><Stime r={r} />{ranghi && conCurva && !curva && <p className="un-muto">Curva LOESS non disponibile: servono almeno {MINIMO} osservazioni e 5 valori distinti di X.</p>}</>], ['testo', 'Testo', <Testo testo={sentence(r).replace(/^([^:]+):/, `$1 tra ${nomeVar(ds, x)} e ${nomeVar(ds, y)}:`)} nota={CAUSA} />]]} />}
            {apri && <Foglio titolo={`Variabili della matrice (max ${MAX_MATRICE})`} onClose={() => setApri(false)}><div className="un-duecol">{nums.map((v) => { const on = scelte.includes(v.key); return <Spunta key={v.key} on={on} label={v.label} fisso={on ? scelte.length <= 2 : scelte.length >= MAX_MATRICE} onClick={() => { if (on ? scelte.length > 2 : scelte.length < MAX_MATRICE) setScelte(on ? scelte.filter((k) => k !== v.key) : [...scelte, v.key]); }} />; })}</div></Foglio>}
        </Vista>
    );
};

const MAX_PREDITTORI = 7;
export const Regressione = ({ ds, primario }) => {
    const nums = numeriche(ds), [y, setY] = useState(() => prima(ds, primario)), [xs, setXs] = useState(() => nums.filter((v) => v.key !== prima(ds, primario)).slice(0, 1).map((v) => v.key)), [vede, setVede] = useState('retta'), [apri, setApri] = useState(false);
    const veri = xs.filter((k) => k !== y), chiave = veri.join(), r = useMemo(() => (y && veri.length ? linearRegression(column(ds, y), Object.fromEntries(veri.map((k) => [k, column(ds, k)]))) : { error: 'Seleziona almeno un predittore.' }), [ds, y, chiave]); // eslint-disable-line react-hooks/exhaustive-deps
    const uno = veri.length === 1, sw = !r.error && r.resid.length >= 3 ? shapiroWilk(r.resid) : null, nome = (k) => (k === '(Intercetta)' ? 'Intercetta' : nomeVar(ds, k));
    return (
        <Vista manca={r.error} comandi={<><Menu testo="Variabile dipendente" vars={nums} value={y} onChange={setY} /><Pillola icon="ph-list-checks" conto={veri.length} onClick={() => setApri(true)}>Predittori</Pillola>{uno && <Segmenti fisso nome="Figura" value={vede} opzioni={[['retta', 'Regressione'], ['residui', 'Residui']]} onChange={setVede} />}</>}>
            {!r.error && <Quadro foglio={uno && vede === 'retta' ? <Scatter xs={column(ds, veri[0])} ys={column(ds, y)} titoloX={nomeVar(ds, veri[0])} titoloY={nomeVar(ds, y)} line={{ a: r.coefs[0].b, b: r.coefs[1].b }} /> : <Scatter xs={r.fitted} ys={r.resid} titoloX={`Valori stimati, ${nomeVar(ds, y)}`} titoloY="Residui" nome="Residui in funzione dei valori stimati" zero />} viste={[
                ['coef', 'Coefficienti', <><table className="un-t1 is-piccola is-coef"><thead><tr><th>Predittore</th><th className="n">B [IC 95%]</th><th className="n">ES</th><th className="n">p</th></tr></thead><tbody>{r.coefs.map((c) => <tr key={c.name}><td>{nome(c.name)}</td><td className="n">{fmt(c.b)}<small>[{fmt(c.ci[0])}; {fmt(c.ci[1])}]</small></td><td className="n">{fmt(c.se)}</td><td className="n">{testoP(c.p)}</td></tr>)}</tbody></table><p className="un-muto">Minimi quadrati ordinari; B non standardizzati.<Info id="regressione" /></p></>],
                ['modello', 'Modello', <Voci righe={[['R²', fmt(r.r2, 3), 'regressione', true], ['R² corretto', fmt(r.adjR2, 3)], [`F(${r.df.join(', ')})`, fmt(r.stat.value)], ['p-value', testoP(r.p), 'p'], ['Errore standard della stima', `${fmt(r.rmse)} ${unitaDi(ds, y)}`], ['Osservazioni complete', r.n], ['Osservazioni per predittore', `${fmt(r.n / veri.length, 1)}${r.n / veri.length < 10 ? ', rischio di overfitting' : ''}`]]} />],
                ['assunti', 'Assunzioni', <><Voci righe={[sw && !sw.error && ['Normalità dei residui', `W = ${fmt(sw.stat.value, 3)}, p ${sw.p < 0.001 ? '' : '= '}${testoP(sw.p)}`, 'shapiro'], ['Linearità, omoschedasticità', 'grafico dei residui'], veri.length > 1 && ['Multicollinearità, VIF massimo', fmt(Math.max(...r.vif), 1)], ['Indipendenza', 'dal disegno dello studio']]} /></>],
                ['testo', 'Testo', <Testo testo={sentence(r, { outcome: nomeVar(ds, y) })} nota={CAUSA} />],
            ]} />}
            {apri && <Foglio titolo={`Predittori (max ${MAX_PREDITTORI})`} onClose={() => setApri(false)}><div className="un-duecol">{nums.filter((v) => v.key !== y).map((v) => { const on = xs.includes(v.key); return <Spunta key={v.key} on={on} label={v.label} fisso={!on && veri.length >= MAX_PREDITTORI} onClick={() => { if (on || veri.length < MAX_PREDITTORI) setXs(on ? xs.filter((k) => k !== v.key) : [...veri, v.key]); }} />; })}</div></Foglio>}
        </Vista>
    );
};

export const Contingenza = ({ ds }) => {
    const cat = groupingVars(ds), [a, setA] = useState(cat[0]?.key || ''), [b, setB] = useState(cat[1]?.key || ''), t = useMemo(() => (a && b && a !== b ? crosstab(column(ds, a), column(ds, b)) : null), [ds, a, b]), r = t?.n ? chiSquare(t) : { error: 'Servono due variabili categoriche con almeno due livelli.' }, esatto = r.fisher;
    return (
        <Vista manca={r.error} comandi={<><Menu testo="Righe" vars={cat} value={a} onChange={setA} escludi={b} /><Menu testo="Colonne" vars={cat} value={b} onChange={setB} escludi={a} /></>}>
            {!r.error && <Quadro foglio={<Barre nome={`${nomeVar(ds, b)} per ${minuscola(nomeVar(ds, a))}`} righe={t.rows.map((x, i) => ({ nome: x, parti: t.table[i] }))} serie={t.cols} />} viste={[
                ['stime', 'Stime', <Stime r={esatto || r} />],
                ['freq', 'Frequenze', <><table className="un-t1 is-piccola"><thead><tr><th>{nomeVar(ds, a)}</th>{t.cols.map((c) => <th key={c} className="n">{c}</th>)}<th className="n">Totale</th></tr></thead><tbody>{t.rows.map((x, i) => { const tot = t.table[i].reduce((s, v) => s + v, 0); return <tr key={x}><td>{x}</td>{t.table[i].map((v, j) => <td key={j} className="n">{v} ({fmt((v / tot) * 100, 0)}%)</td>)}<td className="n">{tot}</td></tr>; })}</tbody></table><p className="un-muto">n (% di riga). N = {t.n}.</p></>],
                esatto && ['sens', 'Sensibilità', <Stime r={r} />],
                ['testo', 'Testo', <Testo testo={sentence(esatto || r)} nota={CAUSA} />],
            ]} />}
        </Vista>
    );
};

export const Descrittiva = ({ ds, primario }) => {
    const tutte = ds.vars.filter((v) => v.type === 'num' || v.type === 'cat'), [y, setY] = useState(() => prima(ds, primario, tutte)), [g, setG] = useState(''), v = ds.vars.find((x) => x.key === y), num = v?.type === 'num', d = Math.max(1, v?.dec ?? 1);
    const parti = !v ? [] : g ? splitBy(ds, y, g).filter((x) => (num ? clean(x.values).length : x.values.length)) : [{ name: 'Campione', values: column(ds, y) }], conta = !num && v ? crosstab(g ? column(ds, g) : column(ds, y).map(() => 'Campione'), column(ds, y)) : null;
    const righe = num ? parti.map((p) => { const s = describe(p.values), sw = s.n >= 3 ? shapiroWilk(p.values) : null; return [s.n, s.missing, fmt(s.mean, d), fmt(s.sd, d), fmt(s.se, d + 1), s.n > 1 ? `${fmt(s.ci95[0], d)}; ${fmt(s.ci95[1], d)}` : '-', fmt(s.median, d), `${fmt(s.q1, d)}; ${fmt(s.q3, d)}`, `${fmt(s.min, d)}; ${fmt(s.max, d)}`, fmt(s.skewness), fmt(s.kurtosis), sw && !sw.error ? testoP(sw.p) : '-']; }) : [];
    const nomi = [['n'], ['Mancanti'], ['Media'], ['DS', 'ds'], ['Errore standard'], ['IC 95% della media', 'ic'], ['Mediana'], ['Q1; Q3'], ['Min; max'], ['Asimmetria'], ['Curtosi'], ['Shapiro-Wilk, p', 'shapiro']];
    const testa = num ? ['Statistica', ...parti.map((p) => p.name)] : ['Livello', ...(conta?.rows || [])], corpo = num ? nomi.map(([n], i) => [n, ...righe.map((r) => r[i])]) : (conta?.cols || []).map((c, j) => [c, ...conta.rows.map((_, i) => { const tot = conta.table[i].reduce((s, x) => s + x, 0); return `${conta.table[i][j]} (${fmt((conta.table[i][j] / tot) * 100, 1)}%)`; })]);
    return (
        <Vista manca={!v && 'Dati non ancora disponibili.'} comandi={<><Menu testo="Variabile" vars={tutte} value={y} onChange={setY} escludi={g} /><Menu testo="Suddivisa per" vuota="Nessun fattore" vars={groupingVars(ds)} value={g} onChange={setG} escludi={y} /></>}>
            {v && <Quadro foglio={!num ? <Barre nome={g ? `${v.label} per ${minuscola(nomeVar(ds, g))}` : `Distribuzione di ${v.label}`} righe={g ? conta.rows.map((x, i) => ({ nome: x, parti: conta.table[i] })) : conta.cols.map((c, j) => ({ nome: c, parti: [conta.table[0][j]] }))} serie={g ? conta.cols : []} /> : g ? <BoxPlot groups={parti} titolo={v.label} fattore={minuscola(nomeVar(ds, g))} /> : <Histogram values={column(ds, y)} titolo={v.label} />} viste={[
                ['stat', 'Statistiche', <><table className="un-t1 is-piccola is-fitta"><thead><tr>{testa.map((t, i) => <th key={t} className={i ? 'n' : ''}>{t}</th>)}</tr></thead><tbody>{corpo.map((r, i) => <tr key={r[0]}>{r.map((c, j) => <td key={j} className={j ? 'n' : ''}>{c}{!j && num && nomi[i][1] && <Info id={nomi[i][1]} />}</td>)}</tr>)}</tbody></table><Copia nome="Copia la tabella" parola="Copia" testo={[testa, ...corpo].map((r) => r.join('\t')).join('\n')} /></>],
            ]} />}
        </Vista>
    );
};
