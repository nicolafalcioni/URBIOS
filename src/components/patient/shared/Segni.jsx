import { useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, chiave, segnoEsercizio } from './datiPaziente';
import { DettaglioEsercizio, Fumetti, UsaCarico } from './Dettagli';
import { aTempo } from '../training/guided/caricoDalPaziente';

// I segni accanto alle righe del piano. Compaiono solo se per quel nome il paziente ha mandato qualcosa.

const Riga = ({ v, testo, inline, apri, dettaglio, children }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="dp-segno no-print">
            <button type="button" className="dp-ultima" aria-expanded={inline ? open : undefined} title="Vedi cosa ha mandato il paziente" onClick={(e) => { e.stopPropagation(); if (inline) setOpen(!open); else apri(); }}>
                {v.note.length > 0 && <i className="ph ph-chat-circle-text dn-segno" aria-hidden="true"></i>}
                {testo}
            </button>
            {children}
            {inline && open && <div className="dp-dettaglio">{dettaglio}</div>}
        </div>
    );
};

// `bersaglio` (weekId + exId o nome): dove «Usa … kg» scrive. `inline`: il dettaglio si apre lì (dentro fogli e finestre)
export const SegnoEsercizio = ({ nome, serie, bersaglio, onUsa, inline = false }) => {
    const dp = useDalPaziente();
    const v = dp?.dati.esercizi.get(chiave(nome));
    if (!v) return null;
    const tempo = aTempo(serie);
    const id = bersaglio && `riga|${bersaglio.weekId}|${bersaglio.exId || chiave(nome)}|${bersaglio.dayIndex ?? ''}`;
    return (
        <Riga v={v} testo={segnoEsercizio(v, tempo)} inline={inline} apri={() => dp.apri(nome)} dettaglio={<DettaglioEsercizio v={v} tempo={tempo} />}>
            {(bersaglio || onUsa) && <UsaCarico v={v} id={id} bersaglio={bersaglio} onUsa={onUsa} serie={serie} />}
        </Riga>
    );
};

// le note del piano aperto; in uno nuovo quelle che il professionista ha scelto, sul pasto con lo stesso nome (noteDelPiano.js)
const noteDi = (dp, nome) => (dp?.notePasti || []).filter((n) => chiave(n.su) === chiave(nome));

// Le note accanto al pasto, con le parole del paziente. `riga`: una riga sola che si apre lì a tendina (tabelle); se no il fumetto intero (telefono)
export const NotaPasto = ({ nome, riga = false }) => {
    const dp = useDalPaziente();
    const [open, setOpen] = useState(false);
    const lista = noteDi(dp, nome);
    if (!lista.length) return null;
    if (!riga) return <div className="dn-qui no-print"><Fumetti lista={lista} titolo="Nota del paziente" /></div>;
    return (
        <>
            <button type="button" className="dn-riga no-print" aria-expanded={open} onClick={() => setOpen(!open)} title={open ? 'Chiudi' : 'Leggi per intero'} aria-label={`${lista.length > 1 ? `${lista.length} note` : 'Nota'} del paziente su ${nome}: ${lista[0].testo}`}>
                <i className="ph ph-chat-circle-text" aria-hidden="true"></i>
                <q>{open ? (lista.length > 1 ? `${lista.length} note del paziente` : 'Nota del paziente') : lista[0].testo}</q>
                <small>{lista.length > 1 && !open ? `altre ${lista.length - 1}` : open ? '' : breve(lista[0].data)}</small>
                <i className={`ph ph-caret-${open ? 'up' : 'down'}`} aria-hidden="true"></i>
            </button>
            {open && <dl className="dn-tutte no-print">{lista.map((n, i) => <div key={i}><dt>{breve(n.data)}</dt><dd>{n.testo}</dd></div>)}</dl>}
        </>
    );
};
// c'è una nota su questo pasto? (per non lasciare una riga vuota)
export const useHaNota = () => {
    const dp = useDalPaziente();
    return (nome) => noteDi(dp, nome).length > 0;
};

// solo il segno, dove non c'è posto per altro (i pasti a linguette del telefono)
export const PuntoPasto = ({ nome }) => {
    const dp = useDalPaziente();
    return noteDi(dp, nome).length ? <i className="ph ph-chat-circle-text dn-segno" role="img" aria-label="Nota del paziente"></i> : null;
};

// solo testo, per le righe che sono già un tasto (elenco sul telefono)
export const TestoEsercizio = ({ nome, serie }) => {
    const dp = useDalPaziente();
    const v = dp?.dati.esercizi.get(chiave(nome));
    if (!v) return null;
    return (
        <span className="dp-testo">
            {v.note.length > 0 && <i className="ph ph-chat-circle-text dn-segno" aria-hidden="true"></i>}
            {segnoEsercizio(v, aTempo(serie))}
        </span>
    );
};
