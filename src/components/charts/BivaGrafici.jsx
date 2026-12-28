import React, { useState } from 'react';
import { graficiBiva } from '../../logic/bivaGrafici';
import { legendaPunti } from '../../logic/corpoGrafici';

// a cosa corrispondono pallini e rombo dei disegni
export const Legenda = ({ svg, prima }) => <div className="lg" dangerouslySetInnerHTML={{ __html: legendaPunti(svg, { prima }) }} />;

// Disegni in riquadri (src/logic/bivaGrafici.js e corpoGrafici.js): un tocco ingrandisce e spiega, un altro richiude
export const Riquadri = ({ lista, className = '' }) => {
    const [aperto, setAperto] = useState('');
    if (!lista.length) return null;
    return (
        <div className={`bv-g ${className}`}>
            {lista.map((g) => (
                <button key={g.k} type="button" className={`bv-c ${aperto === g.k ? 'is-on' : ''}`} aria-expanded={aperto === g.k} onClick={() => setAperto(aperto === g.k ? '' : g.k)}>
                    <span className="bv-t">
                        {g.titolo}
                        {g.valore && <b>{g.valore} <small>{g.u}</small></b>}
                    </span>
                    {/* svg fatto da noi con soli numeri: nessun testo del paziente */}
                    <span className="bv-d" dangerouslySetInnerHTML={{ __html: g.svg }} />
                    <span className="bv-l">
                        {g.voci.filter(Boolean).map(([o, l, v]) => (
                            <span key={l} className={v ? '' : 'is-solo'}>
                                <span>{o != null && <i style={{ opacity: o }} />}{l}</span>
                                {v && <b>{v}</b>}
                            </span>
                        ))}
                    </span>
                    {aperto === g.k && <em className="bv-f">{g.frase}</em>}
                </button>
            ))}
        </div>
    );
};

export const BivaGrafici = ({ biva, vettore = true, className }) => <Riquadri lista={graficiBiva(biva, { vettore })} className={className} />;
