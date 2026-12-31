import React, { useState } from 'react';
import { DiagrammaFlusso } from '../../research/ui/charts';
import { ask } from '../../components/ui/ask';
import { todayIso } from '../../components/patient/shared/planCommon.js';
import { disegnoDi } from '../logic/catalogo';
import { arruola, etaDa, scollega } from '../logic/pazienti';
import { conCluster, dubbi, flusso, nomeCluster, nuovoSoggetto, pienoVisita, statoDi } from '../logic/studio';
import { sessoNoto } from '../../logic/sesso';
import { isExample } from '../../storage/example/example';
import { arruolamentoChiuso, conCaso } from '../logic/caso';
import { adesso } from '../logic/percorso';
import { Carta } from './Carta';
import { Caso } from './Caso';
import { Importa } from './Importa';
import { Inserisci } from './Inserisci';
import { Altro, Azioni, Foglio, Pagina, Pagine, Scegli, Spunta, Tasto, useRighe } from './pezzi';

const Pallino = ({ fatti, totali }) => <span className={`un-pallino ${totali > 0 && fatti === totali ? 'is-pieno' : fatti ? 'is-mezzo' : ''}`} title={`${fatti} di ${totali}`}>{totali > 0 && fatti === totali ? <i className="ph-bold ph-check" /> : <i className="un-spicchio" style={{ '--p': totali ? fatti / totali : 0 }} />}</span>;

const DaArchivio = ({ db, studio, onCambia, onClose }) => {
    const [q, setQ] = useState(''), [scelti, setScelti] = useState([]);
    const gia = new Set(studio.soggetti.map((s) => s.paziente).filter(Boolean));
    const tutti = (db.pazienti || []).filter((p) => !gia.has(p.id) && `${p.nome} ${p.cognome}`.toLowerCase().includes(q.trim().toLowerCase()));
    const conferma = () => { const l = scelti.map((id) => db.pazienti.find((p) => p.id === id)).filter(Boolean); onCambia((s) => arruola(s, l)); onClose(); };
    return (
        <Foglio titolo="Arruola dai pazienti in archivio" onClose={onClose} piede={<><span className="un-muto">{scelti.length > 0 && `${scelti.length} scelti`}</span><Tasto icon="ph-check" disabled={!scelti.length} onClick={conferma}>Arruola</Tasto></>}>
            <p className="un-muto">Si importano sesso, età e ultima visita. I dati sono pseudonimizzati: al posto del nome c’è un codice.</p>
            <label className="un-cerca my-3"><i className="ph ph-magnifying-glass" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca" aria-label="Cerca un paziente" /></label>
            <div className="un-persone">{tutti.slice(0, 12).map((p) => <Spunta key={p.id} on={scelti.includes(p.id)} label={<>{p.nome} {p.cognome}<small>{[sessoNoto(p.sesso), etaDa(p.dataNascita) && `${etaDa(p.dataNascita)} anni`, isExample(p) && 'esempio'].filter(Boolean).join(', ')}</small></>} onClick={() => setScelti((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id]))} />)}</div>
            {tutti.length > 12 && <p className="un-muto mt-3">Altri {tutti.length - 12}: cercali per nome.</p>}
            {tutti.length === 0 && <p className="un-muto">Nessun paziente da mostrare.</p>}
        </Foglio>
    );
};

export const Flusso = ({ studio }) => {
    const f = flusso(studio), d = disegnoDi(studio);
    return (
        <div className="un-flusso">
            <DiagrammaFlusso nome={`Diagramma di flusso ${d.linea}`} su={[['Valutati per l’eleggibilità', f.valutati], [d.caso ? 'Randomizzati' : 'Arruolati', f.arruolati, [...(f.attesa ? [['In attesa di consenso', f.attesa]] : []), ...(f.senzaBraccio ? [['Non ancora assegnati', f.senzaBraccio]] : [])]]]} lato={['Esclusi', f.esclusi, f.motivi]}
                colonne={f.bracci.map((b) => [[b.nome ? (d.caso ? `Assegnati a ${b.nome}` : b.nome) : studio.gruppi.length ? 'Assegnati, in cieco' : 'In studio', b.assegnati], ['Drop-out', b.persi, b.motivi], ['Analizzati', b.analizzati]])} />
        </div>
    );
};

