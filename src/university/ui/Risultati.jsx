import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { CITAZIONE } from '../../brand/chiSiamo';
import { UrbiosLogo, UrbiosWordmark } from '../../brand/UrbiosLogo';
import { buildDocx, CORTA, TIPO_DOCX } from '../../dataExchange/docx';
import { pngDi } from '../../research/ui/charts';
import { downloadBlob } from '../../storage/fileIO';
import { documento } from '../logic/risultati';
import { nomeFile } from '../logic/studio';
import { Disegno, larga } from './Figure';
import { pdfDelFoglio } from './foglioPdf';
import { Cerca } from './Cerca';
import { doveSta, Lente } from './Lente';
import { afferra, sfoglia } from './sfoglia';
import { Pagina, Pagine, Tasto, Tondo } from './pezzi';

const PIEDE = `Documento generato con URBIOS ${CITAZIONE.nelTesto}`;
// le figure si disegnano fuori schermo e diventano immagini, una alla volta: a 600 dpi, tutte insieme occuperebbero troppa memoria
const immagini = async (studio, figure, onFatta) => {
    const fuori = document.createElement('div'), radice = createRoot(fuori), fatte = [];
    fuori.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px'; fuori.setAttribute('aria-hidden', 'true'); document.body.append(fuori);
    try {
        for (const b of figure) {
            flushSync(() => radice.render(<Disegno key={b.n} b={b} studio={studio} />));
            fatte.push({ mm: larga(b), png: await pngDi(fuori.querySelector('svg'), larga(b)), didascalia: fuori.querySelector('figcaption p').textContent.replace(/^Figura \d+\.\s*/, '') });
            onFatta?.(fatte.length);
        }
        return fatte;
    } finally { radice.unmount(); fuori.remove(); }
};
const marchio = async () => { const s = document.createElement('div'), radice = createRoot(s); flushSync(() => radice.render(<UrbiosLogo size={300} />)); try { return await pngDi(s.querySelector('svg'), 12); } finally { radice.unmount(); } };
const scaricaWord = async (studio, blocchi, onPasso) => {
    const figure = blocchi.filter((b) => b.tipo === 'figura'), fatte = await immagini(studio, figure, (n) => onPasso(`Figura ${n} di ${figure.length}`));
    const file = buildDocx({ titolo: studio.titolo, testata: { logo: await marchio(), nome: 'URBIOS', destra: corto(studio.titolo) }, piede: PIEDE, blocchi: blocchi.map((b) => (b.tipo === 'figura' ? { ...b, ...fatte[figure.indexOf(b)] } : b)) });
    downloadBlob(new Blob([file], { type: TIPO_DOCX }), `${nomeDi(studio)}.docx`);
};
const nomeDi = (studio) => `materiali-metodi-risultati-${nomeFile(studio)}`, corto = (t) => (t.length > 70 ? `${t.slice(0, 69).trim()}…` : t);

