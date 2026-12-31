import React, { useEffect, useMemo, useRef } from 'react';
import { ask } from '../../components/ui/ask';
import { newDiet } from '../../stile/PlanHome';
import { PrintCenterProvider } from '../../components/reports/printCenter/PrintCenterProvider';
import { DietPlan } from '../../components/patient/diet/DietPlan';
import { TrainingPlan } from '../../components/patient/training/TrainingPlan';
import { PlansWorkspace } from '../../views/newVisit/layout/PlansWorkspace';
import { archivioFinto, scriviCartella } from '../logic/pazienti';
import { Tondo } from './pezzi';

// Dieta e Allenamento veri di URBIOS, per un partecipante: vedi `scriviCartella` in logic/pazienti.js
export const Piano = ({ tipo, studio, sogg, db, onUpdateDb, onBack }) => {
    const finto = archivioFinto(db, studio.id, sogg.id), paziente = finto.pazienti[0];
    const scrivi = useMemo(() => (fn) => onUpdateDb((prev) => scriviCartella(prev, studio.id, sogg.id, typeof fn === 'function' ? fn : () => fn)), [onUpdateDb, studio.id, sogg.id]);
    const visita = paziente.visite[0]?.id, creata = useRef(false);
    useEffect(() => { if (tipo === 'dieta' && !visita && !creata.current) { creata.current = true; newDiet(paziente, scrivi); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const { dataNascita, ...stampa } = paziente; // la data inventata non deve finire su un foglio
    if (tipo === 'dieta' && !visita) return null;
    // la stessa dieta per chi, nel suo braccio, non ne ha ancora una
    // in doppio cieco no: chi compare nella copia sarebbe nello stesso braccio
    const altri = studio.coperto ? [] : studio.soggetti.filter((s) => s.id !== sogg.id && s.gruppo === sogg.gruppo && !s.escluso && !s.ritirato && !(tipo === 'dieta' ? s.cartella?.visite?.length : s.cartella?.allenamento));
    const copia = async () => {
        if (!(await ask(`Copiare ${tipo === 'dieta' ? 'questa dieta' : 'questa scheda'} a ${altri.length === 1 ? altri[0].codice : `${altri.length} partecipanti dello stesso braccio`}? Poi si può cambiare a ognuno.`, 'Copia'))) return;
        const chiave = tipo === 'dieta' ? 'visite' : 'allenamento', ids = new Set(altri.map((s) => s.id));
        onUpdateDb((prev) => ({ ...prev, studi: prev.studi.map((st) => (st.id !== studio.id ? st : { ...st, soggetti: st.soggetti.map((s) => (ids.has(s.id) ? { ...s, cartella: { ...s.cartella, [chiave]: JSON.parse(JSON.stringify(st.soggetti.find((x) => x.id === sogg.id).cartella[chiave])) } } : s)) })) }));
    };
    return (
        <PrintCenterProvider patient={stampa} db={finto} onUpdateDb={scrivi}>
            <div className="un un-piano">
                <PlansWorkspace patient={paziente} plans={[tipo === 'dieta' ? 'dieta' : 'training']} active={tipo === 'dieta' ? 'dieta' : 'training'} setActive={() => {}} onBack={onBack}>
                    {tipo === 'dieta' ? <DietPlan patient={paziente} onUpdateDb={scrivi} db={finto} initialVisitId={visita} /> : <TrainingPlan patient={paziente} onUpdateDb={scrivi} db={finto} />}
                </PlansWorkspace>
                {altri.length > 0 && sogg.cartella?.[tipo === 'dieta' ? 'visite' : 'allenamento'] && <div className="un-piano-c"><Tondo icon="ph-copy-simple" nome={`Copia al braccio (${altri.length})`} onClick={copia} /></div>}
            </div>
        </PrintCenterProvider>
    );
};
