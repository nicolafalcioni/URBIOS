import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Lst, Sheet, Step, useHold } from './bits.jsx';
import { Ruler } from './Ruler.jsx';
import { WeightTrend } from './Progress.jsx';
import { arr, mealKey, ymd, toolsOf, addProd, fmtDay, fmtKg, pastoSegnato, vociBase, vociPasto, kcalVoce, aggiunta, metti, bozza, togliPasto, grammiAlPosto, ritoccata, tolta, notaTolta, oraDi } from './logic.js';
import { Scorri } from './Scorri.jsx';
import { aChi } from './studio.js';
import { Scan } from './Tools.jsx';
import { lookupEan } from '../foodlookup.js';
import { findFoods, loadFoods, GENERIC, prodFoods } from './foods.js';
import { Cibo } from './Cibo.jsx';
import { NotaPiano, noteSu, noteAttive } from './NotaPiano.jsx';
import { microPer } from '../../connect/documents/micro.js';
import './pasti.css';

const misura = (x) => (x >= 100 ? Math.round(x) : x).toLocaleString('it-IT', { maximumSignificantDigits: x >= 100 ? 6 : 2 });
// La «i» di un alimento: macro e vitamine/minerali per quei grammi, con i valori mandati dal professionista.
export const Nutrienti = ({ cibo, onClose }) => {
    const l = microPer(cibo.mi, cibo.g);
    return (
        <Lst title={cibo.n} label={'Nutrienti di ' + cibo.n} onClose={onClose}>
            <p className="dt-per">In {cibo.g} g</p>
            {cibo.mm && <div className="dt-macro">{[['Proteine', cibo.mm.p], ['Carboidrati', cibo.mm.c], ['Grassi', cibo.mm.f]].map(([n, x]) => <div key={n}><b>{misura((x * cibo.g) / 100)} g</b><span>{n}</span></div>)}</div>}
            {['Vitamine', 'Minerali'].map((gr) => { const righe = l.filter((x) => x.gruppo === gr); return righe.length ? (
                <section key={gr} className="dt-micro"><h3>{gr}</h3>{righe.map((x) => <div key={x.nome}><span>{x.nome}</span><b>{misura(x.q)} {x.unita}</b></div>)}</section>
            ) : null; })}
            {!l.length && <p className="dt-per">Per questo alimento non ci sono vitamine e minerali.</p>}
        </Lst>
    );
};

