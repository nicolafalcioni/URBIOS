import React, { useMemo, useState } from 'react';
import { toCsv } from '../../dataExchange/csv';
import { downloadXlsx } from '../../dataExchange/xlsx';
import { downloadBlob } from '../../storage/fileIO';
import { fmt } from '../../research/logic/report';
import { PercorsiPartecipanti } from '../../research/ui/charts';
import { conUnita, disegnoDi } from '../logic/catalogo';
import { conBraccio, datiStudio, DELTA, fogli, inBreve, risultato, tabella1, testoP } from '../logic/dati';
import { percorsi } from '../logic/percorsi';
import { nomePopolazione, notaPiano, testDichiarato } from '../logic/piano';
import { inPeriodi, nomeFile, outcomeDi, uscito, variabile } from '../logic/studio';
import { Flusso } from './Partecipanti';
import { Altro, Azioni, Copia, Info, Pagina, Pagine, Pillola, Scegli, Segmenti, Tasto, useRighe } from './pezzi';
import { Assunzioni, PostHoc, Quadro, Stime, Testo, Voci } from './Quadro';
import { vociCategorie } from './Categorie';
import { CONTRASTI, FiguraOutcome } from './FiguraOutcome';
import { FiguraMisto, Visite } from './Misto';
import { Contingenza, Correlazione, Descrittiva, Gruppi, Regressione, Ripetute, Visita } from './Test';

const html = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const Vuoto = ({ testo, onVai }) => <div className="un-attesa is-pagina"><p>{testo}</p><Tasto onClick={() => onVai('raccolta')}>Vai alla raccolta</Tasto></div>;

// solo codici, mai nomi
const Esporta = ({ studio, onCambia }) => {
    const piu = studio.tempi.length > 1, fatto = () => onCambia((s) => ({ ...s, esportata: true }));
    const excel = () => { const f = fogli(studio); downloadXlsx(`${nomeFile(studio)}.xlsx`, [f.largo, ...(piu ? [f.lungo] : []), f.dizionario]); fatto(); };
    const csv = () => { const { largo, lungo } = fogli(studio), f = piu ? lungo : largo; downloadBlob(new Blob([toCsv(f.columns.map((c) => c.key), f.rows)], { type: 'text/csv;charset=utf-8' }), `${nomeFile(studio)}.csv`); fatto(); };
    return <Altro tasto="Esporta" icon="ph-download-simple" voci={[['ph-microsoft-excel-logo', 'Excel, con il codebook', excel], ['ph-file-csv', 'CSV per SPSS, R e jamovi', csv]]} />;
};

