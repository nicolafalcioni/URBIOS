import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AiScreen, chiudi } from '../../../../ai/AiScreen';
import { AiWarning } from '../../../../ai/AiWarning';
import { AI, apriAi, copyText, leggiDove, suTelefono } from '../../../../ai/aiOpen';
import { FRASE_FILE, consegnaFile, eLunga } from '../../../../ai/richiestaFile';
import { newRequestId } from '../../../../ai/promptBuilder';
import { chiediModifiche, fuoriScelta, leggiModifiche, righeScelte, senzaCambi } from '../../../../ai/modificheDieta';
import { buildIndex } from '../../../../ai/foodMatcher';
import { FoodIcon } from '../ui/FoodIcon';
import { giornoBreve, mealKcal } from './guidedLogic';
import './modificheAi.css';

// «Modifica con l'AI»: una schermata sola. 1 tocchi nella dieta che cosa cambia (giorno, pasto, alimento) o lo scrivi, 2 copia e chiedi, 3 incolla;
// sotto si vede che cosa cambia e si può rifiutare un pasto prima di confermare. La dieta di adesso resta come versione.
const SPUNTI = ['Non mangia ', 'Il sabato anche ', 'Pranzo da portare al lavoro', 'Più varietà a cena', 'Cene più veloci', 'Spesa più economica'];
const bozze = new Map(); // uscendo per andare nell'AI e tornando si ritrova ciò che si era scritto (solo in memoria)
const Passo = ({ n, titolo, fatto, children }) => (
    <section className={`ma-passo ${fatto ? 'fatto' : ''}`}>
        <i aria-hidden="true">{fatto ? <span className="ph-bold ph-check"></span> : n}</i>
        <div><h3>{titolo}</h3>{children}</div>
    </section>
);

// I giorni in una riga sola, anche quando sono sette; il numero dice quante cose cambiano quel giorno. voci: { id, nome, n }
const Giorni = ({ voci, scelto, onScegli }) => (
    <div className="ma-giorni" role="tablist" aria-label="Giorno" style={{ gridTemplateColumns: `repeat(${voci.length}, minmax(0, 1fr))` }}>
        {voci.map((v) => <button key={v.id} type="button" role="tab" aria-selected={v.id === scelto} aria-label={v.nome + (v.n ? `, ${v.n} da cambiare` : '')} title={v.nome} onClick={() => onScegli(v.id)}><span>{voci.length > 3 ? giornoBreve(v.nome) : v.nome}</span>{v.n > 0 && <em>{v.n}</em>}</button>)}
    </div>
);
const uguale = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// una scelta «ovunque» vale anche per gli altri giorni: lì si vede già segnata
const vale = (s, m, i) => (i ? s.key === i.id || (s.ovunque && s.nome && uguale(s.nome, i.name)) : s.key === m.id || (s.ovunque && !s.nome && uguale(s.pasto, m.title)));

// La dieta com'è adesso, un giorno alla volta: si tocca un alimento, o il nome del pasto per cambiarlo tutto
const Anteprima = ({ days, scelte, onTocca }) => {
    const [di, setDi] = useState(days[0]?.id);
    const day = days.find((d) => d.id === di) || days[0];
    const quante = (d) => d.meals.reduce((n, m) => n + (scelte.some((s) => vale(s, m)) ? 1 : m.items.filter((i) => scelte.some((s) => vale(s, m, i))).length), 0);
    return (
        <div className="ma-dieta">
            {days.length > 1 && <Giorni voci={days.map((d) => ({ id: d.id, nome: d.title, n: quante(d) }))} scelto={day.id} onScegli={setDi} />}
            <div className="ma-pasti">
                {day.meals.filter((m) => m.items.length).map((m) => {
                    const tutto = scelte.some((s) => vale(s, m));
                    return (
                        <section key={m.id} className={tutto ? 'on' : ''}>
                            <header><h4>{m.title}</h4><small>{Math.round(mealKcal(m))} kcal</small><button type="button" aria-pressed={tutto} onClick={() => onTocca(day, m)}>{tutto ? 'Scelto' : 'Tutto il pasto'}</button></header>
                            <div>{m.items.map((i) => { const on = tutto || scelte.some((s) => vale(s, m, i)); return <button key={i.id} type="button" className="ma-cibo" aria-pressed={on} disabled={tutto} onClick={() => onTocca(day, m, i)}><FoodIcon name={i.name} /><span>{i.name}</span><small>{i.weight} g</small><i className={`ph-bold ${on ? 'ph-check' : ''}`} aria-hidden="true"></i></button>; })}</div>
                        </section>
                    );
                })}
            </div>
        </div>
    );
};

