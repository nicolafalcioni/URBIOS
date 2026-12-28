// «Storico» della Spesa: le spese fatte, gli scontrini e le statistiche. I conti stanno in spese.js; tutto esce dai prezzi scritti dal paziente
import React, { useState } from 'react';
import { Icon } from './bits.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { fmtLong } from './logic.js';
import { colonne, confronto, conviene, eur, prodotti, qty, riassunto, spese } from './spese.js';

const cose = (n) => (n === 1 ? '1 cosa' : n + ' cose');
const corta = (at) => new Date(at).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const alPezzo = (v, kg) => eur(v) + (kg ? '/kg' : '');
const riga = (a, b, c) => <div key={a}><dt>{a}{c && <small>{c}</small>}</dt><dd>{b}</dd></div>;

const Periodo = ({ gg, setGg }) => <div className="ct-per" role="group" aria-label="Periodo">{[[7, '7 giorni'], [30, '30 giorni'], [365, 'Un anno']].map(([n, t]) => <button key={n} type="button" aria-pressed={n === gg} onClick={() => setGg(n)}>{t}</button>)}</div>;

// quanto si è speso, e sotto una riga per spesa: si apre per vedere cosa c'era, si corregge, e ognuna ha il suo scontrino
export const Storico = ({ buys, gg, setGg, su, setSu, onDel, onModifica, onScontrino, onStatistiche }) => {
    const l = spese(buys), [sure, setSure] = useState(null), r = riassunto(buys, gg), prezzi = buys.some((b) => b.price > 0);
    return (
        <div className="ps-corre">
            {prezzi ? <section className="ct"><Periodo gg={gg} setGg={setGg} /><p className="ct-tot" aria-live="polite"><b>{eur(r.speso)}</b></p>
                <button type="button" className="ct-vai" onClick={onStatistiche}><Icon name="chart" size={20} />Statistiche e confronti<Icon name="chev" size={18} /></button></section>
                : <p className="ct-nota">{buys.length > 0 ? 'Scansiona i prodotti e scrivi il prezzo: qui vedrai quanto spendi e dove conviene.' : 'Quando spunti qualcosa, lo ritrovi qui.'}</p>}
            {l.map((s) => (
                <section key={s.id} className="sp-giorno">
                    <header>
                        <button type="button" aria-expanded={su === s.id} onClick={() => setSu(su === s.id ? null : s.id)}><b>{fmtLong(s.d)}</b><small>{[s.negozio, cose(s.l.length), s.speso > 0 && eur(s.speso)].filter(Boolean).join(' · ')}</small></button>
                        <button type="button" className="sp-sc" aria-label={`Scontrino di ${fmtLong(s.d)}${s.negozio ? ', ' + s.negozio : ''}`} onClick={() => onScontrino(s.id)}>Scontrino</button>
                    </header>
                    {su === s.id && <ul className="ps-messi">{s.l.map((b) => (
                        <li key={b.id}><span><b>{b.name}</b><small>{[qty(b.g), b.price ? eur(b.price) : ''].filter(Boolean).join(' · ')}</small></span>
                            {sure === b.id ? <><button type="button" onClick={() => setSure(null)}>Annulla</button><button type="button" className="is-si" onClick={() => { setSure(null); onDel(b.id); }}>Elimina</button></>
                                : <><button type="button" className="is-penna" aria-label={'Modifica ' + b.name} onClick={() => onModifica(b)}><Icon name="note" size={20} /></button><button type="button" aria-label={'Togli ' + b.name} onClick={() => setSure(b.id)}>Togli</button></>}</li>))}</ul>}
                </section>))}
        </div>
    );
};