const Aggiustate = ({ r, dec }) => <table className="un-t1 is-piccola"><thead><tr><th>Braccio</th><th className="n">n</th><th className="n">Media aggiustata</th></tr></thead><tbody>{r.aggiustate.map((g) => <tr key={g.nome}><td>{g.nome}</td><td className="n">{g.n}</td><td className="n">{fmt(g.media, dec)}</td></tr>)}</tbody></table>;
const Primario = ({ studio, onVai }) => {
    const voci = outcomeDi(studio), scelti = [...new Set([studio.primario, ...(studio.secondari || [])])].filter((k) => variabile(studio, k)), [scelto, setScelto] = useState(scelti[0] || voci[0]?.key || ''), [pagina, setPagina] = useState(0);
    const v = variabile(studio, scelto) || voci[0], r = useMemo(() => risultato(studio, v.key), [studio, v.key]), tutti = useMemo(() => scelti.map((k) => { const x = variabile(studio, k); return { k, v: x, b: inBreve(risultato(studio, k), x) }; }), [studio, scelti.join()]); // eslint-disable-line react-hooks/exhaustive-deps
    const ruolo = v.key === studio.primario ? 'Outcome primario' : scelti.includes(v.key) ? 'Outcome secondario' : 'Analisi esplorativa', dec = v.dec ?? 1, d = Math.max(1, dec), cat = ['categorie', 'prevalenza'].includes(r.modo), PER = 6;
    const piano = v.key === studio.primario && <><p className="un-muto">{notaPiano(studio)}<Info id="sap" /></p>{!testDichiarato(studio) && <Pillola icon="ph-list-checks" onClick={() => onVai('protocollo', 'test')}>Dichiara il test</Pillola>}</>;
    const andamento = r.misto && <FiguraMisto r={r} v={v} />;
    return (
        <div className="un-analisi">
            <div className="un-comandi"><label className="un-coma"><span>{ruolo}</span><Scegli nome="Variabile" vuota={null} value={v.key} opzioni={voci.map((x) => [x.key, conUnita(x)])} onChange={setScelto} /></label>{r.titolo && <span className="un-muto">{['descrittivo', 'prevalenza'].includes(r.modo) ? '' : 'Confronto: '}{r.titolo}</span>}{r.avviso && <span className="un-male">{r.avviso}<Info id="periodo" /></span>}</div>
            {r.chiuso ? <div className="un-attesa is-pagina"><h2>Studio ancora in doppio cieco</h2><p style={{ maxWidth: '46ch' }}>{r.manca}</p><Tasto icon="ph-lock-open" onClick={() => onVai('raccolta', 'caso', 'apri')}>Apertura del cieco</Tasto></div> : r.manca ? <p className="un-attesa is-pagina">{r.manca}</p> : (
                <Quadro foglio={<FiguraOutcome studio={studio} v={v} r={r} />} viste={[
                    ...(cat ? vociCategorie(r, piano) : [['stime', 'Stime', r.res ? <><Stime r={r.res.main} unit={v.unit} dec={dec} titolo={r.modo === 'appaiato' ? 'Differenza media' : undefined} />{r.periodo && <p className="un-muto">{r.periodo}<Info id="periodo" /></p>}{r.res.main.aggiustate && <Aggiustate r={r.res.main} dec={d} />}{piano}</> : <Voci righe={[['Media', `${fmt(r.d.mean, d)} ${v.unit || ''}`, undefined, true], ['IC 95% della media', `${fmt(r.d.ci95[0], d)}; ${fmt(r.d.ci95[1], d)}`, 'ic', true], ['DS', fmt(r.d.sd, d), 'ds'], ['Mediana', fmt(r.d.median, d)], ['Q1; Q3', `${fmt(r.d.q1, d)}; ${fmt(r.d.q3, d)}`], ['n', r.n]]} />],
                    r.modo === 'gruppi' && r.coppie?.length > 0 && ['post', 'Post hoc', <PostHoc coppie={r.coppie} parametric={r.res.parametric} metodo={r.contrasti ? CONTRASTI : undefined} dec={dec} />],
                    r.dichiarato && ['visite', 'Visite', <Visite m={r.misto} dec={d} />],
                    r.misto && !r.dichiarato && ['misto', 'MMRM', <><Stime r={r.misto.main} unit={v.unit} dec={dec} /><Visite m={r.misto} dec={d} /></>, andamento],
                    r.aggiustata && !r.misto && !r.aggiustata.error && ['ancova', 'ANCOVA', <><Stime r={r.aggiustata} unit={v.unit} dec={dec} />{r.aggiustata.aggiustate && <Aggiustate r={r.aggiustata} dec={d} />}<p className="un-muto">Aggiustata per {r.aggiustata.covariate.join(' e ')}, n = {r.aggiustata.n}. {v.key === studio.primario ? 'Analisi di supporto a quella dichiarata.' : 'Valore esplorativo.'}</p></>],
                    r.res && ['assunti', 'Assunzioni', <Assunzioni checks={r.res.checks} parametric={r.res.parametric} />],
                    r.res?.alt && ['sens', 'Sensibilità', <Stime r={r.res.alt} unit={v.unit} dec={dec} titolo={r.modo === 'appaiato' ? 'Differenza media' : undefined} />]]),
                    tutti.length > 1 && ['outcome', 'Outcome', <><table className="un-t1 is-piccola is-coef is-scelta"><thead><tr><th>Outcome</th><th className="n">{r.modo === 'descrittivo' ? 'Media' : 'Differenza'} [IC 95%]</th><th className="n">p</th></tr></thead><tbody>{tutti.slice(pagina * PER, (pagina + 1) * PER).map((x) => <tr key={x.k} aria-current={x.k === v.key ? 'true' : undefined}><td><button type="button" onClick={() => setScelto(x.k)}>{conUnita(x.v)}</button>{x.k === studio.primario && <small>primario</small>}</td><td className="n">{x.b[0]}<small>[{x.b[1]}]</small>{x.b[3] && <small>{x.b[3]}</small>}</td><td className="n">{x.b[2]}</td></tr>)}</tbody></table><Pagine pagina={pagina} pagine={Math.ceil(tutti.length / PER)} onPagina={setPagina} />{r.res && <p className="un-muto">Outcome secondari: p-value non corretti per confronti multipli, valore esplorativo.<Info id="alfa" /></p>}</>],
                    ['testo', 'Testo', <Testo testo={r.frase} />],
                ]} />
            )}
        </div>
    );
};

