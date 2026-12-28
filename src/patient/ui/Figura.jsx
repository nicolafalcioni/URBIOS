import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet } from './bits.jsx';
import { donna } from './mondo/pezzi.jsx';
import { Pagina3D } from '../../esercizi3d/Pagina3D.jsx';
import { Anteprima3D } from '../../esercizi3d/Anteprima3D.jsx';
import { magazzino } from '../../esercizi3d/dati.js';
import { CACHE_3D } from '../../esercizi3d/percorsi.js';

// Le figure dell'esercizio (posizione iniziale e finale): le stesse dell'app del professionista, abbinate per NOME esatto
// (meglio nessuna figura che una sbagliata). Pesano circa 1 MB: si caricano solo quando serve e restano dentro l'app (offline).
let modulo = null;
const carica = () => modulo || (modulo = import('../../components/patient/training/logic/exerciseMedia.js').then((m) => { m.figureDa('./'); return m; }).catch((e) => { modulo = null; throw e; }));
const useMedia = () => {
    const [media, setMedia] = useState(null);
    useEffect(() => { let vivo = true; carica().then((m) => vivo && setMedia(m)).catch(() => {}); return () => { vivo = false; }; }, []);
    return media;
};

// Le figure di un esercizio: null finché si caricano, lista vuota se non ce ne sono
export const useFigure = (nome) => { const media = useMedia(); return media ? (nome ? media.getCatalogImages(nome) : []) : null; };

// Lo stesso esercizio in 3D, se c'è: l'id del movimento (src/esercizi3d), altrimenti null
export const use3D = (nome) => { const media = useMedia(); return media && nome ? media.getMovimento3D(nome) : null; };
const file = magazzino('./', CACHE_3D);
export const Movimento = ({ id, nome, foto, onClose }) => <Pagina3D id={id} nome={nome} foto={foto || []} donna={donna()} prendi={file.prendi} onClose={onClose} />;
export const Anteprima = ({ id, foto }) => <Anteprima3D id={id} donna={donna()} ferma={foto?.[0]} prendi={file.prendi} />;

// Mette sul telefono i movimenti delle schede che ci sono, con calma dopo l'apertura, e toglie quelli che non servono più
export const tieni3D = async (rt) => {
    const media = await carica(), nomi = rt.docs.list().filter((d) => d.kind === 'training')
        .flatMap((d) => rt.docs.get(d.docId)?.body?.settimane || []).flatMap((w) => w.giorni || []).flatMap((g) => g.esercizi || []).map((e) => e.nome);
    await file.tieni([...new Set(nomi.map(media.getMovimento3D).filter(Boolean))], donna());
};

// Il tasto compare solo se la figura c'è; col 3D apre la sua pagina, altrimenti le due foto in un foglio dal basso
export const TastoFigura = ({ nome, className = 'pt-fig-b', testo = 'Immagine' }) => {
    const [aperta, setAperta] = useState(false), figure = useFigure(nome) || [], id = use3D(nome), chiudi = () => setAperta(false);
    if (!figure.length && !id) return null;
    return (
        <>
            <button type="button" className={className} aria-label={'Immagine di ' + nome} onClick={() => setAperta(true)}><Icon name="image" size={testo ? 18 : 22} />{testo}</button>
            {aperta && (id ? <Movimento id={id} nome={nome} foto={figure} onClose={chiudi} /> : createPortal(
                <Sheet title={nome} onClose={chiudi}>
                    <div className="pt-fig">
                        {figure.map((src, i) => <figure key={i}><img src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + nome} /><figcaption>{i ? 'Fine' : 'Inizio'}</figcaption></figure>)}
                    </div>
                </Sheet>, document.body))}
        </>
    );
};
