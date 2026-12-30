import { useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, caricoUltimo, chiave, fraseSerie, numero } from './datiPaziente';

// Pezzi del dettaglio di un esercizio o di un pasto: uguali nel pannello e accanto alle righe.

const SEGNI = { pasto: 'ph-fork-knife', esercizio: 'ph-barbell', generale: 'ph-note-pencil', messaggio: 'ph-chat-circle-text' };
const TITOLI = { generale: 'Nota', messaggio: 'Messaggio' };

// Una nota del paziente come in una chat: di cosa parla e quando, poi le sue parole.
export const Fumetto = ({ nota: n, titolo: scritto, acceso = false, senzaData = false }) => {
    const titolo = scritto || n.su || TITOLI[n.tipo] || 'Nota';
    return (
        <div className={`dn-nota ${acceso ? 'acceso' : ''}`} data-k={n.su ? chiave(n.su) : undefined}>
            <p>
                <i className={`ph ${SEGNI[n.tipo] || SEGNI.generale}`} aria-hidden="true"></i>
                <b>{titolo}</b>
                <small>{[n.serie && `serie ${n.serie}`, !senzaData && breve(n.data)].filter(Boolean).join(' · ')}</small>
            </p>
            <blockquote>{n.testo}</blockquote>
        </div>
    );
};

export const Fumetti = ({ lista, titolo, quante = 2 }) => {
    const [tutte, setTutte] = useState(false);
    return (
        <>
            {(tutte ? lista : lista.slice(0, quante)).map((n, i) => <Fumetto key={`${n.il}|${i}`} nota={n} titolo={titolo} />)}
            {lista.length > quante && !tutte && <button type="button" className="dp-altro" onClick={() => setTutte(true)}>Altre {lista.length - quante}</button>}
        </>
    );
};

// Kg nel tempo (carico o peso): la linea, il primo valore e l'ultimo. `dati` = [{ data, kg }] dal più vecchio
export const Linea = ({ dati, grande = false }) => {
    const [W, H, B] = grande ? [280, 64, 6] : [92, 30, 4];
    const kg = dati.map((d) => d.kg), min = Math.min(...kg), max = Math.max(...kg);
    const t = dati.map((d) => Date.parse(d.data)), durata = t[t.length - 1] - t[0];
    const punti = dati.map((d, i) => [B + (durata ? (t[i] - t[0]) / durata : 1) * (W - 2 * B), B + (max === min ? 0.5 : (max - d.kg) / (max - min)) * (H - 2 * B)]);
    const [primo, ultimo] = [dati[0], dati[dati.length - 1]];
    const delta = Math.round((ultimo.kg - primo.kg) * 10) / 10;
    return (
        <figure className={`dn-linea ${grande ? 'grande' : ''}`}>
            {dati.length > 1 && (
                <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Da ${numero(primo.kg)} a ${numero(ultimo.kg)} kg`}>
                    <polyline points={punti.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' ')} />
                    {punti.map(([x, y], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={i === punti.length - 1 ? 3.5 : 2} />)}
                </svg>
            )}
            <figcaption>
                {grande && dati.length > 1 && <span>{numero(primo.kg)} kg<small>{breve(primo.data)}</small></span>}
                {grande && delta !== 0 && <em>{delta > 0 ? '+' : ''}{numero(delta)} kg</em>}
                <span><b>{numero(ultimo.kg)} kg</b>{grande && <small>{breve(ultimo.data)}</small>}</span>
            </figcaption>
        </figure>
    );
};

export const DettaglioEsercizio = ({ v, tempo }) => (
    <>
        {v.ultimo && (
            <dl>
                <dt>Ultima volta, {breve(v.ultimo.data)}</dt>
                <dd>{fraseSerie(v.ultimo.serie, tempo)}{v.ultimo.rpe ? ` · RPE ${numero(v.ultimo.rpe)}` : ''}</dd>
                <dt>In tutto</dt>
                <dd>{v.volte === 1 ? '1 seduta' : `${v.volte} sedute`}{v.massimo ? ` · massimo ${numero(v.massimo)} kg` : ''}</dd>
            </dl>
        )}
        {v.note.length > 0 && <Fumetti lista={v.note} />}
    </>
);

const giaScritto = (serie, kg) => serie?.filter((s) => !s.tipo).every((s) => parseFloat(String(s.load ?? '').replace(',', '.')) === kg);

// Scrive i kg solo quando si tocca; poi si può annullare. `onUsa`: l'editor scrive da sé (e ha il suo annulla)
export const UsaCarico = ({ v, id, bersaglio, dove = '', onUsa, serie }) => {
    const dp = useDalPaziente();
    const kg = caricoUltimo(v);
    if (!dp || !kg) return null;
    if (onUsa)
        return giaScritto(serie, kg) ? null : (
            <button type="button" className="dp-usa" onClick={(e) => { e.stopPropagation(); onUsa(kg); }}>
                Usa {numero(kg)} kg{dove}
            </button>
        );
    if (!dp.carico) return null;
    const messo = dp.carico.messo(id);
    if (messo)
        return (
            <span className="dp-messo" role="status">
                <i className="ph ph-check" aria-hidden="true"></i> {numero(messo.kg)} kg inseriti
                <button type="button" onClick={(e) => { e.stopPropagation(); dp.carico.annulla(id); }}>Annulla</button>
            </span>
        );
    if (!dp.carico.serve(bersaglio, kg)) return null;
    return (
        <button type="button" className="dp-usa" onClick={(e) => { e.stopPropagation(); dp.carico.metti(id, bersaglio, kg); }}>
            Usa {numero(kg)} kg{dove}
        </button>
    );
};