// Le colonne della spesa: si tocca una colonna e si legge quanto. Parte da quella più recente con qualcosa dentro
const Grafico = ({ buys, gg }) => {
    const c = colonne(buys, gg), max = Math.max(...c.map((x) => x.speso), 1), [scelta, setScelta] = useState(null), qui = scelta ?? Math.max(0, c.findLastIndex((x) => x.speso > 0));
    const nome = (x) => (gg === 365 ? new Date(x.da).toLocaleDateString('it-IT', { month: 'long' }) : gg === 7 ? new Date(x.da).toLocaleDateString('it-IT', { weekday: 'long' }) : corta(x.da) + ' – ' + corta(x.a));
    const sotto = (x) => (gg === 365 ? new Date(x.da).toLocaleDateString('it-IT', { month: 'narrow' }) : gg === 7 ? new Date(x.da).toLocaleDateString('it-IT', { weekday: 'narrow' }) : corta(x.da));
    return (
        <figure className="ct-graf">
            <figcaption aria-live="polite"><b>{eur(c[qui].speso)}</b> {nome(c[qui])}</figcaption>
            <div>{c.map((x, i) => <button key={x.da} type="button" aria-pressed={i === qui} aria-label={`${nome(x)}: ${eur(x.speso)}`} onClick={() => setScelta(i)}><i style={{ height: `${x.speso / max * 100}%` }} /><small>{sotto(x)}</small></button>)}</div>
        </figure>
    );
};

// due negozi fianco a fianco, sulle stesse cose
const Confronto = ({ buys, negozi }) => {
    const [due, setDue] = useState(null), [a, b] = due || negozi, r = confronto(buys, a, b), meglio = (x, y) => (x < y ? 'is-meno' : undefined);
    const tocca = (n) => { if (n !== a && n !== b) setDue([b, n]); };
    return (<>
        <h3>Due negozi a confronto</h3>
        {negozi.length > 2 && <div className="ct-per is-neg" role="group" aria-label="Scegli due negozi">{negozi.map((n) => <button key={n} type="button" aria-pressed={n === a || n === b} onClick={() => tocca(n)}>{n}</button>)}</div>}
        {r.righe.length === 0 ? <p className="ct-nota">Non c’è ancora niente che hai preso in tutti e due.</p> : <table className="ct-tab">
            <thead><tr><td /><th scope="col">{a}</th><th scope="col">{b}</th></tr></thead>
            <tbody>{r.righe.map((x) => <tr key={x.k}><th scope="row">{x.nome}{x.kg && <small>al chilo</small>}</th><td><span className={meglio(x.a, x.b)}>{eur(x.a)}</span></td><td><span className={meglio(x.b, x.a)}>{eur(x.b)}</span></td></tr>)}</tbody>
        </table>}
    </>);
};

// quanto è cambiato il prezzo dall'ultima volta nello stesso negozio
const Prezzi = ({ buys }) => {
    const l = prodotti(buys), [su, setSu] = useState(null), [tutti, setTutti] = useState(false);
    return (<>
        <h3>I prezzi, cosa per cosa</h3>
        <ul className="ct-prezzi">{(tutti ? l : l.slice(0, 5)).map((p) => {
            const [ora, ...altre] = p.l, vecchio = altre.find((x) => x.store.toLowerCase() === ora.store.toLowerCase()), d = vecchio ? Math.round((ora.v / vecchio.v - 1) * 100) : 0, min = Math.min(...p.l.map((x) => x.v));
            return (
                <li key={p.k}>
                    <button type="button" aria-expanded={su === p.k} onClick={() => setSu(su === p.k ? null : p.k)}><span><b>{p.nome}</b><small>{d ? `${Math.abs(d)}% ${d > 0 ? 'in più' : 'in meno'} dell’ultima volta` : p.l.length === 1 ? 'preso una volta' : `preso ${p.l.length} volte`}</small></span><b>{alPezzo(ora.v, p.kg)}</b></button>
                    {su === p.k && <dl>{p.l.map((x) => <div key={x.id}><dt>{corta(x.at)}{x.store && ' · ' + x.store}{x.v === min && p.l.length > 1 && <small>il più basso</small>}</dt><dd>{alPezzo(x.v, p.kg)}</dd></div>)}</dl>}
                </li>);
        })}</ul>
        {l.length > 5 && !tutti && <button type="button" className="sp-link" onClick={() => setTutti(true)}>Tutti i {l.length} prodotti</button>}
    </>);
};

