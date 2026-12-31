import React, { useEffect, useMemo, useState } from 'react';
import { seguiProtocollo } from '../logic/campione';
import { eliminaSoggetto, mascherato } from '../logic/caso';
import { cambiata, cosaCambia, unisci } from '../logic/modifiche';
import { passi, percorso } from '../logic/percorso';
import { Analisi } from './Analisi';
import { Guscio } from './Guscio';
import { Partecipante } from './Partecipante';
import { Partecipanti } from './Partecipanti';
import { Protocollo } from './Protocollo';
import { Registro } from './Registro';
import { Foglio, Tasto } from './pezzi';
import { Risultati } from './Risultati';
import { useStoria } from './storia';

const PAGINE = { protocollo: Protocollo, raccolta: Partecipanti, analisi: Analisi, risultati: Risultati, registro: Registro };
// si riapre dove si era arrivati: nuovo → prima domanda, protocollo a metà → riepilogo, poi la raccolta
const inizio = (studio) => {
    const p = percorso(studio);
    if (!studio.soggetti.length && !studio.domanda && !studio.pico?.p) return ['protocollo', 'quesito'];
    return [(p.fasi.find((f) => !f.fatta) || p.fasi[2]).id, ''];
};

export const Studio = ({ app, studio, onCambia: scrivi, onElimina, onStudi }) => {
    const segui = (f) => (s) => seguiProtocollo(s, typeof f === 'function' ? f(s) : f); // la numerosità calcolata segue il protocollo
    // un passo del protocollo già impostato si modifica in prova: { base, pila: [studio], casella }. Vale solo con «Fatto»; uscendo in altro modo si chiede
    const [bozza, setBozza] = useState(null), [uscita, setUscita] = useState(null), [giro, setGiro] = useState(0);
    const qui = bozza ? bozza.pila[bozza.pila.length - 1] : studio, inProva = useMemo(() => !!bozza && cambiata(bozza.base, qui), [bozza, qui]);
    const { db, onUpdateDb } = app, storia = useStoria(studio, scrivi, bozza && { indietro: () => setBozza((b) => (b && b.pila.length > 1 ? { ...b, pila: b.pila.slice(0, -1), casella: null } : null)) }), onCambia = (f) => storia.cambia(segui(f));
    const visto = useMemo(() => mascherato(studio), [studio]); // con il doppio cieco i bracci sono coperti, tranne dove si definiscono
    const [dove, setDove] = useState(() => inizio(studio)); // [fase, schermata, che cosa aprire]
    const [persona, setPersona] = useState(null);
    const [fase, scheda, arg] = dove, p = percorso(studio), sogg = visto.soggetti.find((s) => s.id === persona);
    const passo = fase === 'protocollo' ? scheda : '', impostato = useMemo(() => !!passi(studio).find((x) => x.id === passo)?.fatto, [passo]); // eslint-disable-line react-hooks/exhaustive-deps
    const prova = (f) => {
        // con un motivo scritto (registro) è già confermata: va subito nello studio, e il resto resta in prova
        const g = segui(f), righe = (s) => (s.registro || []).length;
        if (righe(g(qui)) > righe(qui)) {
            onCambia(f);
            setBozza((b) => { if (!b) return b; const base = g(b.base); return { ...b, base, pila: b.pila.map((s) => ({ ...g(s), registro: base.registro })) }; });
            return;
        }
        const el = document.activeElement, casella = el?.matches?.('textarea, input:not([type=date])') ? el : null;
        setBozza((b) => { const ora = b ? b.pila[b.pila.length - 1] : studio, n = g(ora); if (n === ora) return b; const dietro = b ? (casella && casella === b.casella ? b.pila.slice(0, -1) : b.pila) : []; return { base: b ? b.base : studio, pila: [...dietro, n].slice(-20), casella }; });
    };
    const lascia = () => { setBozza(null); setUscita(null); setGiro((n) => n + 1); }, salva = () => { if (inProva) { const { base } = bozza; storia.cambia((s) => unisci(s, base, qui)); } setBozza(null); setUscita(null); };
    const esci = (fn) => { if (inProva) setUscita(() => fn); else { setBozza(null); fn(); } }, muovi = (f, s = '', x) => { setPersona(null); setDove([f, s, x]); };
    const vai = (f, s = '', x) => { if (passo && f === fase && s === scheda) return; esci(() => muovi(f, s, x)); };
    useEffect(() => { if (!inProva) return undefined; const ferma = (e) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', ferma); return () => window.removeEventListener('beforeunload', ferma); }, [inProva]);
    const guscio = { app: { ...app, onBack: () => esci(app.onBack) }, studio, storia, p, fase, onVai: vai, onStudi: () => esci(onStudi), inProva: inProva ? salva : null };

    if (sogg) return <Partecipante key={sogg.id} guscio={guscio} studio={visto} sogg={sogg} onStudio={onCambia} db={db} onUpdateDb={onUpdateDb} onElimina={() => { setPersona(null); onCambia((s) => eliminaSoggetto(s, sogg.id)); }} onVai={vai} onBack={() => vai('raccolta')} />;
    const Pagina = PAGINE[fase];
    return (
        <Guscio {...guscio}>
            <Pagina key={fase + (fase === 'protocollo' ? giro : scheda)} studio={fase === 'protocollo' ? qui : visto} vero={studio} arg={arg} db={db} scheda={scheda} onCambia={impostato ? prova : onCambia} onVai={vai} onApri={setPersona} onElimina={onElimina} {...(fase === 'protocollo' && { onFatto: (s) => { salva(); muovi('protocollo', s); }, onRipristina: inProva ? lascia : null })} />
            {uscita && inProva && (
                <Foglio titolo="Salvare le modifiche?" onClose={() => setUscita(null)} piede={<><Tasto piano icon={null} onClick={() => { const fn = uscita; lascia(); fn(); }}>Non salvare</Tasto><Tasto icon="ph-check" onClick={() => { const fn = uscita; salva(); fn(); }}>Salva</Tasto></>}>
                    <table className="un-tab is-fermo un-cambi"><thead><tr><th /><th>Prima</th><th>Dopo</th></tr></thead><tbody>{cosaCambia(bozza.base, qui, passo).map(([nome, a, b]) => <tr key={nome}><td>{nome}</td><td>{a}</td><td><b>{b}</b></td></tr>)}</tbody></table>
                </Foglio>
            )}
        </Guscio>
    );
};
