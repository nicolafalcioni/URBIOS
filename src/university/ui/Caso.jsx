import React, { useState } from 'react';
import { ask } from '../../components/ui/ask';
import { todayIso } from '../../components/patient/shared/planCommon.js';
import { downloadXlsx } from '../../dataExchange/xlsx';
import { annota, annullaCaso, arruolamentoChiuso, bloccata, coperto, definitiva, equilibrio, fogliCaso, impostazioni, mancaTecnica, pronti, quantiDi, randomizza, regole } from '../logic/caso';
import { misure, presente } from '../logic/dati';
import { uscito } from '../logic/studio';
import { sequenzaAssegnata } from '../logic/sequenza';
import { Sequenza } from './Schemi';
import { Azioni, Campo, Foglio, Info, Pagina, Segmenti, Tasto } from './pezzi';

// un perché, prima di qualcosa che resta scritto nel registro. `scelta` = [quando serve (motivo), domanda, opzioni]: si risponde prima di confermare
export const Motivo = ({ titolo, testo, proposte, conferma, scelta, onFatto, onClose }) => {
    const [m, setM] = useState(''), [s, setS] = useState(''), chiede = scelta?.[0].test(m);
    return (
        <Foglio titolo={titolo} onClose={onClose} piede={<Tasto icon="ph-check" disabled={!m.trim() || (chiede && !s)} onClick={() => { onFatto(m.trim(), chiede ? s : ''); onClose(); }}>{conferma}</Tasto>}>
            <div className="un-col"><p>{testo}</p><Campo testo="Motivo"><input autoFocus className="un-testo" value={m} onChange={(e) => setM(e.target.value)} /></Campo><div className="un-chip">{proposte.map((x) => <button key={x} type="button" onClick={() => setM(x)}>{x}</button>)}</div>{chiede && <Campo testo={scelta[1]}><Segmenti fisso nome={scelta[1]} value={s} opzioni={scelta[2]} onChange={setS} /></Campo>}</div>
        </Foglio>
    );
};