export const ModificheAi = ({ patient, calcData, targets, dietDays, foodDB, versione, chiave, onApplica, onClose }) => {
    const [richiesta, setRichiesta] = useState(() => bozze.get(chiave)?.richiesta || '');
    const [scelte, setScelte] = useState(() => bozze.get(chiave)?.scelte || []);
    const [rifiutati, setRifiutati] = useState([]); // 'giorno|pasto' dei cambi che non si vogliono
    const [visto, setVisto] = useState(''); // il giorno di cui si guardano le differenze
    const [info, setInfo] = useState(false);
    const [avviso, setAvviso] = useState(null); // cosa fare dopo che ha accettato di uscire da URBIOS
    const [accettato, setAccettato] = useState(false);
    const [data, setData] = useState(''); // il testo già copiato o consegnato
    const [negata, setNegata] = useState(false); // il browser non ha lasciato copiare: il testo si mostra
    const [incollata, setIncollata] = useState('');
    const [aMano, setAMano] = useState(false);
    const [pareggia, setPareggia] = useState(false);
    const [requestId] = useState(() => bozze.get(chiave)?.requestId || newRequestId());
    useEffect(() => { bozze.set(chiave, { richiesta, scelte, requestId }); }, [chiave, richiesta, scelte, requestId]);
    const tutte = useMemo(() => [...righeScelte(scelte), richiesta.trim()].filter(Boolean).join('\n'), [scelte, richiesta]);
    const campo = useRef(null);
    const telefono = suTelefono();
    const foodIndex = useMemo(() => buildIndex(foodDB), [foodDB]);
    const testo = useMemo(() => chiediModifiche({ patient, calc: calcData, targets, days: dietDays, richiesta: tutte, requestId }), [patient, calcData, targets, dietDays, tutte, requestId]);
    const r = useMemo(() => (incollata.trim() ? leggiModifiche(incollata, { patient, days: dietDays, foodIndex, requestId, targets, pareggia }) : null), [incollata, patient, dietDays, foodIndex, requestId, targets, pareggia]);
    const lunga = eLunga(testo), pronta = !!tutte, data_ = data === testo;
    const allergie = [].concat(patient.allergie || []).join(', ').trim().replace(/\.+$/, '');

    const inPiu = r?.ok && !richiesta.trim() ? fuoriScelta(r.cambi, scelte, dietDays) : [];
    const chiaveDi = (c) => `${c.giorno}|${c.pasto}`;
    // con molti giorni anche le differenze si guardano un giorno alla volta
    const giorniCambiati = r?.ok ? [...new Set(r.cambi.map((c) => c.giorno))] : [];
    const giornoVisto = giorniCambiati.includes(visto) ? visto : giorniCambiati[0];
    const finale = useMemo(() => (r?.ok ? senzaCambi(dietDays, r.days, rifiutati) : null), [r, dietDays, rifiutati]);
    const restano = r?.ok ? r.cambi.filter((c) => !rifiutati.includes(chiaveDi(c))).length : 0;
    // toccare di nuovo toglie; il pasto intero prende il posto dei suoi alimenti
    const tocca = (d, m, i) => setScelte((x) => {
        const key = (i || m).id;
        if (x.some((s) => vale(s, m, i))) return x.filter((s) => !vale(s, m, i));
        return [...(i ? x : x.filter((s) => s.mealId !== m.id)), { key, dayId: d.id, mealId: m.id, giorno: d.title, pasto: m.title, nome: i?.name || '', g: i?.weight, fai: 'cambia', con: '', ovunque: false }];
    });
    const cambiaScelta = (key, patch) => setScelte((x) => x.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    const ripetuto = (s) => (!s.nome ? dietDays.filter((d) => d.meals.some((m) => m.items.length && uguale(m.title, s.pasto))).length > 1 : dietDays.reduce((n, d) => n + d.meals.filter((m) => m.items.some((i) => uguale(i.name, s.nome))).length, 0) > 1);

    const consegna = async (ai) => {
        const copiato = await copyText(lunga ? FRASE_FILE : testo);
        const ok = lunga ? await consegnaFile(testo, telefono) : copiato;
        if (ok) setData(testo);
        setNegata(!ok && !lunga);
        if (ai && !(lunga && telefono)) apriAi(ai, telefono ? leggiDove() : 'sito');
    };
    // l'avviso su cosa esce da URBIOS si accetta una volta per ogni apertura di questa schermata
    const esci = (ai) => () => (accettato ? consegna(ai) : setAvviso({ ai }));
    const incolla = async () => {
        try { const t = await navigator.clipboard.readText(); if (t.trim()) return void setIncollata(t); } catch { /* il browser non lo permette: si incolla a mano */ }
        setAMano(true);
        setTimeout(() => campo.current?.focus(), 60);
    };
    const spunto = (s) => { setRichiesta((x) => (x.trim() ? `${x.trimEnd()}\n${s}` : s)); setTimeout(() => { const t = document.getElementById('ma-richiesta'); t?.focus(); t?.setSelectionRange(t.value.length, t.value.length); }, 0); };

    return (
        <>
            <AiScreen nome="Modifica con l’AI" punti={0} at={0} chiave="uno" verso="avanti" largo onClose={onClose} left={chiudi(onClose)}
                main={[restano ? `Crea la versione ${versione(finale)}` : 'Crea la nuova versione', () => { onApplica(finale, tutte); bozze.delete(chiave); }, !restano]}>
                <div className="ma">
                    <header><h2>Cosa cambia nella dieta?</h2><button type="button" className="dg-ghost" aria-label="Come funziona" aria-expanded={info} onClick={() => setInfo((x) => !x)}><i className="ph ph-info"></i></button></header>
                    {info && <p className="ma-info">Tocca nella dieta quello che vuoi cambiare, oppure scrivilo. URBIOS prepara un testo con la dieta di adesso, le allergie e le patologie, senza nome né contatti: tu lo incolli nell’AI che preferisci. L’AI risponde solo con i pasti da cambiare, il resto non si tocca. Vedi le differenze prima di confermare, e la dieta di adesso resta fra le versioni.</p>}
                    <div className="ma-due">
                    <Anteprima days={dietDays} scelte={scelte} onTocca={tocca} />
                    <div>
                    <Passo n={1} titolo="Tocca un alimento o scrivi" fatto={pronta}>
                        {scelte.length > 0 && (
                            <ul className="ma-scelte" aria-label="Cosa cambia">{scelte.map((s) => (
                                <li key={s.key}>
                                    <p><b>{s.nome || 'Tutto il pasto'}</b><small>{s.ovunque ? (s.nome ? 'ovunque' : `${s.pasto}, tutti i giorni`) : dietDays.length > 1 ? `${s.giorno}, ${s.pasto}` : s.pasto}</small><button type="button" className="dg-ghost" aria-label={`Non cambiare ${s.nome || s.pasto}`} onClick={() => setScelte((x) => x.filter((y) => y.key !== s.key))}><i className="ph ph-x"></i></button></p>
                                    <div>
                                        {s.nome && <span role="group" aria-label="Cosa fare">{[['cambia', 'Cambia'], ['togli', 'Togli']].map(([id, l]) => <button key={id} type="button" aria-pressed={s.fai === id} onClick={() => cambiaScelta(s.key, { fai: id })}>{l}</button>)}</span>}
                                        {s.fai === 'cambia' && <input className="fld" value={s.con} maxLength={200} aria-label={`Con cosa cambio ${s.nome || s.pasto}`} placeholder={s.nome ? 'con cosa? Vuoto: decide l’AI' : 'come lo vuoi? Vuoto: decide l’AI'} onChange={(e) => cambiaScelta(s.key, { con: e.target.value })} />}
                                    </div>
                                    {ripetuto(s) && <label><input type="checkbox" checked={s.ovunque} onChange={(e) => cambiaScelta(s.key, { ovunque: e.target.checked })} /> {s.nome ? 'Ovunque compaia nella dieta' : 'In tutti i giorni'}</label>}
                                </li>
                            ))}</ul>
                        )}
                        <textarea id="ma-richiesta" className="fld" rows={2} aria-label="Richieste di modifica" placeholder="Altre richieste, es. non mangia pesce" value={richiesta} onChange={(e) => setRichiesta(e.target.value)} />
                        <div className="ma-chips">{SPUNTI.map((s) => <button key={s} type="button" onClick={() => spunto(s)}>{s.trim()}{s.endsWith(' ') ? '…' : ''}</button>)}</div>
                    </Passo>
                    <Passo n={2} titolo="Chiedi" fatto={pronta && data_}>
                        <div className="ma-tasti">
                            <button type="button" className="is-main" disabled={!pronta} onClick={esci(null)}><i className={`ph ${data_ && pronta ? 'ph-check' : lunga ? 'ph-download-simple' : 'ph-copy'}`}></i>{lunga ? (telefono ? 'Manda il file' : 'Scarica il file') : data_ && pronta ? 'Copiata' : 'Copia la richiesta'}</button>
                            {AI.map((ai) => <button key={ai.nome} type="button" disabled={!pronta} title={`Copia la richiesta e apri ${ai.nome}`} onClick={esci(ai)}>{ai.nome}<i className="ph ph-arrow-up-right"></i></button>)}
                        </div>
                        {negata && <textarea className="fld" readOnly rows={4} aria-label="Richiesta da copiare" style={{ marginTop: 8 }} value={testo} onFocus={(e) => e.target.select()} />}
                    </Passo>
                    <Passo n={3} titolo="Incolla la risposta" fatto={!!r?.ok}>
                        {!aMano && !incollata ? (
                            <div className="ma-tasti"><button type="button" className="is-main" onClick={incolla}><i className="ph ph-clipboard-text"></i>Incolla</button></div>
                        ) : (
                            <div className="ma-campo"><textarea ref={campo} className="fld" rows={r?.ok ? 1 : 3} aria-label="Risposta dell’AI" placeholder="incolla qui" value={incollata} onChange={(e) => setIncollata(e.target.value)} />{incollata && <button type="button" className="dg-ghost" aria-label="Svuota" onClick={() => setIncollata('')}><i className="ph ph-x"></i></button>}</div>
                        )}
                        {r && !r.ok && <p className="ma-errore" role="alert">{r.fatal}</p>}
                    </Passo>
                    </div>
                    </div>
                    {r?.ok && (
                        <section className="ma-esito" aria-live="polite">
                            <header><h3>{r.cambi.length === 1 ? 'Cambia un pasto' : `Cambiano ${r.cambi.length} pasti${giorniCambiati.length > 1 ? ` in ${giorniCambiati.length} giorni` : ''}`}{rifiutati.length > 0 && restano !== r.cambi.length ? `, ne tieni ${restano}` : ''}</h3>
                                <label title="Ricalcola i grammi dei pasti cambiati"><input type="checkbox" checked={pareggia} onChange={(e) => setPareggia(e.target.checked)} /> Stesse calorie e macro di prima</label></header>
                            {allergie && <p className="ma-nota"><i className="ph ph-warning-circle"></i>In scheda: {allergie}. Controlla i nuovi alimenti.</p>}
                            {inPiu.length > 0 && <p className="ma-nota is-bad"><i className="ph ph-warning-circle"></i>L’AI ha toccato anche {inPiu.map((c) => `${c.giorno}, ${c.pasto}`).join('; ')}: non {inPiu.length === 1 ? 'era fra le tue scelte' : 'erano fra le tue scelte'}.</p>}
                            {r.note.map((x) => <p key={x} className="ma-nota"><i className="ph ph-info"></i>{x}</p>)}
                            {giorniCambiati.length > 1 && <Giorni voci={giorniCambiati.map((g) => ({ id: g, nome: g, n: r.cambi.filter((c) => c.giorno === g && !rifiutati.includes(chiaveDi(c))).length }))} scelto={giornoVisto} onScegli={setVisto} />}
                            <ul>
                                {r.cambi.filter((c) => c.giorno === giornoVisto).map((c) => (
                                    <li key={c.giorno + c.pasto} className={rifiutati.includes(chiaveDi(c)) ? 'no' : ''}>
                                        <div><label><input type="checkbox" checked={!rifiutati.includes(chiaveDi(c))} onChange={(e) => setRifiutati((x) => (e.target.checked ? x.filter((y) => y !== chiaveDi(c)) : [...x, chiaveDi(c)]))} /><b>{c.giorno}, {c.pasto}</b></label><small>{c.kcalDa > 0 && c.kcalDa !== c.kcalA ? `${c.kcalDa} → ` : ''}{c.kcalA} kcal</small></div>
                                        {c.tolti.map((x) => <p key={`t${x.name}`} className="via"><i className="ph ph-minus" aria-label="tolto"></i>{x.name}<em>{x.g} g</em></p>)}
                                        {c.messi.map((x) => <p key={`m${x.name}`} className="nuovo"><i className="ph ph-plus" aria-label="aggiunto"></i>{x.name}{x.stimato && <small>valori stimati dall’AI</small>}<em>{x.g} g</em></p>)}
                                        {c.grammi.map((x) => <p key={`g${x.name}`}><i className="ph ph-arrows-left-right" aria-label="cambia"></i>{x.name}<em>{x.da} → {x.a} g</em></p>)}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </AiScreen>
            {avviso && <AiWarning onClose={() => setAvviso(null)} onAccept={() => { setAccettato(true); setAvviso(null); consegna(avviso.ai); }} />}
        </>
    );
};