const FILTRI = [['tutti', 'Tutti'], ['fare', 'Da completare'], ['verificare', 'Da verificare'], ['fuori', 'Esclusi e drop-out']];
const Elenco = ({ studio, vero, db, onCambia, onApri, onVai }) => {
    const [apri, setApri] = useState(null), [filtro, setFiltro] = useState('tutti'), [q, setQ] = useState(''), [pagina, setPagina] = useState(0);
    const [ref, perPagina] = useRighe(44);
    const righe = studio.soggetti.map((s) => ({ s, stato: statoDi(studio, s) })), fuori = (r) => ['escluso', 'ritirato'].includes(r.stato);
    const passa = { tutti: () => true, fare: (r) => !fuori(r) && r.stato !== 'completo', verificare: (r) => !fuori(r) && dubbi(studio, r.s).length, fuori };
    const viste = righe.filter((r) => passa[filtro](r) && r.s.codice.toLowerCase().includes(q.trim().toLowerCase()));
    const pagine = Math.max(1, Math.ceil(viste.length / perPagina)), qui = Math.min(pagina, pagine - 1), ora = adesso(studio, vero), target = Number(studio.target) || 0, chiuso = arruolamentoChiuso(studio), n = righe.filter((r) => !fuori(r) && (!chiuso || r.s.gruppo)).length;
    const aggiungi = () => { const s = nuovoSoggetto(studio); onCambia((x) => ({ ...x, soggetti: [...x.soggetti, s] })); onApri(s.id); };
    const consensi = async () => {
        if (!(await ask(`Hai il consenso informato firmato di ${ora.ids.length === 1 ? righe.find((r) => r.s.id === ora.ids[0]).s.codice : `tutti e ${ora.ids.length}`}? Si segna la data di oggi.`, 'Sì, ce l’ho'))) return;
        onCambia((x) => ({ ...x, soggetti: x.soggetti.map((s) => (ora.ids.includes(s.id) ? { ...s, consenso: todayIso() } : s)) }));
    };
    const fai = { doppio: () => onApri(ora.id), dubbio: () => onApri(ora.id), consenso: consensi, caso: () => onVai('raccolta', 'caso'), tecnica: () => onVai('protocollo', 'assegnazione'), cluster: () => onApri(ora.id) };
    const aggiunte = [['ph-user-plus', 'Nuovo partecipante', aggiungi], ['ph-address-book', 'Dai pazienti in archivio', () => setApri('archivio')], ['ph-file-arrow-up', 'Da Excel o Google Moduli', () => setApri('importa')]];
    const legati = studio.soggetti.filter((s) => s.paziente).length, stacca = async () => (await ask(`Rimuovere il collegamento tra ${legati === 1 ? 'un partecipante e il suo paziente' : `${legati} partecipanti e i loro pazienti`} in archivio? Codici e dati restano. Prima verifica di avere l’elenco codici-nomi, custodito a parte: da qui non si potrà più ricavare.`, 'Rimuovi')) && onCambia(scollega);
    const altro = [conCaso(studio) && ['ph-shuffle', 'Randomizzazione', () => onVai('raccolta', 'caso')], ['ph-printer', 'Case report form (CRF) da stampare', () => onVai('raccolta', 'stampa')], righe.length > 0 && ['ph-keyboard', 'Data entry dalle CRF', () => onVai('raccolta', 'ricopia')], chiuso && ['ph-file-arrow-up', 'Importa dati da Excel o Google Moduli', () => setApri('importa')], legati > 0 && ['ph-link-break', 'Rimuovi il collegamento con l’archivio', stacca]];
    return (
        <Pagina titolo="Raccolta" lato={righe.length > 0 && (chiuso ? `${n === 1 ? '1 partecipante' : `${n} partecipanti`}, arruolamento chiuso` : target ? `${n} di ${target} partecipanti` : n === 1 ? '1 partecipante' : `${n} partecipanti`)} comandi={<><Azioni voci={altro} />{righe.length > 0 && !chiuso && <Altro tasto="Aggiungi" icon="ph-plus" voci={aggiunte} />}</>}>
            {!righe.length ? <div className="un-attesa is-pagina"><h2>Arruolamento</h2><div className="un-scelti">{aggiunte.map(([icon, l, f]) => <button key={l} type="button" onClick={f}><i className={`ph ${icon}`} aria-hidden="true" /><span><b>{l}</b></span></button>)}</div></div> : (
                <div className="un-elenco">
                    {ora && <div className="un-adesso"><span>{ora.testo}</span><Tasto onClick={fai[ora.che]}>{ora.fai}</Tasto></div>}
                    {(pagine > 1 || q || filtro !== 'tutti') && <div className="un-strumenti"><label className="un-cerca"><i className="ph ph-magnifying-glass" /><input value={q} onChange={(e) => { setQ(e.target.value); setPagina(0); }} placeholder="Codice" aria-label="Cerca per codice" /></label><Scegli nome="Chi mostrare" vuota={null} value={filtro} opzioni={FILTRI} onChange={(v) => { setFiltro(v); setPagina(0); }} /><Pagine pagina={qui} pagine={pagine} onPagina={setPagina} /></div>}
                    <div className="un-lista" ref={ref}>
                        <table className="un-tab">
                            <tbody>
                                {viste.slice(qui * perPagina, (qui + 1) * perPagina).map(({ s, stato }) => (
                                    <tr key={s.id} className={['escluso', 'ritirato'].includes(stato) ? 'is-fuori' : ''} onClick={() => onApri(s.id)}>
                                        <td><button type="button" className="un-cod">{s.codice}</button></td>
                                        <td className="un-muto">{[s.sesso, s.eta && `${s.eta} anni`, conCluster(studio) && nomeCluster(s)].filter(Boolean).join(', ')}</td>
                                        {studio.gruppi.length > 0 && <td>{studio.coperto ? s.vero || (s.assegnato ? 'Assegnato' : '') : studio.gruppi.find((g) => g.id === s.gruppo)?.nome || ''}</td>}
                                        {['escluso', 'ritirato'].includes(stato) ? <td className="n">{s.motivo || s.escluso || 'Drop-out'}</td> : <td className="un-visite">{studio.tempi.map((t) => <span key={t.id}><Pallino {...pienoVisita(studio, s, t.id)} /><small>{t.nome}</small></span>)}</td>}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {!viste.length && <div className="un-attesa"><p>Nessun partecipante.</p></div>}
                    </div>
                </div>
            )}
            {apri === 'importa' && <Importa studio={studio} onCambia={onCambia} onClose={() => setApri(null)} />}
            {apri === 'archivio' && <DaArchivio db={db} studio={studio} onCambia={onCambia} onClose={() => setApri(null)} />}
        </Pagina>
    );
};

export const Partecipanti = (p) => (p.scheda === 'caso' ? <Caso {...p} /> : p.scheda === 'stampa' ? <Carta {...p} /> : p.scheda === 'ricopia' ? <Inserisci {...p} /> : <Elenco {...p} />);
