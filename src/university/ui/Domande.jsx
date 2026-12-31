import React, { useState } from 'react';
import { ask } from '../../components/ui/ask';
import { toNum } from '../../dataExchange/util';
import { annotaSe } from '../logic/correzioni';
import { aggiustato, calcolo, CAMPI, EFFETTI, medie, modelliDi, MODELLI, potenzaCon } from '../logic/campione';
import { eventoDi, TUTTE } from '../logic/categorie';
import { cambiaBraccio, cambiaCieco, classiDi, fattori, impostazioni, quantiStrati, rapportoDi, senzaSoglia, tagliStrani, TECNICHE } from '../logic/caso';
import { conUnita, CONTROLLI, DISEGNI, disegnoDi } from '../logic/catalogo';
import { cambiaPiano, datiRaccolti, modifichePiano, POPOLAZIONI, testDichiarato, testPossibili } from '../logic/piano';
import { scriviPico, spunti } from '../logic/spunti';
import { cambiaDisegno, campiModulo, conCluster, inPeriodi, moduliDi, nuovoId, outcomeDi, variabile, visiteFuoriOrdine } from '../logic/studio';
import { Motivo } from './Caso';
import { Parametro } from './Parametro';
import { GLOSSARIO } from '../logic/glossario';
import { Campo, Casella, Foglio, Info, Pillola, Piu, Scegli, Segmenti, Spunta, Strade, Suggerito, Tasto, Tondo } from './pezzi';
import { Schema } from './Schema';
import { conFigura, FiguraPotenza, SchemaTecnica } from './Schemi';

// Le schermate del protocollo, tranne le misure (Misure.jsx). Ognuna risponde a una domanda sola; ciò che di solito va bene così sta in `Piu`.
const pieno = (x) => String(x ?? '').trim() !== '';

export const Quesito = ({ studio, d, onCambia, metti }) => {
    const osserva = d.tipo === 'Osservazionale';
    const campi = [['p', 'Popolazione', 'Popolazione in studio'], ['i', osserva ? 'Esposizione' : 'Intervento', osserva ? 'Fattore di esposizione' : 'Trattamento sperimentale'], ...(studio.gruppi.length ? [['c', 'Comparatore', 'Gruppo o trattamento di controllo']] : []), ['o', 'Outcome', 'Variabile che misura l’effetto']];
    return (
        <>
            <div className="un-frasi">{campi.map(([k, nome, es]) => <label key={k}><span>{nome}</span><Suggerito nome={nome} placeholder={es} voci={spunti(studio, k)} value={studio.pico?.[k]} onChange={(v) => onCambia((s) => scriviPico(s, k, v))} /></label>)}</div>
            {(pieno(studio.domanda) || pieno(studio.pico?.p)) && <textarea className="un-testo is-titolo" aria-label="Domanda di ricerca" placeholder="Quesito generato dagli elementi PICO" value={studio.domanda} onChange={(e) => metti('domanda')(e.target.value)} />}
            <Piu nome="Titolo e ipotesi" breve={studio.titolo}>
                <Campo testo="Titolo"><input className="un-testo" aria-label="Titolo" value={studio.titolo} onChange={(e) => metti('titolo')(e.target.value)} /></Campo>
                <Campo testo="Ipotesi"><Suggerito nome="Ipotesi" voci={spunti(studio, 'ipotesi')} value={studio.ipotesi} onChange={metti('ipotesi')} /></Campo>
            </Piu>
        </>
    );
};

export const Disegno = ({ studio, d, fermo, onCambia }) => {
    const disegna = async (x) => {
        if (x.id === d.id || (studio.soggetti.length && !(await ask(`Passare a «${x.label}»? Cambiano bracci e visite; i dati dei partecipanti restano.`, 'Cambia')))) return;
        onCambia((s) => cambiaDisegno(s, x.id));
    };
    return (
        <>
            <div className="un-disegni" role="radiogroup" aria-label="Disegno dello studio">{DISEGNI.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === d.id} disabled={fermo && x.id !== d.id} onClick={() => disegna(x)}><Schema disegno={x.id} />{x.label}</button>)}</div>
            <p className="un-dice">{d.aiuto}.</p>
        </>
    );
};

