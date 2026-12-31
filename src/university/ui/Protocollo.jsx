import React from 'react';
import { ask } from '../../components/ui/ask';
import { bloccata } from '../logic/caso';
import { disegnoDi } from '../logic/catalogo';
import { passi } from '../logic/percorso';
import { Misure } from './Misure';
import { Azioni, Info, Passi, Tasto, Tondo } from './pezzi';
import { Analisi, Assegnazione, Bracci, Campione, Cieco, Criteri, Disegno, Etica, Outcome, Quesito, Visite } from './Domande';

const SCHERMATE = { quesito: Quesito, disegno: Disegno, bracci: Bracci, assegnazione: Assegnazione, cieco: Cieco, visite: Visite, misure: Misure, outcome: Outcome, test: Analisi, campione: Campione, criteri: Criteri, etica: Etica };
const FERMI = ['disegno', 'bracci', 'assegnazione', 'cieco'];

// Il protocollo: una domanda per schermata. Finito il giro, un riepilogo da cui si torna su ognuna.
export const Protocollo = ({ studio, db, scheda, onCambia, onVai, onElimina, onFatto, onRipristina }) => {
    const elenco = passi(studio), i = elenco.findIndex((p) => p.id === scheda), p = elenco[i], manca = elenco.find((x) => !x.fatto);
    if (!p) {
        const elimina = async () => (await ask(`Eliminare lo studio «${studio.titolo}» con ${studio.soggetti.length} partecipanti?`)) && onElimina();
        return (
            <div className="un-scena">
                <div className="un-passo is-riepilogo">
                    <header><input className="un-nome" aria-label="Titolo dello studio" value={studio.titolo} onChange={(e) => onCambia((s) => ({ ...s, titolo: e.target.value }))} /><Azioni voci={[['ph-trash', 'Elimina lo studio', elimina, true]]} /></header>
                    <ul className="un-riepilogo">{elenco.map((x) => <li key={x.id}><button type="button" onClick={() => onVai('protocollo', x.id)}><span>{x.nome}</span><b className={x.breve ? '' : 'is-vuoto'}>{x.breve || 'Da fare'}</b>{x.fatto ? <i className="ph-bold ph-check" aria-label="Fatto" /> : <i className="un-manca" aria-label="Da completare" />}</button></li>)}</ul>
                    <footer>{manca ? <Tasto onClick={() => onVai('protocollo', manca.id)}>Continua</Tasto> : <Tasto onClick={() => onVai('raccolta')}>Vai alla raccolta</Tasto>}</footer>
                </div>
            </div>
        );
    }
    const Schermata = SCHERMATE[p.id], fermo = FERMI.includes(p.id) && bloccata(studio), tutto = !elenco.some((x) => !x.fatto && x.id !== p.id), avanti = () => onFatto(tutto ? '' : elenco[i + 1]?.id || '');
    return (
        <div className="un-scena">
            <form key={p.id} className="un-passo" onSubmit={(e) => { e.preventDefault(); avanti(); }}>
                <header><Tondo icon="ph-arrow-left" nome={i ? elenco[i - 1].nome : 'Riepilogo'} onClick={() => onVai('protocollo', i ? elenco[i - 1].id : '')} /><Passi nome="Passi del protocollo" voci={elenco} ora={p.id} onVoce={(id) => onVai('protocollo', id)} /><Tondo icon="ph-list-checks" nome="Riepilogo" onClick={() => onVai('protocollo', '')} /></header>
                <h1>{p.titolo}{p.info && <Info id={p.info} />}</h1>
                {fermo && <p className="un-muto">{p.id === 'bracci' ? 'La randomizzazione è iniziata: nome e trattamento si correggono solo con un motivo, che resta nell’audit trail.' : 'Fermo: la randomizzazione è iniziata.'}</p>}
                <div className="un-passo-c"><Schermata studio={studio} d={disegnoDi(studio)} db={db} fermo={fermo} onCambia={onCambia} onVai={onVai} metti={(k) => (v) => onCambia((s) => ({ ...s, [k]: v }))} /></div>
                <footer><Tasto type="submit" icon={tutto || i === elenco.length - 1 ? 'ph-check' : 'ph-arrow-right'}>{tutto || i === elenco.length - 1 ? 'Fatto' : 'Avanti'}</Tasto>{onRipristina && <button type="button" className="un-link" onClick={onRipristina}>Ripristina i valori salvati</button>}</footer>
            </form>
        </div>
    );
};
