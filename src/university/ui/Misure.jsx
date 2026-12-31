import React, { useState } from 'react';
import { ask } from '../../components/ui/ask';
import { eQuestionario } from '../logic/carta';
import { AREE, conUnita } from '../logic/catalogo';
import { CONVERSIONI, equazioniDi, tutteEquazioni } from '../logic/pliche';
import { accendi, campiModulo, campiTutti, derivateModulo, inVisita, moduliDi, moduliTutti } from '../logic/studio';
import { Formula } from './Formula';
import { Parametro, togliParametro } from './Parametro';
import { Azioni, Campo, Casella, Foglio, Pagine, Pillola, Piu, Segmenti, Spunta, Tasto, Tondo } from './pezzi';
import { Domande, Google, Nuovo, togliQuestionario } from './Questionari';

const pieno = (x) => String(x ?? '').trim() !== '';
const PIANI = [['dieta', 'Dieta', 'ph-bowl-food', 'La fai nella scheda di ogni partecipante, con il programma di URBIOS.'], ['allenamento', 'Allenamento', 'ph-barbell', 'La scheda si fa nella pagina di ogni partecipante, con il programma di URBIOS.']];
const NOTE = { diario: 'Diario di 3 giorni: due feriali e uno festivo.', medilite: 'Si inserisce il punteggio totale (0-18).', punteggi: 'Questionari già valutati: si inserisce il punteggio totale.', ciclo: 'Il giorno del ciclo si calcola dalla data della visita.' };
const PER = 24; // voci per pagina negli elenchi lunghi
const gira = (s, m, k) => { const ora = campiModulo(s, m).filter((c) => !c.serve).map((c) => c.key); return { ...s, campi: { ...s.campi, [m.id]: ora.includes(k) ? ora.filter((x) => x !== k) : [...ora, k] } }; };
// → true se è stato tolto
const spegni = async (studio, m, onCambia) => {
    if (m.questionario) return togliQuestionario(studio, m, onCambia);
    const chiavi = campiTutti(studio, m).map((c) => c.key), n = studio.soggetti.filter((s) => Object.entries(s.valori || {}).some(([, v]) => chiavi.some((k) => pieno(v[k]))) || (m.id === 'diario' && Object.values(s.diari || {}).some((g) => Object.values(g).some((l) => l.length)))).length;
    if (n && !(await ask(`Togliere «${m.label}»? I dati di ${n === 1 ? 'un partecipante' : `${n} partecipanti`} escono dalle analisi; tornano se lo riaggiungi.`, 'Togli'))) return false;
    onCambia((s) => ({ ...s, moduli: s.moduli.filter((x) => x !== m.id) }));
    return true;
};
const togliPiano = async (studio, id, l, onCambia) => {
    const n = studio.soggetti.filter((s) => (id === 'dieta' ? s.cartella?.visite?.length : s.cartella?.allenamento)).length;
    if (n && !(await ask(`Togliere «${l}»? Quello che hai preparato per ${n === 1 ? 'un partecipante' : `${n} partecipanti`} resta salvato ma non si vede.`, 'Togli'))) return false;
    onCambia((s) => ({ ...s, piani: s.piani.filter((x) => x !== id) }));
    return true;
};

// Le equazioni delle pliche: se ne può scegliere più di una, la principale è quella delle analisi
const Equazioni = ({ studio, onCambia, onFormula }) => {
    const scelte = equazioniDi(studio), ids = scelte.map((e) => e.id), metti = (l) => onCambia((s) => ({ ...s, equazioni: l }));
    return (
        <Piu nome="Equazione" breve={scelte.map((e) => e.label).join(' e ')}>
            <ul className="un-equazioni">
                {tutteEquazioni(studio).map((e) => {
                    const su = ids.includes(e.id);
                    return (
                        <li key={e.id}>
                            <Spunta on={su} label={<>{e.label}<small>{e.per}</small></>} onClick={() => (su ? ids.length > 1 && metti(ids.filter((x) => x !== e.id)) : metti([...ids, e.id]))} />
                            {su && ids.length > 1 && (ids[0] === e.id ? <span className="un-tag">principale</span> : <button type="button" className="un-link" onClick={() => metti([e.id, ...ids.filter((x) => x !== e.id)])}>Rendi principale</button>)}
                            {e.mia && <Tondo icon="ph-pencil-simple" nome="Cambia" onClick={() => onFormula(e.mia)} />}
                        </li>
                    );
                })}
            </ul>
            {scelte.some((e) => e.dens) && <Campo testo="Dalla densità alla percentuale"><Segmenti fisso nome="Dalla densità alla percentuale" value={studio.conversione || 'siri'} opzioni={Object.entries(CONVERSIONI).map(([k, [l]]) => [k, l])} onChange={(v) => onCambia((s) => ({ ...s, conversione: v }))} /></Campo>}
        </Piu>
    );
};

