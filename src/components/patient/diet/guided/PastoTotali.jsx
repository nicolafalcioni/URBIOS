import React, { useLayoutEffect, useRef } from 'react';
import { TOLLERANZA } from '../logic/macroPasto';
import './pasto.css';

// I pezzi di un pasto: quanto manca all'obiettivo e i totali che si possono scrivere. Li usano la tabella, il riepilogo del giorno e il telefono.
// Il colore dice una cosa sola, come in «Analisi dei nutrienti»: giallo = manca ancora, verde = raggiunto, rosso = oltre. TINTA riempie i grafici, COLORE scrive.

export const TOTALI = [['kcal', 'Calorie', 'kcal'], ['c', 'Carboidrati', 'Carbo'], ['p', 'Proteine', 'Proteine'], ['f', 'Grassi', 'Grassi']];

export const stato = (valore, atteso) => (!(atteso > 0) ? '' : valore > atteso * (1 + TOLLERANZA) ? 'oltre' : valore >= atteso * (1 - TOLLERANZA) ? 'ok' : 'sotto');
export const TINTA = { oltre: '#C2413A', ok: '#1F8A5B', sotto: '#FFE14A', '': '#FFE14A' };
export const COLORE = { oltre: '#C2413A', ok: '#1F8A5B', sotto: 'var(--ink)', '': 'var(--ink)' };
export const quantoManca = (valore, atteso, unita = 'kcal') => {
    const s = stato(valore, atteso), d = Math.round(Math.abs(atteso - valore));
    const u = unita && ` ${unita}`;
    return { oltre: `${d}${u} in più`, ok: 'Raggiunto', sotto: `${d === 1 ? 'Manca' : 'Mancano'} ${d}${u}`, '': '' }[s];
};

// Quanto dell'obiettivo è già coperto: il giro intero è il 100%
export const Anello = ({ valore, atteso, size = 64, stroke = 8, children }) => {
    const r = (size - stroke) / 2, giro = 2 * Math.PI * r, parte = atteso > 0 ? Math.min(1, valore / atteso) : valore > 0 ? 1 : 0;
    return (
        <div className="pt-anello" style={{ width: size, height: size }} aria-hidden="true">
            <svg width={size} height={size}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(18,19,23,.1)" strokeWidth={stroke} />
                {parte > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={TINTA[stato(valore, atteso)]} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${parte * giro} ${giro}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
            </svg>
            <span>{children || <b>{atteso > 0 ? `${Math.round((valore / atteso) * 100)}%` : Math.round(valore)}</b>}</span>
        </div>
    );
};

export const Barra = ({ valore, atteso }) => <span className="pt-barra" aria-hidden="true"><i style={{ width: `${atteso > 0 ? Math.min(100, (valore / atteso) * 100) : 0}%`, background: TINTA[stato(valore, atteso)] }}></i></span>;

// Totale meno obiettivo, col segno; la spunta se è raggiunto
export const Differenza = ({ valore, atteso, unita }) => {
    const s = stato(valore, atteso), d = Math.round(valore) - Math.round(atteso);
    return <small style={{ color: COLORE[s] }} title={quantoManca(valore, atteso, '')}>{s === 'ok' ? <i className="ph ph-check" aria-label="raggiunto"></i> : s && <>{d > 0 ? `+${d}` : d}{unita}</>}</small>;
};

// Il numero si scrive: uscendo dalla casella (o con Invio) si ricalcola il resto. Se cambia mentre ci si è dentro (Tab da un'altra casella) il cursore resta lì.
export const Casella = ({ testo, leggi, ...p }) => {
    const rif = useRef(null);
    useLayoutEffect(() => { const e = rif.current; e.value = testo; if (document.activeElement === e) e.select(); }, [testo]);
    return (
        <input ref={rif} inputMode="decimal" defaultValue={testo} {...p}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = testo; e.target.blur(); } }}
            onBlur={(e) => { const t = e.target.value.trim(); e.target.value = testo; if (t !== testo) leggi(t); }} />
    );
};
const numero = (t) => parseFloat(t.replace(',', '.'));
export const Campo = ({ valore, etichetta, cls = '', disabled, onScrivi }) => (
    <Casella testo={String(Math.round(valore))} className={cls} disabled={disabled} aria-label={etichetta} title="Scrivi il valore che vuoi: ricalcolo i grammi" leggi={(t) => numero(t) > 0 && onScrivi(numero(t))} />
);
export const CampoTotale = ({ valore, nome, pasto, disabled, onScrivi }) => <Campo cls="pt-campo" valore={valore} etichetta={`${nome} di ${pasto}`} disabled={disabled} onScrivi={onScrivi} />;
// un numero dell'obiettivo; lasciato vuoto torna a seguire il giorno. voce: 'quota' | 'kcal' | 'c' | 'pct.c' …
const NOMI_VOCI = { quota: 'Quota del giorno', kcal: 'Calorie obiettivo', c: 'Carboidrati obiettivo', p: 'Proteine obiettivo', f: 'Grassi obiettivo', 'pct.c': 'Carboidrati in %', 'pct.p': 'Proteine in %', 'pct.f': 'Grassi in %' };
export const CampoObiettivo = ({ meal, atteso, voce, onObiettivo }) => {
    const v = voce.startsWith('pct.') ? atteso.pct[voce.slice(4)] : atteso[voce], quota = voce === 'quota' || voce === 'kcal';
    return (
        <span className={`mp-cella pt-ob ${voce.startsWith('pct.') || voce === 'quota' ? 'is-pct' : ''} ${String(v).length > 2 ? 'is-lungo' : ''}`}>
            <Casella testo={String(v).replace('.', ',')} aria-label={`${NOMI_VOCI[voce]} di ${meal.title}`} title={quota ? 'La stessa quota degli Obiettivi: scrivila qui o là, le altre si adattano' : 'Scrivi l’obiettivo: il resto si ricalcola. Vuoto segue il giorno'}
                leggi={(t) => (t === '' ? !quota && atteso.suoiMacro && onObiettivo(meal, 'macro', null) : numero(t) >= 0 && numero(t) !== v && onObiettivo(meal, voce, numero(t)))} />
            <i className={`mp-u ${voce === 'kcal' ? 'is-kcal' : voce.length === 1 ? '' : 'is-pc'}`}>{voce === 'kcal' ? 'kcal' : voce.length === 1 ? 'g' : '%'}</i>
        </span>
    );
};
export const TornaAlGiorno = ({ meal, atteso, onObiettivo }) => (atteso.suoiMacro ? (
    <button type="button" className="mt-btn" onClick={() => onObiettivo(meal, 'macro', null)} aria-label={`Riporta ${meal.title} ai macro del giorno`} title="Torna ai macro del giorno"><i className="ph ph-arrow-counter-clockwise"></i></button>
) : null);

