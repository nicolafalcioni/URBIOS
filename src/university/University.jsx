import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { applyLook, lookOf } from '../looks/looks';
import { modificaStudio } from './logic/studio';
import { esempio, Ingresso } from './ui/Ingresso';
import { Presto } from './ui/Presto';
import { Studio } from './ui/Studio';
import './university.css';

// URBIOS x University: gli studi di ricerca (db.studi), in un programma con menù e Impostazioni suoi. Solo da computer. Mappa dei file: README.md
// esempioSubito = si arriva dalla demo: si apre da solo lo studio di esempio
export const University = ({ db, onUpdateDb, onBack, telefono, esempio: esempioSubito }) => {
    const [aperto, setAperto] = useState(null), mostrato = useRef(false);
    const crea = (s) => { onUpdateDb((prev) => ({ ...prev, studi: [...(prev.studi || []), s] })); setAperto(s.id); };
    useEffect(() => { if (esempioSubito && !mostrato.current && !db.studi?.length) { mostrato.current = true; esempio().then(crea); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // esiste solo in Vetro: chi usa un altro aspetto lo ritrova uscendo
    const suo = lookOf(db);
    useLayoutEffect(() => { applyLook('vetro'); return () => applyLook(suo); }, [suo]);

    if (telefono) return <Presto onBack={onBack} />;
    const app = { db, onUpdateDb, onBack }, studio = (db.studi || []).find((s) => s.id === aperto);
    if (studio) return <Studio key={studio.id} app={app} studio={studio} onCambia={(fn) => onUpdateDb((prev) => modificaStudio(prev, studio.id, fn))} onElimina={() => { setAperto(null); onUpdateDb((prev) => ({ ...prev, studi: prev.studi.filter((s) => s.id !== studio.id) })); }} onStudi={() => setAperto(null)} />;
    return <Ingresso app={app} studi={db.studi || []} onApri={setAperto} onCrea={crea} />;
};
