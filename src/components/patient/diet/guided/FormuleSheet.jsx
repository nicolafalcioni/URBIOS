import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SOMMARIO, SOTTOTITOLO, TITOLO, libroDieta } from '../logic/formule';
import { ConSimboli, Tex, copiaTesto } from './Tex';
import { Figura } from './Figura';
import './formule.css';

// i rimandi scritti nel testo, (2.4), Tabella 3, Figura 2 e [12], portano al punto citato
const RIMANDO = /(\(\d+\.\d+\)|(?:Tabella|Figura) \d+|\[[\d, ]+\])/;
const porta = (e, rif) => {
    const x = e.currentTarget.closest('.fo-foglio').querySelector(`[data-rif='${rif}']`);
    x.scrollIntoView({ block: 'center' }); x.animate({ backgroundColor: ['#fff3a8', '#fff3a8', 'transparent'] }, 2200);
};
const Rif = ({ a, children }) => <button type="button" className="fo-rif" onClick={(e) => porta(e, a)}>{children}</button>;
const Testo = ({ children }) => children.split(/(\$[^$]*\$)/).map((x, i) => (x[0] === '$' ? <ConSimboli key={i}>{x}</ConSimboli> : x.split(RIMANDO).map((y, j) => {
    if (!(j % 2)) return y;
    if (y[0] !== '[') return <Rif key={`${i}-${j}`} a={y}>{y}</Rif>;
    return <span key={`${i}-${j}`} className="fo-cit">[{y.slice(1, -1).split(', ').map((n, k) => <React.Fragment key={n}>{k > 0 && ', '}<Rif a={`[${n}]`}>{n}</Rif></React.Fragment>)}]</span>;
})));

const Blocco = ({ b }) => {
    if (b.h) return <h4><span>{b.n}</span>{b.h}</h4>;
    if (b.t) return <p><Testo>{b.t}</Testo></p>;
    if (b.voci) return <ol>{b.voci.map((x) => <li key={x}><Testo>{x}</Testo></li>)}</ol>;
    if (b.tab) return (
        <figure data-rif={`Tabella ${b.n}`}>
            <figcaption><b>Tabella {b.n}.</b> {b.tab}</figcaption>
            <div><table>
                <thead><tr>{b.testa.map((x) => <th key={x} scope="col"><ConSimboli>{x}</ConSimboli></th>)}</tr></thead>
                <tbody>{b.righe.map((r) => <tr key={r[0]}>{r.map((x, i) => <td key={i}><Testo>{x}</Testo></td>)}</tr>)}</tbody>
            </table></div>
        </figure>
    );
    if (b.fig) return (
        <figure className="fo-fig" data-rif={`Figura ${b.n}`}>
            <Figura g={b.g} />
            <figcaption><b>Figura {b.n}.</b> <Testo>{b.fig}</Testo></figcaption>
        </figure>
    );
    return (
        <>
            {b.eq && <div className="fo-eq" data-rif={b.n}><div>{b.eq.split(' \\quad ').map((x) => <Tex key={x}>{x}</Tex>)}</div><span>{b.n}</span></div>}
            {b.es && b.eq && <p className="fo-es"><i>Applicazione numerica della {b.n}{b.di ? `, ${b.di}` : ''}:</i></p>}
            {b.es && <div className="fo-eq"><div><Tex>{b.es}</Tex></div></div>}
        </>
    );
};

