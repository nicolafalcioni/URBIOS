import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GLOSSARIO } from '../logic/glossario';

// Bottone tondo con l'icona: il nome compare passandoci sopra e lo leggono gli screen reader. `parola` lo mostra sempre sotto l'icona.
export const Tondo = ({ icon, nome, onClick, pieno, via, parola, grande, on, conto, children, ...altro }) => (
    <button type="button" className={`un-tondo ${pieno ? 'is-pieno' : ''} ${via ? 'is-via' : ''} ${grande ? 'is-grande' : ''} ${on ? 'is-on' : ''}`} onClick={onClick} aria-label={nome} data-nome={parola ? undefined : nome} {...altro}>
        <span className="un-tondo-c">{children || <i className={`ph ${icon}`} aria-hidden="true" />}{conto ? <em>{conto}</em> : null}</span>
        {parola && <span className="un-tondo-p">{parola === true ? nome : parola}</span>}
    </button>
);

// l'icona con intorno quanto è fatto (0-1)
export const Anello = ({ parte = 0, icon, size = 46, children }) => {
    const p = Math.max(0, Math.min(1, parte || 0)), giro = 2 * Math.PI * 21;
    return (
        <span className={`un-anello ${p === 1 ? 'is-fatto' : ''}`} style={{ width: size, height: size }}>
            <svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21" />{p > 0 && <circle className="un-arco" cx="23" cy="23" r="21" strokeDasharray={`${p * giro} ${giro}`} transform="rotate(-90 23 23)" />}</svg>
            {children || <i className={`ph ${icon}`} aria-hidden="true" />}
        </span>
    );
};

export const Box = ({ titolo, lato, children, className = '' }) => (
    <section className={`un-box ${className}`}>
        {titolo && <header><h2>{titolo}</h2>{lato != null && <div>{lato}</div>}</header>}
        <div className="un-corpo">{children}</div>
    </section>
);

const conVirgola = (v) => String(v ?? '').replace('.', ',');
export const Casella = ({ nome, unit, value, onChange, dubbio, ...altro }) => (
    <span className={`un-casella ${dubbio ? 'is-dubbia' : ''}`} title={dubbio || undefined}>
        <input inputMode="decimal" {...altro} value={conVirgola(value)} onChange={(e) => onChange(e.target.value)} aria-label={unit ? `${nome} (${unit})` : nome} aria-invalid={dubbio ? true : undefined} />
        {unit && <span>{unit}</span>}
    </span>
);
// più prove della stessa misura, salvate «32;34;33»
export const Prove = ({ nome, unit, quante, value, onChange, dubbio }) => {
    const v = String(value ?? '').split(';'), tutte = Array.from({ length: Math.max(quante, v.length) }, (_, i) => v[i] || '');
    return (
        <span className={`un-casella is-prove ${dubbio ? 'is-dubbia' : ''}`} title={dubbio || undefined}>
            {tutte.map((x, i) => <input key={i} inputMode="decimal" value={conVirgola(x)} aria-label={`${nome}, prova ${i + 1}`} placeholder={String(i + 1)} onChange={(e) => onChange(tutte.map((y, j) => (i === j ? e.target.value.replace(/;/g, '') : y)).join(';').replace(/;+$/, ''))} />)}
            {unit && <span>{unit}</span>}
        </span>
    );
};

// opzioni: [[valore, testo]] oppure [testo]
export const Scegli = ({ nome, value, onChange, opzioni, vuota = 'Scegli', disabled }) => (
    <select disabled={disabled} className="un-scegli" value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={nome}>
        {vuota !== null && <option value="">{vuota}</option>}
        {opzioni.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}
    </select>
);
// poche opzioni: si toccano, non si aprono. Ritoccare quella scelta la toglie
export const Segmenti = ({ nome, value, onChange, opzioni, fisso, disabled }) => (
    <span className="un-seg" role="radiogroup" aria-label={nome}>{opzioni.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <button key={v} type="button" role="radio" disabled={disabled} aria-checked={value === v} onClick={() => onChange(value === v && !fisso ? '' : v)}>{t}</button>; })}</span>
);

