import React, { useRef, useState } from 'react';
import { ask } from '../../components/ui/ask';
import { fmt } from '../../research/logic/report';
import { erroreDi, leggibile, nomi, valuta } from '../logic/formule';
import { accendi, campi, datiPerFormule, derivati, leggi } from '../logic/studio';
import { SITI } from '../logic/pliche';
import { chiaveNuova } from './Parametro';
import { Campo, Casella, Foglio, Scegli, Segmenti, Tasto, Tondo } from './pezzi';

// i numeri di una persona vera dello studio, per vedere subito se la formula torna
const provaSu = (studio, eq) => {
    for (const s of studio.soggetti) for (const t of studio.tempi) {
        const g = s.valori?.[t.id] || {}, n = Object.fromEntries(campi(studio, s.sesso).filter((c) => c.type === 'num').map((c) => [c.key, leggi(c, g[c.key])]));
        const v = valuta(eq, { ...derivati(studio, s, t.id), ...n, eta: Number(s.eta) || NaN, sesso: s.sesso, uomo: s.sesso === 'M' ? 1 : s.sesso === 'F' ? 0 : NaN });
        if (Number.isFinite(v)) return `${s.codice}, ${t.nome}: ${fmt(v, 2)}`;
    }
    return '';
};
const ESITI = [['', 'Un valore'], ['percento', '% grassa'], ['densita', 'Densità']];

export const Formula = ({ studio, db, modulo, formula, onCambia, onClose }) => {
    const [f, setF] = useState(formula || { label: '', unit: '', dec: '1', equazione: '', esce: modulo === 'pliche' ? 'percento' : '' }), [q, setQ] = useState(''), area = useRef(null);
    const metti = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
    const dati = datiPerFormule(studio);
    if (formula) dati.delete(formula.key);
    const errore = f.equazione.trim() ? erroreDi(f.equazione, dati) : '', pronta = f.label.trim() && f.equazione.trim() && !errore, prova = pronta && provaSu(studio, f.equazione);
    const vicini = new Set([...campi(studio).map((c) => c.key), ...(modulo === 'pliche' ? Object.keys(SITI) : []), 'eta', 'uomo']);
    const cerca = q.trim().toLowerCase(), voci = [...dati].filter(([k, l]) => /^[A-Za-z_]\w*$/.test(k) && (cerca ? `${l} ${k}`.toLowerCase().includes(cerca) : vicini.has(k) && !/^(medas_|q_)/.test(k))).slice(0, 18);
    const inserisci = (k) => {
        const el = area.current, a = el.selectionStart ?? f.equazione.length, b = el.selectionEnd ?? a;
        metti('equazione')(f.equazione.slice(0, a) + k + f.equazione.slice(b));
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + k.length, a + k.length); });
    };
    // già scritte altrove: Impostazioni, Formule di URBIOS e altri studi. Si copia: cambiarla là non deve cambiare uno studio in corso
    const altre = [...(db.formule || []).filter((x) => !(x.id <= 400) && !erroreDi(x.equazione, dati)).map((x) => ({ label: x.titolo, equazione: x.equazione, unit: '', esce: /densit/i.test(x.categoria) ? 'densita' : '' })), ...(db.studi || []).filter((s) => s.id !== studio.id).flatMap((s) => s.formule || [])];
    const salva = () => {
        const key = formula?.key || chiaveNuova(studio, 'f', f.label), nuova = { ...f, label: f.label.trim(), id: key, key, modulo: f.esce ? 'pliche' : modulo };
        onCambia((s) => {
            const base = { ...s, formule: formula ? s.formule.map((x) => (x.key === key ? nuova : x)) : [...(s.formule || []), nuova] };
            return accendi({ ...base, equazioni: nuova.esce ? [...new Set([...(s.equazioni || [s.pliche || 'jp7']), key])] : (s.equazioni || []).filter((x) => x !== key) }, nomi(nuova.equazione));
        });
        onClose();
    };
    const elimina = async () => {
        if (!(await ask(`Eliminare la formula «${formula.label}»? I valori calcolati spariscono dalle analisi.`))) return;
        onCambia((s) => ({ ...s, formule: s.formule.filter((x) => x.key !== formula.key), equazioni: (s.equazioni || []).filter((x) => x !== formula.key) }));
        onClose();
    };
    return (
        <Foglio largo titolo={formula ? 'Formula' : 'Nuova formula'} onClose={onClose} piede={<>{formula && <Tondo via icon="ph-trash" nome="Elimina" onClick={elimina} />}<span className={errore ? 'un-male' : 'un-muto'} style={{ marginRight: 'auto' }}>{errore || (prova ? `Prova su ${prova}` : pronta ? 'Si legge. Nessuno ha ancora tutti i dati per provarla.' : '')}</span><Tasto icon="ph-check" disabled={!pronta} onClick={salva}>Salva</Tasto></>}>
            <div className="un-col">
                {!formula && altre.length > 0 && <Campo testo="Parti da una già scritta"><Scegli nome="Formule già scritte" vuota="Nessuna" value="" opzioni={altre.map((x, i) => [String(i), x.label])} onChange={(i) => i && setF((y) => ({ ...y, ...altre[i], dec: altre[i].dec ?? '1' }))} /></Campo>}
                <div className="un-nuova is-formula">
                    <Campo testo="Nome"><input autoFocus className="un-testo" value={f.label} placeholder="Massa grassa, Lohman" onChange={(e) => metti('label')(e.target.value)} /></Campo>
                    {modulo === 'pliche' && <Campo testo="Variabile calcolata"><Segmenti fisso nome="Variabile calcolata" value={f.esce} opzioni={ESITI} onChange={metti('esce')} /></Campo>}
                    {!f.esce && <Campo testo="Unità"><input className="un-testo" value={f.unit} placeholder="kg" onChange={(e) => metti('unit')(e.target.value)} /></Campo>}
                    {!f.esce && <Campo testo="Decimali"><Casella nome="Decimali" value={f.dec} onChange={(v) => metti('dec')(v.replace(/\D/g, '').slice(0, 1))} /></Campo>}
                </div>
                <Campo testo="Equazione" lato={f.equazione && !errore ? <span className="un-letta">{leggibile(f.equazione, dati)}</span> : null}><textarea ref={area} className="un-testo is-codice" spellCheck={false} value={f.equazione} placeholder={modulo === 'pliche' ? '8,5 + 0,25 * (pl_tricipite + pl_addome) - 6 * uomo' : 'peso / (altezza / 100)^2'} onChange={(e) => metti('equazione')(e.target.value)} /></Campo>
                <div className="un-dati"><label className="un-cerca"><i className="ph ph-magnifying-glass" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca una variabile" aria-label="Cerca una variabile da inserire" /></label><div className="un-chip">{voci.map(([k, l]) => <button key={k} type="button" title={k} onMouseDown={(e) => e.preventDefault()} onClick={() => inserisci(k)}>{l}</button>)}</div></div>
                <p className="un-muto">Si usano + - * / ^ e log10( ), ln( ), sqrt( ). Con un dato mancante il risultato è mancante (missing).</p>
            </div>
        </Foglio>
    );
};
