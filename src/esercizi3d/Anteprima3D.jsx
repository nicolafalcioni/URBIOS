import React, { useEffect, useRef, useState } from 'react';
import { INDICE } from './indice.js';
import { COLORI } from './Pagina3D.jsx';

// Il movimento che va da solo in un riquadro: niente comandi, si tocca il riquadro per aprire la pagina intera.
// `ferma`: la figura che si vede se il 3D tarda o non può partire. Uno solo per schermata: ogni lettore è un contesto grafico.
export const Anteprima3D = ({ id, donna, ferma, prendi }) => {
    const tela = useRef(null), [pronto, setPronto] = useState(false);
    useEffect(() => {
        let via = false, l = null;
        (async () => {
            const { Lettore } = await import('./lettore/lettore.js');
            if (via) return;
            l = new Lettore(tela.current, { prendi, colori: COLORI, calmo: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
            if (await l.load(id, donna ? 'female' : 'male', INDICE[id].muscoli.map(([, q]) => q)) && !via) setPronto(true);
        })().catch(() => { l?.dispose(); l = null; });
        return () => { via = true; l?.dispose(); };
    }, [id, donna]); // eslint-disable-line react-hooks/exhaustive-deps
    return <span className={'a3' + (pronto ? ' is-pronto' : '')} aria-hidden="true">{ferma && <img src={ferma} alt="" />}<canvas ref={tela} /></span>;
};
