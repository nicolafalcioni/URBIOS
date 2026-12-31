import React, { useRef, useState } from 'react';
import { UrbiosLogo, UrbiosWordmark } from '../../brand/UrbiosLogo';
import { downloadXlsx } from '../../dataExchange/xlsx';
import { CSS_REGISTRO, fogliRegistro, htmlRegistro, impaginaRegistro, vociRegistro } from '../logic/registro';
import { nomeFile } from '../logic/studio';
import { Altro, Foglio, Info, Pagina, Pagine, Tasto, useRighe } from './pezzi';
import { stampa } from './stampa';

// La scatola nera dello studio: tutte le registrazioni, dalla più recente, e il file per chi le chiede. Si apre dal menù, in basso
export const Registro = ({ vero, onVai }) => {
    const [ref, n] = useRighe(41), righe = Math.max(4, n - 1), [pagina, setPagina] = useState(0), [apri, setApri] = useState(null), logo = useRef(null), filigrana = useRef(null);
    const voci = vociRegistro(vero).reverse(), pagine = Math.max(1, Math.ceil(voci.length / righe)), qui = Math.min(pagina, pagine - 1), nome = `audit-trail-${nomeFile(vero)}`;
    if (!voci.length) return <Pagina titolo="Audit trail"><div className="un-attesa is-pagina"><h2>Nessuna registrazione</h2><p style={{ maxWidth: '46ch' }}>Qui compaiono, con data e ora, randomizzazioni, aperture del cieco, drop-out, modifiche al protocollo a raccolta iniziata e correzioni dei dati già salvati.</p><Tasto onClick={() => onVai('raccolta')}>Vai alla raccolta</Tasto></div></Pagina>;
    return (
        <Pagina titolo="Audit trail" lato={<>{voci.length} {voci.length === 1 ? 'registrazione' : 'registrazioni'} <Info id="audit" /></>} comandi={<Altro tasto="Esporta" icon="ph-download-simple" voci={[['ph-printer', 'Stampa o PDF', () => stampa(htmlRegistro(vero, logo.current.innerHTML, new Date(), filigrana.current.innerHTML), nome, CSS_REGISTRO, impaginaRegistro)], ['ph-microsoft-excel-logo', 'Excel', () => downloadXlsx(`${nome}.xlsx`, fogliRegistro(vero))]]} />}>
            <div className="un-elenco">
                {pagine > 1 && <div className="un-strumenti"><Pagine pagina={qui} pagine={pagine} onPagina={setPagina} /></div>}
                <div className="un-lista" ref={ref}>
                    <table className="un-tab is-audit">
                        <thead><tr><th>N.</th><th>Data e ora</th><th>Ambito</th><th>Registrazione</th></tr></thead>
                        <tbody>{voci.slice(qui * righe, (qui + 1) * righe).map((x) => <tr key={x.n} onClick={() => setApri(x)}><td className="un-muto">{x.n}</td><td>{x.quando.slice(0, -3)}</td><td>{x.ambito}</td><td><button type="button" className="un-cod">{x.cosa}</button></td></tr>)}</tbody>
                    </table>
                </div>
            </div>
            <span hidden ref={logo}><UrbiosWordmark size={34} style={{ display: 'inline-flex', alignItems: 'center' }} /></span><span hidden ref={filigrana}><UrbiosLogo size={500} /></span>
            {apri && <Foglio titolo={`Registrazione ${apri.n}`} onClose={() => setApri(null)}><div className="un-col"><p className="un-muto">{apri.quando}, {apri.ambito.toLowerCase()}</p><p>{apri.cosa}</p></div></Foglio>}
        </Pagina>
    );
};
