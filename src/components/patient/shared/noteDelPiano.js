// Quali note del paziente si vedono in un piano, dieta o scheda. PURO.
// · 'sue': il piano che il paziente ha seguito mostra le sue note, e nessun'altra
// · 'scegli': piano nuovo, non ancora consegnato: le sceglie il professionista (`noteScelte`), da qualunque piano. All'inizio nessuna
// · 'nessuna': un piano vecchio su cui il paziente non ha mandato niente. Le note di un altro piano lì non compaiono mai
import { planDateInfo, statusOf } from '../diet/guided/guidedLogic.js';
import { statusById } from './planCommon.js';

export const idNota = (n) => (n.id ? `n|${n.id}` : `m|${n.il}`);
export const quanteNote = (g) => g.note.length + g.generali.length;
const fuori = (stato) => ['delivery', 'active'].includes(stato.id);
export const consegnato = (v) => fuori(statusOf(v));
export const dataPiano = (v) => String(planDateInfo(v).iso || v?.data || '').slice(0, 10);
export const schedaConsegnata = (s) => fuori(statusById(s?.stato));
export const dataScheda = (s) => String(s?.data || '').slice(0, 10);

// solo le note scelte di un piano (pasti e sedute restano fuori: qui si leggono le note)
const soloScelte = (g, ids) => {
    const si = (l) => l.filter((n) => ids.has(idNota(n)));
    return { ...g, pasti: [], extra: [], sedute: [], note: si(g.note), generali: si(g.generali) };
};

// aperto = il piano sullo schermo, altri = tutti; `di(gruppo)` dice l'id del piano del gruppo.
// → { modo, seguite (i piani che da qui si possono guardare), attuale, gruppi (le note da mostrare, per piano), scelte }
const decidi = ({ aperto, altri, seguite, di, data, consegnato: dato, noteScelte }) => {
    const niente = { modo: 'nessuna', seguite: [], attuale: null, gruppi: [], scelte: new Set() };
    if (!aperto) return niente;
    const attuale = seguite.find((g) => di(g) === aperto.id);
    if (attuale) return { ...niente, modo: 'sue', seguite: [attuale], attuale, gruppi: [attuale] };
    const tutte = new Set(seguite.flatMap((g) => [...g.note, ...g.generali]).map(idNota));
    const scelte = new Set((Array.isArray(noteScelte) ? noteScelte : []).filter((x) => tutte.has(x)));
    // dopo di lui il paziente ha già avuto un altro piano: non è più quello nuovo
    const superato = (altri || []).some((x) => x.id !== aperto.id && data(x) > data(aperto) && (dato(x) || seguite.some((g) => di(g) === x.id)));
    if (!scelte.size && (dato(aperto) || superato)) return niente;
    return { ...niente, modo: 'scegli', seguite, scelte, gruppi: seguite.map((g) => soloScelte(g, scelte)).filter(quanteNote) };
};

// `seguite` = dieteSeguite(patient)
export const noteDelPiano = (visita, visite, seguite) =>
    decidi({ aperto: visita, altri: visite, seguite, di: (g) => g.visita?.id, data: dataPiano, consegnato, noteScelte: visita?.dettagli?.diet_meta?.noteScelte });
// `seguite` = schedeSeguite(patient); `scheda` = quella aperta, anche se non ancora in archivio
export const noteDellaScheda = (scheda, schede, seguite) =>
    decidi({ aperto: scheda, altri: schede, seguite, di: (g) => g.scheda?.id, data: dataScheda, consegnato: schedaConsegnata, noteScelte: scheda?.noteScelte });