const Campione = ({ ds, onVai }) => {
    const t = useMemo(() => tabella1(ds), [ds]), [ref, n] = useRighe(35, 6), [pagina, setPagina] = useState(0);
    const testa = ['Variabile', ...t.colonne, ...(t.conP ? ['p'] : [])], righe = t.righe.map((r) => [r.nome, ...r.celle, ...(t.conP ? [r.p] : [])]);
    const tabella = `<table style="border-collapse:collapse"><tr>${testa.map((x) => `<th style="text-align:left;border-top:1px solid #000;border-bottom:1px solid #000;padding:3px 8px">${html(x)}</th>`).join('')}</tr>${righe.map((r, i) => `<tr>${r.map((c, j) => `<td style="padding:3px 8px${j === 0 && t.righe[i].rientro ? ' 3px 24px' : ''}${i === righe.length - 1 ? ';border-bottom:1px solid #000' : ''}">${html(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    const per = Math.max(4, n - 1), pagine = Math.max(1, Math.ceil(righe.length / per)), qui = Math.min(pagina, pagine - 1);
    return (
        <Pagina titolo="Tabella 1, caratteristiche basali" onIndietro={() => onVai('analisi')} comandi={<Copia pieno nome="Copia per Word" testo={[testa, ...righe].map((r) => r.join('\t')).join('\n')} html={tabella} />}><div className="un-elenco">
            <div className="un-box un-lista is-t1" ref={ref}><table className="un-t1">
                <thead><tr>{testa.map((x, i) => <th key={x} className={i ? 'n' : ''}>{x}</th>)}</tr></thead>
                <tbody>{righe.slice(qui * per, (qui + 1) * per).map((r, i) => { const o = t.righe[qui * per + i]; return <tr key={`${qui}${i}`} className={o.rientro ? 'is-rientro' : ''}>{r.map((c, j) => <td key={j} className={j ? 'n' : ''} title={j === r.length - 1 ? o.test : undefined}>{c}</td>)}</tr>; })}</tbody>
            </table></div>
            <div className="un-strumenti"><span className="un-muto">Media ± DS, mediana [quartili] o n (%).</span><Pagine pagina={qui} pagine={pagine} onPagina={setPagina} /></div>
        </div></Pagina>
    );
};

const TEST = [['gruppi', 'Confronto tra gruppi', 'ph-users', Gruppi], ['prepost', 'Misure ripetute', 'ph-arrows-left-right', Ripetute], ['corr', 'Correlazione', 'ph-chart-scatter', Correlazione], ['reg', 'Regressione', 'ph-trend-up', Regressione], ['cont', 'Contingenza', 'ph-grid-nine', Contingenza], ['desc', 'Descrittiva', 'ph-chart-bar', Descrittiva]];
const Test = ({ studio, ds, quando, setQuando }) => {
    const piu = studio.tempi.length > 1, voci = TEST.filter(([id]) => id !== 'prepost' || piu), [che, setChe] = useState('gruppi'), Pannello = voci.find(([id]) => id === che)[3];
    const avviso = ds.cluster ? 'Unità di analisi: singolo partecipante, senza correzione per i cluster. L’inferenza tra bracci è nella pagina Analisi.' : inPeriodi(studio) && che === 'prepost' ? 'Test appaiato, non corretto per l’effetto periodo. La stima corretta è nella pagina Analisi.' : '';
    return (
        <div className="un-analisi un-test">
            <div className="un-comandi is-nav"><nav aria-label="Test">{voci.map(([id, nome, icon]) => <button key={id} type="button" aria-current={che === id ? 'true' : undefined} onClick={() => setChe(id)}><i className={`ph ${icon}`} aria-hidden="true" />{nome}</button>)}</nav></div>
            {avviso && <p className="un-muto">{avviso}</p>}
            <Visita.Provider value={piu && che !== 'prepost' ? <span className="un-fine"><Segmenti fisso nome="Visita" value={quando} opzioni={[...studio.tempi.map((t, i) => [t.id, `T${i}`]), [DELTA, 'Variazione']]} onChange={setQuando} /></span> : null}><Pannello key={che + quando} ds={ds} primario={studio.primario} bracci={studio.gruppi.map((x) => x.nome)} /></Visita.Provider>
        </div>
    );
};

// Una cosa sola: il risultato. Tabella 1, flusso e altri test sono pagine a parte, in «Altro»
export const Analisi = ({ studio, scheda, onCambia, onVai }) => {
    const [altra, setAltra] = useState(false), [quando, setQuando] = useState(studio.tempi[0].id), ds = useMemo(() => datiStudio(scheda === 'tabella' ? conBraccio(studio) : studio, scheda === 'test' ? quando : studio.tempi[0].id), [studio, quando, scheda]), torna = () => onVai('analisi');
    if (scheda === 'flusso') return <Pagina titolo={`Diagramma di flusso (${disegnoDi(studio).linea})`} onIndietro={torna}><Flusso studio={studio} /></Pagina>;
    if (scheda === 'percorsi') { const p = percorsi(studio); return <Pagina titolo="Percorso dei partecipanti" onIndietro={torna}>{p && <div className="un-flusso"><PercorsiPartecipanti {...p} /></div>}</Pagina>; }
    if (!ds.rows.length) return <Pagina titolo="Analisi"><Vuoto testo={studio.soggetti.length ? 'Nessun partecipante analizzabile: manca il consenso informato, o sono tutti drop-out.' : 'Dati non ancora disponibili.'} onVai={onVai} /></Pagina>;
    if (scheda === 'tabella') return <Campione ds={ds} onVai={onVai} />;
    if (scheda === 'test') return <Pagina titolo="Altri test statistici" onIndietro={torna}><Test studio={studio} ds={ds} quando={quando} setQuando={setQuando} /></Pagina>;
    // l'altra popolazione si guarda come analisi di sensibilità: quella dichiarata si cambia solo nel Protocollo
    const usciti = studio.soggetti.some(uscito), qui = altra ? { ...studio, popolazione: studio.popolazione === 'tutti' ? 'pp' : 'tutti' } : studio, tutti = qui.popolazione === 'tutti', caso = !!disegnoDi(studio).caso, opposta = nomePopolazione({ ...qui, popolazione: tutti ? 'pp' : 'tutti' });
    return (
        <Pagina titolo="Analisi" lato={usciti && <>{nomePopolazione(qui)}{altra && ', analisi di sensibilità'}{caso && <Info id={tutti ? 'itt' : 'pp'} />}</>} comandi={<><Azioni voci={[
            ['ph-table', 'Tabella 1, caratteristiche basali', () => onVai('analisi', 'tabella')], ['ph-tree-structure', `Diagramma di flusso (${disegnoDi(studio).linea})`, () => onVai('analisi', 'flusso')], studio.tempi.length > 1 && ['ph-git-branch', 'Percorso dei partecipanti', () => onVai('analisi', 'percorsi')], ['ph-function', 'Altri test statistici', () => onVai('analisi', 'test')],
            usciti && ['ph-users', altra ? 'Torna alla popolazione dichiarata' : `Sensibilità: ${opposta.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}`, () => setAltra(!altra)],
        ]} /><Esporta studio={studio} onCambia={onCambia} /></>}>
            <Primario studio={qui} onVai={onVai} />
        </Pagina>
    );
};
