import { Fragment, useEffect, useRef, useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, chiave, fraseSerie, note, numero } from './datiPaziente';
import { idNota, quanteNote } from './noteDelPiano';
import { Spunta } from './Spunta';
import { Fumetto, Linea, TITOLI, UsaCarico } from './Dettagli';
import { aTempo } from '../training/guided/caricoDalPaziente';

// Contenuto del pannello dell'allenamento: cosa ha scritto, i carichi usati, il peso. La dieta ha la sua schermata (diario/).

const Parte = ({ titolo, lato, children }) => (
    <section>
        <h4>{titolo}{lato && <small>{lato}</small>}</h4>
        {children}
    </section>
);

const QUANTE = 5;
const Scritti = ({ lista }) => {
    const { fuoco } = useDalPaziente();
    const [tutte, setTutte] = useState(false);
    // la nota chiesta da un segno si deve vedere anche se è tra quelle vecchie
    const aperte = tutte || lista.slice(QUANTE).some((n) => n.su && chiave(n.su) === fuoco?.k);
    return (
        <>
            {(aperte ? lista : lista.slice(0, QUANTE)).map((n, i) => (
                <Fumetto key={`${n.il}|${i}`} nota={n} acceso={!!n.su && chiave(n.su) === fuoco?.k} />
            ))}
            {lista.length > QUANTE && !aperte && <button type="button" className="dp-altro" onClick={() => setTutte(true)}>Altre {lista.length - QUANTE}</button>}
        </>
    );
};

const inOrdine = (gruppi) => gruppi.flatMap((g) => [...g.note, ...g.generali]).sort((a, b) => b.il - a.il);
const titoloScheda = (g) => (!g.scheda ? 'Scheda che non c’è più' : g.scheda.titolo ? `Scheda «${g.scheda.titolo}»` : `Scheda del ${breve(g.scheda.data)}`);

// Nella scheda che il paziente ha seguito ci sono le sue note; in una nuova il professionista spunta quelle che gli servono, poi restano solo quelle.
const Note = () => {
    const dp = useDalPaziente();
    const nuova = dp.modo === 'scegli' && dp.seguite.some(quanteNote);
    const [scelta, setScelta] = useState(nuova && !dp.scelte.size);
    const da = dp.seguite.filter(quanteNote), [k, setK] = useState(da[0]?.k), g = da.find((x) => x.k === k) || da[0];
    if (!nuova || !scelta) {
        const lista = inOrdine(dp.gruppi);
        return (
            <>
                {lista.length ? <Scritti lista={lista} /> : <p className="dp-vuoto">Nessuna nota su questa scheda.</p>}
                {nuova && <button type="button" className="dp-cambia" onClick={() => setScelta(true)}>Cambia le note scelte</button>}
            </>
        );
    }
    const qui = inOrdine([g]), tutte = qui.every((n) => dp.scelte.has(idNota(n)));
    return (
        <div className="dp-scelta">
            {da.length > 1 ? <select value={g.k} onChange={(e) => setK(e.target.value)} aria-label="Quale scheda">{da.map((x) => <option key={x.k} value={x.k}>{titoloScheda(x)}</option>)}</select> : <p>{titoloScheda(g)}</p>}
            <div className="dt-scegli"><p>Quali note vuoi avere in questa scheda?</p>{qui.length > 1 && <button type="button" onClick={() => dp.scegli(qui, !tutte)}>{tutte ? 'Nessuna' : 'Tutte'}</button>}</div>
            {qui.map((n) => <Spunta key={idNota(n)} nome={n.su || TITOLI[n.tipo] || 'Nota'} quando={[n.serie && `serie ${n.serie}`, breve(n.data)].filter(Boolean).join(' · ')} testo={n.testo} si={dp.scelte.has(idNota(n))} onCambia={(si) => dp.scegli([n], si)} />)}
            <button type="button" className="dp-tieni" disabled={!dp.scelte.size} onClick={() => setScelta(false)}>{dp.scelte.size ? `Tieni ${note(dp.scelte.size)}` : 'Spunta le note che ti servono'}</button>
        </div>
    );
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
