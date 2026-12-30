import { Fragment, useEffect, useRef, useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, chiave, fraseSerie, numero } from './datiPaziente';
import { quanteNote } from './noteDelPiano';
import { Fumetto, Linea, UsaCarico } from './Dettagli';
import { aTempo } from '../training/guided/caricoDalPaziente';

// Contenuto del pannello dell'allenamento: cosa ha scritto, i carichi usati, il peso. La dieta ha la sua schermata (diario/).

const Parte = ({ titolo, lato, children }) => (
    <section>
        <h4>{titolo}{lato && <small>{lato}</small>}</h4>
        {children}
    </section>
);

const QUANTE = 5;
const Scritti = ({ lista, senzaData }) => {
    const { fuoco } = useDalPaziente();
    const [tutte, setTutte] = useState(false);
    // la nota chiesta da un segno si deve vedere anche se è tra quelle vecchie
    const aperte = tutte || lista.slice(QUANTE).some((n) => n.su && chiave(n.su) === fuoco?.k);
    return (
        <>
            {(aperte ? lista : lista.slice(0, QUANTE)).map((n, i) => (
                <Fumetto key={`${n.il}|${i}`} nota={n} senzaData={senzaData} acceso={!!n.su && chiave(n.su) === fuoco?.k} />
            ))}
            {lista.length > QUANTE && !aperte && <button type="button" className="dp-altro" onClick={() => setTutte(true)}>Altre {lista.length - QUANTE}</button>}
        </>
    );
};

const inOrdine = (gruppi) => gruppi.flatMap((g) => [...g.note, ...g.generali]).sort((a, b) => b.il - a.il);
const titoloScheda = (g) => (g.scheda.titolo ? `Scheda «${g.scheda.titolo}»` : `Scheda del ${breve(g.scheda.data)}`);

// Solo da leggere. Nella scheda che il paziente ha seguito ci sono le sue note; in una nuova tutte, sotto la scheda a cui si riferiscono. Senza scheda, per data.
const Note = () => {
    const { modo, gruppi } = useDalPaziente();
    if (!gruppi.some(quanteNote)) return <p className="dp-vuoto">{modo === 'leggi' ? 'Nessuna nota.' : 'Nessuna nota su questa scheda.'}</p>;
    if (modo === 'sue') return <Scritti lista={inOrdine(gruppi)} />;
    return gruppi.flatMap((g) => {
        const lista = inOrdine([g]);
        return g.scheda ? [<div className="dp-gruppo" key={g.k}><h5>{titoloScheda(g)}</h5><Scritti lista={lista} /></div>]
            : [...new Set(lista.map((n) => n.data))].map((d) => <div className="dp-gruppo" key={d}><h5>{breve(d)}</h5><Scritti lista={lista.filter((n) => n.data === d)} senzaData /></div>);
    });
};

const Esercizio = ({ k, nome, v, tempo, storia, acceso, children }) => (
    <li data-k={k} className={`dn-es ${acceso ? 'acceso' : ''}`}>
        <div>
            <b>{nome}</b>
            {v.ultimo && <small>{[breve(v.ultimo.data), ...fraseSerie(v.ultimo.serie, tempo).split(' · '), v.ultimo.rpe && `RPE ${numero(v.ultimo.rpe)}`].filter(Boolean).map((x, i, tutti) => <Fragment key={i}><span>{x}{i < tutti.length - 1 ? ' ·' : ''}</span> </Fragment>)}</small>}
            {children}
        </div>
        {storia.length > 0 && <Linea dati={storia} />}
    </li>
);

export const DalPazientePanel = () => {
    const dp = useDalPaziente();
    const { dati, nomi, weeks, fuoco } = dp;
    const ref = useRef(null);
    useEffect(() => {
        if (!fuoco) return undefined;
        const t = setTimeout(() => [...(ref.current?.querySelectorAll('[data-k]') || [])].find((x) => x.dataset.k === fuoco.k)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
        return () => clearTimeout(t);
    }, [fuoco]);

    // il carico dal pannello va nella prima settimana, in tutte le sedute che hanno quell'esercizio
    const prima = weeks?.[0];
    const nelPiano = new Map(nomi.filter(Boolean).map((n) => [chiave(n), n]));
    const fatti = [...dati.esercizi].filter(([, v]) => v.volte > 0);
    const serieDi = (k) => (weeks || []).flatMap((w) => w.days.flatMap((d) => d.exercises.filter((e) => chiave(e.name) === k).flatMap((e) => e.sets)));
    const esercizi = (lista, qui) => (
        <ul>
            {lista.map(([k, v]) => (
                <Esercizio key={k} k={k} nome={nelPiano.get(k) || v.nome} v={v} tempo={aTempo(serieDi(k))} storia={dati.carichi.get(k) || []} acceso={fuoco?.k === k}>
                    {qui && prima && <UsaCarico v={v} id={`lato|${prima.id}|${k}`} bersaglio={{ weekId: prima.id, nome: nelPiano.get(k) }} dove={weeks.length > 1 ? ' nella settimana 1' : ''} />}
                </Esercizio>
            ))}
        </ul>
    );
    const qui = [...nelPiano.keys()].filter((k) => fatti.some(([x]) => x === k)).map((k) => [k, dati.esercizi.get(k)]);
    const altri = fatti.filter(([k]) => !nelPiano.has(k));
    const pesi = [...dati.pesi].reverse();

    return (
        <div className="dp" ref={ref}>
            <header>
                <div>
                    <h3>Dal paziente</h3>
                    <p>ultimo invio {breve(dati.ultimo)}</p>
                </div>
                <button type="button" onClick={dp.chiudi} aria-label="Chiudi">
                    <i className="ph ph-x"></i>
                </button>
            </header>

            <Parte titolo="Ti ha scritto">
                <Note key={dp.pianoId} />
            </Parte>

            {qui.length > 0 && <Parte titolo="Carichi usati" lato="seduta per seduta">{esercizi(qui, true)}</Parte>}
            {altri.length > 0 && <Parte titolo="Altri esercizi">{esercizi(altri, false)}</Parte>}

            {pesi.length > 0 && <Parte titolo="Peso"><Linea dati={pesi} grande /></Parte>}
        </div>
    );
};
