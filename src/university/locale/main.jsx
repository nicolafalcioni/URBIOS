// Solo sviluppo (npm run dev:university): University da sola, con i pazienti finti della demo e senza archivio né password.
// Gli studi di prova restano nel localStorage di questo indirizzo, in chiaro: niente dati di persone vere. Non entra nella build di URBIOS.
import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import '../../avvio';
import { ArchiveProvider, useArchive } from '../../storage/ArchiveProvider';
import { University } from '../University';

const CHIAVE = 'university-prova-studi';
const leggiStudi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE)) || []; } catch { return []; } };

const Prova = () => {
    const a = useArchive(), partita = useRef(false), pronta = useRef(false);
    useEffect(() => { if (a.ready && a.status !== 'open' && !partita.current) { partita.current = true; a.enterDemo(); } }, [a]);
    useEffect(() => {
        if (a.status !== 'open') return;
        if (!pronta.current) { pronta.current = true; a.setDb((prev) => ({ ...prev, studi: leggiStudi() })); return; }
        localStorage.setItem(CHIAVE, JSON.stringify(a.db.studi || []));
    }, [a.status, a.db]); // eslint-disable-line react-hooks/exhaustive-deps
    if (a.status !== 'open') return null;
    return <div className="h-screen overflow-hidden"><University db={a.db} onUpdateDb={a.setDb} onBack={() => {}} /></div>;
};

ReactDOM.createRoot(document.getElementById('root')).render(<ArchiveProvider><Prova /></ArchiveProvider>);
