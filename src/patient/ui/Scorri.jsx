import React, { useEffect, useRef } from 'react';
import { esceDa } from './logic.js';

// Una riga che si toglie strisciandola verso sinistra: segue il dito e scopre «Togli»; oltre metà strada, o con un colpo deciso, è tolta.
// Sotto alla soglia torna al suo posto. `ferma`: resta scostata finché non si è deciso (il riquadro col motivo). Chi non può strisciare ha il tasto «Togli».
export const Scorri = ({ ferma, onVia, children, ...resto }) => {
    const riga = useRef(null), p = useRef(null), mosso = useRef(false);
    const metti = (dx, conCalma) => { const el = riga.current; if (!el) return; el.style.transition = conCalma ? 'translate .28s cubic-bezier(.22,.8,.3,1)' : 'none'; el.style.translate = dx ? dx + 'px 0' : ''; };
    useEffect(() => { metti(ferma && riga.current ? -riga.current.offsetWidth * 0.4 : 0, true); }, [ferma]);
    const lascia = (via) => { const s = p.current; p.current = null; if (!s?.va) return; if (via && esceDa(s.dx, riga.current.offsetWidth, s.v)) onVia(); else metti(0, true); if (via) metti(0, true); };
    return (
        <li {...resto} className="ps-via"
            onPointerDown={(e) => { mosso.current = false; if (ferma || e.button || p.current) return; p.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, t: performance.now(), v: 0, dx: 0 }; }}
            onPointerMove={(e) => {
                const s = p.current; if (!s || s.id !== e.pointerId) return;
                const dx = e.clientX - s.x, dy = e.clientY - s.y;
                if (!s.va) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { p.current = null; return; } if (dx > -9 || -dx < 1.4 * Math.abs(dy)) return; s.va = true; mosso.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
                const ora = performance.now(); s.v = 0.6 * s.v + 0.4 * (e.clientX - s.ux) / Math.max(1, ora - s.t); s.ux = e.clientX; s.t = ora;
                s.dx = Math.min(0, dx); metti(s.dx);
            }}
            onPointerUp={() => lascia(true)} onPointerCancel={() => lascia(false)}
            onClickCapture={(e) => { if (mosso.current) { mosso.current = false; e.preventDefault(); e.stopPropagation(); } }}>
            <i className="ps-fondo" aria-hidden="true">Togli</i>
            <div className="ps-voce" ref={riga}>{children}</div>
        </li>
    );
};