// la i cerchiata accanto a un termine tecnico: passandoci sopra, o toccandola, compaiono il nome inglese e la definizione
// `id` può essere un elenco, quando la stessa domanda ha più risposte da spiegare
// oppure `titolo` e `righe`, quando la spiegazione non è un termine del glossario
export const Info = ({ id, titolo, righe, ...altro }) => {
    const [dove, setDove] = useState(null), ref = useRef(null), chiave = useId(), voci = righe ? [[titolo, righe.map((r) => <span key={r} className="block">{r}</span>)]] : [id].flat().map((x) => GLOSSARIO[x]);
    const apri = () => { const r = ref.current.getBoundingClientRect(), su = r.top > window.innerHeight / 2; setDove({ left: Math.max(12, Math.min(r.left - 14, window.innerWidth - 412)), ...(su ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }) }); }, chiudi = () => setDove(null);
    useEffect(() => { if (!dove) return undefined; const esc = (e) => { if (e.type === 'scroll' || e.key === 'Escape') { if (e.key) e.stopImmediatePropagation(); chiudi(); } }; document.addEventListener('keydown', esc, true); document.addEventListener('scroll', esc, true); return () => { document.removeEventListener('keydown', esc, true); document.removeEventListener('scroll', esc, true); }; }, [dove]);
    return <><button ref={ref} type="button" className="un-info" {...altro} aria-label={`${righe ? 'Significato' : 'Definizione'}: ${voci.map(([en]) => en).join(', ')}`} aria-describedby={dove ? chiave : undefined} onMouseEnter={apri} onMouseLeave={chiudi} onFocus={apri} onBlur={chiudi} onClick={(e) => { e.preventDefault(); e.stopPropagation(); apri(); }}><i className="ph ph-info" aria-hidden="true" /></button>{dove && createPortal(<div role="tooltip" id={chiave} className="un-def" style={dove}>{voci.map(([en, testo, formula, fonte]) => <div key={en}><b lang={righe ? undefined : 'en'}>{en}</b><p>{testo}</p>{formula && formula.split(/ {5}/).map((f) => <code key={f}>{f}</code>)}{fonte && <cite>{fonte}</cite>}</div>)}</div>, document.body)}</>;
};
export const Campo = ({ testo, info, lato, children, className = '' }) => <div className={`un-campo ${className}`}><span className="un-et"><span>{testo}{info && <Info id={info} />}</span>{lato && <em>{lato}</em>}</span>{children}</div>;
export const Spunta = ({ on, label, onClick, fisso }) => <button type="button" role="checkbox" aria-disabled={fisso || undefined} aria-checked={on} className="un-spunta" onClick={onClick}><span><i className="ph-bold ph-check" /></span><span>{label}</span></button>;

// un nome da toccare, con la sua icona e, se serve, quante cose contiene
export const Pillola = ({ icon, on, attiva, conto, onClick, disabled, children }) => <button type="button" className={`un-pillola ${on ? 'is-on' : ''}`} aria-current={attiva ? 'true' : undefined} disabled={disabled} onClick={onClick}>{icon && <i className={`ph ${icon}`} aria-hidden="true" />}{children}{conto !== undefined && conto !== '' && <em>{conto}</em>}</button>;

// Il tasto principale di una schermata: uno solo, con la parola scritta
export const Tasto = ({ icon = 'ph-arrow-right', piano, children, ...altro }) => <button type="button" className={`un-tasto ${piano ? 'is-piano' : ''}`} {...altro}><span>{children}</span>{icon && <i className={`ph ${icon}`} aria-hidden="true" />}</button>;

