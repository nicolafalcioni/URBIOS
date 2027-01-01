import React, { useState } from 'react';
import { ask } from '../../components/ui/ask';
import { annotaSe } from '../logic/correzioni';
import { estremi, haRisposte, haTotale, leggiDomande, leggiRisposte, nuovaDomanda, SCALE, scriptModulo, scriviRisposte } from '../logic/questionari';
import { campiModulo } from '../logic/studio';
import { chiaveNuova } from './Parametro';
import { Campo, Copia, Foglio, Piu, Scegli, Segmenti, Tasto, Tondo } from './pezzi';

const virgola = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const risposteTesto = (r) => r.map((x) => `${x.t} (${virgola(x.p)})`).join(', ');

// Nome, domande e risposte incollati una volta sola: il resto si sistema dopo
export const Nuovo = ({ studio, onCambia, onClose, onFatto }) => {
    const [nome, setNome] = useState(''), [domande, setDomande] = useState(''), [risposte, setRisposte] = useState(scriviRisposte(SCALE[1][1]));
    const d = leggiDomande(domande), r = leggiRisposte(risposte), pronto = nome.trim() && d.length && r.length > 1;
    const crea = () => {
        const id = chiaveNuova(studio, 'q', nome).slice(0, 16), q = { id, nome: nome.trim(), intro: '', risposte: r, domande: [], calcolo: 'somma' };
        d.forEach((t) => q.domande.push(nuovaDomanda(q, t)));
        onCambia((s) => ({ ...s, questionari: [...(s.questionari || []), q], moduli: [...s.moduli, id] }));
        onFatto(id);
    };
    return (
        <Foglio largo titolo="Nuovo questionario" onClose={onClose} piede={<><span className="un-muto" style={{ marginRight: 'auto' }}>{d.length > 0 && `${d.length} domande, ${r.length} risposte`}</span><Tasto icon="ph-check" disabled={!pronto} onClick={crea}>Crea</Tasto></>}>
            <div className="un-col">
                <Campo testo="Nome"><input autoFocus className="un-testo" value={nome} placeholder="Abitudini a colazione" onChange={(e) => setNome(e.target.value)} /></Campo>
                <div className="un-due is-nuovo">
                    <Campo testo="Item, uno per riga"><textarea className="un-testo is-lungo" value={domande} placeholder={'Quante volte fai colazione?\nMangi frutta al mattino?'} onChange={(e) => setDomande(e.target.value)} /></Campo>
                    <Campo testo="Opzioni di risposta con punteggio, una per riga"><textarea className="un-testo is-lungo" value={risposte} onChange={(e) => setRisposte(e.target.value)} /><div className="un-chip mt-2">{SCALE.map(([l, x]) => <button key={l} type="button" onClick={() => setRisposte(scriviRisposte(x))}>{l}</button>)}</div></Campo>
                </div>
                <p className="un-muto">Se usi un questionario pubblicato, controlla che l’autore ne permetta l’uso.</p>
            </div>
        </Foglio>
    );
};

export const Google = ({ studio, nome, campi, onClose, onVai }) => (
    <Foglio largo titolo="Google Moduli" onClose={onClose}>
        <div className="un-passi">
            <article><b>1</b><h2>Copia</h2><p>{campi.length} domande più il codice, mai il nome.</p><Copia pieno nome="Copia lo script" testo={scriptModulo(`${studio.titolo}, ${nome}`, campi)} /></article>
            <article><b>2</b><h2>Incolla ed esegui</h2><p>Su Google Script, al posto di quello che c’è. Il registro mostra il link del modulo.</p><a className="un-tondo is-pieno" href="https://script.google.com/home/projects/create" target="_blank" rel="noreferrer" aria-label="Apri Google Script" data-nome="Apri Google Script"><span className="un-tondo-c"><i className="ph ph-arrow-up-right" /></span></a></article>
            <article><b>3</b><h2>Importa le risposte</h2><p>Dal modulo: Risposte, tre puntini, «Scarica le risposte». Lo zip va bene così.</p><Tondo pieno icon="ph-file-arrow-up" nome="Vai ai partecipanti" onClick={() => onVai('raccolta')} /></article>
        </div>
        <p className="un-muto un-nota-g">Le risposte restano su Google finché non le cancelli: indicalo nell’informativa, oppure usa il questionario su carta.</p>
    </Foglio>
);

const Domanda = ({ q, d, i, chiuse, metti, togli }) => {
    const [apri, setApri] = useState(false);
    const tipo = (t) => { metti({ tipo: t, ...(t === 'altre' && !d.risposte ? { risposte: q.risposte } : {}) }); setApri(t === 'altre'); };
    return (
        <li>
            <b>{i + 1}</b>
            <textarea className="un-testo" rows={1} aria-label={`Domanda ${i + 1}`} value={d.testo} onChange={(e) => metti({ testo: e.target.value.replace(/\n/g, ' ') })} />
            <Scegli nome={`Risposta alla domanda ${i + 1}`} vuota={null} value={d.tipo} disabled={chiuse} opzioni={[['comune', 'Scale di risposta'], ['altre', 'Altre risposte'], ['num', 'Un numero']]} onChange={tipo} />
            {d.tipo === 'num' ? <input className="un-testo is-unita" aria-label="Unità" placeholder="Unità" value={d.unit || ''} onChange={(e) => metti({ unit: e.target.value })} /> : <Tondo icon="ph-arrows-down-up" on={d.inversa} nome={d.inversa ? 'Punti invertiti' : 'Item inverso (reverse scoring)'} onClick={() => metti({ inversa: !d.inversa })} />}
            {d.tipo === 'altre' && <Tondo icon="ph-list-bullets" nome="Opzioni di risposta" onClick={() => setApri(!apri)} />}
            <Tondo icon="ph-trash" nome="Elimina" onClick={togli} />
            {apri && d.tipo === 'altre' && <textarea className="un-testo is-sotto" disabled={chiuse} aria-label="Risposte di questa domanda" defaultValue={scriviRisposte(d.risposte)} onBlur={(e) => { const r = leggiRisposte(e.target.value); if (r.length > 1) metti({ risposte: r }); }} />}
        </li>
    );
};

