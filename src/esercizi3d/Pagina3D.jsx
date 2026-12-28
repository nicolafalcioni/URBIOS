import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { INDICE } from './indice.js';
import { ERRORI, MUSCOLI } from './elenco.js';
import './pagina3d.css';

// La pagina di un esercizio in 3D, a tutto schermo: il corpo che si muove e, in basso sotto il pollice, tutti i comandi.
// La stessa per l'app paziente e per il programma. Il lettore (e three) si carica solo qui; chiudendo si libera tutto.
// Finché il 3D non è pronto, o se non può partire, ci sono le due figure ferme, senza messaggi.
// Le classi pt-ov e pt-ov-back dicono al mondo di sferette (`mondo/motore.js`) che sotto non lo vede nessuno: si ferma.
export const COLORI = { muscolo: 0x9ed800, errore: 0xe5342b, giusto: 0x9ed800 };
const VELOCITA = [[1, 'Normale'], [.5, 'Lento'], [.25, 'Lentissimo']];
const LATI = [['davanti', 'Davanti'], ['lato', 'Di lato'], ['dietro', 'Dietro']];
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const SEGNI = {
    chiudi: <path d="m6 6 12 12M18 6 6 18" />,
    pausa: <path d="M9 6v12M15 6v12" />,
    via: <path d="M8 5.5v13l11-6.5z" />,
    ritmo: <><path d="M4.6 17a8.5 8.5 0 1 1 14.8 0" /><path d="m12 13 3.6-4.4" /></>,
    gira: <><path d="M12 4.5c1.9 0 3.4 3.4 3.4 7.5s-1.5 7.5-3.4 7.5" /><path d="M20.5 12c0 1.9-3.8 3.4-8.5 3.4S3.5 13.9 3.5 12 7.3 8.6 12 8.6" /><path d="m9.6 6.2 2.4 2.4-2.4 2.4" /></>,
    intero: <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />,
};
const Segno = ({ n, size = 24 }) => <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden="true">{SEGNI[n]}</svg>;
const Lato = ({ n, nome, onClick, ...altro }) => <button type="button" className="e3-lato" onClick={onClick} {...altro}><i><Segno n={n} /></i><span>{nome}</span></button>;