const useFuori = (apri, chiudi) => {
    const ref = useRef(null);
    useEffect(() => {
        if (!apri) return undefined;
        const fuori = (e) => (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) && chiudi();
        document.addEventListener('mousedown', fuori); document.addEventListener('keydown', fuori);
        return () => { document.removeEventListener('mousedown', fuori); document.removeEventListener('keydown', fuori); };
    }, [apri]); // eslint-disable-line react-hooks/exhaustive-deps
    return ref;
};
// Tutto ciò che non serve sempre sta qui, e non sulla schermata. voci: [[icona, nome, azione, via?]], le voci false si saltano. Con `tasto` si apre da un tasto principale
// Le azioni di una schermata: un cerchio per ognuna, sempre in vista, col nome quando ci si passa sopra
export const Azioni = ({ voci }) => { const vere = voci.filter(Boolean); return vere.length > 0 && <span className="un-azioni-l">{vere.map(([icon, nome, fai, via]) => <Tondo key={nome} icon={icon} nome={nome} via={via} onClick={fai} />)}</span>; };
// Un menù dietro un tasto con la parola («Esporta», «Aggiungi») o dietro un'icona che dice già che cosa c'è
export const Altro = ({ voci, tasto, icon, icona, nome, su }) => {
    const [apri, setApri] = useState(false), ref = useFuori(apri, () => setApri(false)), vere = voci.filter(Boolean);
    if (!vere.length) return null;
    return (
        <span className={`un-altro ${su ? 'is-su' : ''}`} ref={ref}>
            {tasto ? <Tasto icon={icon} aria-haspopup="menu" aria-expanded={apri} onClick={() => setApri(!apri)}>{tasto}</Tasto> : <Tondo icon={icona} nome={nome} aria-haspopup="menu" aria-expanded={apri} on={apri} onClick={() => setApri(!apri)} />}
            {apri && <ul role="menu">{vere.map(([i, l, fai, via]) => <li key={l} role="none"><button type="button" role="menuitem" className={via ? 'is-via' : ''} onClick={() => { setApri(false); fai(); }}><i className={`ph ${i}`} aria-hidden="true" />{l}</button></li>)}</ul>}
        </span>
    );
};
// Una parte che di solito va bene così: si legge in una riga e si apre se serve
export const Piu = ({ nome, breve, aperto = false, children }) => {
    const [apri, setApri] = useState(aperto);
    return <div className={`un-piu ${apri ? 'is-aperto' : ''}`}><button type="button" aria-expanded={apri} onClick={() => setApri(!apri)}><span>{nome}</span>{!apri && breve && <em>{breve}</em>}<i className="ph ph-caret-down" aria-hidden="true" /></button>{apri && <div>{children}</div>}</div>;
};
// A che punto si è: una lineetta per schermata, si può toccare. voci: [{ id, nome, fatto }]
export const Passi = ({ voci, ora, onVoce, nome }) => <nav className="un-passi-l" aria-label={nome}>{voci.map((v) => <button key={v.id} type="button" className={v.fatto ? 'is-fatto' : ''} aria-current={v.id === ora ? 'step' : undefined} aria-label={v.nome} data-nome={v.nome} onClick={() => onVoce(v.id)}><span /></button>)}</nav>;

// Un campo che propone testi mentre ci si scrive. `righe` = un testo per riga, ogni proposta si mette e si toglie
export const Suggerito = ({ nome, voci, value, onChange, righe, placeholder, titolo = 'Esempi', className = '' }) => {
    const [apri, setApri] = useState(false), [scrive, setScrive] = useState(false), [su, setSu] = useState(-1), id = useId(), v = String(value || ''), ora = v.split('\n').map((x) => x.trim()).filter(Boolean);
    const cerca = scrive && !righe ? v.trim().toLowerCase() : '', viste = voci.filter((x) => (cerca ? x.toLowerCase().includes(cerca) && x !== v : true)).slice(0, righe ? 20 : 6), Tag = righe ? 'textarea' : 'input';
    const prendi = (x) => { if (righe) onChange((ora.includes(x) ? ora.filter((y) => y !== x) : [...ora, x]).join('\n')); else { onChange(x); setApri(false); } setScrive(false); setSu(-1); };
    const tasti = (e) => {
        if (e.key === 'Escape') { if (apri) { e.stopPropagation(); setApri(false); } return; }
        if (righe || !apri || !viste.length) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setSu((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + viste.length) % viste.length); }
        else if (e.key === 'Enter' && viste[su]) { e.preventDefault(); prendi(viste[su]); }
    };
    return (
        <span className={`un-sugg ${className}`}>
            <Tag className="un-testo" role={righe ? undefined : 'combobox'} aria-expanded={righe ? undefined : apri && viste.length > 0} aria-controls={id} aria-label={nome} placeholder={placeholder} value={v} onFocus={() => { setApri(true); setScrive(false); }} onBlur={() => { setApri(false); setSu(-1); }} onKeyDown={tasti} onChange={(e) => { onChange(e.target.value); setScrive(true); setApri(true); }} />
            {apri && viste.length > 0 && <ul id={id} role="listbox" aria-label={titolo} onMouseDown={(e) => e.preventDefault()}><li role="presentation" className="is-titolo"><i className="ph ph-info" />{titolo}</li>{viste.map((x, i) => <li key={x} role="option" aria-selected={righe ? ora.includes(x) : i === su} onClick={() => prendi(x)}>{x}{righe && ora.includes(x) && <i className="ph-bold ph-check" />}</li>)}</ul>}
        </span>
    );
};
// poche strade diverse, una riga ciascuna. voci: [[valore, nome, che cosa vuol dire, voce del glossario]] · children: le impostazioni di quella scelta, sotto di lei
export const Strade = ({ nome, value, voci, onChange, disabled, children }) => <div className="un-strade" role="radiogroup" aria-label={nome}>{voci.map(([v, l, aiuto, info]) => <div key={v}><div className="un-strade-r"><button type="button" role="radio" aria-checked={value === v} disabled={disabled && value !== v} onClick={() => onChange(v)}><span><b>{l}</b>{aiuto && <small>{aiuto}</small>}</span></button>{info && <Info id={info} />}</div>{value === v && children && <div className="un-strade-d">{children}</div>}</div>)}</div>;