const Elenco = ({ studio, m, onCambia }) => {
    const [q, setQ] = useState(''), [pagina, setPagina] = useState(-1); // -1 = solo le più usate
    const tutti = campiTutti(studio, m), su = new Set(campiModulo(studio, m).map((c) => c.key)), propri = new Set(studio.variabili.map((v) => v.key)), cerca = q.trim().toLowerCase();
    const solite = tutti.filter((c) => su.has(c.key) || !c.off), restano = tutti.length > solite.length, viste = cerca ? tutti.filter((c) => c.label.toLowerCase().includes(cerca)) : pagina >= 0 ? tutti : solite;
    const pagine = Math.ceil(viste.length / PER), qui = Math.min(Math.max(0, pagina), Math.max(0, pagine - 1)), lungo = tutti.length > 40;
    return (
        <>
            {lungo && <label className="un-cerca"><i className="ph ph-magnifying-glass" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Cerca tra ${tutti.length}`} aria-label={`Cerca in ${m.label}`} /></label>}
            <div className="un-misure">{viste.slice(qui * PER, (qui + 1) * PER).map((c) => (
                <div key={c.key}>
                    <Spunta on={su.has(c.key)} fisso={c.serve} label={conUnita(c)} onClick={() => !c.serve && !propri.has(c.key) && onCambia((s) => gira(s, m, c.key))} />
                    {su.has(c.key) && c.prove && <Casella nome={`Prove, ${c.label}`} unit="prove" value={studio.prove?.[c.key] ?? c.prove} onChange={(x) => onCambia((s) => ({ ...s, prove: { ...s.prove, [c.key]: x.replace(/\D/g, '').slice(0, 2) } }))} />}
                    {propri.has(c.key) && <Tondo icon="ph-trash" nome="Elimina" onClick={() => togliParametro(studio, c, onCambia)} />}
                </div>
            ))}</div>
            {(restano || pagina >= 0) && !cerca && <div className="un-riga"><button type="button" className="un-link" onClick={() => setPagina(pagina < 0 ? 0 : -1)}>{pagina < 0 ? `Mostra tutti i ${tutti.length}` : 'Solo i più usati'}</button><Pagine pagina={qui} pagine={pagine} onPagina={setPagina} /></div>}
        </>
    );
};

const Dettaglio = ({ studio, m, onCambia, onApri, onClose, onVai }) => {
    const calcolate = derivateModulo(studio, m.id), mie = calcolate.filter((c) => c.formula), domande = eQuestionario(m);
    const visita = (t) => onCambia((s) => { const ora = s.tempi.filter((x) => inVisita(s, m, x.id)).map((x) => x.id); return { ...s, calendario: { ...s.calendario, [m.id]: s.tempi.map((x) => x.id).filter((x) => (x === t ? !ora.includes(x) : ora.includes(x))) } }; });
    return (
        <Foglio largo titolo={m.label} onClose={onClose} piede={
            <><Azioni voci={[
                domande && ['ph-google-logo', 'Google Moduli', () => onApri({ che: 'google', id: m.id })], domande && ['ph-printer', 'Case report form (CRF) da stampare', () => onVai('raccolta', 'stampa', m.id)],
                !domande && !['diario', 'medilite'].includes(m.id) && ['ph-plus', 'Variabile personalizzata', () => onApri({ che: 'parametro', id: m.id })], ['ph-function', 'Formula personalizzata', () => onApri({ che: 'formula', id: m.id })],
                !m.sempre && ['ph-trash', m.questionario ? 'Elimina il questionario' : 'Togli dallo studio', async () => (await spegni(studio, m, onCambia)) && onClose(), true],
            ]} /><Tasto icon="ph-check" onClick={onClose}>Fatto</Tasto></>
        }>
            <div className="un-col">
                {NOTE[m.id] && <p className="un-muto">{NOTE[m.id]}</p>}
                {studio.tempi.length > 1 && !m.basale && <div className="un-pillole" role="group" aria-label="In quali visite">{studio.tempi.map((t) => { const su = inVisita(studio, m, t.id); return <Pillola key={t.id} icon={su ? 'ph-check' : 'ph-plus'} on={su} onClick={() => visita(t.id)}>{t.nome}</Pillola>; })}</div>}
                {m.id === 'pliche' && <Equazioni studio={studio} onCambia={onCambia} onFormula={(f) => onApri({ che: 'formula', id: m.id, formula: f })} />}
                {domande ? <Domande studio={studio} m={m} onCambia={onCambia} /> : !['diario', 'medilite'].includes(m.id) && <Elenco studio={studio} m={m} onCambia={onCambia} />}
                {calcolate.length > mie.length && <p className="un-muto">Si calcola da solo: {calcolate.filter((c) => !c.formula).map(conUnita).join(', ')}.</p>}
                {mie.length > 0 && <Campo testo="Formule personalizzate"><div className="un-chip">{mie.map((c) => <button key={c.key} type="button" onClick={() => onApri({ che: 'formula', id: m.id, formula: c.formula })}>{conUnita(c)}<i className="ph ph-pencil-simple" /></button>)}</div></Campo>}
            </div>
        </Foglio>
    );
};

const AREE_ICONE = { Corpo: 'ph-person', Nutrizione: 'ph-bowl-food', Questionari: 'ph-list-checks', Prestazione: 'ph-lightning', Persona: 'ph-user', Clinica: 'ph-heartbeat', Interventi: 'ph-clipboard-text' };
const Aggiungi = ({ studio, onCambia, onApri, onClose }) => {
    const [q, setQ] = useState(''), [area, setArea] = useState(''), tutti = moduliTutti(studio), cerca = q.trim().toLowerCase(), acceso = (x) => studio.moduli.includes(x.id);
    const trovati = cerca ? tutti.filter((x) => !eQuestionario(x) && x.id !== 'medilite').flatMap((x) => campiTutti(studio, x).filter((c) => `${c.label} ${x.label}`.toLowerCase().includes(cerca)).map((c) => ({ c, x }))).sort((a, b) => b.c.label.toLowerCase().startsWith(cerca) - a.c.label.toLowerCase().startsWith(cerca)).slice(0, 14) : [];
    const voci = area === 'Interventi' ? PIANI.map(([id, label, icon]) => ({ id, label, icon, piano: true })) : tutti.filter((x) => x.area === area);
    const su = (x) => (x.piano ? (studio.piani || []).includes(x.id) : acceso(x));
    const gira1 = (x) => (su(x) ? (x.piano ? togliPiano(studio, x.id, x.label, onCambia) : spegni(studio, x, onCambia)) : onCambia((s) => (x.piano ? { ...s, piani: [...(s.piani || []), x.id] } : { ...s, moduli: [...s.moduli, x.id] })));
    const prendi = ({ c, x }) => { const ora = acceso(x) && campiModulo(studio, x).some((y) => y.key === c.key); if (!ora) onCambia((s) => accendi(s, [c.key])); else if (!c.serve) onCambia((s) => gira(s, x, c.key)); };
    return (
        <Foglio largo titolo={area || 'Aggiungi una misura'} onIndietro={area && !cerca ? () => setArea('') : null} onClose={onClose} piede={<Tasto icon="ph-check" onClick={onClose}>Fatto</Tasto>}>
            <div className="un-col">
                {!area && <label className="un-cerca"><i className="ph ph-magnifying-glass" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca: peso, ferritina, salto…" aria-label="Cerca una variabile" /></label>}
                {cerca ? (
                    <div className="un-misure">{trovati.map((t) => <div key={`${t.x.id}${t.c.key}`}><Spunta on={acceso(t.x) && campiModulo(studio, t.x).some((y) => y.key === t.c.key)} label={<>{conUnita(t.c)}<small>{t.x.label}</small></>} onClick={() => prendi(t)} /></div>)}<div><Pillola icon="ph-plus" onClick={() => onApri({ che: 'parametro', id: '' })}>Variabile personalizzata</Pillola></div></div>
                ) : !area ? <div className="un-aree">{[...AREE, 'Interventi'].map((a) => <button key={a} type="button" onClick={() => setArea(a)}><i className={`ph ${AREE_ICONE[a]}`} />{a}</button>)}<button type="button" onClick={() => onApri({ che: 'parametro', id: '' })}><i className="ph ph-plus" />Variabile personalizzata</button></div>
                    : <div className="un-misure">{voci.map((x) => <div key={x.id}><Spunta on={su(x)} label={x.label} onClick={() => gira1(x)} /></div>)}{area === 'Questionari' && <div><Pillola icon="ph-plus" onClick={() => onApri({ che: 'nuovo' })}>Questionario personalizzato</Pillola></div>}</div>}
            </div>
        </Foglio>
    );
};

// Si vede solo ciò che si è scelto: una riga per ambito. Il resto è dentro «Aggiungi»
export const Misure = ({ studio, db, onCambia, onVai }) => {
    const [apri, setApri] = useState(null), scelti = moduliDi(studio), m = apri?.id && moduliTutti(studio).find((x) => x.id === apri.id), piano = PIANI.find(([id]) => id === apri?.piano), piani = PIANI.filter(([id]) => (studio.piani || []).includes(id));
    const chiudi = () => setApri(null), torna = () => setApri(m && scelti.includes(scelti.find((x) => x.id === m.id)) ? { che: 'dettaglio', id: m.id } : null);
    const breve = (x) => (x.id === 'diario' ? 'Diario alimentare di 3 giorni' : eQuestionario(x) ? `${campiModulo(studio, x).length} domande` : campiModulo(studio, x).map((c) => c.label).join(', '));
    const riga = (id, icon, nome, sotto, fai) => <button key={id} type="button" onClick={fai}><i className={`ph ${icon}`} aria-hidden="true" /><span><b>{nome}</b><small>{sotto}</small></span></button>;
    return (
        <>
            <div className={`un-scelti ${scelti.length + piani.length > 5 ? 'is-due' : ''}`}>
                {scelti.map((x) => riga(x.id, x.icon, x.label, breve(x), () => setApri({ che: 'dettaglio', id: x.id })))}
                {piani.map(([id, l, icon]) => riga(id, icon, l, 'Intervento', () => setApri({ piano: id })))}
            </div>
            <Pillola icon="ph-plus" onClick={() => setApri({ che: 'aggiungi' })}>Aggiungi una misura</Pillola>
            {apri?.che === 'aggiungi' && <Aggiungi studio={studio} onCambia={onCambia} onApri={setApri} onClose={chiudi} />}
            {apri?.che === 'dettaglio' && m && <Dettaglio key={m.id} studio={studio} m={m} onCambia={onCambia} onApri={setApri} onClose={chiudi} onVai={onVai} />}
            {apri?.che === 'parametro' && <Parametro studio={studio} modulo={!m || m.id === 'proprie' ? '' : m.id} onCambia={onCambia} onClose={torna} />}
            {apri?.che === 'formula' && <Formula studio={studio} db={db} modulo={m.id} formula={apri.formula || null} onCambia={onCambia} onClose={torna} />}
            {apri?.che === 'nuovo' && <Nuovo studio={studio} onCambia={onCambia} onClose={() => setApri({ che: 'aggiungi' })} onFatto={(id) => setApri({ che: 'dettaglio', id })} />}
            {apri?.che === 'google' && m && <Google studio={studio} nome={m.label} campi={campiModulo(studio, m)} onVai={onVai} onClose={torna} />}
            {piano && <Foglio titolo={piano[1]} onClose={chiudi} piede={<><Azioni voci={[['ph-trash', 'Togli dallo studio', async () => (await togliPiano(studio, piano[0], piano[1], onCambia)) && chiudi(), true]]} /><Tasto icon="ph-check" onClick={chiudi}>Fatto</Tasto></>}><p>{piano[3]}</p></Foglio>}
        </>
    );
};
