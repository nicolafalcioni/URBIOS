import React, { useState } from 'react';
import { useArchive } from '../../storage/ArchiveProvider';
import { PWD, riuscita, scritta } from '../../components/ui/password';
import { NuovaPassword, guaio } from './NuovaPassword';

// Archivio aperto e ancora senza password: la si sceglie qui, poi si entra. Vale una volta sola.
export const Proteggi = ({ uni = false }) => {
    const a = useArchive();
    const [pwd, setPwd] = useState('');
    const [pwd2, setPwd2] = useState('');
    const [errore, setErrore] = useState('');
    const [busy, setBusy] = useState(false);
    // Mac e iPhone devono avere la stessa chiave, altrimenti non si uniscono più: sull'iPhone si prende quella del Mac
    const [chiedi, setChiedi] = useState(a.phoneSync);

    const conferma = async (e) => {
        const nuova = scritta(e, PWD.nuova), g = guaio(nuova, scritta(e, PWD.ripeti));
        if (g) return setErrore(g);
        setBusy(true);
        setErrore('');
        try {
            await a.enableEncryption(nuova);
            riuscita();
        } catch (e) {
            console.error(e);
            setErrore('Non è andata: riprova.');
            setBusy(false);
        }
    };

    return (
        <div className={`start-wrap st-home st-new${uni ? ' is-uni' : ''}`}>
            <div className="st-testa"><h1>Metti una password</h1></div>
            <div className="st-passi solo">
                {chiedi ? (
                    <section className="st-passo">
                        <h2>Usi URBIOS anche sul Mac?</h2>
                        <p>Allora scegli la password sul Mac. Poi torna qui, tocca <b>Prendi dal Mac</b> e scrivi la stessa.</p>
                    </section>
                ) : (
                    <form id="proteggi" className="st-passo" onSubmit={(e) => { e.preventDefault(); conferma(e); }}>
                        <h2>Il tuo archivio</h2>
                        <NuovaPassword {...{ pwd, setPwd, pwd2, setPwd2 }} />
                        {!a.folderActive && !a.phoneSync && <p className="mt-3">Quando entri, salva. Poi il file vecchio, senza password, puoi cancellarlo.</p>}
                    </form>
                )}
            </div>
            <div className="st-fine">
                {errore && <p className="text-[13px] mb-3" role="alert" style={{ color: 'var(--ink)', fontWeight: 600 }}>{errore}</p>}
                {chiedi
                    ? <button type="button" className="st-crea" onClick={() => a.phone.open()}>Sì, anche sul Mac</button>
                    : <button type="submit" form="proteggi" className="st-crea" disabled={busy}>{busy ? 'Un momento…' : 'Conferma ed entra'}</button>}
                <div className="st-altro">
                    {a.phoneSync && <button type="button" onClick={() => { setErrore(''); setChiedi(!chiedi); }}>{chiedi ? 'No, solo su questo iPhone' : 'Lo uso anche sul Mac'}</button>}
                    <button type="button" onClick={a.openExitDialog}>Esci</button>
                </div>
            </div>
        </div>
    );
};
