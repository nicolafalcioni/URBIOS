import React, { useState } from 'react';
import { disegnoDi, PROTOCOLLI } from '../logic/catalogo';
import { studioEsempio } from '../logic/esempio';
import { percorso } from '../logic/percorso';
import { creaStudio, daProtocollo } from '../logic/studio';
import { Guscio } from './Guscio';
import { Pagine, Tasto, Tondo } from './pezzi';

const FINTO = ' (esempio, dati simulati)'; // in fondo al titolo di logic/esempio.js: nell'elenco si vede evidenziato
const PER_PAGINA = 7;
// Gli studi, o la scelta di che studio cominciare: poi si entra subito nella prima domanda
// dieta e scheda dell'esempio vengono dal paziente finto della demo, mai dall'archivio
export const esempio = async () => { try { const d = await import('../../../archivio_demo/URBIOS_demo.json'); return studioEsempio((d.default || d).data.pazienti[0]); } catch { return studioEsempio(); } };
export const Ingresso = ({ app, studi, onApri, onCrea }) => {
    const [nuovo, setNuovo] = useState(false), [pagina, setPagina] = useState(0);
    const pagine = Math.ceil(studi.length / PER_PAGINA), qui = Math.min(pagina, Math.max(0, pagine - 1));
    return (
        <Guscio app={app} onStudi={() => setNuovo(false)} className="un-scena">
            {nuovo ? (
                <div className="un-passo">
                    <header><Tondo icon="ph-arrow-left" nome="Studi" onClick={() => setNuovo(false)} /></header>
                    <h1>Tipo di studio</h1>
                    <div className="un-passo-c"><div className="un-scelti is-due">{PROTOCOLLI.map((p) => <button key={p.id} type="button" onClick={() => onCrea(daProtocollo(p.id))}><i className={`ph ${p.icon}`} aria-hidden="true" /><span><b>{p.nome}</b><small>{disegnoDi(p).label}</small></span></button>)}</div></div>
                    <footer><button type="button" className="un-link" onClick={() => onCrea(creaStudio({ titolo: 'Nuovo studio', disegno: 'trasversale' }))}>Protocollo vuoto</button></footer>
                </div>
            ) : (
                <div className="un-passo">
                    <h1 className={studi.length ? '' : 'is-grande'}>{studi.length ? 'I tuoi studi' : 'Studi di ricerca'}</h1>
                    {studi.length > 0 && (
                        <div className="un-passo-c">
                            <ul className="un-riepilogo is-studi">{studi.slice(qui * PER_PAGINA, (qui + 1) * PER_PAGINA).map((s) => { const p = percorso(s); return <li key={s.id}><button type="button" onClick={() => onApri(s.id)}><b>{s.esempio && s.titolo.endsWith(FINTO) ? <>{s.titolo.slice(0, -FINTO.length)} <mark className="un-fluo">esempio, dati simulati</mark></> : s.titolo}</b><span>{(p.fasi.find((f) => !f.fatta) || p.fasi[2]).nome}</span></button></li>; })}</ul>
                            <Pagine pagina={qui} pagine={pagine} onPagina={setPagina} />
                        </div>
                    )}
                    <footer><Tasto icon="ph-plus" onClick={() => setNuovo(true)}>Nuovo studio</Tasto>{!studi.some((s) => s.esempio) && <button type="button" className="un-link" onClick={async () => onCrea(await esempio())}>Studio di esempio</button>}</footer>
                </div>
            )}
        </Guscio>
    );
};