const Mio = ({ studio, q, onCambia }) => {
    const [altre, setAltre] = useState(''), chiuse = haRisposte(studio, q);
    const cambia = (fn) => onCambia((s) => ({ ...s, questionari: s.questionari.map((x) => (x.id === q.id ? { ...x, ...fn(x) } : x)) }));
    const togli = async (d) => (await ask(`Eliminare la domanda «${d.testo}»${chiuse ? ' e le sue risposte' : ''}?`)) && cambia((x) => ({ domande: x.domande.filter((y) => y.id !== d.id) }));
    const [a, b] = estremi(q), aggiungi = () => { cambia((x) => { const n = { ...x, domande: [...x.domande] }; leggiDomande(altre).forEach((t) => n.domande.push(nuovaDomanda(n, t))); return { domande: n.domande }; }); setAltre(''); };
    return (
        <>
            <div className="un-voci">
                <Campo testo="Nome"><input className="un-testo" value={q.nome} onChange={(e) => cambia(() => ({ nome: e.target.value }))} /></Campo>
                <Campo testo="Punteggio" lato={haTotale(q) && Number.isFinite(a) ? `da ${virgola(a)} a ${virgola(b)}` : null}><Segmenti fisso nome="Punteggio" value={q.calcolo} opzioni={[['somma', 'Somma'], ['media', 'Media'], ['no', 'Nessuno']]} onChange={(v) => cambia(() => ({ calcolo: v }))} /></Campo>
            </div>
            <Piu nome="Risposte e istruzioni" breve={risposteTesto(q.risposte)}>
            <Campo testo="Istruzioni per la compilazione"><input className="un-testo" value={q.intro || ''} placeholder="Pensa all’ultimo mese" onChange={(e) => cambia(() => ({ intro: e.target.value }))} /></Campo>
            <Campo testo="Scale di risposta" lato={chiuse ? 'fisse: ci sono già risposte' : null}>{chiuse ? <p>{risposteTesto(q.risposte)}</p> : <textarea key={q.id} className="un-testo" rows={Math.min(5, q.risposte.length)} defaultValue={scriviRisposte(q.risposte)} onBlur={(e) => { const r = leggiRisposte(e.target.value); if (r.length > 1) cambia(() => ({ risposte: r })); }} />}</Campo>
            </Piu>
            <ol className="un-domande">{q.domande.map((d, i) => <Domanda key={d.id} q={q} d={d} i={i} chiuse={chiuse} metti={(x) => cambia((y) => ({ domande: y.domande.map((z) => (z.id === d.id ? { ...z, ...x } : z)) }))} togli={() => togli(d)} />)}</ol>
            <div className="un-riga"><textarea className="un-testo" rows={1} placeholder="Altre domande, una per riga" aria-label="Altre domande" value={altre} onChange={(e) => setAltre(e.target.value)} /><Tondo pieno icon="ph-plus" nome="Aggiungi" disabled={!leggiDomande(altre).length} onClick={aggiungi} /></div>
        </>
    );
};

// → true se è stato eliminato
export const togliQuestionario = async (studio, m, onCambia) => {
    const q = m.questionario;
    if (!(await ask(`Eliminare «${q.nome}» con tutte le sue risposte?`))) return false;
    const n = studio.soggetti.filter((s) => Object.values(s.valori || {}).some((t) => Object.entries(t).some(([k, x]) => k.startsWith(`${q.id}_`) && String(x ?? '').trim()))).length;
    onCambia((s) => annotaSe(n, `Questionario «${q.nome}» eliminato, con le risposte di ${n === 1 ? 'un partecipante' : `${n} partecipanti`}`)({ ...s, moduli: s.moduli.filter((x) => x !== m.id), questionari: s.questionari.filter((x) => x.id !== q.id), soggetti: s.soggetti.map((y) => ({ ...y, valori: Object.fromEntries(Object.entries(y.valori || {}).map(([t, o]) => [t, Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(`${q.id}_`)))])) })) }));
    return true;
};
// Le domande di un questionario: quelli propri si cambiano, gli altri si leggono
export const Domande = ({ studio, m, onCambia }) => (m.questionario ? <Mio studio={studio} q={m.questionario} onCambia={onCambia} /> : <ol className="un-domande is-ferme">{campiModulo(studio, m).map((c, i) => <li key={c.key}><b>{i + 1}</b><span>{c.domanda || c.label}</span></li>)}</ol>);