// telefono: i quattro totali in fila; sotto, nella stessa colonna, l'obiettivo e la sua % (tutto si scrive)
export const RigaTotali = ({ meal, tot, atteso, ha, onScrivi, onObiettivo, children }) => (
    <div className="pt-tel">
        {children}
        {TOTALI.map(([k, nome, corto]) => (
            <label key={k}><span>{corto}</span><CampoTotale valore={tot[k]} nome={nome} pasto={meal.title} disabled={!meal.items.length} onScrivi={(n) => onScrivi(meal, k, n)} />{atteso[k] > 0 && <Barra valore={tot[k]} atteso={atteso[k]} />}</label>
        ))}
        {ha && <>
            <b>Obiettivo</b>{TOTALI.map(([k]) => <CampoObiettivo key={k} meal={meal} atteso={atteso} voce={k} onObiettivo={onObiettivo} />)}
            <small>% pasto</small><span className="pt-torna"><TornaAlGiorno meal={meal} atteso={atteso} onObiettivo={onObiettivo} /></span>{['c', 'p', 'f'].map((k) => <CampoObiettivo key={k} meal={meal} atteso={atteso} voce={`pct.${k}`} onObiettivo={onObiettivo} />)}
        </>}
    </div>
);

// Com'è andato il calcolo, con il tasto per tornare indietro
export const EsitoTotali = ({ esito, onAnnulla }) => (
    <p className={`pt-esito ${esito.ok ? '' : 'is-bad'}`} role="status">
        <span>{esito.testo}</span>
        {esito.ovunque && <button type="button" onClick={esito.ovunque}><i className="ph ph-copy"></i> Usa in tutti i giorni</button>}
        {onAnnulla && <button type="button" onClick={onAnnulla}><i className="ph ph-arrow-counter-clockwise"></i> Annulla</button>}
    </p>
);
