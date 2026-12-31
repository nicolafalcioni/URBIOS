import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { dipingi, leggiFoglio } from './foglioPdf';
import { Tondo } from './pezzi';

// Il riquadro di zoom che si apre col doppio clic sul foglio. Mentre lo si sposta scorre il foglio ingrandito che ha sotto: agli estremi del foglio arriva ai suoi bordi.
// dove = [x, y] da 0 a 1, la posizione del riquadro nello spazio che ha; foglio = { left, top, w, h, scala } delle due pagine sullo schermo
const fra = (x) => Math.max(0, Math.min(1, x));
const misure = ({ w, h, scala }) => { const z = Math.max(1.4, scala * 2) / scala; return { z, lw: Math.min(620, w * 0.56), lh: Math.min(400, h * 0.56) }; };
// la posizione che porta al centro del riquadro il punto (x, y) del foglio
export const doveSta = (foglio, x, y) => { const { z, lw, lh } = misure(foglio); return [fra((x * z - lw / 2) / (foglio.w * z - lw)), fra((y * z - lh / 2) / (foglio.h * z - lh))]; };

export const Lente = ({ foglio, dove, onDove, onChiudi, pagina, leggi }) => {
    const { left, top, w, h, scala } = foglio, { z, lw, lh } = misure(foglio), tele = useRef(null), presa = useRef(null), misureFoglio = leggi().misure;
    useLayoutEffect(() => {
        let vivo = true; const dati = leggi(), pagine = leggiFoglio({ ...dati, solo: [pagina, pagina + 1] }), k = Math.min(3.2, scala * z * window.devicePixelRatio);
        Promise.all([pagina, pagina + 1].map((n) => dipingi(pagine[n], misureFoglio, k))).then((c) => { if (vivo) tele.current?.replaceChildren(...c); }).catch(console.error);
        return () => { vivo = false; };
    }, [pagina, scala, z]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { const esc = (e) => { if (e.key === 'Escape') onChiudi(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onChiudi]);
    const sposta = (dx, dy, da = dove) => onDove([fra(da[0] + dx / (w - lw)), fra(da[1] + dy / (h - lh))]);
    const giu = (e) => { if (e.button || e.target.closest('[data-chiudi]')) return; e.currentTarget.setPointerCapture(e.pointerId); presa.current = [e.clientX, e.clientY, dove]; };
    const muovi = (e) => { const p = presa.current; if (p) sposta(e.clientX - p[0], e.clientY - p[1], p[2]); }, su = () => { presa.current = null; };
    const frecce = (e) => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (d) { e.preventDefault(); sposta(...d); } };
    return (
        <div className="un-lente" role="group" aria-label="Zoom" style={{ width: lw, height: lh, left: left + dove[0] * (w - lw), top: top + dove[1] * (h - lh) }} onPointerDown={giu} onPointerMove={muovi} onPointerUp={su} onPointerCancel={su} onLostPointerCapture={su}>
            <div ref={tele} style={{ width: w * z, height: h * z, transform: `translate(${-dove[0] * (w * z - lw)}px, ${-dove[1] * (h * z - lh)}px)` }} />
            <div className="un-lente-c"><Tondo icon="ph-arrows-out-cardinal" nome="Sposta" onKeyDown={frecce} /><Tondo icon="ph-x" nome="Chiudi" data-chiudi onClick={onChiudi} /></div>
        </div>
    );
};