// `foto`: le due figure di riserva · `prendi`: da `dati.js` · `donna`: quale corpo
export const Pagina3D = ({ id, nome, donna, foto = [], prendi, onClose }) => {
    const scheda = INDICE[id], tela = useRef(null), testa = useRef(null), basso = useRef(null), barra = useRef(null), L = useRef(null), radice = useRef(null), chiudi = useRef(onClose); chiudi.current = onClose;
    const [stato, setStato] = useState('attesa');   // attesa → foto (se tarda) → pronto · oppure foto e basta
    const [corre, setCorre] = useState(false), [quanto, setQuanto] = useState(0), [muscolo, setMuscolo] = useState(0), [errore, setErrore] = useState(null), [sbagliato, setSbagliato] = useState(false), [lato, setLato] = useState(-1);
    const scegli = useRef(null), molla = useRef(null);

    useEffect(() => {
        let via = false;
        const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const tardi = setTimeout(() => { if (!via) setStato((s) => (s === 'attesa' ? 'foto' : s)); }, 1500);
        // il corpo sta tra il titolo e i comandi, qualunque sia lo schermo
        const spazio = () => L.current?.margini(testa.current.offsetHeight, basso.current.offsetHeight), occhio = new ResizeObserver(spazio);
        occhio.observe(basso.current); occhio.observe(testa.current);
        (async () => {
            const { Lettore } = await import('./lettore/lettore.js');
            if (via) return;
            const l = L.current = new Lettore(tela.current, {
                prendi, calmo, colori: COLORI,
                onFrame: (f) => { const b = barra.current; if (b) { b.value = f; b.style.setProperty('--qui', 100 * f / Math.max(1, l.frames - 1) + '%'); } },
                onMuscolo: (m) => scegli.current(m),
            });
            spazio();
            if (!await l.load(id, donna ? 'female' : 'male', scheda.muscoli.map(([, q]) => q)) || via) return;
            barra.current.max = l.frames - 1;
            setCorre(!calmo); setStato('pronto');
        })().catch(() => { L.current?.dispose(); L.current = null; if (!via) setStato('no'); }).finally(() => clearTimeout(tardi));
        return () => { via = true; molla.current?.(); clearTimeout(tardi); occhio.disconnect(); L.current?.dispose(); L.current = null; };
    }, [id, donna]); // eslint-disable-line react-hooks/exhaustive-deps

    // chi usa tastiera o lettore di schermo entra qui, e chiudendo torna da dove era partito
    useEffect(() => { const prima = document.activeElement; radice.current.focus({ preventScroll: true }); return () => prima?.focus?.({ preventScroll: true }); }, []);

    const pronto = stato === 'pronto', l = L.current;
    const muovi = (si) => { l[si ? 'play' : 'pause'](); setCorre(si); };
    const suMuscolo = (m) => { const k = m === muscolo ? 0 : m; if (errore) l.compare(null); setErrore(null); setSbagliato(false); setMuscolo(k); setLato(-1); l.select(k); };
    scegli.current = suMuscolo;
    const suErrore = (e, male = true) => { l.compare({ id: e[0], region: e[1] }, male); setErrore(e); setSbagliato(male); setMuscolo(0); setLato(-1); if (!corre) muovi(true); };
    // «Giusto» dopo un errore mostra lo stesso punto fatto bene; toccato ancora, torna il corpo intero
    const giusto = () => { if (errore && sbagliato) suErrore(errore, false); else intero(); };
    const intero = () => { if (errore) l.compare(null); setErrore(null); setSbagliato(false); setMuscolo(0); setLato(-1); l.select(0, false); l.gira(); };
    const gira = () => { const k = (lato + 1) % LATI.length; setLato(k); l.gira(LATI[k][0]); };
    // La barra segue il dito da qualunque punto la si prenda: quella di iPhone si muove solo prendendo il pallino, che intanto corre
    const vai = (e) => { const r = barra.current.getBoundingClientRect(), t = Math.min(1, Math.max(0, (e.clientX - r.left - 12) / (r.width - 24))); l.seek(Math.round(t * (l.frames - 1))); };
    const prendiBarra = (e) => { if (!l || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); l.pause(); vai(e);
        // si ascolta tutta la pagina finché il dito non si alza: può uscire dalla barra, e non tutti i browser concedono setPointerCapture
        molla.current?.();
        const via = new AbortController(), ascolta = (tipo, fai) => addEventListener(tipo, (x) => x.pointerId === e.pointerId && fai(x), { signal: via.signal });
        const fine = () => { via.abort(); if (corre) l.play(); };
        molla.current = () => via.abort();
        ascolta('pointermove', vai); ascolta('pointerup', fine); ascolta('pointercancel', fine);
    };
    const cambia = () => { const k = (quanto + 1) % VELOCITA.length; setQuanto(k); l.speed = VELOCITA[k][0]; };
    const tasti = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
        if (e.key === ' ' && pronto && e.target === radice.current) { e.preventDefault(); muovi(!corre); return; }
        if (e.key !== 'Tab') return;
        const f = [...radice.current.querySelectorAll('button, input')].filter((x) => x.getClientRects().length && !x.closest('[inert]')), qui = document.activeElement;
        if (f.length && (e.shiftKey ? qui === f[0] || qui === radice.current : qui === f[f.length - 1])) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    const voci = sbagliato ? scheda.errori.map((e) => ({ k: e[0], t: ERRORI[e[2]] || e[2], on: errore === e, fai: () => suErrore(e) })) : scheda.muscoli.map(([n], i) => ({ k: n, t: MUSCOLI[n] || n, on: muscolo === i + 1, fai: () => suMuscolo(i + 1) }));

    return createPortal(
        <div className={'pt-ov e3' + (pronto ? ' is-pronto' : '')} ref={radice} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nome + ', in 3D'} onKeyDown={tasti} onClick={(e) => e.stopPropagation()}>
            <div className="pt-ov-back" />
            {stato !== 'no' && <canvas ref={tela} className="e3-tela" role="img" aria-label={nome + (sbagliato && errore ? '. Errore: ' + (ERRORI[errore[2]] || '') : '')} />}
            {(stato === 'foto' || stato === 'no') && foto.length > 0 && <div className={'e3-foto' + (stato === 'no' && foto[1] ? ' is-mossa' : '')}>{foto.slice(0, stato === 'no' ? 2 : 1).map((src, i) => <img key={i} src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + nome} />)}</div>}
            <header className="e3-su" ref={testa}><h2>{nome}</h2></header>
            <div className="e3-giu" ref={basso}>
                {stato !== 'no' && (
                    <div className="e3-comandi" inert={pronto ? undefined : ''}>
                        <div className="e3-voci" key={sbagliato ? 'e' : 'm'} role="group" aria-label={sbagliato ? 'Errori comuni' : 'Muscoli che lavorano'}>
                            {voci.map((v) => <button key={v.k} type="button" className={sbagliato ? 'is-errore' : ''} aria-pressed={v.on} onClick={v.fai}>{v.t}</button>)}
                        </div>
                        <div className="e3-modo" role="group" aria-label="Che cosa guardare">
                            <button type="button" aria-pressed={!sbagliato} onClick={giusto}>Giusto</button>
                            <button type="button" aria-pressed={sbagliato} onClick={() => { if (!sbagliato) suErrore(errore || scheda.errori[0]); }}>Errori comuni</button>
                        </div>
                        <input ref={barra} className="e3-barra" type="range" min="0" max="1" step="1" defaultValue="0" aria-label="Punto del movimento"
                            onPointerDown={prendiBarra} onInput={(e) => l?.seek(+e.target.value)} />
                    </div>
                )}
                <div className="e3-tasti">
                    {stato !== 'no' && <>
                        <Lato n="intero" nome="Intero" onClick={intero} disabled={!pronto} />
                        <Lato n="ritmo" nome={VELOCITA[quanto][1]} onClick={cambia} disabled={!pronto} aria-label={'Velocità: ' + VELOCITA[quanto][1]} />
                        <button type="button" className="e3-via" disabled={!pronto} aria-label={corre ? 'Pausa' : 'Riprendi'} onClick={() => muovi(!corre)}><Segno n={corre || !pronto ? 'pausa' : 'via'} size={34} /></button>
                        <Lato n="gira" nome={lato < 0 ? 'Gira' : LATI[lato][1]} onClick={gira} disabled={!pronto} aria-label={'Gira il corpo' + (lato < 0 ? '' : ': ' + LATI[lato][1])} />
                    </>}
                    <Lato n="chiudi" nome="Chiudi" onClick={onClose} />
                </div>
            </div>
        </div>, document.body);
};