// `studio` ha i bracci coperti se serve; `vero` no, e serve solo per il file e per aprire il codice
export const Caso = ({ studio, vero, arg, onCambia, onVai }) => {
    const [foglio, setFoglio] = useState(arg === 'apri' && coperto(vero) ? 'apri' : ''), ultima = vero.tempi[vero.tempi.length - 1], senza = vero.primario ? vero.soggetti.filter((s) => s.rnd && !uscito(s) && !presente(misure(vero, s, ultima.id)[vero.primario])).length : 0;
    const { si, no } = pronti(vero), iniziata = bloccata(vero), chiuso = coperto(vero), fisso = iniziata && definitiva(vero), righe = equilibrio(vero), attesa = si.length + no.length, dentro = vero.soggetti.filter((s) => s.rnd).length;
    // in cieco si dice quanti sono, non quanti per braccio: con un rapporto sbilanciato basterebbe contare
    const colonne = chiuso ? [{ id: '', nome: 'Randomizzati', n: (x) => Object.values(x.n).reduce((a, b) => a + b, 0) }] : studio.gruppi.map((g) => ({ ...g, n: (x) => x.n[g.id] || 0 })), totale = (c) => vero.soggetti.filter((x) => x.gruppo && (x.rnd || !x.escluso) && (!c.id || x.gruppo === c.id)).length;
    const motivi = [...no.reduce((m, [, x]) => m.set(x, (m.get(x) || 0) + 1), new Map())];
    const vai = async () => { if (await ask(`Randomizzare ${quantiDi(vero, si)}? ${regole(vero)}. Da qui disegno, tecnica, parametri e cieco non si possono più cambiare.`, 'Randomizza')) onCambia((s) => randomizza(s, todayIso())); };
    const file = async () => { if (!chiuso || (await ask('Il file contiene il codice di randomizzazione, cioè la corrispondenza tra Braccio A, Braccio B e trattamento. Non aprirlo: affidalo a chi non è coinvolto nelle misure.', 'Scarica'))) downloadXlsx('randomizzazione.xlsx', fogliCaso(vero)); };
    return (
        <Pagina titolo="Randomizzazione" onIndietro={() => onVai('raccolta')} comandi={iniziata && <Azioni voci={[['ph-download-simple', chiuso ? 'Codice di randomizzazione' : 'Lista di randomizzazione', file], chiuso && ['ph-lock-open', 'Apertura del cieco', () => setFoglio('apri')], ['ph-arrow-counter-clockwise', 'Annulla la randomizzazione', () => setFoglio('annulla'), true]]} />}>
            <div className={iniziata && sequenzaAssegnata(vero) ? 'un-rnd' : undefined}><div className="un-colonna">
                {arruolamentoChiuso(vero) && <p className="un-dice">Arruolamento chiuso: il cieco è stato aperto il {vero.random.aperto.split('-').reverse().join('/')}.{motivi.map(([m, n]) => ` ${n} ${n === 1 ? m.replace('randomizzati', 'randomizzato') : m}.`)}<Info id="unblinding" /></p>}
                {(si.length > 0 || !iniziata) && <div className="un-grande"><b>{si.length}</b><span>{si.length === 1 ? 'partecipante da randomizzare' : 'partecipanti da randomizzare'}{motivi.map(([m, n]) => <small key={m}>{n} {m}</small>)}</span><Tasto icon="ph-shuffle" disabled={!si.length} onClick={vai}>Randomizza</Tasto></div>}
                <p className="un-dice">{regole(vero)}. {!iniziata && <button type="button" className="un-link" onClick={() => onVai('protocollo', 'assegnazione')}>{mancaTecnica(vero) ? 'Completa' : 'Cambia'}</button>}{chiuso && <Info id="unblinding" />}</p>
                {righe.length > 0 && <table className="un-tab is-fermo"><thead><tr><th />{colonne.map((c) => <th key={c.id} className="n">{c.nome}</th>)}</tr></thead><tbody>{righe.map((x) => <tr key={x.strato}><td>{x.strato || 'Tutti'}</td>{colonne.map((c) => <td key={c.id} className="n">{c.n(x)}</td>)}</tr>)}{righe.length > 1 && impostazioni(vero).metodo !== 'cluster' && <tr><td><b>Totale</b></td>{colonne.map((c) => <td key={c.id} className="n"><b>{totale(c)}</b></td>)}</tr>}</tbody></table>}
                {iniziata && !sequenzaAssegnata(vero) && <Sequenza studio={vero} />}
            </div>{iniziata && sequenzaAssegnata(vero) && <Sequenza studio={vero} />}</div>
            {foglio === 'annulla' && fisso && <Foglio titolo="Randomizzazione definitiva" onClose={() => setFoglio('')} piede={<Tasto icon="ph-check" onClick={() => setFoglio('')}>Chiudi</Tasto>}><p>Non si può più annullare: {fisso}.</p></Foglio>}
            {foglio === 'annulla' && !fisso && <Motivo titolo="Annulla la randomizzazione" testo="Tutti i partecipanti tornano non assegnati. L’assegnazione annullata resta nel file di randomizzazione. Con gli stessi parametri e gli stessi partecipanti, nello stesso ordine, sarà identica; altrimenti si estrae un nuovo seme." conferma="Annulla la randomizzazione" proposte={['Tocco per errore', 'Tecnica o parametri sbagliati', 'Dati di stratificazione sbagliati', 'Mancavano dei partecipanti']} onFatto={(m) => onCambia((s) => annullaCaso(s, m))} onClose={() => setFoglio('')} />}
            {foglio === 'apri' && <Motivo titolo="Apertura del cieco (unblinding)" testo={`Mostra il trattamento assegnato a tutti i partecipanti. È irreversibile e la data resta nell’audit trail. L’arruolamento si chiude: non si potranno più aggiungere né randomizzare partecipanti.${Number(vero.target) > dentro ? ` Randomizzati ${dentro} dei ${vero.target} previsti.` : ''}${attesa ? ` ${attesa === 1 ? 'Un partecipante non ancora randomizzato resterà fuori' : `${attesa} partecipanti non ancora randomizzati resteranno fuori`} dallo studio.` : ''}${senza ? ` Raccolta non conclusa: outcome primario mancante all’ultima visita per ${senza === 1 ? 'un partecipante' : `${senza} partecipanti`}.` : ''}`} conferma="Apri il cieco" proposte={['Database chiuso (database lock)', 'Analisi completate']} onFatto={(m) => onCambia((s) => annota({ ...s, random: { ...s.random, aperto: todayIso() } }, `Apertura del cieco: ${m}`))} onClose={() => setFoglio('')} />}
        </Pagina>
    );
};
