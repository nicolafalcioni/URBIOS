import React, { useState } from 'react';
import { ask } from '../../components/ui/ask';
import { annotaSe } from '../logic/correzioni';
import { MODULI } from '../logic/catalogo';
import { campiTutti, moduliTutti, nuovoId } from '../logic/studio';
import { Campo, Casella, Foglio, Scegli, Segmenti, Tasto } from './pezzi';

const pieno = (x) => String(x ?? '').trim() !== '';
// una chiave corta, leggibile in SPSS e mai uguale a un'altra
export const chiaveNuova = (studio, prefisso, nome) => {
    const base = `${prefisso}_${nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 22) || 'nuovo'}`;
    const usate = new Set([...moduliTutti(studio).flatMap((m) => campiTutti(studio, m)).map((c) => c.key), ...(studio.formule || []).map((f) => f.key), ...(studio.questionari || []).map((q) => q.id)]);
    let key = base;
    for (let i = 2; usate.has(key); i++) key = `${base}_${i}`;
    return key;
};
export const togliParametro = async (studio, x, onCambia) => {
    const n = studio.soggetti.filter((s) => Object.values(s.valori || {}).some((t) => pieno(t[x.key]))).length;
    if (!(await ask(`Eliminare «${x.label}»${n ? ` e i valori di ${n === 1 ? 'un partecipante' : `${n} partecipanti`}` : ''}?`))) return;
    const senza = (t) => Object.fromEntries(Object.entries(t).filter(([k]) => k !== x.key));
    onCambia((s) => annotaSe(n, `Variabile «${x.label}» eliminata, con i valori di ${n === 1 ? 'un partecipante' : `${n} partecipanti`}`)({ ...s, variabili: s.variabili.filter((y) => y.key !== x.key), soggetti: s.soggetti.map((y) => ({ ...y, valori: Object.fromEntries(Object.entries(y.valori || {}).map(([t, o]) => [t, senza(o)])) })) }));
};

export const Parametro = ({ studio, modulo = '', senzaDate, onCambia, onClose }) => {
    const [v, setV] = useState({ label: '', type: 'num', unit: '', testo: '', prove: '1', sintesi: 'max', da: '', a: '', dec: '1', modulo }), metti = (k) => (x) => setV((y) => ({ ...y, [k]: x }));
    const opzioni = [...new Set(v.testo.split(',').map((x) => x.trim()).filter(Boolean))], pronta = v.label.trim() && (v.type !== 'cat' || opzioni.length > 1), n = (x) => Number(String(x).replace(',', '.'));
    const salva = () => {
        const numero = v.type === 'num', prove = Math.min(10, Math.max(1, Math.round(n(v.prove)) || 1));
        onCambia((s) => ({ ...s, moduli: v.modulo && !s.moduli.includes(v.modulo) ? [...s.moduli, v.modulo] : s.moduli, variabili: [...s.variabili, {
            id: nuovoId('va'), key: chiaveNuova(s, 'x', v.label), label: v.label.trim(), type: v.type, unit: numero ? v.unit.trim() : '', ...(v.modulo ? { modulo: v.modulo } : {}),
            ...(v.type === 'cat' ? { options: opzioni } : {}), ...(numero ? { dec: Number(v.dec) || 0 } : {}), ...(numero && prove > 1 ? { prove, sintesi: v.sintesi } : {}), ...(numero && pieno(v.da) && pieno(v.a) && n(v.a) > n(v.da) ? { da: n(v.da), a: n(v.a) } : {}),
        }] }));
        onClose();
    };
    return (
        <Foglio titolo="Variabile personalizzata" onClose={onClose} piede={<Tasto icon="ph-check" disabled={!pronta} onClick={salva}>Aggiungi</Tasto>}>
            <div className="un-col">
                <Campo testo="Nome"><input autoFocus className="un-testo" value={v.label} placeholder="Massa del pasto" onChange={(e) => metti('label')(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && pronta && salva()} /></Campo>
                <div className="un-voci">
                    <Campo testo="Tipo"><Segmenti fisso nome="Tipo" value={v.type} opzioni={[['num', 'Numerica'], ['cat', 'Categorica'], ['data', 'Data']].filter(([t]) => !senzaDate || t !== 'data')} onChange={metti('type')} /></Campo>
                    <Campo testo="Ambito"><Scegli nome="Ambito" vuota="Nessuno" value={v.modulo} opzioni={MODULI.filter((m) => !['diario', 'medas', 'ipaq', 'medilite'].includes(m.id)).map((m) => [m.id, m.label])} onChange={metti('modulo')} /></Campo>
                </div>
                {v.type === 'num' && <div className="un-tre"><Campo testo="Unità"><input className="un-testo" value={v.unit} placeholder="g" onChange={(e) => metti('unit')(e.target.value)} /></Campo><Campo testo="Decimali"><Casella nome="Decimali" value={v.dec} onChange={(x) => metti('dec')(x.replace(/\D/g, '').slice(0, 1))} /></Campo><Campo testo="Prove"><Casella nome="Prove" value={v.prove} onChange={metti('prove')} /></Campo></div>}
                {v.type === 'num' && n(v.prove) > 1 && <Campo testo="Valore da analizzare tra le prove"><Segmenti fisso nome="Di più prove conta" value={v.sintesi} opzioni={[['max', 'La più alta'], ['min', 'La più bassa'], ['media', 'La media']]} onChange={metti('sintesi')} /></Campo>}
                {v.type === 'num' && <Campo testo="Range di plausibilità (range check)"><div className="un-voci"><Casella nome="Minimo" unit="minimo" value={v.da} onChange={metti('da')} /><Casella nome="Massimo" unit="massimo" value={v.a} onChange={metti('a')} /></div></Campo>}
                {v.type === 'cat' && <Campo testo="Categorie, separate da virgola"><input className="un-testo" value={v.testo} placeholder="Sì, No, Non so" onChange={(e) => metti('testo')(e.target.value)} /></Campo>}
            </div>
        </Foglio>
    );
};
