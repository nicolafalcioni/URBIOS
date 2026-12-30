import React, { useDeferredValue, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { conCatalogo, delCatalogo } from '../logic/archivio';
import { ATTREZZI, attrezzoDi } from '../data/attrezzi';
import { ALTRI, SOTTO } from '../data/sottomuscoli';
import { exerciseMuscles, exerciseSotto } from '../logic/analysis';
import { findCatalogEntry, getExerciseImages, getMovimento3D, normName } from '../logic/exerciseMedia';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { useEsercizi } from '../contesto';
import './esercizi.css';

// Scelta di un esercizio con le figure, il movimento in 3D e i filtri (funzione, gruppo, muscolo o sottomuscolo, tipo, attrezzo).
const FUNZIONI = {
    Spinta: ['Petto', 'Spalle', 'Tricipiti'],
    Tirata: ['Dorso', 'Trapezi', 'Bicipiti', 'Avambracci'],
    Gambe: ['Quadricipiti', 'Femorali', 'Glutei', 'Polpacci', 'Adduttori', 'Abduttori'],
    Core: ['Addome', 'Lombari'],
};
const elenco = (l) => l.join(', ');
const ALLA_VOLTA = 60; // le schede disegnate: le altre arrivano scorrendo

export const ExercisePicker = ({ exerciseDB, muscle = '', dayTitle, title, subtitle, present = [], replacing = '', onAdd, onClose }) => {
    const [q, setQ] = useState('');
    const [f, setF] = useState({ funzione: '', gruppo: '', muscolo: muscle, tipo: '', attrezzo: '' });
    const [anche, setAnche] = useState(false); // col filtro sul muscolo: anche gli esercizi dove aiuta e basta
    const [quanti, setQuanti] = useState(ALLA_VOLTA);
    const { guarda, scegliMuscoli } = useEsercizi();
    const demo = !!useArchive()?.ephemeral; // nella demo l'elenco mostra solo esercizi con la figura
    const cercato = useDeferredValue(q);

    const all = useMemo(() => {
        const seen = new Set();
        return conCatalogo(Array.isArray(exerciseDB) ? exerciseDB : [])
            .filter((e) => !demo || !delCatalogo(e.name) || getMovimento3D(e.name))
            .filter((e) => {
                const k = normName(e.name);
                if (!k || seen.has(k)) return false;
                seen.add(k);
                return true;
            })
            .map((e) => {
                const c = findCatalogEntry(e.name);
                const { p, s } = exerciseMuscles(e, exerciseDB), pesi = exerciseSotto(e, exerciseDB);
                const tipo = e.type || c?.type || '';
                const quali = (da, a) => Object.keys(pesi).filter((m) => pesi[m] >= da && pesi[m] <= a);
                return {
                    name: e.name,
                    k: normName(e.name),
                    gruppo: e.group || c?.group || '',
                    tipo,
                    // quanto lavora ogni muscolo e ogni sottomuscolo: 1 e 0,75 principale, 0,5 aiuta, 0,25 appena
                    sotto: pesi,
                    pesi: { ...pesi, ...Object.fromEntries([...s.map((m) => [m, .5]), ...p.map((m) => [m, 1])]) },
                    lavora: quali(.75, 1), aiuta: quali(.5, .5),
                    funzione: ['Cardio', 'Mobilità'].includes(tipo) ? tipo : Object.keys(FUNZIONI).find((k) => FUNZIONI[k].includes(p[0])) || '',
                    attrezzo: e.attrezzo || attrezzoDi(e.name, c?.name),
                    tre: !!getMovimento3D(e.name),
                    testo: normName([e.name, c?.en, ...(c?.aliases || []), ...p, ...quali(.75, 1)].join(' ')),
                };
            })
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [exerciseDB, demo]);

    const has = (e, key, value) => (key === 'muscolo' ? (e.pesi[value] || 0) >= (anche ? .5 : .75) : e[key] === value);
    const frase = normName(cercato), words = frase.split(' ').filter(Boolean), via = normName(replacing);
    const found = all.filter((e) => e.k !== via && words.every((w) => e.testo.includes(w)) && Object.entries(f).every(([k, v]) => !v || has(e, k, v)));
    // cambiando un esercizio, prima quelli che allenano gli stessi muscoli
    if (replacing) {
        const vecchio = exerciseSotto({ name: replacing }, exerciseDB), lungo = (p) => Math.hypot(...Object.values(p)) || 1;
        const simile = (e) => Object.entries(e.sotto).reduce((t, [m, v]) => t + v * (vecchio[m] || 0), 0) / lungo(e.sotto);
        found.sort((a, b) => simile(b) - simile(a));
    }
    if (f.muscolo) found.sort((a, b) => b.pesi[f.muscolo] - a.pesi[f.muscolo]); // prima chi lo allena di più
    if (frase) found.sort((a, b) => b.k.startsWith(frase) - a.k.startsWith(frase)); // prima chi comincia con le parole scritte
    const added = new Set(present.map(normName));
    const opts = (key) => [...new Set(all.map((e) => e[key]).filter(Boolean))].sort();
    const filters = [
        ['funzione', 'Funzione', opts('funzione')],
        ['gruppo', 'Gruppo', opts('gruppo')],
        ['muscolo', 'Muscolo'],
        ['tipo', 'Tipo', opts('tipo')],
        ['attrezzo', 'Attrezzo', [...ATTREZZI, 'Altro'].filter((a) => all.some((e) => e.attrezzo === a))],
    ];
    const typed = q.trim(), filtrato = Object.values(f).some(Boolean) || q;
    const nuovo = () => { onAdd(typed); setQ(''); scegliMuscoli({ name: typed }); };

    return createPortal(
        <div className="sheet-back" onClick={onClose}>
            <div className="sheet t-cellsheet ex-picker" role="dialog" aria-modal="true" aria-label="Scegli un esercizio" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
                <div className="t-cell-head">
                    <div className="min-w-0">
                        <p>{title || (replacing ? `Cambia “${replacing}”` : 'Scegli un esercizio')}</p>
                        <span>{subtitle || (replacing ? 'In cima i più simili. Dopo decidi per quali settimane vale' : `Si aggiunge a ${dayTitle} in tutte le settimane`)}</span>
                    </div>
                    <button type="button" className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </div>
                <div className="ex-filtri">
                    <input autoFocus={!window.matchMedia('(pointer: coarse)').matches /* col dito la tastiera coprirebbe gli esercizi */} type="search" value={q} onChange={(e) => { setQ(e.target.value); setQuanti(ALLA_VOLTA); }} placeholder="Cerca per nome o muscolo" aria-label="Cerca per nome o muscolo" />
                    {filters.map(([key, label, values]) => (
                        <select key={key} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} aria-label={label} className={f[key] ? 'on' : ''}>
                            <option value="">{label}</option>
                            {values ? values.map((v) => <option key={v} value={v}>{v}</option>) : <>
                                {Object.entries(SOTTO).map(([g, l]) => (
                                    <optgroup key={g} label={g}>
                                        <option value={g}>{l.length > 1 ? `${g}, tutto` : g}</option>
                                        {l.filter((s) => s !== g).map((s) => <option key={s} value={s}>{s}</option>)}
                                    </optgroup>
                                ))}
                                <optgroup label="Altri">{ALTRI.map((s) => <option key={s} value={s}>{s}</option>)}</optgroup>
                            </>}
                        </select>
                    ))}
                </div>
                <div className="ex-conto">
                    <span role="status">{found.length} {found.length === 1 ? 'esercizio' : 'esercizi'}</span>
                    {f.muscolo && <label><input type="checkbox" checked={anche} onChange={(e) => setAnche(e.target.checked)} /> Anche dove aiuta soltanto</label>}
                    {filtrato && <button type="button" onClick={() => { setQ(''); setF({ funzione: '', gruppo: '', muscolo: '', tipo: '', attrezzo: '' }); }}>Togli i filtri</button>}
                </div>
                <ul className="ex-lista" key={frase + JSON.stringify(f) + anche} onScroll={(e) => { const l = e.currentTarget; if (quanti < found.length && l.scrollTop + l.clientHeight * 2 > l.scrollHeight) setQuanti(quanti + ALLA_VOLTA); }}>
                    {found.slice(0, quanti).map((e) => {
                        const images = getExerciseImages(e.name, exerciseDB).slice(0, 2);
                        const done = added.has(e.k);
                        const figura = images.length ? images.map((src, i) => <img key={i} src={src} alt="" loading="lazy" decoding="async" onError={(x) => { x.currentTarget.style.visibility = 'hidden'; }} />) : <em>Senza figura</em>;
                        return (
                            <li key={e.name} className={done ? 'is-gia' : ''}>
                                {e.tre ? (
                                    <button type="button" className="ex-foto" onClick={() => guarda(e.name)} aria-label={`Guarda ${e.name} in 3D`}>{figura}<span>3D</span></button>
                                ) : <span className="ex-foto">{figura}</span>}
                                <b>{e.name}</b>
                                <small>{elenco(e.lavora) || 'Muscoli da indicare'}{e.aiuta.length > 0 && <i>Aiutano: {elenco(e.aiuta).toLowerCase()}</i>}</small>
                                <small>{elenco([e.tipo, e.attrezzo].filter((x) => x && x !== 'Altro'))}</small>
                                <div className="ex-fai">
                                    <button type="button" className="ex-piu" disabled={done} onClick={() => onAdd(e.name)} aria-label={`Aggiungi ${e.name}`}>{done ? 'Già in seduta' : replacing || title ? 'Scegli' : 'Aggiungi'}</button>
                                    <button type="button" onClick={() => scegliMuscoli({ name: e.name, group: e.gruppo })} aria-label={`Muscoli di ${e.name}`}>Muscoli</button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
                {!found.length && <p className="ex-vuoto">Nessun esercizio con questi filtri.</p>}
                {typed && !all.some((e) => e.k === normName(typed)) && (
                    <button type="button" className="ex-nuovo" onClick={nuovo}>
                        Aggiungi «{typed}» come nuovo esercizio
                    </button>
                )}
            </div>
        </div>,
        document.body
    );
};
