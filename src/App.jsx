import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StartScreen } from './views/start/StartScreen';
import { Proteggi } from './views/start/Proteggi';
import { WelcomeView } from './views/WelcomeView';
import { ProfessionalSuite } from './views/ProfessionalSuite';
import { ProfileSetup, needsProfile } from './views/ProfileSetup';
import { ArchiveProvider, useArchive } from './storage/ArchiveProvider';
import { RecoveryCodeModal } from './components/archive/RecoveryCodeModal';
import { ExitDialog } from './components/archive/ExitDialog';
import { SaveReminder } from './components/archive/SaveReminder';
import { FolderNotice } from './components/archive/FolderNotice';
import { PhoneSync } from './components/archive/PhoneSync';
import { ArchiveStatusChip } from './components/archive/ArchiveStatusChip';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { useLook } from './looks/useLook';
import { applyColore, coloreOf } from './stile/colore';
import { lookOf } from './looks/looks';
import { University } from './university/University';
import { Presto } from './university/ui/Presto';
import { useCompact } from './hooks/useCompact';
import { daUniversity } from './programma';
import { Rotta } from './rotta/Rotta';
import { Terminale } from './terminale/Terminale';
import { RetroDesk } from './looks/RetroDesk';

// Il database NON è più salvato in chiaro nel browser: vive in memoria e nel file archivio dell'utente
// (vedi src/storage/). Qui si decide solo quale schermata mostrare. Il Laboratorio è un programma a parte: src/lab/LabApp.jsx.
const AppShell = () => {
    const a = useArchive();
    useKeyboardInset({ fermo: true }); // Safari non spinge più su la pagina: si restringe solo l'app
    useLook(a.db, a.status === 'open');
    const colore = coloreOf(a.status === 'open' ? a.db : null);
    useEffect(() => { applyColore(colore); }, [colore]);
    const [welcomeDone, setWelcomeDone] = useState(false);
    const finishWelcome = useCallback(() => setWelcomeDone(true), []);

    useLayoutEffect(() => { if (a.status !== 'open') setWelcomeDone(false); }, [a.status]);

    // ingresso di University: niente profilo professionale né saluto. «Torna a URBIOS» toglie il segno dall'indirizzo e riprende la strada di sempre
    const [uni, setUni] = useState(daUniversity), telefono = useCompact();
    // dalla demo si torna all'ingresso, mai dentro URBIOS: lì si entra solo scegliendo un archivio (e con la sua password)
    const lasciaUni = () => { if (a.ephemeral) a.logout(); window.history.replaceState(null, '', window.location.pathname + window.location.search); setUni(false); };
    useEffect(() => { document.title = uni ? 'URBIOS × University' : 'URBIOS'; }, [uni]);

    let content = null;
    if (!a.ready) content = <div className="h-screen" style={{ background: "var(--paper)" }} />;
    else if (uni && telefono) content = <Presto onBack={lasciaUni} />;
    else if (a.status !== 'open') content = <StartScreen uni={uni} />;
    else if (!a.encrypted && !a.ephemeral && a.cryptoAvailable) content = <Proteggi uni={uni} />;
    else if (uni) content = <University db={a.db} onUpdateDb={a.setDb} onBack={lasciaUni} esempio={a.ephemeral} />;
    else if (needsProfile(a.db)) content = <ProfileSetup data={a.db} onUpdateDb={a.setDb} />;
    else if (!welcomeDone) content = <WelcomeView data={a.db} onComplete={finishWelcome} />;
    else if (lookOf(a.db) === 'terminale') content = <Terminale db={a.db} onUpdateDb={a.setDb} onExit={a.openExitDialog} />;
    else if (lookOf(a.db) === 'rotta') content = <Rotta db={a.db} onUpdateDb={a.setDb} onExit={a.openExitDialog} />;
    else
        content = (
            <div className="h-screen overflow-hidden">
                <ProfessionalSuite data={a.db} onUpdateDb={a.setDb} />
            </div>
        );

    return (
        <>
            <React.Fragment key={a.mergeEpoch}>{content}</React.Fragment>
            {a.pendingRecoveryCode && <RecoveryCodeModal code={a.pendingRecoveryCode} onConfirm={a.acknowledgeRecoveryCode} />}
            {a.status === 'open' && <FolderNotice />}
            {a.status === 'open' && a.phone.screen && <PhoneSync />}
            {a.exitDialogOpen && a.status === 'open' && <ExitDialog />}
            {/* Hacker mode ha il suo "salva" in testata: la pastiglia coprirebbe la riga dei comandi */}
            {a.status === 'open' && welcomeDone && lookOf(a.db) !== 'terminale' && <ArchiveStatusChip />}
            {a.status === 'open' && <SaveReminder />}
            {a.status === 'open' && welcomeDone && lookOf(a.db) === 'retro' && <RetroDesk db={a.db} onUpdateDb={a.setDb} />}
        </>
    );
};

const App = () => (
    <ArchiveProvider>
        <AppShell />
    </ArchiveProvider>
);

export default App;
