import React, { useRef, useState } from 'react';
import { ask } from '../../components/ui/ask';
import { arruolamentoChiuso } from '../logic/caso';
import { applica, destinazioni, identifica, leggiFile, proponi, tipoColonna } from '../logic/importa';
import { FORMATO_CODICE } from '../logic/studio';
import { Foglio, Scegli, Spunta, Tasto, Tondo } from './pezzi';

const elenco = (codici) => `${codici.slice(0, 8).join(', ')}${codici.length > 8 ? ` e altri ${codici.length - 8}` : ''}`;

export const Importa = ({ studio, onCambia, onClose }) => {
    const [file, setFile] = useState(null); // { nome, headers, rows }
    const [mappa, setMappa] = useState({});
    const [tempo, setTempo] = useState(studio.tempi[0].id);
    const [crea, setCrea] = useState(studio.soggetti.length === 0);
    const [errore, setErrore] = useState('');
    const [esito, setEsito] = useState(null);
    const input = useRef(null);

    const scegli = async (e) => {
        const f = e.target.files[0];
        e.target.value = '';
        if (!f) return;
        setErrore('');
        try {
            const letto = await leggiFile(f);
            if (!letto.rows.length) throw new Error('Il file non ha righe da importare.');
            setFile({ nome: f.name, ...letto });
            setMappa(proponi(studio, letto));
        } catch (x) { setErrore(x.message || 'File non leggibile.'); }
    };
    const haCodice = Object.values(mappa).includes('codice');
    // si applica allo studio vero: quello che vede questa finestra può avere i bracci coperti
    const importa = async () => {
        const come = { mappa, tempo, crea }, { rapporto } = applica(studio, file, come);
        if (rapporto.aggiornati && !(await ask(`Importare ${file.rows.length} righe? I valori del file prendono il posto di quelli già scritti per ${rapporto.aggiornati === 1 ? 'un partecipante' : `${rapporto.aggiornati} partecipanti`}.${rapporto.sostituiti ? ` ${rapporto.sostituiti === 1 ? 'Un valore cambia: quello precedente resta' : `${rapporto.sostituiti} valori cambiano: quelli precedenti restano`} nell’audit trail.` : ''}`, 'Importa'))) return;
        onCambia((s) => applica(s, file, come).studio);
        setEsito(rapporto);
    };

    if (esito) return (
        <Foglio titolo="Importazione finita" onClose={onClose} piede={<Tasto icon="ph-check" onClick={onClose}>Fatto</Tasto>}>
            <p>{esito.nuovi} {esito.nuovi === 1 ? 'partecipante nuovo' : 'partecipanti nuovi'}, {esito.aggiornati} {esito.aggiornati === 1 ? 'aggiornato' : 'aggiornati'}.</p>
            <ul className="un-muto mt-2 grid gap-1">
                {esito.sconosciuti.length > 0 && <li>Codici che non ci sono nello studio, non importati: {elenco(esito.sconosciuti)}.</li>}
                {esito.doppi.length > 0 && <li>Presenti più volte, vale l’ultima riga: {elenco([...new Set(esito.doppi)])}.</li>}
                {esito.senzaCodice > 0 && <li>Righe senza codice, non importate: {esito.senzaCodice}.</li>}
                {esito.codiciNo > 0 && <li>Righe con un codice in un formato non ammesso, non importate: {esito.codiciNo}. Un codice ha {FORMATO_CODICE}; mai nome o iniziali.</li>}
                {esito.nonCapite > 0 && <li>Risposte al MEDAS non riconosciute, lasciate vuote: {esito.nonCapite}.</li>}
            </ul>
        </Foglio>
    );
    return (
        <Foglio largo titolo="Importa dati" onClose={onClose} piede={file && <><Tondo icon="ph-arrow-counter-clockwise" nome="Cambia file" onClick={() => setFile(null)} /><Tasto icon="ph-check" disabled={!haCodice && !crea} onClick={importa}>Importa</Tasto></>}>
            <input ref={input} type="file" accept=".csv,.xlsx,.zip" className="sr-only" onChange={scegli} aria-label="File da importare" tabIndex={-1} />
            {errore && <p className="un-avviso" role="alert">{errore}</p>}
            {!file ? (
                <div className="grid gap-4 justify-items-start pb-2">
                    <p>Un file Excel o CSV, con una riga per partecipante e una colonna con il codice.</p>
                    <p className="un-muto">Da Google Moduli: scheda Risposte, menu coi tre puntini, «Scarica le risposte». Lo zip va bene così com’è.</p>
                    <Tasto icon="ph-file-arrow-up" onClick={() => input.current.click()}>Scegli il file</Tasto>
                </div>
            ) : (
                <>
                    {studio.tempi.length > 1 && <div className="un-riga"><span>Visita a cui si riferiscono i dati</span><Scegli nome="Misurazione" vuota={null} value={tempo} onChange={setTempo} opzioni={studio.tempi.map((t) => [t.id, t.nome])} /></div>}
                    {!haCodice && <p className="un-avviso">{crea ? 'Colonna del codice assente: ogni riga diventa un nuovo partecipante.' : 'Scegli quale colonna contiene il codice.'}</p>}
                    <div className="un-scorri"><table className="un-tab">
                        <thead><tr><th>Colonna del file</th><th className="un-solo-largo">Esempio</th><th>Variabile di destinazione</th></tr></thead>
                        <tbody>{file.headers.map((h) => {
                            const chi = identifica(h, file.rows), libero = tipoColonna(file.rows, h) === 'testo';
                            return (
                                <tr key={h}>
                                    <td style={{ maxWidth: 260 }}>{h}</td>
                                    <td className="un-solo-largo un-muto" style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{chi ? '' : String(file.rows.find((r) => String(r[h] ?? '').trim())?.[h] ?? '')}</td>
                                    <td>{chi ? <span className="un-muto">Esclusa: dato identificativo</span> : <Scegli nome={`Variabile di destinazione ${h}`} vuota={null} value={mappa[h]} onChange={(v) => setMappa((m) => ({ ...m, [h]: v }))} opzioni={destinazioni(studio).filter(([id]) => (id !== 'nuova' || !libero) && (id === mappa[h] || ['ignora', 'nuova'].includes(id) || !Object.values(mappa).includes(id)))} />}</td>
                                </tr>
                            );
                        })}</tbody>
                    </table></div>
                    {!arruolamentoChiuso(studio) && <div className="mt-3"><Spunta on={crea} onClick={() => setCrea(!crea)} label="Aggiungi chi non c’è ancora" /></div>}
                </>
            )}
        </Foglio>
    );
};
