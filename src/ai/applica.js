// Cosa succede quando si applica la risposta dell'AI. Visita, dieta e scheda nascono separate e tutte e tre «Da finire»:
// ognuna si riprende per conto suo da Nuova visita e ha la sua riga nello Storico.
import { makeIndependentVisit, todayIso } from '../components/patient/diet/guided/guidedLogic';
import { mergeAnswers } from './prefill';

const campi = (chosen, scope) => Object.fromEntries(chosen.filter((c) => c.scope === scope).map((c) => [c.key, c.new]));

// → { paziente: campi da scrivere nella scheda, bozza: campi della visita in corso, creati: cosa è nato e come riaprirlo }
export const scriviRisposta = ({ patient, visitDraft, chosen = [], misure = [], dieta, scheda, answers = {}, oggi = todayIso(), adesso = new Date().toISOString() }) => {
    const paziente = campi(chosen, 'anagrafica');
    const bozza = campi(chosen, 'visita');
    const creati = {};
    const compilati = new Set([...misure, ...Object.keys(bozza)]); // anche le sole misure registrate prima di chiedere all'AI
    if (compilati.size) creati.visita = { campi: compilati.size };

    if (scheda?.scheda) {
        const nuova = { ...scheda.scheda, stato: 'draft' };
        const prima = patient.allenamento || {};
        paziente.allenamento = { ...prima, schede: [...(prima.schede || []).filter((s) => s.id !== nuova.id), nuova], attiva: nuova.id };
        creati.scheda = { id: nuova.id, settimane: nuova.weeks.length, sedute: nuova.weeks[0]?.days.length || 0, esercizi: scheda.exercisesCount };
    }

    if (dieta?.payload) {
        const { diet_calc_data: calc, diet_targets: targets, diet_plan_data: giorni, diet_supplements, diet_notes } = dieta.payload;
        const v = makeIndependentVisit({ calcData: calc, dateIso: oggi, targets, dietDays: giorni, savedReports: [] });
        while ((patient.visite || []).some((x) => x.id === v.id)) v.id += 1;
        // il peso vero, se c'è: mai quello di riempimento
        v.peso = parseFloat(String(bozza.peso ?? visitDraft?.peso ?? '').replace(',', '.')) || parseFloat(calc?.weight) || '';
        v.dietSavedAt = adesso;
        v.dettagli = {
            ...v.dettagli,
            diet_supplements: diet_supplements || [],
            diet_notes: diet_notes || [],
            // da mostrare quando si apre il piano: cosa ha deciso l'AI, finché il professionista non l'ha visto
            diet_meta: { ...v.dettagli.diet_meta, ai: { data: adesso, visto: false } },
        };
        paziente.visite = [v, ...(patient.visite || [])];
        creati.dieta = { id: v.id, kcal: targets?.isConfigured ? Math.round(targets.kcal) : 0, giorni: giorni.length, pasti: (calc?.distribution || []).length };
    }

    const memoria = mergeAnswers(patient, answers);
    if (memoria) paziente.ai_answers = memoria;
    return { paziente, bozza, creati };
};