export const Statistiche = ({ buys, gg, setGg }) => {
    const r = riassunto(buys, gg), dove = [['La tua alimentazione', conviene(buys, true)], ['Il resto della casa', conviene(buys, false)]].filter((x) => x[1]), negozi = riassunto(buys, 365).negozi.map((x) => x.n), pct = (x) => Math.round(x / (r.speso || 1) * 100);
    return (
        <div className="ps-corre ct">
            <Periodo gg={gg} setGg={setGg} />
            <p className="ct-tot" aria-live="polite"><b>{eur(r.speso)}</b>{r.diff !== null && <small>{r.diff === 0 ? 'Quanto ' : `${Math.abs(r.diff)}% ${r.diff > 0 ? 'in più' : 'in meno'} rispetto a`}{gg === 365 ? (r.diff ? 'll’anno prima' : 'l’anno prima') : `${r.diff ? 'i ' : 'nei '}${gg} giorni prima`}</small>}</p>
            <Grafico key={gg} buys={buys} gg={gg} />
            <dl>{riga('La tua alimentazione', eur(r.dieta), r.speso > 0 && pct(r.dieta) + '%')}{riga('Il resto della casa', eur(r.resto), r.speso > 0 && 100 - pct(r.dieta) + '%')}{riga('Spese fatte', r.volte)}{riga('In media, ogni volta', eur(r.media))}</dl>
            <h3>Dove conviene</h3>
            {dove.length > 0 ? <dl>{dove.map(([t, x]) => riga(t, x.negozio, `${x.meno}% in meno, su ${x.su} prodotti`))}</dl> : <p className="ct-nota">Per dirtelo mi servono almeno due prodotti presi in due negozi diversi.</p>}
            {negozi.length > 1 && <Confronto buys={buys} negozi={negozi} />}
            {r.negozi.length > 0 && <><h3>Quanto spendi e dove</h3><dl>{r.negozi.map((x) => riga(x.n, eur(x.speso)))}</dl></>}
            <Prezzi buys={buys} />
            <p className="ct-nota">Mi baso sui prezzi che scrivi tu, per i confronti su quelli degli ultimi sei mesi. Più ne metti, più sono preciso.</p>
        </div>
    );
};

// Lo scontrino di URBIOS: non serve a niente, però è bello. Le righe del codice in fondo escono dalla data
export const Scontrino = ({ buys, id }) => {
    const tutte = spese(buys), i = tutte.findIndex((x) => x.id === id); if (i < 0) return null;
    const { d, negozio, l, speso } = tutte[i], barre = [...d.replace(/-/g, '').repeat(4)].map((c, k) => ({ w: 1 + ((+c + k) % 4), s: 1 + ((+c * 3 + k) % 3) }));
    return (
        <div className="ps-corre sn"><div className="sn-bocca" /><div className="sn-esce"><div className="sn-scende"><div className="sn-ombra"><article className="sn-carta">
            <UrbiosLogo size={44} /><h3>URBIOS</h3>
            <p>{fmtLong(d)} {d.slice(0, 4)}{negozio && <><br />{negozio}</>}</p>
            <dl>{[...l].reverse().map((b) => <div key={b.id}><dt>{b.name}</dt><dd>{b.price ? eur(b.price) : qty(b.g) || '1'}</dd></div>)}</dl>
            <dl>{riga('Nel carrello', cose(l.length))}{speso > 0 && <div className="is-tot"><dt>Speso</dt><dd>{eur(speso)}</dd></div>}</dl>
            <dl>{riga('Spesa n.', String(tutte.length - i).padStart(4, '0'))}{riga('Alla cassa', 'URBIOS')}{riga('Fila', 'nessuna')}</dl>
            <div className="sn-barre" aria-hidden="true">{barre.map((b, k) => <i key={k} style={{ width: b.w, marginRight: b.s }} />)}</div>
            <p>Non serve a niente.<br />Però è bello ;-P</p>
        </article></div></div></div></div>
    );
};