// La pagina. Sono migliaia di nodi: si disegna una volta sola, all'apertura. Niente di ciò che cambia mentre si legge deve arrivare qui come proprietà.
const Pagina = memo(({ libro }) => (
    <>
        <header data-cap="0">
            <h2>{TITOLO}</h2>
            <p>{SOTTOTITOLO}</p>
            <p>Applicazioni numeriche riferite a: {libro.giorno}</p>
        </header>
        <section className="fo-sommario"><h3>Sommario</h3>{SOMMARIO.map((x) => <p key={x}>{x}</p>)}</section>
        {libro.capitoli.map((c) => (
            <section key={c.n} data-cap={c.n}>
                <h3><span>{c.n}</span>{c.titolo}</h3>
                {c.blocchi.map((b, i) => <Blocco key={i} b={b} />)}
            </section>
        ))}
        <section data-cap="b">
            <h3>Bibliografia</h3>
            <ol className="fo-fonti">{libro.fonti.map((f, i) => <li key={f.testo} data-rif={`[${i + 1}]`}>{f.testo}{f.doi && <> <a href={`https://doi.org/${f.doi}`} target="_blank" rel="noreferrer">doi:{f.doi}</a></>}</li>)}</ol>
        </section>
    </>
));

// L'indice segue la lettura per conto suo: quando cambia il capitolo si ridisegna solo lui.
// La voce accesa si segna con aria-current e non con la classe `on`: nei fogli di stile dell'app ci sono regole :has(.on) e ogni cambio
// di quella classe fa ricalcolare gli stili di tutta la pagina (37 ms con il libro aperto: uno scatto a ogni capitolo).
const Indice = ({ voci, foglio }) => {
    const nav = useRef(null), [qui, setQui] = useState('0');
    useEffect(() => {
        const f = foglio.current, cap = [...f.querySelectorAll('[data-cap]')];
        const segui = () => { const y = f.getBoundingClientRect().top + 120, fondo = f.scrollTop + f.clientHeight >= f.scrollHeight - 4; setQui((fondo ? cap : cap.filter((x) => x.getBoundingClientRect().top < y)).at(-1)?.dataset.cap || '0'); };
        f.addEventListener('scroll', segui, { passive: true });
        return () => f.removeEventListener('scroll', segui);
    }, [foglio]);
    // sul telefono l'indice è una riga: la voce del capitolo che si legge resta in vista
    useEffect(() => { const n = nav.current, x = n.querySelector('[aria-current]'); if (n.scrollWidth > n.clientWidth) n.scrollTo({ left: x.offsetLeft - 16, behavior: 'smooth' }); }, [qui]);
    return (
        <nav aria-label="Indice" ref={nav}>
            <h2>Formulario</h2>
            {voci.map(([id, n, titolo]) => (
                <button key={id} type="button" className="set-side" aria-current={qui === id ? 'true' : undefined} onClick={() => foglio.current.querySelector(`[data-cap='${id}']`).scrollIntoView({ block: 'start' })}><span>{n}</span>{titolo}</button>
            ))}
        </nav>
    );
};

// Il libro delle formule. È una finestra <dialog> del browser: sta sopra a tutto, tiene il fuoco dentro, si chiude con Esc e blocca la schermata dietro.
// I dati sono quelli del momento in cui si apre: se la schermata dietro si aggiorna, il libro non si muove.
export const FormuleSheet = ({ calcData, day, kcal, macro, laf, onClose }) => {
    const [libro] = useState(() => ({ ...libroDieta({ calcData, day, kcal, macro, laf }), giorno: `${day.title || 'giornata in esame'}${kcal > 0 ? `, ${Math.round(kcal)} kcal` : ''}` }));
    const [voci] = useState(() => [['0', '', 'Sommario'], ...libro.capitoli.map((c) => [String(c.n), c.n, c.titolo]), ['b', '', 'Bibliografia']]);
    const finestra = useRef(null), foglio = useRef(null);
    useEffect(() => { const d = finestra.current; if (!d.open) d.showModal(); foglio.current.focus({ preventScroll: true }); return () => d.close(); }, []);
    return createPortal(
        <dialog ref={finestra} className="fo-back" aria-label={TITOLO} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="fo">
                <button type="button" className="dg-ghost fo-x" aria-label="Chiudi" onClick={onClose}><i className="ph ph-x"></i></button>
                <Indice voci={voci} foglio={foglio} />
                <article className="fo-foglio" ref={foglio} tabIndex={0} lang="it" onCopy={copiaTesto}><Pagina libro={libro} /></article>
            </div>
        </dialog>,
        document.body
    );
};