// Scelta dell'alimento: prima le alternative del professionista, poi la ricerca nel prontuario. Con `instant` toccare un risultato lo
// sceglie subito (i grammi si correggono nella riga); senza, resta il passo grammi. `posto` = {kcal, g} di ciò che si toglie.
// La fotocamera (`scan`) la apre e la chiude chi tiene il foglio: la freccia «indietro» è una sola, la sua.
const FoodForm = ({ title, salva, onDone, posto, instant, prods, onProd, alts, scan, setScan }) => {
    const [q, setQ] = useState(''), [f, setF] = useState(null), [g, setG] = useState(100);
    const [all, setAll] = useState(null), [miss, setMiss] = useState(false);
    useEffect(() => {
        let on = true, t;
        // se l'elenco non si scarica restano i prodotti scansionati e le voci generiche, e si riprova
        const carica = () => loadFoods().then((l) => on && setAll([...prodFoods(prods), ...l])).catch(() => { if (!on) return; setAll(prodFoods(prods)); t = setTimeout(carica, 3000); });
        carica();
        return () => { on = false; clearTimeout(t); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const hits = f ? [] : findFoods(all, q), cerca = q.trim();
    const pick = (h) => { const x = posto ? grammiAlPosto(posto.kcal, h.k, posto.g) : { g: 100 }; if (instant) { onDone({ n: h.n, ...x, kcal: Math.round(h.k * x.g / 100), mm: h.mm }); return; } setF(h); setQ(''); setG(x.g); };
    // Codice a barre: il prodotto diventa un alimento (kcal e macro per 100 g) e si sceglie come gli altri
    const code = async (c) => {
        setScan('load'); const p = await lookupEan(c);
        setScan('');
        if (!p || p.kcal == null) { setMiss(true); return; }
        const i = p.info || {}, prod = { ean: c, n: p.name, br: p.brand || '', kcal: p.kcal, p: i.pro || 0, c: i.carb || 0, f: i.fat || 0 };
        if (onProd) onProd(prod);
        setMiss(false); pick({ n: prod.br ? prod.n + ' · ' + prod.br : prod.n, k: prod.kcal, f: true, mm: { p: prod.p, c: prod.c, f: prod.f }, prod: true });
    };
    if (scan === 'load') return <p className="pt-muted pt-sc2-l" role="status">Cerco il prodotto…</p>;
    if (scan) return <Scan onCode={code} />;
    if (f) return (
        <div className="ps-scelto">
            <p><b>{f.n}</b><button type="button" onClick={() => setF(null)}>Cambia</button></p>
            <Step value={g} onChange={setG} step={10} min={10} max={2000} unit="g" label="Grammi" />
            <button type="button" className="ps-cta" onClick={() => onDone({ n: f.n, g, kcal: Math.round(f.k * g / 100), mm: f.mm })}>{salva}</button>
        </div>
    );
    return (
        <div className="ps-cerca">
            {alts && alts.length > 0 && !cerca && <><p>Indicate dal professionista</p><ul className="ps-esiti">{alts.map((a, i) => <li key={i}><button type="button" onClick={() => onDone(a)}><Cibo n={a.n} /><b>{a.n}</b><em>{a.g} g</em></button></li>)}</ul></>}
            <div className="ps-campo">
                <input className="pt-input" placeholder={alts && alts.length ? 'Cerca altro' : 'Cerca alimento'} aria-label={title} value={q} maxLength={40} autoFocus={!(alts && alts.length)} onChange={(e) => { setQ(e.target.value); setMiss(false); }} />
                {q ? <button type="button" aria-label="Cancella la ricerca" onClick={() => setQ('')}><Icon name="close" size={20} /></button> : <button type="button" aria-label="Leggi il codice a barre" onClick={() => { setMiss(false); setScan('on'); }}><Icon name="barcode" size={22} /></button>}
            </div>
            {miss && <p role="status">Prodotto non trovato. Scrivi il nome.</p>}
            {!cerca && !miss && !(alts && alts.length) && <p>Scrivi il nome o inquadra il codice a barre</p>}
            {cerca && all && !hits.length && <p>Non lo trovo: scegli il più simile</p>}
            {cerca && all && <ul className="ps-esiti">{(hits.length ? hits : GENERIC).map((h) => <li key={h.n}><button type="button" onClick={() => pick(h)}><Cibo n={h.n} /><b>{h.n}</b></button></li>)}</ul>}
        </div>
    );
};

// I grammi di una riga. Da chiusi si leggono e basta, con la matita; toccandoli compaiono − e + ai lati e il numero resta fermo.
// Niente tastiera: tenendo premuto corrono.
const inGrammi = (x) => Math.max(0, Math.min(2000, Math.round(x)));
const PiuMeno = ({ v, onCambia }) => {
    const meno = useHold((k) => onCambia(inGrammi(v.g - 5 * k)), true), piu = useHold((k) => onCambia(inGrammi(v.g + 5 * k)), true);
    return <div className="ps-gr is-su" role="group" aria-label={'Grammi di ' + v.n}><button type="button" aria-label={'Meno ' + v.n} {...meno}><Icon name="minus" size={17} /></button><b aria-live="polite">{v.g} g</b><button type="button" autoFocus aria-label={'Più ' + v.n} {...piu}><Icon name="plus" size={17} /></button></div>;
};
const Grammi = ({ v, su, onApri, onCambia }) => (su ? <PiuMeno v={v} onCambia={onCambia} />
    : <button type="button" className="ps-gr" aria-label={`${v.n}, ${v.g} grammi. Cambia`} onClick={onApri}><i /><b>{v.g} g</b><i><Icon name="note" size={16} /></i></button>);

// Tolto un alimento del piano si chiede perché: il motivo è facoltativo e diventa una nota per il professionista.
const MOTIVI = ['Non mi piace', 'È troppo', 'Non ce l\'avevo', 'Mi dà fastidio'];
const Perche = ({ nome, chi, onTogli, onClose }) => {
    const [t, setT] = useState(''), dentro = useRef(null);
    useEffect(() => { dentro.current?.focus({ preventScroll: true }); }, []);
    return (
        <div className="ps-sopra ps-perche" role="dialog" aria-modal="true" aria-label={'Perché vuoi togliere ' + nome} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
            <div className="ps-velo" onClick={onClose} />
            <section ref={dentro} tabIndex={-1}>
                <h2>Perché lo vuoi togliere?</h2>
                <p>{nome}</p>
                <div className="ps-motivi">{MOTIVI.map((x) => <button key={x} type="button" aria-pressed={t === x} onClick={() => setT(t === x ? '' : x)}>{x}</button>)}</div>
                <textarea className="pt-input" rows={2} maxLength={200} aria-label="Il motivo" placeholder="Scrivi una nota" value={t} onChange={(e) => setT(e.target.value)} />
                <small>La nota arriva {aChi(chi)}</small>
                <div><button type="button" onClick={onClose}>Annulla</button><button type="button" className="is-si" onClick={() => onTogli(t)}>Togli</button></div>
            </section>
        </div>
    );
};

const inOre = (m) => (Number.isInteger(m) ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '');
const inMinuti = (t) => { const x = /^(\d\d):(\d\d)/.exec(t || ''); return x ? x[1] * 60 + +x[2] : null; };

// Il pasto aperto: una riga per alimento: la matita accende − e +, una riga alla volta. In basso «Conferma», che lo segna; se il pasto è cambiato chiede un secondo tocco.
// Chiudendo senza confermare i cambi restano pronti per quel pasto; se era già segnato, resta com'era.
export const MealSheet = ({ rt, docId, d, m, date, onSalvato, onClose }) => {
    const doc = rt.docs.get(docId), giorni = arr(doc && doc.body && doc.body.giorni), log = rt.log.get(), dt = date || ymd();
    // il pasto può essere già segnato sull'altro giorno di dieta: si apre quello
    const [posto] = useState(() => pastoSegnato(log, docId, giorni, d, m, dt) || { d, m, key: mealKey(docId, d, m, dt), rec: null });
    const { key, rec } = posto, meal = arr(giorni[posto.d] && giorni[posto.d].pasti)[posto.m], prods = toolsOf(log).prods;
    const [list, setList] = useState(() => (!rec ? vociPasto(log, key, meal) : arr(rec.list).length ? rec.list : vociBase(meal, toolsOf(log)).map((e, i) => ({ ...e, g: arr(rec.items)[i] ?? e.g }))));
    const [aperta, setAperta] = useState(null), [certo, setCerto] = useState(0), [passo, setPasso] = useState(null), [scan, setScan] = useState(''), [cibo, setCibo] = useState(null);   // passo: indice da sostituire | 'add' | 'nota'
    const [ora, setOra] = useState(() => inOre(rec ? oraDi(rec, dt) : null));   // vuota: alla conferma vale adesso
    const [sporca, setSporca] = useState(false), vivo = useRef(null), chiuso = useRef(false);
    const [via, setVia] = useState(null), motivi = useRef({});   // via: la riga di cui si chiede il perché; motivi: le note da scrivere quando il cambio viene tenuto
    vivo.current = sporca && !rec && !chiuso.current ? list : null;
    const tieni = () => { const l = vivo.current; vivo.current = null; if (l) rt.log.update((x) => { bozza(x, key, l); annota(x); }); };
    const annota = (l) => { const n = Object.values(motivi.current).filter(Boolean), ora = Date.now(); motivi.current = {}; if (n.length) toolsOf(l).notePiano.push(...n.map((x, k) => ({ id: 'n' + (ora + k), il: ora + k, ...x, piano: docId }))); };
    useEffect(() => {
        const via = () => { if (document.hidden && vivo.current) { tieni(); setSporca(false); } };   // app in secondo piano: potrebbe non tornare
        document.addEventListener('visibilitychange', via);
        return () => { document.removeEventListener('visibilitychange', via); tieni(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    if (!meal) return null;
    const cambia = (f) => { setSporca(true); setCerto(0); setList(f); };
    // Alternative scritte dal professionista per la voce `i`; dopo un cambio si può anche tornare all'alimento del piano.
    // Il confronto sul nome scarta un registro salvato prima che il piano cambiasse.
    const altsOf = (i) => {
        const e = list[i], v = arr(meal.voci)[i];
        if (!e || !v || (e.was || e.n) !== v.n) return [];
        return [...(e.was ? [{ n: v.n, g: v.g, kcal: v.kcal, mm: v.mm, orig: true }] : []), ...arr(meal.alternative).filter((a) => a.i === i && a.n !== e.n)];
    };
    const segna = async () => { chiuso.current = true; vivo.current = null; await rt.log.update((l) => { metti(l, key, list, inMinuti(ora) ?? undefined); annota(l); }); onClose(); if (onSalvato) onSalvato(); };
    // cambiato rispetto al piano (o a com'era segnato): il primo tocco chiede, il secondo conferma; un doppio tocco per sbaglio non vale
    const cambiato = rec ? sporca : ritoccata(list);
    const conferma = () => { if (rec && !sporca) onClose(); else if (cambiato && !certo) setCerto(Date.now()); else if (!certo || Date.now() - certo > 350) segna(); };
    const grammi = (i, g) => cambia((a) => a.map((y, j) => (j === i ? { ...y, g } : y)));
    // un'aggiunta sua sparisce e basta; un alimento del piano va a zero e si può rimettere
    const leva = (i) => { setAperta(null); if (aggiunta(list[i])) cambia((a) => a.filter((_, j) => j !== i)); else if (noteAttive(rt)) setVia(i); else grammi(i, 0); };
    const levaDavvero = (t) => { motivi.current[via] = notaTolta(meal.nome, list[via].n, t); grammi(via, 0); setVia(null); };
    const rimetti = (i) => { delete motivi.current[i]; grammi(i, list[i].b || list[i].p); };
    const togli = async () => { chiuso.current = true; vivo.current = null; await rt.log.update((l) => { togliPasto(l, key); }); onClose(); };
    const applica = (x) => {
        const e = { n: x.n, g: x.g, b: x.g, kcal: x.kcal, p: null, ...(x.mm ? { mm: x.mm } : {}), ...('i' in x ? { piano: true } : {}), ...(x.pari ? { pari: x.pari } : {}) };
        if (x.orig) cambia((a) => a.map((y, j) => (j === passo ? { n: x.n, kcal: x.kcal, b: x.g, g: x.g, p: x.g, ...(x.mm ? { mm: x.mm, piano: true } : {}) } : y)));
        else cambia((a) => (passo === 'add' ? [...a, e] : a.map((y, j) => (j === passo ? { ...e, p: y.p, was: y.was || y.n } : y))));
        setAperta(null); setPasso(null);
    };
    const kcal = list.reduce((t, e) => t + kcalVoce(e), 0), note = noteSu(log, 'pasto', meal.nome).length, su = typeof passo === 'number' ? list[passo] : null;
    const micro = (n) => { const x = arr(doc.body.micro).find((y) => y.n === n); return x && x.v; };
    return (<>
        <Sheet full cls="ps-foglio" title={scan ? 'Codice a barre' : passo === null ? meal.nome : passo === 'nota' ? 'Nota su ' + meal.nome : passo === 'add' ? 'Aggiungi' : 'Al posto di ' + su.n} onClose={onClose}
            onBack={scan ? () => setScan('') : passo === null ? undefined : () => setPasso(null)}>
            {passo === 'nota' ? <div className="ps-corre ps-nota"><NotaPiano rt={rt} tipo="pasto" su={meal.nome} piano={docId} aperta onFatto={() => setPasso(null)} /></div>
                : passo !== null ? <div className="ps-corre"><FoodForm key={passo} instant prods={prods} onProd={(pr) => rt.log.update((l) => { addProd(l, pr); })} posto={su ? { kcal: kcalVoce(su), g: su.g } : null} title={su ? 'Al posto di ' + su.n : 'Aggiungi un alimento'} alts={su ? altsOf(passo) : null} onDone={applica} scan={scan} setScan={setScan} /></div>
                    : <>
                        <p className="ps-sotto">{rec ? 'Fatto, ' : ''}{kcal} kcal <label className="ps-ora">alle <input type="time" value={ora || (!rec && dt === ymd() ? inOre(new Date().getHours() * 60 + new Date().getMinutes()) : '')} aria-label="A che ora hai mangiato" onChange={(e) => { setOra(e.target.value); if (rec) setSporca(true); }} /></label></p>
                        <ul className="ps-corre ps-voci">{list.map((v, i) => (
                            tolta(v) && aperta !== i ? <li key={i} className="ps-tolta"><span>{v.n}</span><button type="button" aria-label={'Rimetti ' + v.n} onClick={() => rimetti(i)}>Rimetti</button></li>
                            : <Scorri key={i} ferma={via === i} onVia={() => leva(i)}>
                                <Cibo n={v.n} />
                                <span><b>{v.n}</b>{v.was ? <small>al posto di {v.was}</small> : altsOf(i).map((a) => <small key={a.n}>oppure {a.n} {a.g}{'\u00a0'}g</small>)}{v.pari ? <small>a pari calorie sarebbero {v.pari}{'\u00a0'}g</small> : null}
                                    <span className="ps-fare">{aggiunta(v) ? null : <button type="button" aria-label={'Sostituisci ' + v.n} onClick={() => setPasso(i)}>Sostituisci</button>}<button type="button" aria-label={'Togli ' + v.n} onClick={() => leva(i)}>Togli</button></span></span>
                                {(v.mm || micro(v.n)) && <button type="button" className="ps-i" aria-label={'Nutrienti di ' + v.n} onClick={() => setCibo({ n: v.n, g: v.g, mm: v.mm, mi: micro(v.n) })}><Icon name="info" size={20} /></button>}
                                <Grammi v={v} su={aperta === i} onApri={() => setAperta(i)} onCambia={(x) => grammi(i, x)} />
                            </Scorri>
                        ))}</ul>
                        <div className="ps-piede">
                            {rec && <div><button type="button" onClick={togli}>Togli il segno</button></div>}
                            <div className="ps-fine">
                                <button type="button" className="ps-piu" aria-label="Aggiungi un alimento" onClick={() => setPasso('add')}><Icon name="plus" size={26} /></button>
                                {noteAttive(rt) && <button type="button" className="ps-notina" onClick={() => setPasso('nota')}>{note ? 'Note ' + note : 'Nota'}</button>}
                                <button type="button" className={'ps-cta' + (certo ? ' is-certo' : '')} onClick={conferma}>{certo ? 'Confermi?' : !rec ? 'Conferma' : sporca ? 'Salva' : 'Chiudi'}</button>
                            </div>
                        </div>
                    </>}
        </Sheet>
        {via !== null && createPortal(<Perche nome={list[via].n} chi={rt.scambio?.stato().studio} onTogli={levaDavvero} onClose={() => setVia(null)} />, document.body)}
        {cibo && createPortal(<div className="ps-sopra"><Nutrienti cibo={cibo} onClose={() => setCibo(null)} /></div>, document.body)}
    </>);
};

// Quello che si mangia in più: in cima le voci di oggi, da togliere; sotto quando e che cosa. Senza conti né commenti.
export const ExtraSheet = ({ rt, names, date, onClose }) => {
    const opts = [...arr(names).length ? names : ['Colazione', 'Pranzo', 'Cena'], 'Spuntino'].filter((x, i, a) => a.indexOf(x) === i).concat('Fuori pasto');
    const h = new Date().getHours(), re = h < 11 ? /colaz/i : h < 15 ? /pranz/i : h < 18 ? /spunt|merend/i : /cena/i, dt = date || ymd();
    const [when, setWhen] = useState(opts.find((x) => re.test(x)) || 'Fuori pasto'), [scan, setScan] = useState('');
    const messi = arr(rt.log.get().extras[dt]);
    const save = async (x) => { await rt.log.update((l) => { (l.extras[dt] = l.extras[dt] || []).push({ n: x.n, g: x.g, kcal: Math.min(5000, x.kcal), when, at: Date.now(), ...(x.mm ? { mm: x.mm } : {}) }); }); onClose(); };
    const togli = (i) => rt.log.update((l) => { l.extras[dt] = arr(l.extras[dt]).filter((_, j) => j !== i); });
    return (
        <Sheet full cls="ps-foglio" title={scan ? 'Codice a barre' : 'Fuori piano'} onClose={onClose} onBack={scan ? () => setScan('') : undefined}>
            <div className="ps-corre">
                {!scan && messi.length > 0 && <ul className="ps-messi" aria-label="Già aggiunti">{messi.map((x, i) => <li key={(x.at || 0) + '-' + i}><Cibo n={x.n} /><span><b>{x.n}</b><small>{[x.g ? x.g + ' g' : '', x.when || 'Fuori pasto'].filter(Boolean).join(', ')}</small></span><button type="button" aria-label={'Togli ' + x.n} onClick={() => togli(i)}>Togli</button></li>)}</ul>}
                {!scan && <div className="ps-quando" role="group" aria-label="Quando l'hai mangiato">{opts.map((o) => <button key={o} type="button" aria-pressed={o === when} onClick={() => setWhen(o)}>{o}</button>)}</div>}
                <FoodForm title="Che cosa hai mangiato" salva="Aggiungi" prods={toolsOf(rt.log.get()).prods} onProd={(pr) => rt.log.update((l) => { addProd(l, pr); })} onDone={save} scan={scan} setScan={setScan} />
            </div>
        </Sheet>
    );
};

export const WeightSheet = ({ rt, leggi, onClose }) => {
    const w = rt.log.get().weights, last = w.length ? w[w.length - 1] : null;
    const [kg, setKg] = useState(last ? last.kg : 70);
    const hm = useHold((k) => setKg((x) => Math.max(20, +(x - 0.1 * k).toFixed(1)))), hp = useHold((k) => setKg((x) => Math.min(300, +(x + 0.1 * k).toFixed(1))));
    const save = async () => { const date = ymd(); await rt.log.update((l) => { const i = l.weights.findIndex((x) => x.date === date); const r = { date, kg, at: Date.now() }; if (i >= 0) l.weights[i] = r; else l.weights.push(r); l.weights = l.weights.slice(-400); }); onClose(); };
    // con le bollicine il peso si segna solo dalla sua schermata: qui si guarda e basta
    if (leggi) return (
        <Sheet title="Andamento" label="Andamento del peso" onClose={onClose}>
            {w.length ? <>
                <div className="pg pt-wt-g"><WeightTrend weights={w} /></div>
                <div className="pt-wl">{w.slice(-10).reverse().map((x) => <div key={x.date}><span>{fmtDay(x.date)}</span><b>{fmtKg(x.kg)} kg</b></div>)}</div>
            </> : <p className="pt-muted">Ancora nessun peso segnato.</p>}
        </Sheet>
    );
    return (
        <Sheet title="Registra il peso" label="Peso" onClose={onClose}>
                <div className="pg pt-wt-g"><WeightTrend weights={w} bare /></div>
                <div className="pt-wt">
                    <button type="button" className="pt-round" aria-label="Meno" {...hm}><Icon name="minus" /></button>
                    <b>{String(kg.toFixed(1)).replace('.', ',')} <small>kg</small></b>
                    <button type="button" className="pt-round" aria-label="Più" {...hp}><Icon name="plus" /></button>
                </div>
                <Ruler value={kg} onChange={setKg} min={20} max={300} />
                <button type="button" className="pt-cta" onClick={save}>Salva</button>
        </Sheet>
    );
};