// a randomizzazione iniziata: prima che cosa cambia, poi il motivo
const Correzione = ({ g, d, onCambia, onClose }) => {
    const [nome, setNome] = useState(g.nome), [cosa, setCosa] = useState(g.cosa || ''), [avanti, setAvanti] = useState(false), nuovo = { nome: nome.trim(), cosa: cosa.trim() };
    if (avanti) return <Motivo titolo={`Correzione di «${g.nome}»`} testo="La correzione resta nell’audit trail con data e motivo, e non si può annullare." conferma="Registra la correzione" proposte={['Errore di battitura', 'Descrizione incompleta', 'Emendamento al protocollo']} onFatto={(m) => onCambia((s) => cambiaBraccio(s, g.id, nuovo, m))} onClose={onClose} />;
    return <Foglio titolo={`Correzione di «${g.nome}»`} onClose={onClose} piede={<Tasto disabled={!nuovo.nome || (nuovo.nome === g.nome && nuovo.cosa === (g.cosa || ''))} onClick={() => setAvanti(true)}>Avanti</Tasto>}><div className="un-col"><Campo testo="Nome"><input autoFocus className="un-testo" aria-label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} /></Campo><Campo testo={d.id === 'crossover' ? 'Trattamenti, in ordine di somministrazione' : 'Trattamento assegnato'}><input className="un-testo" aria-label="Trattamento" value={cosa} onChange={(e) => setCosa(e.target.value)} /></Campo></div></Foglio>;
};
export const Bracci = ({ studio, d, fermo, onCambia }) => {
    const [corregge, setCorregge] = useState(null), cambia = (id, campo) => (v) => onCambia((s) => cambiaBraccio(s, id, { [campo]: v }));
    if (fermo) return <>{studio.gruppi.map((g) => <div key={g.id} className="un-braccio is-fermo"><b className="un-nome">{g.nome}</b><Tondo icon="ph-pencil-simple" nome={`Correggi ${g.nome}`} onClick={() => setCorregge(g)} /><p className="un-muto">{g.cosa}</p></div>)}{corregge && <Correzione g={corregge} d={d} onCambia={onCambia} onClose={() => setCorregge(null)} />}</>;
    const togli = async (g) => {
        const n = studio.soggetti.filter((s) => s.gruppo === g.id).length;
        if (!(await ask(`Togliere «${g.nome}»?${n ? ` ${n === 1 ? 'Un partecipante resta' : `${n} partecipanti restano`} senza braccio.` : ''}`, 'Togli'))) return;
        onCambia((s) => ({ ...s, gruppi: s.gruppi.filter((x) => x.id !== g.id), soggetti: s.soggetti.map((x) => (x.gruppo === g.id ? { ...x, gruppo: '' } : x)) }));
    };
    return (
        <>
            {studio.gruppi.map((g) => <div key={g.id} className="un-braccio"><input className="un-nome" aria-label="Nome" value={g.nome} onChange={(e) => cambia(g.id, 'nome')(e.target.value)} />{studio.gruppi.length > 2 && !fermo && <Tondo icon="ph-x" nome={`Togli ${g.nome}`} onClick={() => togli(g)} />}<Suggerito nome={`Trattamento, ${g.nome}`} placeholder={d.id === 'crossover' ? 'Trattamenti, in ordine di somministrazione' : d.caso ? 'Trattamento assegnato' : 'Definizione del gruppo'} voci={d.caso ? spunti(studio, 'braccio') : []} value={g.cosa} onChange={cambia(g.id, 'cosa')} /></div>)}
            {!fermo && !(d.id === 'crossover' && studio.gruppi.length === 2) && <Pillola icon="ph-plus" onClick={() => onCambia((s) => ({ ...s, gruppi: [...s.gruppi, { id: nuovoId('g'), nome: `${d.caso ? 'Braccio' : 'Gruppo'} ${s.gruppi.length + 1}`, cosa: '' }] }))}>{d.caso ? 'Aggiungi un braccio' : 'Aggiungi un gruppo'}</Pillola>}
        </>
    );
};

const CIECO = [['', 'In aperto (open-label)', 'L’assegnazione è nota a partecipanti e sperimentatori'], ['singolo', 'Singolo cieco', 'Il partecipante non conosce l’assegnazione (single-blind)'], ['doppio', 'Doppio cieco', 'Né il partecipante né lo sperimentatore la conoscono (double-blind): qui l’assegnazione resta coperta e nei confronti compaiono Braccio A e Braccio B, fino all’apertura del cieco']];
export const Cieco = ({ studio, fermo, onCambia }) => <Strade nome="Cieco" disabled={fermo} value={studio.cieco || ''} voci={CIECO} onChange={(v) => onCambia((s) => cambiaCieco(s, v))} />;