// ---------------- il foglio ----------------
// Un A4 a 96 punti per pollice, con i margini e i corpi del file Word: il testo scorre in colonne larghe una pagina, distanti quanto i margini,
// così una sola colonna di testo sta sopra i due fogli affiancati, come un libro aperto
const A4 = { w: 794, h: 1123, m: 94.5, su: 113.4, passo: 794 }, PASSO = A4.passo;
const Blocco = ({ b, studio }) => {
    if (b.tipo === 'capitolo') return <h2>{b.testo}</h2>;
    if (b.tipo === 'titolo') return <h3>{b.testo}</h3>;
    if (b.tipo === 'elenco') return <ol>{b.voci.map((v, i) => <li key={v}><b>{i + 1}.</b>{v}</li>)}</ol>;
    if (b.tipo === 'figura') return <div className="un-a4-fig" style={{ width: larga(b) * 3.78 }}><Disegno b={b} studio={studio} /></div>;
    if (b.tipo === 'tabella') return <div className={`un-a4-tab ${b.parole ? 'is-parole' : ''} ${b.righe.length <= CORTA ? 'is-corta' : ''}`}><p><b>Tabella {b.n}.</b> {b.titolo}.</p><table><thead><tr>{b.testa.map((x, j) => <th key={j}>{x}</th>)}</tr></thead><tbody>{b.righe.map((r, i) => <tr key={i} className={b.rientri?.[i] ? 'is-rientro' : ''}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody></table>{b.nota && <small>{b.nota}</small>}</div>;
    return <p>{b.testo}</p>;
};
const Testo = memo(({ blocchi, studio }) => blocchi.map((b) => <div key={b.id} data-b={b.id}><Blocco b={b} studio={studio} /></div>));
// Una tabella che continua su un'altra pagina riprende l'intestazione, come in un articolo. Le righe aggiunte sono copie: si tolgono quando il documento cambia
const riprendi = (testo) => {
    const base = testo.getBoundingClientRect(), scala = base.width / (A4.w - 2 * A4.m), dove = (r) => Math.floor((r.getBoundingClientRect().left - base.left) / scala / PASSO + 0.01), copie = [];
    testo.querySelectorAll('.un-a4-tab:not(.is-corta) table').forEach((t) => {
        const righe = [...t.tBodies[0].rows]; let prima = dove(t.tHead.rows[0]), da = 0;
        for (;;) {
            let a = da, b = righe.length; while (a < b) { const m = (a + b) >> 1; if (dove(righe[m]) > prima) b = m; else a = m + 1; } // la prima riga sulla pagina dopo
            if (a >= righe.length) break;
            const c = t.tHead.rows[0].cloneNode(true); c.className = 'is-ripresa'; c.setAttribute('aria-hidden', 'true'); prima = dove(righe[a]); righe[a].before(c); copie.push(c); da = a + 1;
        }
    });
    return copie;
};
// rif = dove trovare testo e intestazione per il PDF
const Foglio = ({ blocchi, studio, pagina, onPagine, pagine, rif, onAfferra, leggi }) => {
    const spazio = useRef(null), testo = useRef(null), su = useRef(null), piano = useRef(null), [vista, setVista] = useState([0, 0]), [lente, setLente] = useState(null), chiudi = useCallback(() => setLente(null), []);
    useLayoutEffect(() => { const el = spazio.current, misura = () => setVista([el.clientWidth, el.clientHeight]), ro = new ResizeObserver(misura); misura(); ro.observe(el); return () => ro.disconnect(); }, []);
    const w = 2 * PASSO, scala = Math.min((vista[0] - 2) / w, (vista[1] - 2) / A4.h), pronta = scala > 0, sotto = { left: (vista[0] - w * scala) / 2, top: 1, w: w * scala, h: A4.h * scala, scala };
    const ingrandisci = (e) => { const r = piano.current.getBoundingClientRect(); setLente(doveSta(sotto, e.clientX - r.left, e.clientY - r.top)); };
    useLayoutEffect(() => { rif.current = { testo: testo.current, su: su.current, piano: piano.current }; });
    useLayoutEffect(() => { if (!pronta) return undefined; const copie = riprendi(testo.current); onPagine(Math.max(1, Math.round((testo.current.scrollWidth + 2 * A4.m) / PASSO))); return () => copie.forEach((c) => c.remove()); }, [blocchi, pronta]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className="un-a4-v" ref={spazio} role="document" aria-label="Anteprima">
            <div className="un-a4-f" onPointerDown={onAfferra} onDoubleClick={ingrandisci} style={{ width: w * scala, height: A4.h * scala }}><div ref={piano} style={{ width: w, transform: `scale(${scala})` }}>
                {[pagina, pagina + 1].map((n, i) => <div key={i} className="un-a4-p" style={{ left: i * PASSO }}>{n < pagine && <><div className="un-a4-su" ref={i ? undefined : su}><UrbiosWordmark size={36} text={0.34} /><span>{studio.titolo}</span></div><div className="un-a4-giu"><span>{PIEDE}</span><span>Pagina {n + 1} di {pagine}</span></div></>}</div>)}
                <div className="un-a4-t" style={{ width: w - 2 * A4.m }}><div ref={testo} style={{ transform: `translateX(${-pagina * PASSO}px)`, width: A4.w - 2 * A4.m, columnWidth: A4.w - 2 * A4.m, columnGap: 2 * A4.m }}><Testo blocchi={blocchi} studio={studio} /></div></div>
            </div></div>
            {lente && <Lente foglio={sotto} dove={lente} onDove={setLente} onChiudi={chiudi} pagina={pagina} leggi={leggi} />}
        </div>
    );
};

const CopiaCitazione = () => {
    const [esito, setEsito] = useState('');
    const vai = async () => { try { await navigator.clipboard.writeText(CITAZIONE.apa.join('')); setEsito('Copiato'); } catch (e) { console.error(e); setEsito('Copia non riuscita'); } setTimeout(() => setEsito(''), 1800); };
    return <Tondo icon={esito === 'Copiato' ? 'ph-check' : esito ? 'ph-warning' : 'ph-copy'} nome={esito || 'Copia la citazione'} onClick={vai} />;
};

// Il documento dello studio: due pagine al centro, da sfogliare, e i due file da scaricare. Si apre dal menù, in basso
export const Risultati = ({ studio, vero, onVai }) => {
    const blocchi = useMemo(() => documento(studio, vero), [studio, vero]), rif = useRef({}), giro = useRef(null), [scelta, setPagina] = useState(0), [pagine, setPagine] = useState(1), [lavoro, setLavoro] = useState(['', '']), [male, setMale] = useState(false), [trova, setTrova] = useState(''), numero = useRef(null);
    // Cmd+F o Ctrl+F: la ricerca del browser non sa sfogliare le pagine
    useEffect(() => { const f = (e) => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f' && numero.current) { e.preventDefault(); setTrova('cerca'); } }; document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f); }, []);
    if (!blocchi.length) return <Pagina titolo="Risultati"><div className="un-attesa is-pagina"><h2>Dati non ancora disponibili</h2><p style={{ maxWidth: '46ch' }}>Qui compaiono Materiali e metodi e Risultati, con tutte le figure e le tabelle, da scaricare in Word o in PDF.</p><Tasto onClick={() => onVai('raccolta')}>Vai alla raccolta</Tasto></div></Pagina>;
    const pari = (p) => p - (p % 2), pagina = pari(Math.min(scelta, pagine - 1)), foglio = () => ({ ...rif.current, piede: PIEDE, pagine, misure: A4 });
    const vai = async (p) => {
        const a = pari(p); giro.current?.fine?.(); if (a === pagina) return;
        const io = giro.current = {}, pronto = await sfoglia({ piano: rif.current.piano, da: pagina, a, foglio: foglio() }).catch((e) => { console.error(e); return null; });
        if (giro.current !== io) return; // nel frattempo si è chiesta un'altra pagina
        const cambia = () => flushSync(() => setPagina(a)); giro.current = pronto; if (pronto) pronto.parti(cambia); else cambia();
    };
    const pdf = async (_, __, onPasso) => downloadBlob(new Blob([await pdfDelFoglio({ ...foglio(), titolo: studio.titolo, onPasso: (n, di) => onPasso(`Figura ${n} di ${di}`) })], { type: 'application/pdf' }), `${nomeDi(studio)}.pdf`);
    const scarica = async (quale, fai) => { const dico = (x) => setLavoro([quale, x]); dico('Preparazione…'); setMale(false); await new Promise((r) => { setTimeout(r, 30); }); try { await fai(studio, blocchi, dico); } catch (e) { console.error(e); setMale(true); } setLavoro(['', '']); };
    const file = (quale, nome, fai) => <Tasto icon="ph-download-simple" disabled={!!lavoro[0]} onClick={() => scarica(quale, fai)}>{lavoro[0] === quale ? lavoro[1] : nome}</Tasto>;
    return (
        <div className="un-documento">
            <header>
                <h1>Risultati</h1>{studio.coperto && <span className="un-muto">Bracci in cieco</span>}
                {male && <span className="un-male">File non creato, riprovare.</span>}<div className="un-vista">
                    <Pagine pagina={pagina / 2} pagine={Math.ceil(pagine / 2)} onPagina={(p) => vai(p * 2)} centro={<button ref={numero} type="button" className="un-numero" aria-expanded={!!trova} aria-label={`Pagina ${pagina + 1} di ${pagine}: vai a una pagina o cerca nel testo`} onClick={() => setTrova(trova ? '' : 'numero')}>{pagina + 1 < pagine ? `${pagina + 1}-${pagina + 2}` : pagina + 1} / {pagine}<i className="ph ph-magnifying-glass" aria-hidden="true" /></button>} />
                    {trova && <Cerca {...{ blocchi, pagina, pagine }} inizio={trova} passo={PASSO} tasto={numero} leggi={() => rif.current} onVai={vai} onPagina={(p) => { giro.current?.fine?.(); giro.current = null; setPagina(pari(p)); }} onChiudi={() => { setTrova(''); numero.current?.focus({ preventScroll: true }); }} />}
                </div>
                {file('word', 'Scarica in Word', scaricaWord)}{file('pdf', 'Scarica in PDF', pdf)}
            </header>
            <div className="un-documento-c"><Foglio {...{ blocchi, studio, pagina, pagine, rif }} onAfferra={(e) => afferra(e, { piano: rif.current.piano, pagina, pagine, foglio: foglio(), giro, vaiA: (n) => flushSync(() => setPagina(n)) })} onPagine={setPagine} leggi={foglio} /></div>
            <footer><p>Se usi questi dati, testi o figure, ricordati sempre di citare URBIOS {CITAZIONE.nelTesto}</p><CopiaCitazione /></footer>
        </div>
    );
};
