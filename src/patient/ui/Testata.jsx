import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet } from './bits.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { arr, nomeGiorno } from './logic.js';

// La riga in cima a Pasti e Dieta, una sola su ogni telefono: a sinistra e a destra i tasti tondi, in mezzo il giorno che si segue.
// Il marchio resta sempre: col nome accanto se in mezzo non c'è niente. Con sette giorni non cresce: l'elenco si apre toccando il giorno.
export const Marchio = ({ nome }) => <span className="tt-marchio"><UrbiosLogo size={28} />{nome ? <b aria-hidden="true">URBIOS</b> : null}</span>;

export const Testata = ({ prima, dopo, children }) => <div className="tt"><div>{prima}</div><div>{children}</div><div>{dopo}</div></div>;

export const ScegliGiorno = ({ giorni, di, onScegli }) => {
    const [aperto, setAperto] = useState(false), lista = arr(giorni), nome = lista[di] && nomeGiorno(lista[di].titolo);
    if (lista.length < 2) return null;
    return <>
        <button type="button" className="tt-giorno" aria-haspopup="dialog" aria-label={'Oggi segui: ' + nome + '. Tocca per cambiare'} onClick={() => setAperto(true)}><span>{nome}</span><Icon name="chev" size={16} /></button>
        {aperto && createPortal(
            <Sheet title="Che giorno segui oggi?" onClose={() => setAperto(false)}>
                <div className="ana-scegli ps-giorni">{lista.map((g, k) => <button key={k} type="button" aria-pressed={k === di} onClick={() => { setAperto(false); onScegli(k); }}><span>{nomeGiorno(g.titolo)}</span>{k === di ? <Icon name="check" size={22} /> : null}</button>)}</div>
            </Sheet>, document.body)}
    </>;
};