export const Foglio = ({ titolo, onClose, onIndietro, children, piede, largo }) => {
    const id = useId(), ref = useRef(null);
    useEffect(() => {
        const prima = document.activeElement;
        if (!ref.current.contains(prima)) ref.current.focus();
        const esc = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('keydown', esc); prima?.focus?.(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return createPortal(
        <div className="un-velo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="un-foglio" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref} style={{ width: largo ? 'min(940px, 100%)' : undefined }}>
                <header>{onIndietro && <Tondo icon="ph-arrow-left" nome="Indietro" onClick={onIndietro} />}<h2 id={id}>{titolo}</h2><Tondo icon="ph-x" nome="Chiudi" onClick={onClose} /></header>
                <div>{children}</div>
                {piede && <footer>{piede}</footer>}
            </div>
        </div>,
        document.body,
    );
};

// copia un testo (o una tabella: `html` si incolla in Word già formattato) e lo dice con la spunta
export const Copia = ({ testo, html, nome = 'Copia', parola, pieno }) => {
    const [esito, setEsito] = useState('');
    const vai = async () => {
        try {
            if (html) await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([testo], { type: 'text/plain' }) })]);
            else await navigator.clipboard.writeText(testo);
            setEsito('Copiato');
        } catch { setEsito('Non riuscito'); }
        setTimeout(() => setEsito(''), 1800);
    };
    return <Tondo icon={esito === 'Copiato' ? 'ph-check' : 'ph-copy'} nome={esito || nome} parola={parola && (esito || parola)} pieno={pieno} onClick={vai} />;
};

// quante righe stanno nell'altezza disponibile: gli elenchi si sfogliano invece di scorrere
export const useRighe = (altezza, min = 4) => {
    const ref = useRef(null), [n, setN] = useState(8);
    useLayoutEffect(() => {
        const misura = () => ref.current && setN(Math.max(min, Math.floor(ref.current.clientHeight / altezza)));
        misura();
        const ro = new ResizeObserver(misura);
        if (ref.current) ro.observe(ref.current);
        return () => ro.disconnect();
    }, [altezza, min]);
    return [ref, n];
};
// `centro` prende il posto del numero, dove il numero si può toccare
export const Pagine = ({ pagina, pagine, onPagina, testo, centro }) => (pagine > 1 ? <div className="un-pagine"><Tondo icon="ph-caret-left" nome="Pagina prima" disabled={pagina === 0} onClick={() => onPagina(pagina - 1)} />{centro || <span>{testo || `${pagina + 1} / ${pagine}`}</span>}<Tondo icon="ph-caret-right" nome="Pagina dopo" disabled={pagina >= pagine - 1} onClick={() => onPagina(pagina + 1)} /></div> : null);
// Una pagina: titolo (con il ritorno, se è una pagina interna), a destra pochi comandi
export const Pagina = ({ titolo, lato, onIndietro, comandi, children }) => <><header className="un-testa">{onIndietro && <Tondo icon="ph-arrow-left" nome="Indietro" onClick={onIndietro} />}<h1>{titolo}</h1>{lato && <span className="un-muto">{lato}</span>}<div className="un-azioni">{comandi}</div></header><div className="un-pag">{children}</div></>;
