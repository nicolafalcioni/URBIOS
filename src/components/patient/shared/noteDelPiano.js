// Quali note del paziente si vedono in un piano, dieta o scheda. PURO.
// · 'sue': il piano che il paziente ha seguito mostra le sue note, e nessun'altra
// · 'leggi': piano nuovo, non ancora consegnato: ci sono tutte, solo da leggere, raggruppate per piano; quelle senza un piano, per data. Nel piano non entra niente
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

// un gruppo con le sole note (pasti e sedute restano fuori: qui si leggono le note)
const soloNote = (g) => ({ ...g, pasti: [], extra: [], sedute: [] });
// le note dei vari piani; quelle di cui non si sa il piano stanno insieme, per ultime, e si leggono per data
const raggruppa = (seguite, di) => {
    const con = seguite.filter((g) => quanteNote(g)), senza = con.filter((g) => di(g) === undefined);
    const altre = senza.length ? [{ ...soloNote(senza[0]), k: 'senza', note: senza.flatMap((g) => g.note), generali: senza.flatMap((g) => g.generali) }] : [];
    return [...con.filter((g) => di(g) !== undefined).map(soloNote), ...altre];
};

// aperto = il piano sullo schermo, altri = tutti; `di(gruppo)` dice l'id del piano del gruppo.
// → { modo, seguite (i piani che da qui si possono guardare), attuale, gruppi (le note da mostrare, per piano) }
const decidi = ({ aperto, altri, seguite, di, data, consegnato: dato }) => {
    const niente = { modo: 'nessuna', seguite: [], attuale: null, gruppi: [] };
    if (!aperto) return niente;
    const attuale = seguite.find((g) => di(g) === aperto.id);
    if (attuale) return { modo: 'sue', seguite: [attuale], attuale, gruppi: [attuale] };
    // dopo di lui il paziente ha già avuto un altro piano: non è più quello nuovo
    const superato = (altri || []).some((x) => x.id !== aperto.id && data(x) > data(aperto) && (dato(x) || seguite.some((g) => di(g) === x.id)));
    if (dato(aperto) || superato) return niente;
    return { ...niente, modo: 'leggi', seguite, gruppi: raggruppa(seguite, di) };
};

// `seguite` = dieteSeguite(patient)
export const noteDelPiano = (visita, visite, seguite) =>
    decidi({ aperto: visita, altri: visite, seguite, di: (g) => g.visita?.id, data: dataPiano, consegnato });
// `seguite` = schedeSeguite(patient); `scheda` = quella aperta, anche se non ancora in archivio
export const noteDellaScheda = (scheda, schede, seguite) =>
    decidi({ aperto: scheda, altri: schede, seguite, di: (g) => g.scheda?.id, data: dataScheda, consegnato: schedaConsegnata });