const classi = (f) => (f?.key === 'sesso' ? 'F, M' : (f?.options || []).join(', '));
// Le variabili scelte, in colonna: nome e classi, soglia per le numeriche, togli. Un avviso solo, sotto, se manca qualche soglia
const Variabili = ({ studio, scelte, f, fermo, max, titolo, conta, strati, onCambia }) => {
    const [apri, setApri] = useState(''), [nuovo, setNuovo] = useState(''), mancano = senzaSoglia(studio), conto = quantiStrati(studio), strani = tagliStrani(studio);
    const soglie = (k, fn) => strati((l) => l.map((y) => (y.key === k ? { ...y, taglio: fn(String(y.taglio ?? '').split(';')).join(';') } : y)));
    const togli = (k) => strati((l) => l.filter((y) => y.key !== k)), gira = (x) => { if (scelte.some((y) => y.key === x.key)) return togli(x.key); if (scelte.length < max) strati((l) => [...l, { key: x.key, taglio: '' }]); return undefined; };
    // una variabile propria nasce qui ed è subito scelta, se c'è posto e si rileva alla prima visita
    const crea = (fn) => onCambia((s) => { const n = fn(s), k = n.variabili[n.variabili.length - 1].key, ora = impostazioni(n).strati; if (ora.length >= max || !fattori(n).some((x) => x.key === k)) return n; return { ...n, random: { ...n.random, strati: [...ora, { key: k, taglio: '' }] } }; });
    return (
        <div className="un-variabili">
            {scelte.map((x) => {
                const v = f.find((y) => y.key === x.key), nome = v?.label || x.key, num = v?.type === 'num', t = String(x.taglio ?? '').split(';'), c = classiDi(x.taglio), u = v?.unit || '';
                return (
                    <div key={x.key}>
                        <span>{nome}<small>{!num ? classi(v) : c.length ? `${c.length} livelli: ${c.join(', ')} ${u}` : 'Variabile continua, da categorizzare'}{num && x === scelte.find((y) => f.find((z) => z.key === y.key)?.type === 'num') && <Info id="cutoff" />}</small></span>
                        {num ? (
                            <span className={`un-soglie ${t.length > 1 ? 'is-piu' : ''}`}>
                                {/* una soglia in più lasciata vuota sparisce da sola */}
                                {t.map((n, i) => <Casella key={i} nome={`${i ? `Cut-off ${i + 1}` : 'Cut-off'} di ${nome}${t.length > 1 && u ? ` (${u})` : ''}`} unit={t.length > 1 ? '' : u} placeholder="cut-off" autoFocus={i > 0 && x.key === nuovo} disabled={fermo} value={n} onChange={(m) => soglie(x.key, (l) => l.map((y, j) => (j === i ? m.replace(/;/g, '') : y)))} onBlur={() => t.length > 1 && !n.trim() && soglie(x.key, (l) => l.filter((y, j) => j !== i))} />)}
                                {!fermo && t.length < 3 && t.every((n) => n.trim()) && <Tondo icon="ph-plus" nome="Aggiungi un cut-off" onClick={() => { setNuovo(x.key); soglie(x.key, (l) => [...l, '']); }} />}
                            </span>
                        ) : <i />}
                        {fermo ? <i /> : <Tondo icon="ph-x" nome={`Togli ${nome}`} onClick={() => togli(x.key)} />}
                    </div>
                );
            })}
            {mancano.length > 0 && <p className="un-male">Cut-off non definito: {mancano.join(', ')}. È necessario per definire gli strati.</p>}
            {strani.length > 0 && <p className="un-male">Cut-off fuori dal range di plausibilità: {strani.map((x) => `${x.label} (${x.range})`).join(', ')}. Strati attesi fortemente sbilanciati.</p>}
            {conta && !mancano.length && conto.troppi && <p className="un-male">Over-stratification: {conto.n} strati per {studio.target} partecipanti, con rischio di blocchi incompleti.</p>}
            <div className="un-riga">{!fermo && scelte.length < max && <Pillola icon="ph-plus" onClick={() => setApri('scegli')}>{scelte.length ? (conta ? 'Aggiungi un fattore' : 'Aggiungi una covariata') : titolo}</Pillola>}{conta && scelte.length > 0 && !mancano.length && !conto.troppi && <span className="un-muto">{conto.n} strati</span>}</div>
            {apri === 'scegli' && <ScegliVariabili studio={studio} f={f} scelte={scelte} max={max} titolo={titolo} onGira={gira} onNuova={() => setApri('nuova')} onClose={() => setApri('')} />}
            {apri === 'nuova' && <Parametro studio={studio} senzaDate onCambia={crea} onClose={() => setApri('scegli')} />}
        </div>
    );
};
// la finestra per sceglierle, divise per ambito
const ScegliVariabili = ({ studio, f, scelte, max, titolo, onGira, onNuova, onClose }) => {
    const [q, setQ] = useState(''), cerca = q.trim().toLowerCase(), piena = scelte.length >= max, di = new Map(f.map((x) => [x.key, x]));
    const gruppi = [['Partecipante', ['sesso', 'eta']], ...moduliDi(studio, '', studio.tempi[0].id).map((m) => [m.label, campiModulo(studio, m).map((c) => c.key)])]
        .map(([nome, keys]) => [nome, keys.map((k) => di.get(k)).filter((x) => x && x.label.toLowerCase().includes(cerca))]).filter(([, l]) => l.length);
    return (
        <Foglio largo titolo={titolo} onClose={onClose} piede={<><Pillola icon="ph-plus" onClick={onNuova}>Variabile personalizzata</Pillola><span className="un-muto" style={{ marginLeft: 'auto' }}>{scelte.length} di {max} (max)</span><Tasto icon="ph-check" onClick={onClose}>Fatto</Tasto></>}>
            <div className="un-col">
                {f.length > 12 && <label className="un-cerca"><i className="ph ph-magnifying-glass" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca una variabile" aria-label="Cerca una variabile" /></label>}
                {gruppi.map(([nome, l]) => <Campo key={nome} testo={nome}><div className="un-misure is-tre">{l.map((x) => { const on = scelte.some((y) => y.key === x.key); return <div key={x.key}><Spunta on={on} fisso={!on && piena} label={conUnita(x)} onClick={() => onGira(x)} /></div>; })}</div></Campo>)}
                {!gruppi.length && <p className="un-muto">Nessuna variabile corrispondente tra quelle rilevate al basale.</p>}
            </div>
        </Foglio>
    );
};
// dimensioni dei blocchi: i primi quattro multipli del rapporto di allocazione, più quelle scritte a mano. In memoria c'è il moltiplicatore
const Blocchi = ({ r, base, fermo, metti }) => {
    const [t, setT] = useState(''), n = Number(t), valida = n >= base && n <= 100 && n % base === 0, voci = [...new Set([1, 2, 3, 4, ...r.blocchi])].sort((a, b) => a - b);
    const gira = (k) => metti({ blocchi: r.blocchi.includes(k) ? (r.blocchi.length > 1 ? r.blocchi.filter((x) => x !== k) : r.blocchi) : [...r.blocchi, k].sort((a, b) => a - b) });
    const aggiungi = () => { if (!valida) return; if (!r.blocchi.includes(n / base)) gira(n / base); setT(''); };
    return (
        <>
            <div className="un-pillole is-numeri">{voci.map((k) => <Pillola key={k} on={r.blocchi.includes(k)} disabled={fermo} onClick={() => gira(k)}>{k * base}</Pillola>)}<Casella nome="Altra dimensione del blocco" placeholder="altra" value={t} onChange={(x) => setT(x.replace(/\D/g, '').slice(0, 3))} onBlur={aggiungi} onKeyDown={(e) => e.key === 'Enter' && aggiungi()} /></div>
            {t && !valida && <small>La dimensione deve essere un multiplo di {base}, somma del rapporto di allocazione, fino a 100.</small>}
        </>
    );
};
export const Assegnazione = ({ studio, fermo, onCambia }) => {
    const r = impostazioni(studio), base = studio.gruppi.reduce((a, g) => a + r.rapporto[g.id], 0), f = fattori(studio), adattativa = r.metodo === 'minimizzazione', blocchi = r.blocchi.map((b) => b * base).join(' o ');
    const metti = (x) => onCambia((s) => ({ ...s, random: { ...s.random, ...x } })), strati = (fn) => metti({ strati: fn(r.strati) });
    // cambiando tecnica le variabili scelte restano solo dove servono; se la numerosità veniva dal calcolo, si rifà
    const scegli = (metodo) => onCambia((s) => {
        return { ...s, random: { ...s.random, metodo, strati: ['stratificata', 'minimizzazione'].includes(metodo) ? impostazioni(s).strati : [] } };
    });
    return (
        <div className="un-num"><div className="un-col">
            {disegnoDi(studio).id === 'crossover' && <p className="un-dice">Disegno crossover: si randomizza la sequenza dei trattamenti (AB o BA).</p>}
            <Strade nome="Tecnica di assegnazione" disabled={fermo} value={r.metodo} voci={TECNICHE.map(([id, nome, che]) => [id, nome, id === r.metodo && che, id])} onChange={scegli}>
                {(adattativa || r.metodo === 'stratificata') && <Variabili studio={studio} scelte={r.strati} f={f} fermo={fermo} max={adattativa ? 5 : 3} conta={!adattativa} titolo={adattativa ? 'Covariate di minimizzazione' : 'Fattori di stratificazione'} strati={strati} onCambia={onCambia} />}
                <Piu nome="Parametri" breve={[`rapporto di allocazione ${studio.gruppi.map((g) => r.rapporto[g.id]).join(':')}`, adattativa ? `biased coin ${r.prob}%` : r.metodo !== 'semplice' && `blocchi da ${blocchi}`].filter(Boolean).join(', ')}>
                    <fieldset disabled={fermo} className="un-col">
                        <Campo testo="Rapporto di allocazione" info="allocazione"><div className="un-griglia">{studio.gruppi.map((g) => <Casella key={g.id} nome={`Rapporto, ${g.nome}`} unit={g.nome} value={studio.random?.rapporto?.[g.id] ?? 1} onChange={(v) => metti({ rapporto: { ...studio.random?.rapporto, [g.id]: v.replace(/\D/g, '').slice(0, 1) } })} />)}</div></Campo>
                        {adattativa ? <Campo testo="Probabilità di assegnazione (biased coin)" info="biased"><Casella nome="Probabilità" unit="%, tra 51 e 100" value={studio.random?.prob ?? 80} onChange={(v) => metti({ prob: v.replace(/\D/g, '').slice(0, 3) })} /></Campo>
                            : r.metodo !== 'semplice' && <Campo testo={`Dimensione dei blocchi${r.metodo === 'cluster' ? ', in cluster' : ''} (fissa o variabile)`} info="blocco"><Blocchi r={r} base={base} fermo={fermo} metti={metti} /></Campo>}
                    </fieldset>
                </Piu>
            </Strade>
            </div><div className="un-metodo"><SchemaTecnica studio={studio} /></div>
        </div>
    );
};

// crossover: i due periodi e, in mezzo, il washout
const Periodi = ({ studio, onCambia, cambia }) => (
    <>
        <ol className="un-linea-t">{studio.tempi.map((t, i) => (
            <React.Fragment key={t.id}>
                {i > 0 && <li className="is-washout"><span>Washout<Info id="washout" /></span><Casella nome="Durata del washout" value={studio.washout ?? ''} placeholder="durata" onChange={(x) => onCambia((s) => ({ ...s, washout: x.replace(/\D/g, '').slice(0, 3) }))} /><Segmenti fisso nome="Unità del washout" value={studio.washoutUnita || 'giorni'} opzioni={[['giorni', 'Giorni'], ['settimane', 'Settimane']]} onChange={(u) => onCambia((s) => ({ ...s, washoutUnita: u }))} /></li>}
                <li><b>T{i}</b><input className="un-nome" aria-label="Nome del periodo" value={t.nome} onChange={(e) => cambia(t.id, 'nome')(e.target.value)} /></li>
            </React.Fragment>
        ))}</ol>
        <p className="un-dice">{studio.periodi ? 'I dati si inseriscono per periodo. Il trattamento si ricava dalla sequenza assegnata: AB o BA.' : 'In questo studio i dati sono registrati per trattamento: T0 è il trattamento A, T1 il trattamento B.'}</p>
    </>
);
export const Visite = ({ studio, onCambia }) => {
    const cambia = (id, campo) => (v) => onCambia((s) => ({ ...s, tempi: s.tempi.map((x) => (x.id === id ? { ...x, [campo]: v } : x)) }));
    const togli = async (t) => {
        const usato = studio.soggetti.some((s) => Object.values(s.valori?.[t.id] || {}).some(pieno) || Object.values(s.diari?.[t.id] || {}).some((g) => g.length));
        if (!(await ask(`Eliminare «${t.nome}»${usato ? ' con tutte le sue misure' : ''}?`))) return;
        const senza = (o = {}) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== t.id));
        onCambia((s) => annotaSe(usato, `Visita «${t.nome}» eliminata, con tutte le sue misure`)({ ...s, tempi: s.tempi.filter((x) => x.id !== t.id), soggetti: s.soggetti.map((x) => ({ ...x, valori: senza(x.valori), diari: senza(x.diari), date: senza(x.date) })) }));
    };
    const male = visiteFuoriOrdine(studio);
    if (inPeriodi(studio)) return <Periodi studio={studio} onCambia={onCambia} cambia={cambia} />;
    return (
        <>
            <ol className="un-linea-t">{studio.tempi.map((t, i) => <li key={t.id}><b>T{i}</b><input className="un-nome" aria-label="Nome della visita" value={t.nome} onChange={(e) => cambia(t.id, 'nome')(e.target.value)} />{i > 0 && <Casella nome={`Tempo da T0, ${t.nome}`} unit="settimane da T0" dubbio={male.includes(i) ? 'Non successiva alla visita precedente' : ''} value={t.settimana} onChange={(x) => cambia(t.id, 'settimana')(x.replace(/[^\d.,]/g, '').slice(0, 5))} />}{i > 0 && <Tondo icon="ph-x" nome={`Togli ${t.nome}`} onClick={() => togli(t)} />}</li>)}</ol>
            {male.length > 0 && <p className="un-male">Sequenza temporale non valida: {male.map((i) => `T${i}`).join(', ')}. Ogni visita deve essere successiva alla precedente, contando le settimane da T0 (basale).</p>}
            <Pillola icon="ph-plus" onClick={() => onCambia((s) => ({ ...s, tempi: [...s.tempi, { id: nuovoId('t'), nome: `Visita ${s.tempi.length + 1}`, settimana: '' }] }))}>Aggiungi una visita</Pillola>
        </>
    );
};

