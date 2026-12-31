import React, { useEffect, useRef, useState } from 'react';
import { ask } from '../../components/ui/ask';
import { moduliCarta, parti, senzaNumero } from '../logic/carta';
import { arruolamentoChiuso } from '../logic/caso';
import { codiceValido, derivateModulo, FORMATO_CODICE, derivati, dubbioCampo, inVisita, moduloDi, normCodice, nuovoSoggetto, scriviValore } from '../logic/studio';
import { fmt } from '../../research/logic/report';
import { useCorrezioni } from './correzioni';
import { Box, Campo, Casella, Info, Pagina, Prove, Scegli, Tasto, Tondo } from './pezzi';

const pieno = (x) => String(x ?? '').trim() !== '';
// le risposte del foglio con il loro numero, incolonnate; che cosa vuol dire ognuno lo dice la i
const Numeri = ({ c, value, colonne, onChange }) => <span className="un-tondi"><span role="radiogroup" aria-label={c.label} style={{ width: colonne * 42 - 8 }}>{c.options.map((o, k) => <button key={o} type="button" role="radio" aria-checked={value === o} aria-label={`${k + 1}, ${o}`} tabIndex={-1} onClick={() => onChange(value === o ? '' : o)}>{k + 1}</button>)}</span><Info titolo="Risposte" righe={senzaNumero(c.options).map((o, k) => `${k + 1} = ${o}`)} tabIndex={-1} /></span>;
// Ricopiare un foglio di carta senza mouse: il numero della risposta la segna e passa alla domanda dopo, Invio dopo un numero.
export const Inserisci = ({ studio, arg, onCambia, onVai }) => {
    const voci = moduliCarta(studio).filter(([x]) => x !== 'diario'), [scelta, setId] = useState(arg || ''), id = (voci.find(([x]) => x === scelta) || voci[0])?.[0];
    const [tempo, setTempo] = useState(studio.tempi[0].id), [codice, setCodice] = useState(''), [aperto, setAperto] = useState(''), corpo = useRef(null);
    const trovato = studio.soggetti.find((s) => normCodice(s.codice) === normCodice(codice)), vivi = studio.soggetti.filter((s) => !s.escluso && !s.ritirato);
    const riga = useRef(''), { sogg, cambia, dialogo } = useCorrezioni({ studio, sogg: trovato, onStudio: onCambia, chiave: `${trovato?.id}|${aperto}`, onFine: (fatto) => setTimeout(() => { const el = righe().find((x) => x.dataset.riga === riga.current); if (fatto) vaiA(el, 1); else fuoco(el); }) });
    const elencoDi = (s) => (id ? parti(studio, id, tempo, s?.sesso || undefined) : []), manca = (s) => elencoDi(s).some((p) => p.campi.some((c) => !pieno(s.valori?.[tempo]?.[c.key])));
    const da = vivi.filter(manca), i = sogg ? vivi.indexOf(trovato) : -1, dopo = [...vivi.slice(i + 1), ...vivi.slice(0, Math.max(0, i))].find(manca);
    const m = id && id !== 'visita' ? moduloDi(studio, id) : null, previsto = !m || inVisita(studio, m, tempo);
    useEffect(() => { if (!codice && da[0]) setCodice(da[0].codice); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const righe = () => [...(corpo.current?.querySelectorAll('[data-riga]') || [])];
    const fuoco = (el) => { const t = el?.querySelector('input, select') || el; t?.focus(); t?.select?.(); el?.scrollIntoView({ block: 'nearest' }); };
    // aperto un partecipante si parte dalla prima domanda vuota
    useEffect(() => { if (!aperto || !sogg) return; const r = righe(); fuoco(r.find((x) => x.dataset.vuota) || r[0]); }, [aperto, id, tempo]); // eslint-disable-line react-hooks/exhaustive-deps
    const scrivi = (k, v) => { riga.current = k; cambia((x) => scriviValore(studio, x, tempo, k, v)); };
    const vaiA = (el, d) => { const r = righe(), k = r.indexOf(el) + d; if (r[k]) fuoco(r[k]); else if (d > 0) corpo.current.querySelector('[data-fine] button')?.focus(); };
    const tasto = (c) => (e) => {
        const el = e.currentTarget, scrive = e.target.matches('input');
        if (e.key === 'Enter' && !e.target.matches('button[role=radio]')) {
            const caselle = [...el.querySelectorAll('input')], k = caselle.indexOf(e.target);
            e.preventDefault();
            if (k >= 0 && caselle[k + 1] && e.target.value) caselle[k + 1].focus(); else vaiA(el, 1);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (e.target.matches('select, input[type=date]')) return; e.preventDefault(); vaiA(el, e.key === 'ArrowDown' ? 1 : -1); }
        else if (!scrive && c.type === 'cat' && /^[1-9]$/.test(e.key) && c.options[e.key - 1] && !e.metaKey && !e.ctrlKey) { e.preventDefault(); scrivi(c.key, c.options[e.key - 1]); vaiA(el, 1); }
        else if (!scrive && c.type === 'cat' && ['Backspace', 'Delete'].includes(e.key)) { e.preventDefault(); scrivi(c.key, ''); }
    };
    const apri = (c) => { setCodice(c); setAperto(normCodice(c) + Date.now()); };
    const chiuso = arruolamentoChiuso(studio), valido = !!sogg || !codice || codiceValido(codice), aggiungi = async () => { const c = normCodice(codice); if (c && valido && !chiuso && (await ask(`${c} non c’è nello studio. Aggiungerlo?`, 'Aggiungi'))) { onCambia((s) => ({ ...s, soggetti: [...s.soggetti, nuovoSoggetto(s, c)] })); apri(c); } };
    if (!id) return <Pagina titolo="Data entry dalle CRF" onIndietro={() => onVai('raccolta')}><div className="un-attesa is-pagina"><p>Definisci prima le variabili da rilevare.</p><Tasto onClick={() => onVai('protocollo', 'misure')}>Vai alle misure</Tasto></div></Pagina>;
    const v = sogg?.valori?.[tempo] || {}, der = sogg && m ? derivati(studio, sogg, tempo) : {}, tot = m ? derivateModulo(studio, m.id).filter((c) => pieno(der[c.key]) && (c.type !== 'num' || Number.isFinite(der[c.key]))) : [];
    const colonne = Math.max(2, ...elencoDi(sogg).flatMap((p) => p.campi.map((c) => (c.type === 'cat' && c.options?.length <= 9 ? c.options.length : 0))));
    let n = 0;
    return (
        <Pagina titolo="Data entry dalle CRF" onIndietro={() => onVai('raccolta')}>
        <div className="un-due is-inserisci">
            <Box>
                <Campo testo="Foglio"><Scegli nome="Foglio" vuota={null} value={id} opzioni={voci.map(([x, l]) => [x, l])} onChange={setId} /></Campo>
                {studio.tempi.length > 1 && <Campo testo="Visita"><Scegli nome="Visita" vuota={null} value={tempo} opzioni={studio.tempi.map((t, k) => [t.id, `T${k}, ${t.nome}`])} onChange={setTempo} /></Campo>}
                <Campo testo="Codice sulla CRF"><form className="un-riga" onSubmit={(e) => { e.preventDefault(); if (sogg) apri(sogg.codice); else aggiungi(); }}><input className="un-testo" aria-label="Codice sulla CRF" value={codice} onChange={(e) => setCodice(e.target.value)} onFocus={(e) => e.target.select()} /><Tondo pieno icon={sogg || !codice ? 'ph-arrow-right' : 'ph-plus'} nome={sogg || !codice ? 'Compila' : 'Aggiungi'} type="submit" /></form></Campo>
                <p className="un-muto">{da.length ? `${da.length} da completare` : vivi.length ? 'Tutti completi.' : 'Scrivi il primo codice e premi Invio.'}</p>
                <dl className="un-tasti"><dt>1-9</dt><dd>segna la risposta</dd><dt>Invio</dt><dd>domanda dopo</dd><dt>↑ ↓</dt><dd>ci si sposta</dd></dl>
            </Box>
            {!sogg ? <div className="un-attesa"><p>{codice ? valido ? `${normCodice(codice)} non c’è nello studio.${chiuso ? ' Arruolamento chiuso dopo l’apertura del cieco.' : ''}` : `Formato del codice non valido: ${FORMATO_CODICE}. Mai nome o iniziali.` : 'Scrivi il codice del foglio.'}</p></div> : !previsto ? <div className="un-attesa"><p>{m.label} non è previsto in questa visita.</p></div> : (
                <Box titolo={sogg.codice}>
                    <div ref={corpo} className="un-ricopia">
                        {elencoDi(sogg).map((p) => (
                            <section key={p.titolo}>
                                {p.titolo && <h2>{p.titolo}</h2>}
                                {p.campi.map((c) => {
                                    n += 1;
                                    const x = v[c.key], d = dubbioCampo(c, x), poche = c.type === 'cat' && c.options?.length <= 9;
                                    return (
                                        <div key={c.key} data-riga={c.key} data-vuota={pieno(x) ? undefined : 1} tabIndex={poche ? 0 : undefined} role={poche ? 'group' : undefined} aria-label={c.label} className={d ? 'is-dubbio' : ''} onKeyDown={tasto(c)}>
                                            <b>{id === 'visita' ? '' : n}</b><span>{id === 'visita' ? c.label : c.domanda || c.label.replace(/^\d+\. /, '')}{d && <small>{d}</small>}</span>
                                            {poche ? <Numeri c={c} value={x} colonne={colonne} onChange={(y) => scrivi(c.key, y)} />
                                                : c.type === 'cat' ? <Scegli nome={c.label} value={x} opzioni={c.options || []} onChange={(y) => scrivi(c.key, y)} />
                                                : c.type === 'data' ? <input type="date" className="un-testo" aria-label={c.label} value={x || ''} onChange={(e) => scrivi(c.key, e.target.value)} />
                                                : c.prove > 1 ? <Prove nome={c.label} unit={c.unit} quante={c.prove} value={x} dubbio={d} onChange={(y) => scrivi(c.key, y)} /> : <Casella nome={c.label} unit={c.unit} value={x} dubbio={d} onChange={(y) => scrivi(c.key, y)} />}
                                        </div>
                                    );
                                })}
                            </section>
                        ))}
                        <footer data-fine><span>{tot.map((c) => <b key={c.key}>{c.label}: {c.type === 'num' ? fmt(der[c.key], c.dec ?? 1) : der[c.key]}</b>)}</span>{dopo ? <Tasto onClick={() => apri(dopo.codice)}>Prossimo, {dopo.codice}</Tasto> : <Tasto icon="ph-check" onClick={() => onVai('raccolta')}>Finito</Tasto>}</footer>
                    </div>
                </Box>
            )}
        </div>
        {dialogo}
        </Pagina>
    );
};
