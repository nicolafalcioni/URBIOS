import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dataReferto, leggiReferto, nomeNelReferto } from '../../../../logic/referto';
import { righePdf } from '../../../../logic/righePdf';

// "Leggi da un PDF": il referto si legge qui sul computer, si controlla l'elenco e i valori spuntati finiscono nella visita.
const it = (v) => String(v).replace('.', ',');
const giorno = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
const uguale = (a, b) => parseFloat(String(a).replace(',', '.')) === b;

export const RefertoPdf = ({ patient, visitDraft, configDi, onValori }) => {
    const input = useRef(null);
    const [stato, setStato] = useState(null); // null | 'leggo' | { errore } | { esami, data, nome }
    const [scelti, setScelti] = useState([]);
    const chiudi = () => setStato(null);
    const aperto = !!stato;
    useEffect(() => {
        if (!aperto) return undefined;
        const esc = (e) => e.key === 'Escape' && setStato(null);
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [aperto]);

    const leggi = async (file) => {
        if (!file) return;
        setStato('leggo');
        try {
            const righe = await righePdf(file);
            if (!righe.length) return setStato({ errore: 'Questo PDF è una scansione: dentro c’è una foto, non del testo. I valori vanno scritti a mano.' });
            const esami = leggiReferto(righe, (k) => configDi(k)?.unit).filter((x) => configDi(x.chiave));
            if (!esami.length) return setStato({ errore: 'Non ho trovato esami che riconosco in questo PDF.' });
            // un valore già scritto a mano e diverso non si sostituisce da solo
            setScelti(esami.filter((x) => x.sicuro && (!visitDraft[x.chiave] || uguale(visitDraft[x.chiave], x.valore))).map((x) => x.chiave));
            return setStato({ esami, data: dataReferto(righe), nome: nomeNelReferto(righe, patient) });
        } catch (e) {
            return setStato({ errore: e?.name === 'PasswordException' ? 'Il PDF è protetto da una password: salvane una copia senza e riprova.' : e?.message === 'grande' ? 'Il PDF supera i 20 MB.' : 'Non riesco ad aprire questo file: controlla che sia un PDF.' });
        }
    };
    const tocca = (k) => setScelti((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

    return (
        <>
            <input ref={input} type="file" accept="application/pdf,.pdf" hidden aria-label="Referto in PDF" onChange={(e) => { leggi(e.target.files[0]); e.target.value = ''; }} />
            <button type="button" className="vw-chip mb-4" onClick={() => input.current.click()}>
                <i className="ph ph-file-pdf"></i> Leggi da un PDF
            </button>
            {aperto && createPortal(
                <div className="gs-back" onClick={chiudi}>
                    <div className="gs-panel" role="dialog" aria-modal="true" aria-label="Esami dal PDF" onClick={(e) => e.stopPropagation()}>
                        {stato === 'leggo' && <p className="text-[15px]" role="status">Leggo il referto…</p>}
                        {stato.errore && (
                            <>
                                <p className="text-[18px] font-medium">Esami non letti</p>
                                <p className="text-[14.5px] mt-2" role="alert">{stato.errore}</p>
                                <button type="button" className="vw-next w-full mt-5" onClick={chiudi}>Ho capito</button>
                            </>
                        )}
                        {stato.esami && (
                            <>
                                <p className="text-[18px] font-medium">Controlla gli esami</p>
                                <p className="text-[13.5px] mt-1" style={{ color: 'var(--muted)' }}>{stato.data ? `Referto del ${giorno(stato.data)}. ` : ''}Tocca un valore per toglierlo o rimetterlo.</p>
                                {stato.nome === false && <p className="text-[13.5px] mt-3" role="alert" style={{ color: 'var(--warn)' }}>Nel referto non trovo il cognome {patient.cognome}: controlla che sia quello giusto.</p>}
                                <div className="mt-3" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
                                    {stato.esami.map((x) => {
                                        const on = scelti.includes(x.chiave), ora = visitDraft[x.chiave];
                                        const nota = [x.nota, x.convertito && `nel referto ${x.scritto}`, ora && !uguale(ora, x.valore) && `ora c’è ${it(ora)}`].filter(Boolean).join(', ');
                                        return (
                                            <button key={x.chiave} type="button" role="checkbox" aria-checked={on} onClick={() => tocca(x.chiave)} className="w-full flex items-center gap-3 text-left text-[14.5px] py-2" style={{ minHeight: 44, borderBottom: '1px solid var(--line)' }}>
                                                <i className={on ? 'ph-fill ph-check-circle' : 'ph ph-circle'} aria-hidden="true" style={{ fontSize: 20, color: on ? 'var(--ink)' : 'var(--muted)' }}></i>
                                                <span className="flex-1 min-w-0">
                                                    {configDi(x.chiave).label}
                                                    {nota && <small className="block text-[12.5px]" style={{ color: x.nota ? 'var(--warn)' : 'var(--muted)' }}>{nota}</small>}
                                                </span>
                                                <span className="flex-none"><b className="font-semibold">{it(x.valore)}</b> <small style={{ color: 'var(--muted)' }}>{x.unita}</small></span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex gap-2 mt-5">
                                    <button type="button" className="vw-back" onClick={chiudi}>Annulla</button>
                                    <button type="button" className="vw-next flex-1" disabled={!scelti.length} onClick={() => { onValori(Object.fromEntries(stato.esami.filter((x) => scelti.includes(x.chiave)).map((x) => [x.chiave, String(x.valore)]))); chiudi(); }}>
                                        {scelti.length === 1 ? 'Inserisci 1 valore' : `Inserisci ${scelti.length} valori`}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};