// Outcome primario e test: prima dei dati si cambiano liberamente, dopo serve un motivo
const usePiano = (studio, onCambia) => {
    const [nuovo, setNuovo] = useState(null);
    return [(n) => (datiRaccolti(studio) ? setNuovo(n) : onCambia((s) => cambiaPiano(s, n))), nuovo && <Motivo titolo="Modifica del piano di analisi" testo="La raccolta dati è iniziata. La modifica resta nell’audit trail con data e motivo, e non si può annullare." conferma="Registra la modifica" proposte={['test' in nuovo && !studio.test && 'Non definito in precedenza', 'Errore di inserimento', 'Emendamento al protocollo', 'Assunzioni del test non soddisfatte'].filter((x) => x && ('test' in nuovo || !/^Assunzioni/.test(x)))} onFatto={(m) => onCambia((s) => cambiaPiano(s, nuovo, m))} onClose={() => setNuovo(null)} />];
};
const Modifiche = ({ studio }) => { const voci = [...modifichePiano(studio)].reverse(); return voci.length > 0 && <Piu nome="Audit trail" breve={`${voci.length} ${voci.length === 1 ? 'modifica' : 'modifiche'}`}><ul className="un-registro">{voci.map((x) => <li key={x.quando}><span>{new Date(x.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}</span>{x.cosa}</li>)}</ul></Piu>; };

export const Outcome = ({ studio, onCambia, onVai }) => {
    const [cambia, motivo] = usePiano(studio, onCambia);
    const voci = outcomeDi(studio), primo = voci.find((v) => v.key === studio.primario), secondi = (studio.secondari || []).filter((k) => variabile(studio, k));
    if (!voci.length) return <Pillola icon="ph-ruler" onClick={() => onVai('protocollo', 'misure')}>Definisci prima le variabili da rilevare</Pillola>;
    return (
        <>
            <Scegli nome="Outcome primario" value={voci.some((v) => v.key === studio.primario) ? studio.primario : ''} opzioni={voci.map((v) => [v.key, conUnita(v)])} onChange={(v) => v !== studio.primario && cambia({ primario: v, evento: '', secondari: secondi.filter((k) => k !== v) })} />
            {primo?.type === 'cat' && studio.gruppi.length > 1 && <Campo testo="Evento" info="evento"><Scegli nome="Evento" vuota={null} value={eventoDi(studio, primo) || TUTTE} opzioni={[...(primo.options.length > 2 ? [[TUTTE, 'Nessuno, confronto tra tutte le categorie']] : []), ...primo.options.map((o) => [o, o])]} onChange={(evento) => evento !== (eventoDi(studio, primo) || TUTTE) && cambia({ evento })} /></Campo>}
            <Piu nome="Outcome secondari" breve={secondi.map((k) => variabile(studio, k).label).join(', ') || 'Nessuno'}>
                {secondi.length > 0 && <div className="un-chip">{secondi.map((k) => <button key={k} type="button" onClick={() => onCambia((s) => ({ ...s, secondari: secondi.filter((x) => x !== k) }))} aria-label={`Togli ${variabile(studio, k).label}`}>{variabile(studio, k).label}<i className="ph ph-x" /></button>)}</div>}
                <Scegli nome="Aggiungi un outcome secondario" value="" vuota="Aggiungi" opzioni={voci.filter((v) => v.key !== studio.primario && !secondi.includes(v.key)).map((v) => [v.key, conUnita(v)])} onChange={(v) => v && onCambia((s) => ({ ...s, secondari: [...secondi, v] }))} />
            </Piu>
            {motivo}
        </>
    );
};

export const Analisi = ({ studio, onCambia, onVai }) => {
    const [cambia, motivo] = usePiano(studio, onCambia), v = variabile(studio, studio.primario);
    if (!v) return <Pillola icon="ph-target" onClick={() => onVai('protocollo', 'outcome')}>Definisci prima l’outcome primario</Pillola>;
    return (
        <>
            <p className="un-muto">{conUnita(v)}{v.type === 'cat' && eventoDi(studio, v) ? `, evento: ${eventoDi(studio, v)}` : ''}, livello di significatività 0,05 a due code.</p>
            <Strade nome="Test per l’outcome primario" value={studio.test || ''} voci={testPossibili(studio)} onChange={(test) => test !== studio.test && cambia({ test })} />
            <Campo testo="Popolazione di analisi" info={disegnoDi(studio).caso && POPOLAZIONI(studio).map((x) => x[3])}><Segmenti fisso nome="Popolazione di analisi" value={studio.popolazione === 'tutti' ? 'tutti' : 'pp'} opzioni={POPOLAZIONI(studio)} onChange={(popolazione) => popolazione !== studio.popolazione && cambia({ popolazione })} /></Campo>
            <Modifiche studio={studio} />
            {motivo}
        </>
    );
};

const Curva = ({ dati, n }) => {
    const max = Math.max(10, n * 2), x = (k) => 34 + (k / max) * 356, y = (p) => 150 - p * 136;
    const punti = Array.from({ length: 81 }, (_, i) => { const k = 2 + (i / 80) * (max - 2); return `${i ? 'L' : 'M'}${x(k).toFixed(1)} ${y(potenzaCon(dati, k)).toFixed(1)}`; }).join('');
    const p = potenzaCon(dati, n);
    return (
        <svg className="un-curva" viewBox="0 0 400 176" role="img" aria-label="Potenza secondo il numero di partecipanti">
            {[0, 0.5, 1].map((t) => <g key={t}><line x1="34" x2="390" y1={y(t)} y2={y(t)} /><text x="28" y={y(t) + 4} textAnchor="end">{t * 100}%</text></g>)}
            {[0, n, max].map((t) => <text key={t} x={x(t)} y="168" textAnchor="middle">{Math.round(t)}</text>)}
            <path d={punti} /><path className="un-giu" d={`M${x(n)} ${y(0)}V${y(p)}`} /><circle cx={x(n)} cy={y(p)} r="5" />
        </svg>
    );
};
export const Campione = ({ studio, metti, onCambia }) => {
    const c = studio.campione || {}, { modello, dati, r, provvisoria } = calcolo(studio), m = MODELLI.find((x) => x.id === modello), unita = variabile(studio, studio.primario)?.unit, agg = aggiustato(studio, modello), test = testDichiarato(studio), inCorso = datiRaccolti(studio) || studio.soggetti.some((s) => s.rnd);
    // il numero segue il calcolo; si può sempre scriverlo a mano
    const cambia = (x) => onCambia((s) => { const nuovo = { ...s.campione, ...x }, n = calcolo(s, nuovo).r; return { ...s, campione: nuovo, target: n ? String(n.totale) : s.target }; });
    const bracci = ['gruppi', 'prop'].includes(modello), rap = bracci && dati.rapporto?.some((x) => x !== dati.rapporto[0]) ? dati.rapporto : null, per = rap && rap.map((x) => Math.round((studio.target * x) / rap.reduce((a, b) => a + b, 0))), uguale = r && String(r.totale) === String(studio.target);
    const NOME = { ...(modello === 'appaiato' ? { ds: 'DS delle differenze' } : agg ? { ds: 'DS all’ultima visita' } : modello === 'gruppi' && studio.tempi.length > 1 ? { ds: 'DS della variazione' } : {}), ...(bracci && studio.gruppi.length > 2 ? { delta: 'Differenza massima attesa (Δ)' } : {}) };
    const INFO = { p2: 'p1', p: undefined }, casella = (k) => <Campo key={k} testo={NOME[k] || CAMPI[k][0]} info={k in INFO ? INFO[k] : GLOSSARIO[k] ? k : undefined}><Casella nome={NOME[k] || CAMPI[k][0]} unit={CAMPI[k][2] || (['delta', 'ds'].includes(k) ? unita : '')} value={c[k] ?? CAMPI[k][3] ?? ''} onChange={(v) => cambia({ [k]: v })} /></Campo>;
    const numero = String(studio.target || (provvisoria ? provvisoria.totale : ''));
    const figura = conFigura(studio);
    return (
        <div className={figura ? 'un-num' : ''}><div className="un-col">
            <label className="un-quanti"><input inputMode="numeric" aria-label="Numero di partecipanti" placeholder={provvisoria ? String(provvisoria.totale) : '0'} value={studio.target} style={{ width: `${Math.max(2, numero.length) * 0.64}em` }} onChange={(e) => metti('target')(e.target.value.replace(/\D/g, '').slice(0, 5))} /><span>partecipanti{studio.gruppi.length > 1 && Number(studio.target) > 0 && `, ${per ? `${per.join(' e ')} per braccio (${rap.join(':')})` : `${Math.ceil(studio.target / studio.gruppi.length)} per ${disegnoDi(studio).caso ? 'braccio' : 'gruppo'}`}${r?.cluster && uguale ? ` (${rap ? rap.map((x) => x * r.cluster).join(' e ') : r.cluster} cluster)` : ''}`}</span></label>
            {dati.cluster && modello === 'gruppi' && !r ? <p className="un-dice">Con i cluster servono anche i partecipanti per cluster e l’ICC.</p>
                : provvisoria && !Number(studio.target) ? <p className="un-dice">Stima provvisoria con {modello === 'prev' ? 'prevalenza 50% e margine 5%' : modello === 'corr' ? 'correlazione media, r = 0,3' : 'effetto medio, d = 0,5'}. Definisci l’effetto atteso.</p>
                : r && !uguale ? <><p className="un-dice">{studio.target ? 'Numerosità inserita manualmente.' : 'Numerosità calcolata dal protocollo.'}</p><Pillola icon="ph-calculator" onClick={() => cambia({})}>Usa il valore calcolato, {r.totale}</Pillola></>
                : <p className="un-dice">{r ? <>Calcolata per {test ? test.replace(/^Test/, 'test').replace(/^Modello misto.*/, 'modello misto (MMRM)') : m.label.toLowerCase()}{studio.gruppi.length > 2 && bracci ? ', confronto complessivo tra i bracci' : ''}, drop-out incluso.{r.deff ? <>{` Design effect: ${r.deff.toFixed(2).replace('.', ',')}.`}<Info id="deff" /></> : !inCorso && ' Si aggiorna con il protocollo.'}</> : 'Inserisci la numerosità, oppure i valori attesi per il calcolo.'}</p>}
            {medie(modello) && <Campo testo="Effetto atteso" info="cohen"><Segmenti fisso nome="Effetto atteso" value={c.effetto || ''} opzioni={EFFETTI} onChange={(effetto) => cambia({ effetto })} /></Campo>}
            <div className="un-voci">{[...(medie(modello) && c.effetto ? [] : m.campi), ...(agg ? ['rho'] : []), ...(dati.cluster && modello === 'gruppi' ? ['m', 'icc'] : [])].map(casella)}</div>
            <Piu nome="Test, errore α e potenza" breve={`${m.label}, potenza ${c.potenza ?? 80}%, drop-out ${c.perdita ?? 10}%`}>
                <Segmenti fisso nome="Modello" value={modello} opzioni={modelliDi(studio).map((x) => [x.id, x.label])} onChange={(v) => cambia({ modello: v })} />
                <div className="un-tre">{['alfa', ...(modello === 'prev' ? [] : ['potenza']), 'perdita'].map(casella)}</div>
                {r && modello !== 'prev' && <Curva dati={dati} n={r.base} />}
            </Piu>
            </div>
            {figura && <div className="un-metodo"><FiguraPotenza studio={studio} provvisoria /></div>}
        </div>
    );
};

export const Criteri = ({ studio, metti }) => <div className="un-voci is-criteri">{[['inclusione', 'Criteri di inclusione'], ['esclusione', 'Criteri di esclusione']].map(([k, nome]) => <Campo key={k} testo={nome}><Suggerito righe nome={nome} placeholder="Un criterio per riga" voci={spunti(studio, k)} value={studio.criteri?.[k]} onChange={(v) => metti('criteri')({ ...studio.criteri, [k]: v })} /></Campo>)}</div>;

export const Etica = ({ studio, metti }) => (
    <>
        <div className="un-spunte">{CONTROLLI.map(([id, label]) => <Spunta key={id} on={!!studio.controlli?.[id]} label={label} onClick={() => metti('controlli')({ ...studio.controlli, [id]: !studio.controlli?.[id] })} />)}</div>
        <Piu nome="Consenso informato" breve={studio.consenso === 'firmato' ? 'Richiesto, firmato' : 'Non richiesto, dati anonimi'}><Segmenti fisso nome="Consenso" value={studio.consenso} opzioni={[['firmato', 'Richiesto, firmato'], ['non_serve', 'Non richiesto, dati anonimi']]} onChange={metti('consenso')} /></Piu>
    </>
);
